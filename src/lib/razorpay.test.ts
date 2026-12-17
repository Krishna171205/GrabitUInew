import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { launchRazorpayCheckout } from '@/lib/razorpay';

const session = { razorpay_order_id: 'order_1', key_id: 'rzp_test_x', amount_paise: 5000 };
const assign = vi.fn();
const close = vi.fn();
let status = 'pending';
let dismiss: () => void;

beforeEach(() => {
  vi.useFakeTimers();
  status = 'pending';
  vi.stubGlobal('window', {
    location: { host: 'letsgrabbit.com', origin: 'https://letsgrabbit.com', assign },
    // Stands in for Checkout stuck on "Processing": it never calls the handler.
    Razorpay: class {
      constructor(opts: { modal: { ondismiss: () => void } }) { dismiss = opts.modal.ondismiss; }
      on() {}
      open() {}
      close = close;
    },
  });
  vi.stubGlobal('document', { visibilityState: 'visible', addEventListener: vi.fn(), removeEventListener: vi.fn() });
  vi.stubGlobal('fetch', vi.fn(async (url: string) =>
    new Response(JSON.stringify(url.includes('verify-payment') ? { payment_status: status } : {}))));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const open = () => launchRazorpayCheckout(session, '/c/order/GB-1?t=tok', 7);

describe('launchRazorpayCheckout with no callback from Checkout', () => {
  it('leaves for the order page once the server says paid', async () => {
    const result = open();
    await vi.advanceTimersByTimeAsync(5000);
    expect(assign).not.toHaveBeenCalled();
    status = 'paid';
    await vi.advanceTimersByTimeAsync(5000);
    expect(await result).toBeNull();
    expect(assign).toHaveBeenCalledWith('https://letsgrabbit.com/c/order/GB-1?t=tok');
    expect(close).toHaveBeenCalled();
    expect(fetch).toHaveBeenCalledWith('/api/proxy/grabit/orders/7/verify-payment?t=tok', { method: 'POST' });
  });

  it('does not report a paid order as unpaid when the sheet is closed', async () => {
    const result = open();
    await vi.advanceTimersByTimeAsync(0);
    status = 'refunded';
    dismiss();
    expect(await result).toBeNull();
    expect(assign).toHaveBeenCalledOnce();
  });

  it('still reports an unpaid order as not completed', async () => {
    const result = open();
    await vi.advanceTimersByTimeAsync(0);
    dismiss();
    expect(await result).toMatch(/not completed/);
    expect(assign).not.toHaveBeenCalled();
  });
});
