/** Shared "does this belong in the customer's order history / stats?" rule, used by the Orders tab and the profile stats. */
export interface OrderLike {
  status: string;
  payment_method: string;
  payment_status: string;
}

/**
 * An online checkout that never resulted in a paid, real order - still pending, or
 * resolved to failed - isn't a thing that happened to the customer. Most of these
 * are the customer opening checkout and never actually attempting payment (see
 * PaymentReconciliationService.recordWhyItFailed); the row only exists server-side
 * so Cashfree has something to attach a payment session to. It doesn't belong in
 * their order history.
 */
export function isRealOrder(o: OrderLike): boolean {
  return !(o.payment_method === 'online' && (o.payment_status === 'pending' || o.payment_status === 'failed'));
}
