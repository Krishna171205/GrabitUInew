'use client';
/** One cafe's Grabbit Coins ledger. Coins are earned and spent at that cafe only. */
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { NavSpacer } from '@/components/gb/kit';
import type { RealCafe } from '@/components/gb/cards';
import type { LoyaltyHistory, StampStatus } from '@/lib/loyalty';
import { StampCard } from '@/components/gb/StampCard';
import { MS } from '@/components/gb/kit';
import { CafeMark, CoinsHeader, EmptyState, COINS_BG, expiryNotice, fmtCoins } from '../parts';

const DEFAULT_NOTE: Record<LoyaltyHistory['transactions'][number]['kind'], string> = {
  earn: 'Coins earned on your order',
  redeem: 'Coins used at checkout',
  expiry: 'Coins expired',
  adjust: 'Coins adjusted',
};

function fmtDate(iso: string): string {
  return new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', hour12: true });
}

export default function CafeCoinsPage() {
  const { slug } = useParams<{ slug: string }>();
  const [loading, setLoading] = useState(true);
  const [cafe, setCafe] = useState<RealCafe | null>(null);
  const [h, setH] = useState<LoyaltyHistory | null>(null);
  const [stamp, setStamp] = useState<StampStatus | null>(null);

  useEffect(() => {
    fetch('/api/proxy/grabit/cafes')
      .then((r) => (r.ok ? r.json() : []))
      .then(async (cafes: RealCafe[]) => {
        const c = cafes.find((x) => x.slug === slug);
        if (!c) return;
        setCafe(c);
        const r = await fetch(`/api/proxy/grabit/loyalty/history?cafeId=${c.id}`);
        if (r.ok) setH(await r.json());
        const sr = await fetch(`/api/proxy/grabit/loyalty/stamps?cafeId=${c.id}`);
        if (sr.ok) setStamp(await sr.json());
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [slug]);

  return (
    <div className="gb-shell gb-shell-wide" style={{ background: COINS_BG, minHeight: '100dvh' }}>
      <CoinsHeader title="Grabbit Coins History" />

      {loading ? (
        <div style={{ padding: '28px 0', textAlign: 'center', color: 'var(--gb-muted)', fontSize: 14, fontWeight: 600 }}>Loading…</div>
      ) : !cafe || (!h?.active && !stamp?.active) ? (
        <EmptyState title="No coins at this cafe" href="/coins" cta="All my coins" />
      ) : (
        <div style={{ padding: '16px 16px 0' }}>
          {stamp?.active && <div style={{ marginBottom: 14 }}><StampCard stamp={stamp} cafeName={cafe.name} slug={cafe.slug} /></div>}
          {h?.active && (<>
          <div style={{ background: '#fff', borderRadius: 20, padding: 18 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
              <CafeMark cafe={cafe} size={32} />
              <div style={{ flex: 1, minWidth: 0, fontSize: 14, fontWeight: 700, color: 'var(--gb-text-strong)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{cafe.name}</div>
              <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--gb-primary)', background: 'var(--gb-primary-pale)', padding: '5px 10px', borderRadius: 999, whiteSpace: 'nowrap' }}>Spend only here</span>
            </div>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <span style={{ fontSize: 44, fontWeight: 800, lineHeight: 1, color: 'var(--gb-text-strong)', fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.03em' }}>{fmtCoins(h.points)}</span>
                <span style={{ fontSize: 13, fontWeight: 700, letterSpacing: '0.14em', color: 'var(--gb-text)' }}>COINS</span>
              </div>
              <span style={{ fontSize: 13, fontWeight: 700, color: 'var(--gb-text-strong)', whiteSpace: 'nowrap' }}>1 Coin = ₹{fmtCoins(h.redeem_value_per_point)}</span>
            </div>
            {h.expiring_soon && Number(h.expiring_soon.points) > 0 ? (() => {
              const n = expiryNotice(h.expiring_soon);
              return n.urgent ? (
                <Link href={`/${cafe.slug}`} style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12, background: '#FEF3C7', color: '#92400E', borderRadius: 12, padding: '10px 12px', fontSize: 13.5, fontWeight: 700 }}>
                  <MS name="schedule" size={18} fill color="#B45309" />
                  <span style={{ flex: 1 }}>{n.text}</span>
                  <span style={{ whiteSpace: 'nowrap' }}>Use them</span>
                  <MS name="chevron_right" size={18} color="#B45309" />
                </Link>
              ) : <div style={{ fontSize: 13, color: 'var(--gb-text)', fontWeight: 600, marginTop: 8 }}>{n.text}</div>;
            })() : h.expiry_days ? <div style={{ fontSize: 13, color: 'var(--gb-muted)', fontWeight: 500, marginTop: 6 }}>Expire {h.expiry_days} days after you earn them</div> : null}
            <div style={{ display: 'flex', alignItems: 'center', marginTop: 18, background: 'var(--gb-primary-soft)', borderRadius: 16, padding: '16px 0' }}>
              {([['Coins Collected', h.collected], ['Coins Used', h.used]] as const).map(([label, v], i) => (
                <div key={label} style={{ flex: 1, textAlign: 'center', borderLeft: i ? '1px solid rgba(15,23,42,0.28)' : 'none' }}>
                  <div style={{ fontSize: 24, fontWeight: 800, color: 'var(--gb-text-strong)', fontVariantNumeric: 'tabular-nums', lineHeight: 1.1 }}>{fmtCoins(v)}</div>
                  <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--gb-text)', marginTop: 2 }}>{label}</div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ textAlign: 'center', fontSize: 17, fontWeight: 800, color: 'var(--gb-ink)', margin: '26px 0 14px' }}>Transaction History</div>
          {h.transactions.length === 0 ? (
            <div style={{ textAlign: 'center', fontSize: 14, color: 'var(--gb-muted)', fontWeight: 500 }}>No transactions yet</div>
          ) : h.transactions.map((t) => {
            const pts = Number(t.points);
            const credit = pts > 0;
            const tone = credit ? 'var(--gb-green)' : 'var(--gb-danger)';
            return (
              <div key={t.id} style={{ background: '#fff', border: `1.5px solid ${tone}`, borderRadius: 16, padding: '12px 14px 14px', marginBottom: 12 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', color: tone }}>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>{credit ? 'Received' : 'Used'}</span>
                  <span style={{ fontSize: 16, fontWeight: 800, fontVariantNumeric: 'tabular-nums' }}>{credit ? '+' : '\u2212'} {fmtCoins(Math.abs(pts))}</span>
                </div>
                <div style={{ background: '#EFF1F5', borderRadius: 12, padding: '12px 14px', margin: '10px 0', fontSize: 15, fontWeight: 500, color: 'var(--gb-text-strong)' }}>
                  {/* Omega's redeem note is an internal label ("Grabit checkout"), not customer copy. */}
                  {t.kind === 'redeem' ? DEFAULT_NOTE.redeem : t.note || DEFAULT_NOTE[t.kind]}
                </div>
                <div style={{ fontSize: 13, color: 'var(--gb-text)', fontWeight: 500 }}>{fmtDate(t.created_at)}</div>
              </div>
            );
          })}
          </>)}
        </div>
      )}
      <NavSpacer />
    </div>
  );
}
