'use client';
import { useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { MS, TopBar } from '@/components/gb/kit';
import { inr } from '@/components/gb/format';
import type { RealCafe } from '@/components/gb/cards';
import { apiJsonOr } from '@/lib/api';
import { launchCashfreeCheckout } from '@/lib/cashfree';

interface CafeDue { cafeId: number; cafeSlug: string; cafeName: string; owedPaise: number; }
type Leg = { cafeId: number; cafeSlug: string; cafeName: string; amountPaise: number };

/** Survives the redirect to Cashfree's hosted checkout and back, one leg at a time. */
const QUEUE_KEY = 'grabbit_dues_multi';

/**
 * Pay down dues at every cafe this phone owes at, in one sitting.
 *
 * Each cafe is its own Cashfree sub-merchant (see CafeRouteResolver on the backend) -
 * collecting into one Unified Nexgrade-controlled account and paying cafes out
 * afterward would be payment-aggregation activity RBI reserves for licensed PAs, so
 * there is no single split charge here. What the customer enters once as one amount
 * becomes a queue of per-cafe Cashfree checkouts, largest due first, walked through
 * automatically via this page's own return URL until the amount runs out.
 */
export default function AllDuesPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [customerId, setCustomerId] = useState<number | null>(null);
  const [rows, setRows] = useState<CafeDue[]>([]);
  const [amountRs, setAmountRs] = useState('');
  const [phase, setPhase] = useState<'loading' | 'ready' | 'paying' | 'confirming' | 'done' | 'error'>('loading');
  const [error, setError] = useState('');
  const [settledPaise, setSettledPaise] = useState(0);
  const [cafesSettled, setCafesSettled] = useState(0);

  async function startLeg(leg: Leg) {
    setPhase('paying');
    setError('');
    try {
      const res = await fetch('/api/proxy/grabit/credit/settle/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerId, cafeId: leg.cafeId, amountPaise: leg.amountPaise }),
      });
      const init = await res.json().catch(() => null);
      if (!res.ok) throw new Error(init?.error ?? 'Could not start the payment');
      const err = await launchCashfreeCheckout(
        { env: init.env, payment_session_id: init.payment_session_id, cashfree_order_id: init.cashfree_order_id },
        `/dues?settlement=${init.settlement_id}&cfOrder=${init.cashfree_order_id}`,
        init.settlement_id,
      );
      if (err) { setError(err); setPhase('ready'); }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not start the payment');
      setPhase('ready');
    }
  }

  useEffect(() => {
    const settlement = searchParams.get('settlement');
    const cfOrder = searchParams.get('cfOrder');

    if (settlement && cfOrder) {
      // Back from one leg's Cashfree checkout: confirm it, then either move straight
      // into the next queued cafe or, if that was the last one, show the total.
      setPhase('confirming');
      fetch('/api/dues-confirm', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ settlementId: Number(settlement), cashfreeOrderId: cfOrder }),
      })
        .then(async (res) => {
          const data = await res.json().catch(() => null);
          if (!res.ok) throw new Error(data?.error ?? 'Could not confirm the payment');
          const settledThisLeg = Number(data?.settled_paise ?? 0);
          const raw = sessionStorage.getItem(QUEUE_KEY);
          const state = raw ? (JSON.parse(raw) as { queue: Leg[]; paidPaise: number; cafesDone: number }) : { queue: [], paidPaise: 0, cafesDone: 0 };
          const paidPaise = state.paidPaise + settledThisLeg;
          const cafesDone = state.cafesDone + (settledThisLeg > 0 ? 1 : 0);
          setSettledPaise(paidPaise);
          setCafesSettled(cafesDone);
          if (state.queue.length > 0) {
            const [next, ...rest] = state.queue;
            sessionStorage.setItem(QUEUE_KEY, JSON.stringify({ queue: rest, paidPaise, cafesDone }));
            await startLeg(next);
            return;
          }
          sessionStorage.removeItem(QUEUE_KEY);
          setPhase('done');
        })
        .catch((e) => {
          setError(e instanceof Error ? e.message : 'Could not confirm the payment');
          setPhase('error');
        });
      return;
    }

    sessionStorage.removeItem(QUEUE_KEY);
    Promise.all([
      fetch('/api/proxy/grabit/auth/me').then((r) => {
        if (r.status === 401) { router.replace('/login?next=/dues'); throw new Error('unauth'); }
        return r.json();
      }),
      apiJsonOr<RealCafe[]>('/api/grabit/cafes', []),
    ])
      .then(async ([me, cafes]) => {
        setCustomerId(me.customerId);
        // Same "probe the first few cafes" heuristic profile.tsx already uses for this
        // exact question (there's no "cafes this customer has a tab at" index yet) -
        // matched here rather than invented fresh.
        const targets = cafes.slice(0, 8);
        const dues = await Promise.all(
          targets.map((c) =>
            fetch(`/api/proxy/grabit/credit?customerId=${me.customerId}&cafeId=${c.id}`)
              .then((r) => (r.ok ? r.json() : null))
              .catch(() => null)
              .then((d: { owed_paise?: number } | null) => ({
                cafeId: c.id, cafeSlug: c.slug, cafeName: c.name, owedPaise: Number(d?.owed_paise ?? 0),
              })),
          ),
        );
        const owed = dues
          .filter((d) => d.owedPaise > 0)
          .sort((a, b) => b.owedPaise - a.owedPaise); // largest first, so it's what gets cleared first
        setRows(owed);
        const total = owed.reduce((s, d) => s + d.owedPaise, 0);
        setAmountRs(total > 0 ? String(total / 100) : '');
        setPhase('ready');
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const totalOwedPaise = rows.reduce((s, r) => s + r.owedPaise, 0);

  async function payAll() {
    const paise = Math.round(Number(amountRs) * 100);
    if (!Number.isFinite(paise) || paise < 100 || paise > totalOwedPaise) {
      setError(`Enter an amount between ₹1 and ${inr(totalOwedPaise / 100)}`);
      return;
    }
    let remaining = paise;
    const legs: Leg[] = [];
    for (const r of rows) {
      if (remaining <= 0) break;
      const take = Math.min(remaining, r.owedPaise);
      legs.push({ cafeId: r.cafeId, cafeSlug: r.cafeSlug, cafeName: r.cafeName, amountPaise: take });
      remaining -= take;
    }
    if (legs.length === 0) return;
    sessionStorage.setItem(QUEUE_KEY, JSON.stringify({ queue: legs.slice(1), paidPaise: 0, cafesDone: 0 }));
    await startLeg(legs[0]);
  }

  if (phase === 'loading' || phase === 'confirming') {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100dvh', background: 'var(--gb-surface)' }}>
        <p style={{ color: 'var(--gb-muted-2)', fontWeight: 600 }}>{phase === 'confirming' ? 'Confirming your payment…' : 'Loading…'}</p>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 480, margin: '0 auto', minHeight: '100dvh', background: 'var(--gb-surface)', position: 'relative' }}>
      <div style={{ position: 'sticky', top: 0, zIndex: 20 }}>
        <TopBar title="All your dues" onBack={() => router.push('/profile')} />
      </div>

      <div style={{ padding: '14px 20px 110px' }}>
        {phase === 'done' ? (
          <div style={{ textAlign: 'center', paddingTop: 60 }}>
            <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--gb-success-tint, #E6F4EA)', color: 'var(--gb-success, #1E8E3E)', display: 'grid', placeItems: 'center', fontSize: 28, margin: '0 auto 20px' }}>✓</div>
            <p style={{ fontSize: 24, fontWeight: 800, marginBottom: 8 }}>Dues cleared!</p>
            <p style={{ fontSize: 15, color: 'var(--gb-muted-2)', marginBottom: 32 }}>
              {inr(settledPaise / 100)} settled across {cafesSettled} caf{cafesSettled === 1 ? 'é' : 'és'}
            </p>
            <button
              onClick={() => router.push('/profile')}
              style={{ background: 'var(--gb-ink)', color: '#fff', fontSize: 14, fontWeight: 800, padding: '12px 24px', borderRadius: 12, border: 'none', cursor: 'pointer' }}
            >
              Back to profile
            </button>
          </div>
        ) : rows.length === 0 ? (
          <div style={{ textAlign: 'center', paddingTop: 60, color: 'var(--gb-muted-2)' }}>
            <p style={{ fontWeight: 700, fontSize: 16 }}>All clear</p>
            <p style={{ fontSize: 13.5, marginTop: 4 }}>You don&apos;t owe anything right now.</p>
          </div>
        ) : (
          <>
            <div style={{ background: 'var(--gb-card)', border: '1px solid var(--gb-line-2)', borderRadius: 18, padding: 20, marginBottom: 16, textAlign: 'center' }}>
              <div style={{ fontSize: 13, color: 'var(--gb-muted-2)', fontWeight: 600 }}>You owe across {rows.length} caf{rows.length === 1 ? 'é' : 'és'}</div>
              <div className="tabular" style={{ fontSize: 36, fontWeight: 800, marginTop: 4 }}>{inr(totalOwedPaise / 100)}</div>
            </div>

            <div style={{ background: 'var(--gb-card)', border: '1px solid var(--gb-line-2)', borderRadius: 16, marginBottom: 16, overflow: 'hidden' }}>
              {rows.map((r, i) => (
                <div key={r.cafeId} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px', borderBottom: i < rows.length - 1 ? '1px solid var(--gb-line)' : 'none' }}>
                  <div style={{ flex: 1, fontSize: 13.5, fontWeight: 700, color: 'var(--gb-text)' }}>{r.cafeName}</div>
                  <div className="tabular" style={{ fontSize: 13.5, fontWeight: 800 }}>{inr(r.owedPaise / 100)}</div>
                </div>
              ))}
            </div>

            <label style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--gb-muted-2)', display: 'block', marginBottom: 6 }}>Amount to pay (₹)</label>
            <input
              type="number" min={1} max={totalOwedPaise / 100} step="any"
              value={amountRs} onChange={(e) => setAmountRs(e.target.value)}
              style={{ width: '100%', padding: '12px 14px', background: 'var(--gb-card)', border: '1.5px solid var(--gb-line-2)', borderRadius: 12, fontSize: 17, fontWeight: 700, marginBottom: 8, boxSizing: 'border-box' }}
            />
            <p style={{ fontSize: 12, color: 'var(--gb-muted-2)', marginBottom: 4 }}>
              Part payments are fine — whatever you pay clears your largest tab first, then the next.
            </p>

            {error && (
              <p style={{ fontSize: 13, color: 'var(--gb-danger, #D14343)', fontWeight: 600, marginTop: 8 }}>{error}</p>
            )}
          </>
        )}
      </div>

      {phase !== 'done' && rows.length > 0 && (
        <div style={{ position: 'fixed', bottom: 0, left: '50%', transform: 'translateX(-50%)', width: '100%', maxWidth: 480, padding: '16px 20px', background: 'var(--gb-surface)', borderTop: '1px solid var(--gb-line)' }}>
          <button
            disabled={phase === 'paying'}
            onClick={payAll}
            style={{ width: '100%', background: 'var(--gb-ink)', color: '#fff', fontSize: 15, fontWeight: 800, padding: '14px', borderRadius: 14, border: 'none', cursor: phase === 'paying' ? 'default' : 'pointer', opacity: phase === 'paying' ? 0.7 : 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
          >
            {phase === 'paying' ? 'Opening payment…' : (
              <>Pay {inr(Math.min(Number(amountRs) || 0, totalOwedPaise / 100))}<MS name="arrow_forward" size={17} /></>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
