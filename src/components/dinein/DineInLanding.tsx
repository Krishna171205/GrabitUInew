'use client';
/** What a customer sees after scanning the QR on a table, before the menu: whose table it is,
 *  how ordering works, one clear button. Inspired by Chaayos' dine-in landing. */
import Link from 'next/link';
import { MS } from '@/components/gb/kit';
import { useCafePath } from '@/lib/skinContext';

const STEPS = [
  { icon: 'restaurant_menu', title: 'Pick what you like', body: 'Browse the full menu from your phone.' },
  { icon: 'receipt_long', title: 'Place the order', body: 'Pay online, or at the counter when you are done.' },
  { icon: 'room_service', title: 'We bring it over', body: 'Your order is served right at your table.' },
] as const;

const HEX = /^#[0-9a-f]{6}$/i;

export default function DineInLanding({ slug, cafeName, logoUrl, bio, brandColor, table, onStart }: {
  slug: string; cafeName: string; logoUrl?: string | null; bio?: string | null; brandColor?: string | null; table: string; onStart: () => void;
}) {
  // The cafe's own colour is only a ring around its logo: the Grabbit blue stays the action colour.
  const ring = brandColor && HEX.test(brandColor) ? brandColor : null;
  const cafePath = useCafePath(slug);
  return (
    <div className="gb-shell" style={{ background: 'linear-gradient(180deg, #E6F0FF 0%, var(--gb-surface) 55%)', minHeight: '100dvh', display: 'flex', flexDirection: 'column', padding: 'calc(36px + env(safe-area-inset-top)) 20px calc(24px + env(safe-area-inset-bottom))' }}>
      <div style={{ textAlign: 'center' }}>
        <span style={{ display: 'inline-block', background: 'var(--gb-primary-soft)', border: '1px solid rgba(0,85,212,.25)', color: 'var(--gb-primary)', fontSize: 15, fontWeight: 800, letterSpacing: '0.12em', padding: '9px 22px', borderRadius: 999 }}>
          TABLE {table}
        </span>
        <div style={{ marginTop: 26, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 84, height: 84, borderRadius: 24, background: '#fff', display: 'grid', placeItems: 'center', overflow: 'hidden', boxShadow: '0 10px 26px -12px rgba(15,23,42,.35)', border: ring ? `3px solid ${ring}` : '1px solid var(--gb-line)' }}>
            {logoUrl
              // eslint-disable-next-line @next/next/no-img-element
              ? <img src={logoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
              : <span style={{ fontSize: 34, fontWeight: 800, color: 'var(--gb-primary)' }}>{cafeName.trim().charAt(0).toUpperCase()}</span>}
          </div>
          <h1 className="gb-serif" style={{ fontSize: 30, fontWeight: 500, lineHeight: 1.1, margin: 0, color: 'var(--gb-text-strong)' }}>{cafeName}</h1>
          <div style={{ fontSize: 14, color: 'var(--gb-muted)', fontWeight: 600 }}>Order from your table</div>
          {bio && <div style={{ fontSize: 13.5, color: 'var(--gb-muted)', fontWeight: 500, lineHeight: 1.4, maxWidth: 320, textAlign: 'center' }}>{bio}</div>}
        </div>
      </div>

      <div style={{ marginTop: 28, background: '#fff', borderRadius: 22, padding: '6px 16px', boxShadow: '0 12px 28px -18px rgba(15,23,42,.35)', border: '1px solid var(--gb-line)' }}>
        {STEPS.map((s, i) => (
          <div key={s.title} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 0', borderTop: i ? '1px solid var(--gb-line)' : 'none' }}>
            <div style={{ width: 42, height: 42, borderRadius: 13, background: 'var(--gb-primary-pale)', display: 'grid', placeItems: 'center', flex: 'none' }}>
              <MS name={s.icon} size={22} fill color="var(--gb-primary)" />
            </div>
            <div>
              <div style={{ fontSize: 14.5, fontWeight: 800, color: 'var(--gb-text-strong)' }}>{s.title}</div>
              <div style={{ fontSize: 12.5, color: 'var(--gb-muted)', fontWeight: 600, marginTop: 1 }}>{s.body}</div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ flex: 1 }} />
      <button
        onClick={onStart}
        style={{ marginTop: 28, width: '100%', background: 'var(--gb-primary)', color: '#fff', border: 'none', borderRadius: 20, padding: '18px 22px', fontSize: 18, fontWeight: 800, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10, cursor: 'pointer', boxShadow: '0 14px 28px -14px rgba(0,85,212,.7)' }}
      >
        Start ordering
        <MS name="arrow_forward" size={22} color="#fff" />
      </button>
      <Link href={cafePath(`/play`)} style={{ marginTop: 14, textAlign: 'center', fontSize: 14, fontWeight: 800, color: 'var(--gb-ink)' }}>
        Just here to play? Games for your table
      </Link>
      <Link href={cafePath(`/table`)} style={{ marginTop: 14, textAlign: 'center', fontSize: 13.5, fontWeight: 700, color: 'var(--gb-primary)' }}>
        Not Table {table}? Change table
      </Link>
    </div>
  );
}
