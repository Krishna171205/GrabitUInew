/** Dine-in table bookkeeping. The order view the API returns does not carry the table number,
 *  so the cart remembers which table an order was placed for, keyed by the order's code or id. */
const key = (orderRef: string | number) => `grabbit_dinein_order_${orderRef}`;

export function rememberDineInTable(orderRef: string | number, table: string): void {
  try { localStorage.setItem(key(orderRef), table); } catch { /* private mode: the screen just omits the table */ }
}

export function tableForOrder(orderRef: string | number): string | null {
  try { return localStorage.getItem(key(orderRef)); } catch { return null; }
}

/** The landing screen is shown once per table scan, not on every menu visit in the session. */
const startedKey = (slug: string, table: string) => `grabbit_dinein_started_${slug}_${table}`;

export function dineInStarted(slug: string, table: string): boolean {
  try { return sessionStorage.getItem(startedKey(slug, table)) === '1'; } catch { return false; }
}

export function markDineInStarted(slug: string, table: string): void {
  try { sessionStorage.setItem(startedKey(slug, table), '1'); } catch { /* ignore */ }
}
