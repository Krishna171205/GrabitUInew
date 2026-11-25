'use client';
import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useCafePath } from '@/lib/skinContext';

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

/** The table this tab was tapped in at. Unlike the ordering table above (dropped once an order is
 *  placed), this lasts for the visit, so every screen can lead back to that table's page instead of
 *  the Grabbit-wide home. Cleared only by choosing pickup, or by a link that no longer resolves. */
const VISIT = 'grabbit_table_visit';

export function setTableVisit(v: { slug: string; table: string; code: string } | null): void {
  try {
    if (v) sessionStorage.setItem(VISIT, JSON.stringify(v));
    else sessionStorage.removeItem(VISIT);
  } catch { /* private mode: the guest just gets the normal back buttons */ }
}

export function tableVisit(slug: string): { table: string; code: string } | null {
  try {
    const v = JSON.parse(sessionStorage.getItem(VISIT) ?? 'null');
    return v && v.slug === slug && v.table && v.code ? { table: v.table, code: v.code } : null;
  } catch { return null; }
}

/** Show the table's page (stamp card, Google review, games...) again on the next load of it. */
export function reopenTableHub(slug: string, table: string): void {
  try { sessionStorage.removeItem(startedKey(slug, table)); } catch { /* ignore */ }
}

/** For a guest tapped in at a table: `active`, and `go()` back to that table's page. Everywhere
 *  else `active` is false and callers keep their usual exit. Read after mount (sessionStorage). */
export function useTableHome(slug: string) {
  const router = useRouter();
  const cafePath = useCafePath(slug);
  const [visit, setVisit] = useState<{ table: string; code: string } | null>(null);
  useEffect(() => { setVisit(tableVisit(slug)); }, [slug]);
  const go = useCallback(() => {
    if (!visit) return;
    reopenTableHub(slug, visit.table);
    router.replace(cafePath(`?t=${encodeURIComponent(visit.code)}`));
  }, [visit, slug, router, cafePath]);
  return { active: !!visit, go };
}

/** Where "back to the menu" goes: the table's own link (`?t=`) for a guest tapped in at a table, so the menu
 *  renders as the table page straight away instead of loading the plain cafe menu and then bouncing to it. */
export function useMenuPath(slug: string): () => string {
  const cafePath = useCafePath(slug);
  const [code, setCode] = useState<string | null>(null);
  useEffect(() => { setCode(tableVisit(slug)?.code ?? null); }, [slug]);
  return useCallback(() => (code ? cafePath(`?t=${encodeURIComponent(code)}`) : cafePath()), [code, cafePath]);
}
