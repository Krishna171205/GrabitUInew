import { NextResponse, type NextRequest } from 'next/server';
import { brandSlugForHost, isBrandPathAllowed } from '@/lib/cafeSkin';

interface StaffPayload {
  exp?: number;
  cafeId?: number;
  staffId?: number;
  role?: 'owner' | 'manager' | 'staff';
}

// Parse JWT payload without verifying signature.
// Full signature verification happens in Express on every API call.
// Edge use: catch expired tokens early + extract cafeId/staffId/role for layout injection.
function parseStaffToken(token: string): StaffPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const padded = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(padded)) as StaffPayload;
  } catch {
    return null;
  }
}

function isTokenExpired(token: string): boolean {
  const payload = parseStaffToken(token);
  if (!payload) return true;
  if (!payload.exp) return false;
  return payload.exp < Math.floor(Date.now() / 1000);
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // grabit365.com is retired in favor of letsgrabbit.com. This is a permanent
  // redirect rather than the rewrite it used to be.
  //
  // The rewrite worked for people: because it rewrote rather than redirected,
  // the browser URL still held the original path, and /moved's script carried
  // that path over to the new domain. What it could not do is tell a crawler
  // anything. A 200 with a client-side hop passes no ranking signal, and
  // Search Console's change-of-address check fails on it outright:
  // "301-redirect from homepage" is a required test and a JS redirect does not
  // satisfy it. That migration stays blocked until this ships.
  //
  // Cost to a human is the 4s interstitial, which the 301 removes.
  // /moved still exists for anything linking to it directly.
  const host = req.headers.get('host') || '';
  const isStaticAsset = /\.[^/]+$/.test(pathname);
  if (/^(www\.)?grabit365\.com$/i.test(host) && pathname !== '/moved' && !isStaticAsset) {
    return NextResponse.redirect(`https://letsgrabbit.com${pathname}${req.nextUrl.search}`, 301);
  }

  // A cafe's own address (BRAND_HOSTS, e.g. order.nakedbowl.grabit365.com): its home is the
  // cafe page. A redirect rather than a rewrite on purpose: next.config gives "/" a
  // year-long public cache header meant for the landing page, which must not attach to a
  // rewritten, per-visitor cafe page. The skin itself is applied by the customer layout,
  // which reads the same host.
  const brand = brandSlugForHost(req.headers.get('x-forwarded-host') ?? host);
  // The cafe's address serves that cafe only: the root and anything that belongs to the main
  // site (the Grabbit home, other cafes, marketplace tabs) go back to the cafe page.
  if (brand && (pathname === '/' || !isBrandPathAllowed(pathname, brand))) {
    // nextUrl keeps the host the visitor used, so the redirect stays on the cafe's address.
    const url = req.nextUrl.clone();
    url.pathname = `/${brand}`;
    if (pathname !== '/') url.search = '';
    const res = NextResponse.redirect(url, 307);
    res.headers.set('Cache-Control', 'no-store');
    return res;
  }

  // Wallet/referral has no deployed backend yet, orphan the routes so a direct
  // URL visit lands on the cafe home instead of a dead recharge flow.
  if (/^\/[^/]+\/wallet/.test(pathname)) {
    const slug = pathname.split('/')[1];
    return NextResponse.redirect(new URL(`/${slug}`, req.url));
  }

  const isManage =
    /^\/[^/]+\/manage/.test(pathname) &&
    !pathname.includes('/manage/login');

  if (isManage) {
    const token = req.cookies.get('grabbit_staff_token')?.value;
    if (!token || isTokenExpired(token)) {
      const slug = pathname.split('/')[1];
      return NextResponse.redirect(new URL(`/${slug}/manage/login`, req.url));
    }
    const payload = parseStaffToken(token);
    const requestHeaders = new Headers(req.headers);
    if (payload?.cafeId) requestHeaders.set('x-cafe-id', String(payload.cafeId));
    if (payload?.staffId) requestHeaders.set('x-staff-id', String(payload.staffId));
    if (payload?.role) requestHeaders.set('x-staff-role', payload.role);

    // NOTE: role check here is UI-only, derived from unverified JWT body.
    // API endpoints enforce role via verified JWT in Express requireStaff middleware.
    // A crafted cookie can reach the finance UI shell but cannot fetch real data (API returns 403).
    const isFinance = /^\/[^/]+\/manage\/finance/.test(pathname);
    if (isFinance && payload?.role === 'staff') {
      const slug = pathname.split('/')[1];
      return NextResponse.redirect(new URL(`/${slug}/manage`, req.url));
    }

    return NextResponse.next({ request: { headers: requestHeaders } });
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!api|_next/static|_next/image|favicon.ico).*)']
};
