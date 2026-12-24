import { NextResponse, type NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import { upstreamPath } from '@/lib/upstream-path';
import { MOCKS_ALLOWED } from '@/lib/mockMode';

// Only allow proxying to grabit/* routes, prevents this proxy from reaching
// Gradient 365 portals, admin routes, or any non-grabit Express endpoints.
function isPathAllowed(pathParts: string[]): boolean {
  return pathParts[0] === 'grabit' && pathParts.length >= 2;
}

/**
 * Read-only storefront mock data, for developing locally without the API (NEXT_PUBLIC_API_URL unset).
 * Never in production (see mockMode): the catalog is loaded here, on first use, only where it's allowed.
 */
async function mockProxyGet(pathParts: string[], searchParams: URLSearchParams): Promise<NextResponse | null> {
  const {
    MOCK_CAFES,
    getMockBookingInfo,
    getMockBookingSlots,
    getMockCafeMenu,
    getMockLoyalty,
    getMockOffers,
    getMockReviews,
    getMockSlots,
    nearbyMockCafes,
    searchMockCafes,
    searchMockDishes,
  } = await import('@/lib/mockCafes');
  const [, section, slug, sub, leaf] = pathParts;
  if (section === 'cafes') {
    if (!slug) return NextResponse.json(MOCK_CAFES);
    if (slug === 'search') return NextResponse.json(searchMockCafes(searchParams.get('q') ?? ''));
    if (slug === 'nearby') {
      const lat = Number(searchParams.get('lat'));
      const lng = Number(searchParams.get('lng'));
      const r = Number(searchParams.get('radiusKm') ?? 5);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return NextResponse.json([]);
      return NextResponse.json(nearbyMockCafes(lat, lng, Number.isFinite(r) ? r : 5));
    }
    if (sub === 'status') return NextResponse.json({ acceptingOrders: true, reopensAt: null });
    if (sub === 'reviews') return NextResponse.json(getMockReviews(slug));
    if (sub === 'google-review') return NextResponse.json({ url: null });
    if (sub === 'booking' && !leaf) return NextResponse.json(getMockBookingInfo(slug));
    if (sub === 'booking' && leaf === 'slots') {
      const date = searchParams.get('date');
      return NextResponse.json({ date, slots: getMockBookingSlots(slug, date) });
    }
  }
  if (section === 'menu') {
    if (slug === 'search') return NextResponse.json(searchMockDishes(searchParams.get('q') ?? ''));
    if (slug) {
      const menu = getMockCafeMenu(slug);
      return menu ? NextResponse.json(menu) : NextResponse.json({ error: 'Not found' }, { status: 404 });
    }
  }
  if (section === 'offers' && slug && !sub) {
    return NextResponse.json(getMockOffers(slug));
  }
  // Coins and the stamp card, where an outlet's are tried out here; elsewhere they stay unavailable, as before.
  if (section === 'loyalty' && (!slug || (slug === 'stamps' && !sub))) {
    const program = getMockLoyalty(Number(searchParams.get('cafeId')));
    if (program) return NextResponse.json(slug ? program.stamps : program.coins);
  }
  if (section === 'slots' && slug && !sub) {
    return NextResponse.json({ slots: getMockSlots(slug, searchParams.get('date')) });
  }
  return null;
}

async function proxyRequest(req: NextRequest, pathParts: string[], method: string) {
  const path = upstreamPath(pathParts);
  if (!isPathAllowed(pathParts) || path === null) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 });
  }

  if (!process.env.NEXT_PUBLIC_API_URL) {
    if (method === 'GET' && MOCKS_ALLOWED) {
      const mocked = await mockProxyGet(pathParts, req.nextUrl.searchParams);
      if (mocked) return mocked;
    }
    return NextResponse.json({ error: 'Upstream unavailable' }, { status: 502 });
  }

  const cookieStore = await cookies();
  const staffToken    = cookieStore.get('grabbit_staff_token')?.value;
  const customerToken = cookieStore.get('grabbit_customer_token')?.value;
  // A browser can hold both cookies (a cafe staff member who also orders as a customer). Staff win by default
  // because the manage pages share these paths, but the order flow is the customer's: it says so with this header,
  // and then only the customer's token is sent, so the server sees the customer ordering as themselves.
  const asCustomer = req.headers.get('x-grabbit-actor') === 'customer';
  const token = asCustomer ? customerToken : (staffToken || customerToken);

  const url = `${process.env.NEXT_PUBLIC_API_URL}/api/${path}${req.nextUrl.search}`;
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;

  // Forward the browser's real Origin so the API's per-domain Cashfree account
  // routing (MerchantAccounts.forOrigin) sees which domain the customer is
  // actually on. This server-to-server fetch otherwise carries none, which
  // silently defaults every order to the primary account.
  const origin = req.headers.get('origin');
  if (origin) headers['Origin'] = origin;

  // This call is server-to-server, so the API sees THIS box as the client for every
  // customer of the site and rate-limits them as one. Pass on the client our own nginx
  // observed; the API only honours it from its own web tier. x-real-ip first because
  // nginx overwrites it, unlike x-forwarded-for, whose first hop is caller-supplied text.
  const clientIp = req.headers.get('x-real-ip')?.trim()
    || req.headers.get('x-forwarded-for')?.split(',')[0]?.trim();
  if (clientIp) headers['X-Grabit-Client-Ip'] = clientIp;

  const body = ['POST', 'PATCH'].includes(method) ? await req.text() : undefined;

  // Every client-component call in this app arrives here, so this one fetch is the
  // outbound call for ~98 of them. It had no timeout: an API that accepted the connection
  // and then stopped answering held this route open, and the browser's own fetch waited on
  // it with nothing to cancel it. Bounding it here bounds all of them at once.
  //
  // 30s rather than the API's own 15s: that 15s is what the API allows ITS dependencies
  // (Cashfree and the SMS provider), so a legitimate order-create can spend that long
  // downstream and still owe us a response afterwards. This is the outer bound, not a
  // duplicate of the inner one.
  let res: Response;
  try {
    res = await fetch(url, { method, headers, body, signal: AbortSignal.timeout(30_000) });
  } catch (e) {
    // Nothing came back at all: timed out, refused, DNS. Previously this threw out of the
    // route handler and Next answered with its own 500 page, so a client component doing
    // `r.ok ? r.json() : null` got an HTML body where it expected JSON.
    const timedOut = e instanceof DOMException && e.name === 'TimeoutError';
    return NextResponse.json(
      { error: timedOut ? 'Upstream timed out' : 'Upstream unavailable' },
      { status: timedOut ? 504 : 502 },
    );
  }
  // Null-body statuses (204/205/304): the Response constructor throws if a body
  // is passed alongside one of these, so forward status with no body untouched.
  if (res.status === 204 || res.status === 205 || res.status === 304) {
    return new NextResponse(null, { status: res.status });
  }
  const contentType = res.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await res.json()
    : await res.text();

  return NextResponse.json(data, { status: res.status });
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  return proxyRequest(req, path, 'GET');
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  return proxyRequest(req, path, 'POST');
}

export async function PATCH(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  return proxyRequest(req, path, 'PATCH');
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path } = await params;
  return proxyRequest(req, path, 'DELETE');
}
