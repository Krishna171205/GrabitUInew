/** Shared "does this belong in the customer's order history / stats?" rule, used by the Orders tab and the profile stats. */
export interface OrderLike {
  status: string;
  payment_method: string;
  payment_status: string;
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
