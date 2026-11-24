/** Dine-in table bookkeeping. The order view the API returns does not carry the table number,
 *  so the cart remembers which table an order was placed for, keyed by the order's code or id. */
const key = (orderRef: string | number) => `grabbit_dinein_order_${orderRef}`;

export function rememberDineInTable(orderRef: string | number, table: string, code: string | null): void {
  try {
    localStorage.setItem(key(orderRef), table);
    if (code) localStorage.setItem(`${key(orderRef)}_code`, code);
  } catch { /* private mode: the screen just omits the table */ }
}

/** The tag code the order was placed with, so the order screen can still call staff to that table. */
export function tableCodeForOrder(orderRef: string | number): string | null {
  try { return localStorage.getItem(`${key(orderRef)}_code`); } catch { return null; }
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

/** The table this session is ordering for: its number (shown) and the tag's code (sent to the
 *  server, which resolves it; a number alone is refused). Cleared together. */
export function setDineInTable(table: string | null, code: string | null): void {
  try {
    if (table && code) {
      sessionStorage.setItem('grabbit_table', table);
      sessionStorage.setItem('grabbit_table_code', code);
    } else {
      sessionStorage.removeItem('grabbit_table');
      sessionStorage.removeItem('grabbit_table_code');
    }
  } catch { /* private mode: the guest just orders as pickup */ }
}

export function dineInTableCode(): string | null {
  try { return sessionStorage.getItem('grabbit_table_code'); } catch { return null; }
}
