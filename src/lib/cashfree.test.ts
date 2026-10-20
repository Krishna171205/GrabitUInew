import { describe, expect, it } from 'vitest';
import { launchPayment, sessionsFromRetry } from '@/lib/cashfree';

describe('sessionsFromRetry', () => {
  it('maps a Razorpay retry body to a razorpay session', () => {
    const s = sessionsFromRetry({
      gateway: 'razorpay', razorpay_order_id: 'order_1', key_id: 'rzp_live_x', amount_paise: 24950,
    });
    expect(s.razorpay).toEqual({ razorpay_order_id: 'order_1', key_id: 'rzp_live_x', amount_paise: 24950 });
    expect(s.cashfree).toBeUndefined();
  });

  it('keeps the old Cashfree body working, with or without gateway', () => {
    const body = { env: 'production', payment_session_id: 'sess', cashfree_order_id: 'grabit_1' };
    expect(sessionsFromRetry(body).cashfree).toEqual(body);
    expect(sessionsFromRetry({ ...body, gateway: 'cashfree' }).razorpay).toBeUndefined();
  });
});

describe('launchPayment', () => {
  it('reports payment unavailable when the server created no session', async () => {
    expect(await launchPayment({}, '/x', 1)).toMatch(/temporarily unavailable/);
  });
});
