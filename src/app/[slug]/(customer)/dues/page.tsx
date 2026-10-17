'use client';
import { useState, useEffect } from 'react';
import { useRouter, useParams, useSearchParams } from 'next/navigation';
import { TopBar, Button } from '@/components/ui/kit';
import { inr } from '@/components/gb/format';
import { launchCashfreeCheckout } from '@/lib/cashfree';
import { apiJsonOr } from '@/lib/api';
import { useCafePath } from '@/lib/skinContext';

interface DuesData { owed_paise: number; limit_paise: number; outlet_name: string; }

/**
 * Settle canteen dues (khata) inside the app. The till owns the book: this page only
 * reads what is owed and collects online, then the backend verifies PAID with
 * Cashfree before telling Omega to close bills oldest-first.
 */
export default function DuesPage() {
  const { slug } = useParams<{ slug: string }>();
  const cafePath = useCafePath(slug);
  const searchParams = useSearchParams();
  const router = useRouter();
  const [customerId, setCustomerId] = useState<number | null>(null);
  const [cafeId, setCafeId] = useState<number | null>(null);
  const [cafeName, setCafeName] = useState('');
  const [owedPaise, setOwedPaise] = useState<number | null>(null);
  const [amountRs, setAmountRs] = useState('');
  const [phase, setPhase] = useState<'loading' | 'ready' | 'paying' | 'confirming' | 'done' | 'error'>('loading');
  const [error, setError] = useState('');
  const [settledPaise, setSettledPaise] = useState(0);

  useEffect(() => {
    Promise.all([
      fetch('/api/proxy/grabit/auth/me').then(r => {
        if (r.status === 401) { router.replace(`/login?next=${encodeURIComponent(cafePath('/dues'))}`); throw new Error('unauth'); }
        return r.json();
      }),
      apiJsonOr<{ cafe?: { id?: number; name?: string } }>(`/api/grabit/menu/${slug}`, {}),
    ])
      .then(async ([me, menu]) => {
        const cid = menu.cafe?.id ?? null;
        setCustomerId(me.customerId);
        setCafeId(cid);
        setCafeName(menu.cafe?.name ?? '');
        if (!cid) { setPhase('error'); setError('Could not load the café.'); return; }
        // A same-origin Next.js route (attaches the auth cookie, forwards to the API) -
        // plain fetch, same as every other /api/proxy/* call site. apiJsonOr's apiFetch
        // prepends NEXT_PUBLIC_API_URL, which turned this into a request for
        // "<api-host>/api/proxy/grabit/credit" - a path that only exists on THIS app, so
        // it 404'd against the real API every time and silently fell back to "owed ₹0",
        // no matter what was actually owed.
        const duesRes = await fetch(`/api/proxy/grabit/credit?customerId=${me.customerId}&cafeId=${cid}`);
        if (!duesRes.ok) { setPhase('error'); setError('Could not load your balance.'); return; }
        const d = await duesRes.json() as DuesData;
        setOwedPaise(d.owed_paise ?? 0);
        setAmountRs(d.owed_paise > 0 ? String(d.owed_paise / 100) : '');
        // Back from Cashfree's checkout: verify and settle, never trust the return alone.
        const settlement = searchParams.get('settlement');
        const cfOrder = searchParams.get('cfOrder');
        if (settlement && cfOrder) {
          setPhase('confirming');
          try {
            const res = await fetch('/api/dues-confirm', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ settlementId: Number(settlement), cashfreeOrderId: cfOrder }),
            });
            const data = await res.json().catch(() => null);
            if (!res.ok) throw new Error(data?.error ?? 'Could not confirm the payment');
            setSettledPaise(Number(data?.settled_paise ?? 0));
            setOwedPaise(0);
            setPhase('done');
          } catch (e) {
            setError(e instanceof Error ? e.message : 'Could not confirm the payment');
            setPhase('error');
          }
        } else {
          setPhase('ready');
        }
      })
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [slug]);

  async function pay() {
    if (!customerId || !cafeId || !owedPaise) return;
    const paise = Math.round(Number(amountRs) * 100);
    if (!Number.isFinite(paise) || paise < 100 || paise > owedPaise) {
      setError(`Enter an amount between ₹1 and ${inr(owedPaise / 100)}`);
      return;
    }
    setPhase('paying');
    setError('');
    try {
      const initRes = await fetch('/api/proxy/grabit/credit/settle/initiate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ customerId, cafeId, amountPaise: paise }),
      });
      const init = await initRes.json().catch(() => null);
      if (!initRes.ok) throw new Error(init?.error ?? 'Could not start the payment');
      const err = await launchCashfreeCheckout(
        { env: init.env, payment_session_id: init.payment_session_id, cashfree_order_id: init.cashfree_order_id },
        cafePath(`/dues?settlement=${init.settlement_id}&cfOrder=${init.cashfree_order_id}`),
        init.settlement_id,
      );
      if (err) { setError(err); setPhase('ready'); }
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Could not start the payment');
      setPhase('ready');
    }
  }

  if (phase === 'loading' || phase === 'confirming') {
    return (
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: '100dvh', background: 'var(--surface)' }}>
        <p style={{ color: 'var(--muted)' }}>{phase === 'confirming' ? 'Confirming your payment…' : 'Loading…'}</p>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 480, margin: '0 auto', minHeight: '100dvh', background: 'var(--surface)', position: 'relative' }}>
      <TopBar title="Canteen dues" onBack={() => router.push('/profile')} />

      <div style={{ padding: '14px 20px 110px' }}>
        {phase === 'done' ? (
          <div style={{ textAlign: 'center', paddingTop: 60 }}>
            <div style={{ width: 64, height: 64, borderRadius: '50%', background: 'var(--success-tint)', color: 'var(--success)', display: 'grid', placeItems: 'center', fontSize: 28, margin: '0 auto 20px' }}>✓</div>
            <p style={{ fontSize: 24, fontWeight: 800, marginBottom: 8 }}>Dues cleared!</p>
            <p style={{ fontSize: 15, color: 'var(--muted)', marginBottom: 32 }}>{inr(settledPaise / 100)} settled{cafeName ? ` at ${cafeName}` : ''}</p>
            <Button onClick={() => router.push('/profile')}>Back to profile</Button>
          </div>
        ) : (
          <>
            <div style={{ background: 'var(--surface-card)', border: '1px solid var(--hairline-strong)', borderRadius: 'var(--r-lg)', padding: 20, marginBottom: 20, textAlign: 'center' }}>
              <div style={{ fontSize: 13, color: 'var(--muted)', fontWeight: 600 }}>You owe{cafeName ? ` at ${cafeName}` : ''}</div>
              <div className="tabular" style={{ fontSize: 36, fontWeight: 800, marginTop: 4 }}>{inr((owedPaise ?? 0) / 100)}</div>
            </div>

            {(owedPaise ?? 0) > 0 && (
              <>
                <label style={{ fontSize: 12.5, fontWeight: 700, color: 'var(--muted)', display: 'block', marginBottom: 6 }}>Amount to pay (₹)</label>
                <input
                  type="number" min={1} max={(owedPaise ?? 0) / 100} step="any"
                  value={amountRs} onChange={(e) => setAmountRs(e.target.value)}
                  style={{ width: '100%', padding: '12px 14px', background: 'var(--surface-card)', border: '1.5px solid var(--hairline-strong)', borderRadius: 12, fontSize: 17, fontWeight: 700, marginBottom: 8, boxSizing: 'border-box' }}
                />
                <p style={{ fontSize: 12, color: 'var(--muted)', marginBottom: 4 }}>Part payments are fine — whatever you pay closes your oldest bills first.</p>
              </>
            )}

            {phase === 'error' && error && (
              <p style={{ fontSize: 13, color: 'var(--error)', fontWeight: 600, marginTop: 8 }}>{error}</p>
            )}
          </>
        )}
      </div>

      {phase !== 'done' && (owedPaise ?? 0) > 0 && (
        <div style={{ position: 'fixed', bottom: 0, left: '50%', transform: 'translateX(-50%)', width: '100%', maxWidth: 480, padding: '16px 20px', background: 'var(--glass-bg)', backdropFilter: 'blur(20px)', borderTop: '0.5px solid var(--glass-border)' }}>
          <Button full disabled={phase === 'paying'} onClick={pay}>
            {phase === 'paying' ? 'Opening payment…' : `Pay ${inr(Math.min(Number(amountRs) || 0, (owedPaise ?? 0) / 100))}`}
          </Button>
        </div>
      )}
    </div>
  );
}
