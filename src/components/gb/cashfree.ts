/**
 * Loading and launching Cashfree's hosted checkout. Shared by the cart (first
 * attempt) and the order screen (retrying an order that already exists), so both
 * get the same SDK handling rather than two copies that drift.
 */

export interface CashfreeSession {
  env: string;
  payment_session_id: string;
}

async function loadSdk(): Promise<void> {
  if (document.getElementById('cashfree-sdk')) return;
  await new Promise<void>((resolve, reject) => {
    const script = document.createElement('script');
    script.id = 'cashfree-sdk';
    script.src = 'https://sdk.cashfree.com/js/v3/cashfree.js';
    script.onload = () => resolve();
    script.onerror = () => reject(new Error('Failed to load Cashfree SDK'));
    document.head.appendChild(script);
  });
}

/**
 * @param returnPath app-relative path Cashfree sends the customer back to, for every
 *                   outcome - paid, failed, or backed out. Carry the order's access
 *                   token on it so a customer arriving without a session (a WhatsApp
 *                   link opens in its own in-app browser, with its own cookie jar)
 *                   can still see their own order.
 * @returns the SDK result; `result.error` is a pre-navigation failure, meaning the
 *          browser never left this page. Actual payment outcome is decided server-side.
 */
export async function launchCashfreeCheckout(
  session: CashfreeSession,
  returnPath: string,
): Promise<{ error?: unknown } | undefined> {
  await loadSdk();
  // redirectTarget '_self' (not '_modal') - the UPI app-intent (PayTM/PhonePe) has to
  // launch from a top-level page. A full-page redirect to Cashfree's hosted checkout
  // doesn't have the iframe app-intent problem.
  // @ts-ignore - global injected by the SDK script above
  return Cashfree({ mode: session.env === 'production' ? 'production' : 'sandbox' })
    .checkout({
      paymentSessionId: session.payment_session_id,
      returnUrl: `${window.location.origin}${returnPath}`,
      redirectTarget: '_self',
    });
}
