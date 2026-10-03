'use client';
/** Grabbit Coins by cafe. Coins are earned and spent at the issuing cafe only, so there is
 *  deliberately no combined total: each cafe is its own balance, opening its own ledger. */
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { MS, NavSpacer } from '@/components/gb/kit';
import type { RealCafe } from '@/components/gb/cards';
import type { LoyaltyHistory } from '@/lib/loyalty';
import { CafeMark, CoinsHeader, EmptyState, COINS_BG, expiryNotice, fmtCoins } from './parts';

export default function CoinsPage() {
  const [loading, setLoading] = useState(true);
  const [rows, setRows] = useState<{ cafe: RealCafe; h: LoyaltyHistory }[]>([]);

  useEffect(() => {
    fetch('/api/proxy/grabit/cafes')
      .then((r) => (r.ok ? r.json() : []))
      .then((cafes: RealCafe[]) => Promise.all(
        cafes.slice(0, 8).map((cafe) =>
          fetch(`/api/proxy/grabit/loyalty/history?cafeId=${cafe.id}`)
            .then((r) => (r.ok ? r.json() : null))
            .catch(() => null)
            .then((h: LoyaltyHistory | null) => ({ cafe, h }))),
      ))
      .then((all) => setRows(all.filter((r): r is { cafe: RealCafe; h: LoyaltyHistory } =>
        !!r.h?.active && (Number(r.h.points) > 0 || r.h.transactions.length > 0))))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="gb-shell gb-shell-wide" style={{ background: COINS_BG, minHeight: '100dvh' }}>
      <CoinsHeader title="Grabbit Coins" />

      {loading ? (
        <div style={{ padding: '28px 0', textAlign: 'center', color: 'var(--gb-muted)', fontSize: 14, fontWeight: 600 }}>Loading…</div>
      ) : rows.length === 0 ? (
        <EmptyState title="No coins yet" body="Order from a cafe with a loyalty program and your coins show up here." href="/explore" cta="Browse cafés" />
      ) : (
        <div style={{ padding: '18px 16px 0' }}>
          <div style={{ fontSize: 14, color: 'var(--gb-muted)', fontWeight: 500, lineHeight: 1.45, padding: '0 4px 4px' }}>
            Coins stay with the cafe that gave them. Spend them there.
          </div>
          {rows.map(({ cafe, h }) => (
            <Link key={cafe.id} href={`/coins/${cafe.slug}`} style={{ display: 'block', background: '#fff', borderRadius: 20, padding: 16, marginTop: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
                <CafeMark cafe={cafe} size={48} />
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--gb-text-strong)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{cafe.name}</div>
                  <div style={{ fontSize: 13, color: 'var(--gb-muted)', fontWeight: 500, marginTop: 2 }}>1 coin = ₹{fmtCoins(h.redeem_value_per_point)}</div>
                </div>
                <div style={{ textAlign: 'right', lineHeight: 1 }}>
                  <div style={{ fontSize: 28, fontWeight: 800, color: 'var(--gb-text-strong)', fontVariantNumeric: 'tabular-nums', letterSpacing: '-0.02em' }}>{fmtCoins(h.points)}</div>
                  <div style={{ fontSize: 10.5, fontWeight: 700, color: 'var(--gb-muted)', letterSpacing: '0.14em', marginTop: 5 }}>COINS</div>
                </div>
                <MS name="chevron_right" size={20} color="var(--gb-icon)" />
              </div>
              {h.expiring_soon && Number(h.expiring_soon.points) > 0 ? (() => {
                const n = expiryNotice(h.expiring_soon);
                return (
                  <div style={{ fontSize: 12.5, fontWeight: n.urgent ? 700 : 500, color: n.urgent ? '#92400E' : 'var(--gb-muted)', background: n.urgent ? '#FEF3C7' : 'transparent', borderRadius: 10, padding: n.urgent ? '8px 10px' : '12px 0 0', marginTop: n.urgent ? 12 : 0, display: 'flex', alignItems: 'center', gap: 6 }}>
                    {n.urgent && <MS name="schedule" size={16} fill color="#B45309" />}{n.text}
                  </div>
                );
              })() : h.expiry_days ? (
                <div style={{ fontSize: 12.5, color: 'var(--gb-muted)', fontWeight: 500, marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--gb-line)' }}>
                  Expire {h.expiry_days} days after you earn them
                </div>
              ) : null}
            </Link>
          ))}
        </div>
      )}
      <NavSpacer />
    </div>
  );
}
