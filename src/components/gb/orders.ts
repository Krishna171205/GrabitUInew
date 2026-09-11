/** Shared "does this belong in the customer's order history / stats?" rule, used by the Orders tab and the profile stats. */
export interface OrderLike {
  status: string;
  payment_method: string;
  payment_status: string;
  created_at: string;
}

/**
 * An online checkout still 'pending' isn't a thing that happened yet - most of
 * these are the customer opening checkout and never attempting payment, and the
 * row only exists server-side so Cashfree has something to attach a session to.
 * Hidden until it resolves.
 *
 * 'failed' is different: it's a terminal state PaymentReconciliationService sets
 * only once Cashfree's order itself expired/terminated (or the 24h hard cutoff),
 * meaning a real payment session existed and concluded unpaid - not abandonment
 * noise. That's a real event to the customer (sometimes with money genuinely
 * debited and auto-refunded on Cashfree's side), so it belongs in history instead
 * of vanishing with no record it ever happened.
 */
export function isRealOrder(o: OrderLike): boolean {
  return !(o.payment_method === 'online' && o.payment_status === 'pending');
}

/**
 * How long an unpaid online order stays worth showing the customer. Cashfree holds
 * its order retriable for ~30 minutes and our reconciliation sweeps every 5, so
 * after 45 the order has resolved either way and shows up on its own merits.
 */
const UNPAID_VISIBLE_MINUTES = 45;

/**
 * A checkout the customer started and has not finished, recently enough that they
 * are probably still standing there wondering what happened.
 *
 * isRealOrder deliberately keeps these out of history and out of the profile's
 * order count: nothing was bought, so counting one would be wrong. But hiding them
 * from the Orders TAB as well left a customer whose payment had just been declined
 * with no way back to the order screen - which is the only place that tells them
 * what went wrong. The tab showed "No active orders right now" to someone who had
 * just been debited, and the only links to the order page live on these rows.
 *
 * So: not history, but not invisible either. Shown while it is still actionable,
 * which doubles as the one recovery route for a checkout that was abandoned
 * because the payment broke rather than because the customer changed their mind.
 */
export function isAwaitingPayment(o: OrderLike): boolean {
  if (o.payment_method !== 'online' || o.payment_status !== 'pending') return false;
  const age = Date.now() - new Date(o.created_at).getTime();
  return Number.isFinite(age) && age < UNPAID_VISIBLE_MINUTES * 60_000;
}
