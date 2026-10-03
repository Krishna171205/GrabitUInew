'use client';
import { useRouter } from 'next/navigation';
import type { ReactNode } from 'react';
import { MS } from '@/components/gb/kit';
import type { RealCafe } from '@/components/gb/cards';

export const COINS_BG = '#EEF1F6';
export const fmtCoins = (n: number | string) => {
  const v = Number(n);
  return Number.isInteger(v) ? String(v) : String(Math.round(v * 100) / 100);
};

/** White bar, rounded underside, bold sans title: the coins screens read as one flat family
 *  rather than the serif TopBar the rest of the app uses. */
/** "40 coins expire in 3 days". Urgent (amber banner) inside a week, plain text beyond. */
export function expiryNotice(e: { points: number | string; at: string }): { text: string; urgent: boolean } {
  const days = Math.max(0, Math.ceil((new Date(e.at).getTime() - Date.now()) / 86_400_000));
  const when = days === 0 ? 'today' : days === 1 ? 'tomorrow' : `in ${days} days`;
  return { text: `${fmtCoins(e.points)} coins expire ${when}`, urgent: days <= 7 };
}

export function CoinsHeader({ title }: { title: ReactNode }) {
  const router = useRouter();
  return (
    <div style={{ background: '#fff', borderRadius: '0 0 24px 24px', padding: 'calc(14px + env(safe-area-inset-top)) 18px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
      <button onClick={() => router.back()} aria-label="Back"
        style={{ width: 40, height: 40, borderRadius: '50%', border: '1px solid var(--gb-line)', background: '#fff', display: 'grid', placeItems: 'center', cursor: 'pointer', flex: 'none' }}>
        <MS name="arrow_back" size={22} color="var(--gb-ink)" />
      </button>
      <div style={{ fontSize: 18, fontWeight: 700, color: 'var(--gb-text-strong)', letterSpacing: '-0.01em' }}>{title}</div>
    </div>
  );
}

/** The cafe's mark, or its initial on the brand tint when it has none. */
export function CafeMark({ cafe, size }: { cafe: RealCafe; size: number }) {
  return (
    <div style={{ width: size, height: size, borderRadius: size * 0.3, background: 'var(--gb-primary-soft)', display: 'grid', placeItems: 'center', flex: 'none', overflow: 'hidden', color: 'var(--gb-primary)', fontWeight: 800, fontSize: size * 0.42 }}>
      {cafe.logo_url
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={cafe.logo_url} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        : cafe.name.trim().charAt(0).toUpperCase()}
    </div>
  );
}

export function EmptyState({ title, body, href, cta }: { title: string; body?: string; href: string; cta: string }) {
  return (
    <div style={{ padding: '56px 28px', textAlign: 'center' }}>
      <div style={{ width: 56, height: 56, borderRadius: 18, background: '#fff', display: 'grid', placeItems: 'center', margin: '0 auto 14px' }}>
        <MS name="star" size={28} fill color="var(--gb-primary)" />
      </div>
      <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--gb-text-strong)' }}>{title}</div>
      {body && <div style={{ fontSize: 14, color: 'var(--gb-muted)', fontWeight: 500, marginTop: 4, lineHeight: 1.4 }}>{body}</div>}
      <a href={href} style={{ display: 'inline-block', marginTop: 18, background: 'var(--gb-ink)', color: '#fff', fontSize: 14, fontWeight: 700, padding: '12px 24px', borderRadius: 14 }}>{cta}</a>
    </div>
  );
}
