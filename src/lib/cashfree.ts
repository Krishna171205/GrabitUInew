import * as Sentry from '@sentry/nextjs';
import { launchRazorpayCheckout, type RazorpaySession } from '@/lib/razorpay';

/**
 * sessionStorage key for the order the customer last tried to pay for. Read by the
 * cart page to offer a resume; cleared by the order page once payment lands.
 */
export const PENDING_ORDER_KEY = 'grabbit_pending_order';

/**
 * Cashfree session for one order. Matches CreateOrderResponse.CashfreeData on the
 * backend, which both POST /orders and POST /orders/{id}/payment-session return.
 */
export type CashfreeSession = {
  env: string;
  payment_session_id: string;
  cashfree_order_id: string;
};

/**
 * What the backend returns for a placed order: exactly one gateway session is set.
 * Which gateway collects is a server-side switch, so the client follows whichever
 * session arrives rather than deciding itself.
 */
export type PaymentSessions = {
  cashfree?: CashfreeSession | null;
  razorpay?: RazorpaySession | null;
};

/** Hands off to whichever gateway the backend created a session for. */
export async function launchPayment(
  sessions: PaymentSessions,
  returnPath: string,
  orderId: number,
): Promise<string | null> {
  if (sessions.razorpay) return launchRazorpayCheckout(sessions.razorpay, returnPath, orderId);
  if (sessions.cashfree) return launchCashfreeCheckout(sessions.cashfree, returnPath, orderId);
  return 'Online payment is temporarily unavailable. Please try again in a moment.';
}

/**
 * Maps the POST /orders/{id}/payment-session body to sessions. A Cashfree body is the
 * old CashfreeSession shape unchanged (plus gateway); a Razorpay body carries razorpay_*.
 */
export function sessionsFromRetry(data: Record<string, unknown>): PaymentSessions {
  if (data.gateway === 'razorpay') {
    return {
      razorpay: {
        razorpay_order_id: String(data.razorpay_order_id),
        key_id: String(data.key_id),
        amount_paise: Number(data.amount_paise),
      },
    };
  }
  return { cashfree: data as unknown as CashfreeSession };
}

/** Loaded once per document; the SDK is a singleton on window. */
function loadSdk(): Promise<void> {
  return new Promise<void>((resolve, reject) => {
    if (document.getElementById('cashfree-sdk')) { resolve(); return; }
    const script = document.createElement('script');
    script.id = 'cashfree-sdk';
    script.src = 'https://sdk.cashfree.com/js/v3/cashfree.js';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Cashfree SDK'));
    document.head.appendChild(script);
  });
}

/**
 * Hands off to Cashfree's hosted checkout for an order that already exists.
 *
 * Returns an error string when the browser never left this page (SDK or network
 * failure before navigation), null when the handoff succeeded. Payment success or
 * failure is never decided here: that is the backend's job, off the webhook and
 * the verify-payment call the order page makes on return.
 *
 * redirectTarget is '_self', not '_modal'. The UPI app-intent (GPay, PhonePe,
 * Paytm) has to launch from a top-level page; from inside an iframe it does not
 * open the payment app at all.
 */
export async function launchCashfreeCheckout(
  session: CashfreeSession,
  returnPath: string,
  orderId: number,
): Promise<string | null> {
  try {
    await loadSdk();
  } catch {
    return 'Could not reach the payment provider. Please check your connection and try again.';
  }

  // @ts-ignore - injected on window by the SDK script above
  const result = await Cashfree({ mode: session.env === 'production' ? 'production' : 'sandbox' })
    .checkout({
      paymentSessionId: session.payment_session_id,
      returnUrl: `${window.location.origin}${returnPath}`,
      redirectTarget: '_self',
    });

  if (result?.error) {
    Sentry.captureMessage('cashfree_checkout_error', {
      level: 'warning',
      tags: {
        feature: 'checkout',
        order_id: String(orderId),
        cashfree_order_id: session.cashfree_order_id,
      },
      extra: { error: result.error },
    });
    return 'Payment was not completed. Please try again.';
  }
  return null;
}

/**
 * Mints a fresh Cashfree session for an order that already exists and is still
 * unpaid, then hands off to checkout again.
 *
 * This is the retry path. Before it was wired up, retrying meant going back to the
 * cart and placing the whole order again, which left the original row to expire and
 * be marked failed by reconciliation. 51 of the 172 failed orders in production to
 * 2026-08-18 were followed by an identical-total paid order a median of under a
 * minute later: the same customer, the same cart, counted twice.
 *
 * Authorized by the per-order access token, so a guest with no login can retry
 * their own order and nobody else's.
 */
export async function resumePayment(
  orderId: number,
  token: string,
  returnPath: string,
): Promise<string | null> {
  let res: Response;
  try {
    res = await fetch(
      `/api/proxy/grabit/orders/${orderId}/payment-session?t=${encodeURIComponent(token)}`,
      { method: 'POST' },
    );
  } catch {
    return 'Could not reach the server. Please try again.';
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    // 400 "already paid" is a race, not an error the customer caused: the webhook
    // landed while they were deciding to retry. The caller reloads and shows the
    // paid order rather than a failure.
    return data?.error || 'Could not restart the payment. Please try again.';
  }
  return launchPayment(sessionsFromRetry(data), returnPath, orderId);
}
