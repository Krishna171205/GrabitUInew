import { NextResponse, type NextRequest } from 'next/server';
import { cookies } from 'next/headers';
import { apiFetch } from '@/lib/api';

// Server-side-only route, INTERNAL_SECRET is never exposed to the client.
// This route sits between the frontend and the Express /recharge/confirm endpoint,
// injecting the x-internal-secret header that the proxy cannot safely forward.
//
// In production, real Cashfree webhooks should also hit this endpoint (or a
// separate /api/cashfree-webhook route) so the secret is always injected server-side.
//
// Requires a signed-in customer: this route lends the caller the trusted internal
// secret, so leaving it open made it a confused deputy that anyone on the internet
// could point at any recharge id. The backend independently verifies the payment
// with Cashfree before crediting (WalletService.confirmRecharge) - this is the
// outer gate, not the only one.

export async function POST(req: NextRequest) {
  const cookieStore = await cookies();
  if (!cookieStore.get('grabbit_customer_token')?.value) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const body = await req.json().catch(() => null);

  if (!body?.rechargeId || !body?.cashfreeOrderId) {
    return NextResponse.json(
      { error: 'rechargeId and cashfreeOrderId required' },
      { status: 400 },
    );
  }

  const secret = process.env.INTERNAL_SECRET;
  if (!secret) {
    console.error('[grabbit-confirm] INTERNAL_SECRET env var is not set');
    return NextResponse.json({ error: 'Server misconfiguration' }, { status: 500 });
  }

  let res: Response;
  try {
    // 20s: this confirms a wallet recharge against Cashfree, so the API may be waiting on
    // Cashfree itself (which it bounds at 15s of its own).
    res = await apiFetch('/api/grabit/wallet/recharge/confirm', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-internal-secret': secret,
      },
      body: JSON.stringify({
        rechargeId: body.rechargeId,
        cashfreeOrderId: body.cashfreeOrderId,
      }),
      timeoutMs: 20_000,
    });
  } catch {
    // Money path: say plainly that the result is unknown rather than throwing an HTML
    // error page at the browser. The recharge may still have been credited, and the
    // wallet page reads the real balance on its next load.
    return NextResponse.json({ error: 'Could not reach the server' }, { status: 504 });
  }

  const data = await res.json().catch(() => ({ error: 'Invalid response from API' }));
  return NextResponse.json(data, { status: res.status });
}
