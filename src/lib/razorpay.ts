import * as Sentry from '@sentry/nextjs';
import { brandSlugForHost, BRAND_LOGIN } from '@/lib/cafeSkin';
import { SITE_NAME } from '@/lib/seo';

/**
 * Razorpay session for one order. Matches CreateOrderResponse.RazorpayData on the
 * backend (POST /orders). key_id is the public key; the secret never leaves the server.
 */
export type RazorpaySession = {
  razorpay_order_id: string;
  key_id: string;
  amount_paise: number;
};

/** Checkout chrome: the cafe's own name, logo and green on its brand host; Grabit's name, icon and blue elsewhere. */
function checkoutBrand(): { name: string; color: string; image: string } {
  const slug = brandSlugForHost(window.location.host);
  const cafe = slug ? BRAND_LOGIN[slug] : null;
  return {
    name: cafe?.name ?? SITE_NAME,
    color: slug === 'the-naked-bowl' ? '#33603F' : '#0055D4',
    image: `${window.location.origin}${cafe?.logo ?? '/icons/icon-512.png'}`,
  };
}

/** Logged-in customer's name and phone so Checkout skips its contact step. Best effort: a miss just means Checkout asks. */
async function customerPrefill(): Promise<{ name?: string; contact?: string }> {
  try {
    const res = await fetch('/api/proxy/grabit/auth/me', { headers: { 'x-grabbit-actor': 'customer' } });
    if (!res.ok) return {};
    const me = await res.json();
    return { name: me.name || undefined, contact: me.phone || undefined };
  } catch {
    return {};
  }
}

/** Loaded once per document; Checkout is a constructor on window. */
function loadSdk(): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    // @ts-ignore - injected on window by the script below
    if (window.Razorpay) { resolve(); return; }
    const script = document.createElement('script');
    script.id = 'razorpay-sdk';
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Razorpay SDK'));
    document.head.appendChild(script);
  });
}

/**
 * Has our server seen this order leave "pending" (paid, refunded or failed)? Asks
 * verify-payment, which also covers a webhook that never arrived. False on any error.
 */
async function paymentSettled(orderId: number, returnPath: string): Promise<boolean> {
  try {
    const token = new URL(returnPath, window.location.origin).searchParams.get('t') ?? '';
    const res = await fetch(`/api/proxy/grabit/orders/${orderId}/verify-payment?t=${encodeURIComponent(token)}`, { method: 'POST' });
    if (!res.ok) return false;
    const { payment_status } = await res.json();
    return Boolean(payment_status) && payment_status !== 'pending';
  } catch {
    return false;
  }
}

/** 5s apart, so ten minutes of polling: past that only a return to the tab checks again. */
const MAX_STATUS_CHECKS = 120;

/**
 * Opens Razorpay Checkout for an order that already exists. Same contract as
 * launchCashfreeCheckout: an error string when the customer is still on this page
 * (SDK failed, or they closed the modal), null when we are navigating to returnPath.
 *
 * Success here only means Checkout reported a payment, not that we have been paid.
 * The order page this navigates to verifies server-side (webhook, then a Get-Order
 * poll), so nothing from the browser is trusted, including the signature Checkout
 * hands the handler.
 *
 * Checkout's callback cannot be relied on: it can sit on "Processing your payment"
 * after the money has moved (seen on iPhone after the UPI app). So the server is
 * asked too, while the sheet is open and when it is closed.
 */
export async function launchRazorpayCheckout(
  session: RazorpaySession,
  returnPath: string,
  orderId: number,
): Promise<string | null> {
  try {
    await loadSdk();
  } catch {
    return 'Could not reach the payment provider. Please check your connection and try again.';
  }

  const brand = checkoutBrand();
  const prefill = await customerPrefill();
  return new Promise<string | null>((resolve) => {
    let finished = false;
    let checks = 0;
    const finish = (result: string | null) => {
      if (finished) return;
      finished = true;
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisible);
      if (result === null) window.location.assign(`${window.location.origin}${returnPath}`);
      resolve(result);
    };
    const check = async () => {
      if (finished || document.visibilityState !== 'visible') return;
      if (!(await paymentSettled(orderId, returnPath)) || finished) return;
      finish(null);
      rzp.close();
    };
    const onVisible = () => { check(); };
    const timer = setInterval(() => {
      if (++checks > MAX_STATUS_CHECKS) clearInterval(timer);
      else check();
    }, 5000);
    document.addEventListener('visibilitychange', onVisible);
    // @ts-ignore - injected on window by the SDK script above
    const rzp = new window.Razorpay({
      key: session.key_id,
      order_id: session.razorpay_order_id,
      name: brand.name,
      image: brand.image,
      description: `Order #${orderId}`,
      theme: { color: brand.color },
      prefill,
      // No saved-customer shortcut: it collapses Checkout to one preferred UPI app
      // (Google Pay) behind "More Options". Show every method, in our order.
      remember_customer: false,
      config: {
        display: {
          blocks: {
            upi: { name: 'UPI', instruments: [{ method: 'upi' }] },
            card: { name: 'Cards', instruments: [{ method: 'card' }] },
            netbanking: { name: 'Netbanking', instruments: [{ method: 'netbanking' }] },
            wallet: { name: 'Wallets', instruments: [{ method: 'wallet' }] },
            paylater: { name: 'Pay Later', instruments: [{ method: 'paylater' }] },
          },
          sequence: ['block.upi', 'block.card', 'block.netbanking', 'block.wallet', 'block.paylater'],
          preferences: { show_default_blocks: false },
        },
      },
      handler: () => finish(null),
      modal: {
        // Checkout's default pushes its own history entries and, on exit, pops back through
        // them and past this page (to the Grabbit home, cart state and all). Handle the
        // arrow inside the modal only, so exiting just closes it and leaves the cart as is.
        handleback: false,
        // Closing a stuck sheet must not read as "not paid", or the customer pays twice.
        ondismiss: async () => {
          if (finished) return;
          finish((await paymentSettled(orderId, returnPath)) ? null : 'Payment was not completed. Please try again.');
        },
      },
    });
    rzp.on('payment.failed', (resp: { error?: unknown }) => {
      // Checkout lets the customer retry inside the modal, so this is a signal, not an end.
      Sentry.captureMessage('razorpay_payment_failed', {
        level: 'info',
        tags: {
          feature: 'checkout',
          order_id: String(orderId),
          razorpay_order_id: session.razorpay_order_id,
        },
        extra: { error: resp?.error },
      });
    });
    rzp.open();
  });
}
