'use client';

import { useEffect, useState } from 'react';
import { MS } from '@/components/gb/kit';

export type Kind = 'waiter' | 'water' | 'cutlery' | 'bill';

const ASKS: { kind: Kind; label: string; icon: string; done: string }[] = [
  { kind: 'waiter', label: 'Call waiter', icon: 'room_service', done: 'Waiter is on the way' },
  { kind: 'water', label: 'Water', icon: 'water_drop', done: 'Water is on the way' },
  { kind: 'cutlery', label: 'Cutlery', icon: 'restaurant', done: 'Cutlery is on the way' },
  { kind: 'bill', label: 'Bill', icon: 'receipt_long', done: 'Bill is on the way' },
];

/** Sends a staff call for the table and tracks which were sent (shared by this card and the table page sheet). */
export function useTableRequests(slug: string, tableCode: string) {
  const [sent, setSent] = useState<Partial<Record<Kind, true>>>({});
  const [busy, setBusy] = useState<Kind | null>(null);
  const [note, setNote] = useState<string | null>(null);

  async function ask(kind: Kind) {
    if (busy) return;
    setBusy(kind);
    setNote(null);
    try {
      const r = await fetch(`/api/proxy/grabit/cafes/${encodeURIComponent(slug)}/table-requests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ table_code: tableCode, kind }),
      });
      if (r.ok) {
        setSent(s => ({ ...s, [kind]: true }));
        setNote(ASKS.find(a => a.kind === kind)!.done);
      } else {
        const d = await r.json().catch(() => null);
        setNote(d?.message || d?.error || 'Could not reach staff. Please wave someone over.');
      }
    } catch {
      setNote('No connection. Please wave someone over.');
    } finally {
      setBusy(null);
    }
  }

  return { sent, busy, note, ask };
}

/**
 * Seated guests ask for the waiter, water or the bill from their phone. It lights the table up
 * on the cafe's floor plan; staff clear it there. Only rendered for a table visitor at a cafe
 * that seats guests (the server refuses the rest anyway).
 */
export function TableHelp({ slug, table, tableCode, offers }: {
  slug: string; table: string | number; tableCode: string;
  /** Which buttons the cafe offers, from its menu payload (null/absent = on, for a menu cached before the setting). Omit to look it up. */
  offers?: Partial<Record<Kind, boolean | null>> & { service?: boolean | null };
}) {
  const [looked, setLooked] = useState<Partial<Record<Kind, boolean | null>> & { service?: boolean | null } | null>(null);
  useEffect(() => {
    if (offers) return;
    fetch(`/api/proxy/grabit/menu/${encodeURIComponent(slug)}`).then(r => r.json()).then(d => setLooked({
      service: d?.cafe?.table_service_enabled, waiter: d?.cafe?.table_call_waiter, water: d?.cafe?.table_call_water, cutlery: d?.cafe?.table_call_cutlery, bill: d?.cafe?.table_call_bill,
    })).catch(() => setLooked({}));
  }, [slug, offers]);
  const known = offers ?? looked;
  const asks = known && known.service !== false ? ASKS.filter(a => known[a.kind] !== false) : [];
  const { sent, busy, note, ask } = useTableRequests(slug, tableCode);

  if (asks.length === 0) return null; // no waiter at this cafe, or still looking it up
  return (
    <section aria-label="Ask staff" style={{ margin: '12px 16px', padding: '12px 14px', background: '#fff', border: '1px solid var(--gb-line, #E2E8F0)', borderRadius: 'var(--gb-r-sm, 14px)', boxShadow: 'var(--gb-elev-1)' }}>
      <div style={{ fontSize: 11, fontWeight: 800, color: 'var(--gb-muted)', textTransform: 'uppercase', letterSpacing: '.06em' }}>Need something? Table {table}</div>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${asks.length}, 1fr)`, gap: 8, marginTop: 10 }}>
        {asks.map(a => {
          const on = !!sent[a.kind];
          return (
            <button
              key={a.kind}
              type="button"
              onClick={() => ask(a.kind)}
              disabled={busy !== null}
              aria-pressed={on}
              style={{ minHeight: 64, padding: '8px 4px', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, borderRadius: 'var(--gb-r-xs, 10px)', border: `1.5px solid ${on ? 'var(--gb-primary)' : 'var(--gb-line, #E2E8F0)'}`, background: on ? 'var(--gb-primary-soft)' : '#fff', color: on ? 'var(--gb-primary)' : 'var(--gb-ink)', fontSize: 13, fontWeight: 800, cursor: busy ? 'default' : 'pointer', opacity: busy && busy !== a.kind ? 0.6 : 1, fontFamily: 'inherit' }}
            >
              <MS name={on ? 'check_circle' : a.icon} size={22} color={on ? 'var(--gb-primary)' : 'var(--gb-ink)'} />
              {busy === a.kind ? 'Sending…' : a.label}
            </button>
          );
        })}
      </div>
      <p aria-live="polite" style={{ margin: note ? '10px 0 0' : 0, fontSize: 13, fontWeight: 600, color: 'var(--gb-muted)', minHeight: note ? undefined : 0 }}>{note}</p>
    </section>
  );
}
