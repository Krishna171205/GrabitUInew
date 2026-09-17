import { NextResponse, type NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import { apiFetch } from '@/lib/api';

// Server-side-only route, INTERNAL_SECRET is never exposed to the client.
// Mirrors /api/grabit-confirm (wallet recharge): sits between the frontend and the
// backend's secret-guarded /credit/settle/confirm, injecting x-internal-secret that
// the proxy cannot safely forward. Requires a signed-in customer for the same
// confused-deputy reason, and the backend independently verifies PAID with Cashfree
// before telling Omega to close anything.
export async function POST(req: NextRequest) {
  const cookieStore = await cookies();
  if (!cookieStore.get('grabbit_customer_token')?.value) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json().catch(() => null);
  if (!body?.settlementId || !body?.cashfreeOrderId) {
    return NextResponse.json(
      { error: 'settlementId and cashfreeOrderId required' },
      { status: 400 },
    );
  }

  const secret = process.env.INTERNAL_SECRET;
  if (!secret) {
    console.error('[dues-confirm] INTERNAL_SECRET env var is not set');
    return NextResponse.json({ error: 'Server misconfiguration' }, { status: 500 });
  }

  let res: Response;
  try {
    res = await apiFetch('/api/grabit/credit/settle/confirm', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-internal-secret': secret,
      },
      body: JSON.stringify({
        settlementId: body.settlementId,
        cashfreeOrderId: body.cashfreeOrderId,
      }),
      timeoutMs: 20_000,
    });
  } catch {
    return NextResponse.json({ error: 'Could not reach the server' }, { status: 504 });
  }

  const data = await res.json().catch(() => null);
  return NextResponse.json(data, { status: res.status });
}
