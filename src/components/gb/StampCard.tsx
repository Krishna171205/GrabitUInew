'use client';

import Link from 'next/link';
import { MS } from '@/components/gb/kit';
import { stampProgressLine, type StampStatus } from '@/lib/loyalty';
import { WalletButtons } from '@/components/gb/WalletButtons';

/**
 * One cafe's stamp card: a grid with one cell per stamp, filled as the customer collects, a gift
 * on every cell that pays out. The reward lands in their account by itself (a personal offer or
 * coins), so the only copy needed here is how far away the next one is.
 */
export function StampCard({ stamp, cafeName, slug }: { stamp: StampStatus; cafeName?: string; slug?: string }) {
  const rewardAt = new Map(stamp.tiers.map((t) => [t.stamps, t]));
  const cells = Array.from({ length: stamp.card_size }, (_, i) => i + 1);
  const line = stampProgressLine(stamp);

  return (
    <section aria-label={`Stamp card: ${stamp.stamps} of ${stamp.card_size} stamps`} style={{ background: '#fff', borderRadius: 20, padding: 18 }}>
      <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 8 }}>
        <div style={{ fontSize: 14, fontWeight: 800, color: 'var(--gb-text-strong)' }}>{cafeName ? `${cafeName} stamp card` : 'Stamp card'}</div>
        <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--gb-text)', fontVariantNumeric: 'tabular-nums' }}>{stamp.stamps}/{stamp.card_size}</div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(44px, 1fr))', gap: 10, marginTop: 14 }}>
        {cells.map((n) => {
          const filled = n <= stamp.stamps;
          const tier = rewardAt.get(n);
          return (
            <span
              key={n}
              title={tier ? `${n}: ${tier.reward_label}` : String(n)}
              aria-label={`${n}${tier ? `, reward ${tier.reward_label}` : ''}${filled ? ', stamped' : ''}`}
              style={{
                aspectRatio: '1', borderRadius: '50%', display: 'grid', placeItems: 'center',
                fontSize: 13, fontWeight: 800,
                background: filled ? 'var(--gb-primary)' : 'transparent',
                color: filled ? '#fff' : 'var(--gb-muted)',
                border: filled ? 'none' : `1.5px ${tier ? 'solid' : 'dashed'} ${tier ? 'var(--gb-primary)' : 'var(--gb-line-2)'}`,
              }}
            >
              {tier ? <MS name="redeem" size={20} fill={filled} color={filled ? '#fff' : 'var(--gb-primary)'} /> : filled ? '✓' : n}
            </span>
          );
        })}
      </div>
      {line && <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--gb-text)', marginTop: 14 }}>{line}</div>}
      <div style={{ fontSize: 12, color: 'var(--gb-muted)', marginTop: 6, lineHeight: 1.45 }}>
        {stamp.stamped_today ? 'Stamped today. ' : ''}One stamp per day on any paid order. Rewards show up on your next checkout.
      </div>
      {slug && <WalletButtons slug={slug} />}
    </section>
  );
}

/** Compact stamp card for the cafe page: a dot per stamp and the next reward; tap opens the full card. */
export function StampStrip({ stamp, href }: { stamp: StampStatus; href: string }) {
  const line = stampProgressLine(stamp);
  const cells = Array.from({ length: stamp.card_size }, (_, i) => i + 1);
  return (
    <Link
      href={href}
      aria-label={`Stamp card: ${stamp.stamps} of ${stamp.card_size} stamps. Open`}
      style={{ display: 'flex', alignItems: 'center', gap: 12, background: '#fff', border: '1px solid var(--gb-line-2)', borderRadius: 'var(--gb-r-md)', padding: '12px 14px', textDecoration: 'none' }}
    >
      <span style={{ width: 40, height: 40, borderRadius: 'var(--gb-r-sm)', background: 'var(--gb-primary-soft)', display: 'grid', placeItems: 'center', flex: 'none' }}>
        <MS name="redeem" size={22} fill color="var(--gb-primary)" />
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
          {cells.map((n) => (
            <span key={n} aria-hidden style={{ width: 11, height: 11, borderRadius: '50%', background: n <= stamp.stamps ? 'var(--gb-primary)' : 'transparent', border: n <= stamp.stamps ? 'none' : '1.5px solid var(--gb-line-2)' }} />
          ))}
        </span>
        <span style={{ display: 'block', fontSize: 13, fontWeight: 700, color: 'var(--gb-text)', marginTop: 6 }}>{line ?? `${stamp.stamps}/${stamp.card_size} stamps`}</span>
      </span>
      <MS name="chevron_right" size={20} color="var(--gb-muted)" />
    </Link>
  );
}
