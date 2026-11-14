'use client';
/**
 * Pay at table. A seated guest on a pay-at-counter dine-in order ticks the dishes they ate,
 * adds a tip and pays from their phone. Friends at the table open the same link (Share) and
 * pay theirs; dishes someone already paid, or is paying right now, are locked.
 *
 * ?t= is the order's access token (the only gate), ?o= the numeric order id, and ?bp= the
 * bill payment we are back from Cashfree for: confirmed server-to-server, never trusted as-is.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import { MS } from '@/components/gb/kit';
import { inr } from '@/components/gb/format';
import { launchCashfreeCheckout } from '@/lib/cashfree';

type Line = { id: number; name: string; variation?: string | null; quantity: number; line_paise: number; state: 'open' | 'paying' | 'paid' };
type Bill = { order_id: number; payment_status: string; total_paise: number; paid_paise: number; remaining_paise: number; items: Line[] };

const TIPS = [0, 5, 10, 15];

function params() {
  const q = new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search);
  return { t: q.get('t') ?? '', o: q.get('o') ?? '', bp: q.get('bp') };
}

async function errorOf(r: Response, fallback: string) {
  const d = await r.json().catch(() => null);
  return (d?.message || d?.error || fallback) as string;
}

export default function BillPage() {
  const router = useRouter();
  const [bill, setBill] = useState<Bill | null>(null);
  const [picked, setPicked] = useState<Set<number>>(new Set());
  const [tipPct, setTipPct] = useState(0);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const applyBill = useCallback((b: Bill) => {
    setBill(b);
    // Everything still open is ticked by default: paying for the whole table is one tap.
    setPicked(new Set(b.items.filter(i => i.state === 'open').map(i => i.id)));
  }, []);

  useEffect(() => {
    const { t, o, bp } = params();
    if (!t || !o) { setNote('This link is missing its order. Open it from your order page.'); return; }
    const base = `/api/proxy/grabit/orders/${encodeURIComponent(o)}/bill`;
    const qs = `?t=${encodeURIComponent(t)}`;
    (async () => {
      if (bp) {
        setBusy(true);
        setNote('Confirming your payment…');
        const r = await fetch(`${base}/payments/${encodeURIComponent(bp)}/confirm${qs}`, { method: 'POST' });
        setBusy(false);
        // Drop ?bp so a refresh does not re-confirm.
        window.history.replaceState(null, '', `${window.location.pathname}?t=${encodeURIComponent(t)}&o=${encodeURIComponent(o)}`);
        if (r.ok) {
          applyBill(await r.json());
          setNote('Paid. Thank you!');
          return;
        }
        setNote(await errorOf(r, 'We could not confirm that payment yet. If money left your account it will show here shortly.'));
      }
      const r = await fetch(base + qs);
      if (r.ok) applyBill(await r.json());
      else setNote(await errorOf(r, 'Could not load the bill.'));
    })();
  }, [applyBill]);

  const pickedPaise = useMemo(
    () => (bill?.items ?? []).filter(i => picked.has(i.id)).reduce((s, i) => s + i.line_paise, 0),
    [bill, picked],
  );
  const openItems = (bill?.items ?? []).filter(i => i.state === 'open');
  const allOpenPicked = openItems.length > 0 && openItems.every(i => picked.has(i.id));
  // Mirrors the server: dish value share of the total, the last payer takes the remainder.
  const itemsSubtotal = (bill?.items ?? []).reduce((s, i) => s + i.line_paise, 0);
  const sharePaise = !bill ? 0 : allOpenPicked
    ? bill.remaining_paise
    : itemsSubtotal > 0 ? Math.round(bill.total_paise * pickedPaise / itemsSubtotal) : 0;
  const tipPaise = Math.round(sharePaise * tipPct / 100);
  const settled = bill?.payment_status === 'paid' || (bill != null && bill.remaining_paise <= 0);

  function toggle(id: number) {
    setPicked(p => {
      const n = new Set(p);
      if (n.has(id)) n.delete(id); else n.add(id);
      return n;
    });
  }

  async function pay() {
    const { t, o } = params();
    if (!picked.size || busy) return;
    setBusy(true);
    setNote(null);
    try {
      const r = await fetch(`/api/proxy/grabit/orders/${encodeURIComponent(o)}/bill/payments?t=${encodeURIComponent(t)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ item_ids: [...picked], tip_paise: tipPaise }),
      });
      if (!r.ok) { setNote(await errorOf(r, 'Could not start the payment.')); return; }
      const d = await r.json();
      const back = `${window.location.pathname}?t=${encodeURIComponent(t)}&o=${encodeURIComponent(o)}&bp=${d.bill_payment_id}`;
      const err = await launchCashfreeCheckout(
        { env: d.env, payment_session_id: d.payment_session_id, cashfree_order_id: d.cashfree_order_id },
        back, Number(o));
      if (err) setNote(err);
    } catch {
      setNote('No connection. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function share() {
    const url = window.location.href.split('&bp=')[0];
    try {
      if (navigator.share) await navigator.share({ title: 'Our table bill', text: 'Pay your part of the bill', url });
      else { await navigator.clipboard.writeText(url); setCopied(true); setTimeout(() => setCopied(false), 2000); }
    } catch { /* share sheet dismissed */ }
  }

  return (
    <div className="gb-shell" style={{ background: 'var(--gb-surface)', minHeight: '100dvh', display: 'flex', flexDirection: 'column' }}>
      <div style={{ background: '#fff', borderRadius: '0 0 24px 24px', padding: 'calc(14px + env(safe-area-inset-top)) 18px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
        <button onClick={() => router.back()} aria-label="Back" style={{ width: 40, height: 40, borderRadius: '50%', border: '1px solid var(--gb-line)', background: '#fff', display: 'grid', placeItems: 'center', cursor: 'pointer' }}>
          <MS name="arrow_back" size={22} color="var(--gb-ink)" />
        </button>
        <div style={{ flex: 1, fontSize: 18, fontWeight: 700, color: 'var(--gb-text-strong)' }}>Bill</div>
        {bill && !settled && (
          <button onClick={share} style={{ minHeight: 40, padding: '0 14px', borderRadius: 50, border: '1.5px solid var(--gb-primary)', background: 'transparent', color: 'var(--gb-primary)', fontWeight: 800, fontSize: 13, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6 }}>
            <MS name="share" size={18} color="var(--gb-primary)" />{copied ? 'Link copied' : 'Split with table'}
          </button>
        )}
      </div>

      <div style={{ padding: '16px', flex: 1 }}>
        {!bill && <p style={{ color: 'var(--gb-muted)', fontWeight: 600 }}>{note ?? 'Loading the bill…'}</p>}

        {bill && (
          <>
            <p style={{ margin: '0 0 10px', fontSize: 13.5, color: 'var(--gb-muted)', fontWeight: 600 }}>
              {settled ? 'This bill is fully paid.' : 'Tick the dishes you are paying for.'}
            </p>
            <div style={{ background: '#fff', borderRadius: 18, padding: 6 }}>
              {bill.items.map(i => {
                const locked = i.state !== 'open';
                const on = picked.has(i.id);
                return (
                  <label key={i.id} style={{ display: 'flex', alignItems: 'center', gap: 12, minHeight: 52, padding: '8px 10px', borderRadius: 12, cursor: locked ? 'default' : 'pointer', opacity: locked ? 0.55 : 1 }}>
                    <input type="checkbox" checked={locked ? false : on} disabled={locked || busy} onChange={() => toggle(i.id)} style={{ width: 20, height: 20, accentColor: 'var(--gb-primary)' }} />
                    <span style={{ flex: 1, minWidth: 0 }}>
                      <span style={{ display: 'block', fontWeight: 700, fontSize: 14.5 }}>{i.quantity} × {i.name}</span>
                      {(i.variation || locked) && (
                        <span style={{ display: 'block', fontSize: 12.5, color: 'var(--gb-muted)', fontWeight: 600 }}>
                          {[i.variation, i.state === 'paid' ? 'Paid' : i.state === 'paying' ? 'Someone is paying' : null].filter(Boolean).join(' · ')}
                        </span>
                      )}
                    </span>
                    <span style={{ fontWeight: 700, fontVariantNumeric: 'tabular-nums' }}>{inr(i.line_paise / 100)}</span>
                  </label>
                );
              })}
            </div>

            {!settled && (
              <>
                <div style={{ margin: '18px 0 8px', fontSize: 11, fontWeight: 800, color: 'var(--gb-muted)', textTransform: 'uppercase', letterSpacing: '.06em' }}>Tip for the staff</div>
                <div role="radiogroup" aria-label="Tip" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }}>
                  {TIPS.map(p => (
                    <button key={p} role="radio" aria-checked={tipPct === p} onClick={() => setTipPct(p)} disabled={busy}
                      style={{ minHeight: 44, borderRadius: 12, border: `1.5px solid ${tipPct === p ? 'var(--gb-primary)' : 'var(--gb-line, #E2E8F0)'}`, background: tipPct === p ? 'var(--gb-primary-soft)' : '#fff', color: tipPct === p ? 'var(--gb-primary)' : 'var(--gb-ink)', fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit' }}>
                      {p === 0 ? 'No tip' : `${p}%`}
                    </button>
                  ))}
                </div>

                <div style={{ marginTop: 18, background: '#fff', borderRadius: 18, padding: 14, display: 'grid', gap: 6, fontSize: 14, fontWeight: 600 }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Your share</span><span>{inr(sharePaise / 100)}</span></div>
                  {tipPaise > 0 && <div style={{ display: 'flex', justifyContent: 'space-between' }}><span>Tip</span><span>{inr(tipPaise / 100)}</span></div>}
                  <div style={{ display: 'flex', justifyContent: 'space-between', color: 'var(--gb-muted)', fontSize: 12.5 }}><span>Still to pay at this table</span><span>{inr(bill.remaining_paise / 100)}</span></div>
                </div>
              </>
            )}
            {note && <p aria-live="polite" style={{ margin: '14px 2px 0', fontSize: 13.5, fontWeight: 700, color: 'var(--gb-muted)' }}>{note}</p>}
          </>
        )}
      </div>

      {bill && !settled && (
        <div style={{ position: 'sticky', bottom: 0, padding: '12px 16px calc(12px + env(safe-area-inset-bottom))', background: 'var(--gb-surface)' }}>
          <button onClick={pay} disabled={!picked.size || busy || sharePaise < 100}
            style={{ width: '100%', minHeight: 52, borderRadius: 50, border: 'none', background: 'var(--gb-primary)', color: 'var(--gb-on-primary)', fontSize: 16, fontWeight: 800, cursor: 'pointer', opacity: !picked.size || busy || sharePaise < 100 ? 0.5 : 1, fontFamily: 'inherit' }}>
            {busy ? 'Please wait…' : `Pay ${inr((sharePaise + tipPaise) / 100)}`}
          </button>
        </div>
      )}
    </div>
  );
}
