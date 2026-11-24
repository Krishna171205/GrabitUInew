'use client';
/** What a guest sees after tapping the NFC tag or scanning the QR on a table (/{slug}?t=<code>),
 *  before the menu: a short branded loading screen, then the cafe's own page with its stamp
 *  card and one row per thing to do at the table. Rows whose data the cafe has not set are hidden. */
import { useEffect, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { MS } from '@/components/gb/kit';
import { useCafePath } from '@/lib/skinContext';
import { useBodyScrollLock } from '@/lib/useBodyScrollLock';
import { useCafeWifi } from '@/components/gb/WifiCard';
import { WalletButtons } from '@/components/gb/WalletButtons';
import type { StampStatus } from '@/lib/loyalty';

const HEX = /^#[0-9a-f]{6}$/i;
const SPLASH_MS = 1200;
const PROMO_MS = 2000;

/** Google's "G", in its four colours. */
const GoogleG = (
  <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.8 6c1.9-5.6 7.2-9.8 13.5-9.8Z" />
    <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.5 5.8c4.4-4 6.8-10 6.8-17.2Z" />
    <path fill="#FBBC05" d="M10.5 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.7l-7.8-6A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.7l7.9-6Z" />
    <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.9 6C6.6 42.6 14.6 48 24 48Z" />
  </svg>
);

const InstagramIcon = (
  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
    <rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" />
  </svg>
);

const TONES = {
  green: { bg: 'var(--gb-green-tint)', fg: 'var(--gb-green)' },
  white: { bg: '#fff', fg: 'var(--gb-text)' },
  blue: { bg: 'var(--gb-primary-soft)', fg: 'var(--gb-primary)' },
  violet: { bg: '#EFE9FF', fg: '#6E4BD8' },
  amber: { bg: '#FFF3D6', fg: '#B7791F' },
} as const;

/** The cafe's Google "write a review" link, offered to every guest (no rating gate). Null when no Place ID is set. */
function useGoogleReviewUrl(slug: string) {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    fetch(`/api/proxy/grabit/cafes/${encodeURIComponent(slug)}/google-review`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d: { url?: string | null } | null) => { if (live && d?.url) setUrl(d.url); })
      .catch(() => { /* no row */ });
    return () => { live = false; };
  }, [slug]);
  return url;
}

function Logo({ cafeName, logoUrl, size, ring }: { cafeName: string; logoUrl?: string | null; size: number; ring?: string | null }) {
  return (
    <span style={{ width: size, height: size, flex: 'none', borderRadius: '50%', background: '#fff', display: 'grid', placeItems: 'center', overflow: 'hidden', border: `3px solid ${ring ?? '#fff'}`, boxShadow: '0 8px 20px -10px rgba(15,23,42,.45)' }}>
      {logoUrl
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={logoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        : <span style={{ fontSize: size * 0.42, fontWeight: 800, color: 'var(--gb-primary)' }}>{cafeName.trim().charAt(0).toUpperCase()}</span>}
    </span>
  );
}

function Splash({ cafeName, logoUrl, ring }: { cafeName: string; logoUrl?: string | null; ring?: string | null }) {
  return (
    <div className="gb-shell gb-tt-fade" role="status" aria-label={`Opening ${cafeName}`} style={{ minHeight: '100dvh', display: 'grid', alignContent: 'center', justifyItems: 'center', gap: 12, background: 'radial-gradient(120% 70% at 50% 35%, #fff 0%, var(--gb-primary-pale) 100%)', position: 'relative' }}>
      <span className="gb-tt-breathe"><Logo cafeName={cafeName} logoUrl={logoUrl} size={84} ring={ring} /></span>
      <b style={{ fontSize: 19, fontWeight: 800, color: 'var(--gb-text-strong)', padding: '0 24px', textAlign: 'center' }}>{cafeName}</b>
      <span style={{ width: 96, height: 3, marginTop: 4, borderRadius: 2, background: 'var(--gb-line)', overflow: 'hidden' }}>
        <i className="gb-tt-load" style={{ display: 'block', width: '40%', height: '100%', borderRadius: 2, background: 'var(--gb-primary)' }} />
      </span>
      <small style={{ position: 'absolute', bottom: 'calc(28px + env(safe-area-inset-bottom))', fontSize: 12.5, color: 'var(--gb-muted)', fontWeight: 600 }}>
        Powered by <b style={{ color: 'var(--gb-primary)' }}>Grabbit</b>
      </small>
    </div>
  );
}

/** A bottom sheet over the dimmed page. */
function Sheet({ onClose, children, tall }: { onClose: () => void; children: ReactNode; tall?: boolean }) {
  useBodyScrollLock();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 90, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
      <div className="gb-tt-fade" onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgba(15,23,42,.45)' }} />
      <div role="dialog" aria-modal="true" className="gb-tt-sheet" style={{ position: 'relative', width: '100%', maxWidth: 480, minHeight: tall ? '78dvh' : undefined, maxHeight: '92dvh', overflowY: 'auto', background: tall ? 'var(--gb-surface)' : '#fff', borderRadius: '24px 24px 0 0', padding: '10px 20px calc(24px + env(safe-area-inset-bottom))', display: 'flex', flexDirection: 'column' }}>
        <span aria-hidden style={{ alignSelf: 'center', width: 38, height: 4, borderRadius: 2, background: 'var(--gb-line-2)', marginBottom: 10 }} />
        <button type="button" onClick={onClose} aria-label="Close" style={{ position: 'absolute', top: 12, right: 12, width: 36, height: 36, borderRadius: '50%', border: 'none', background: 'var(--gb-line)', display: 'grid', placeItems: 'center', cursor: 'pointer' }}>
          <MS name="close" size={18} color="var(--gb-text)" />
        </button>
        {children}
      </div>
    </div>
  );
}

function WifiSheet({ cafeName, wifi, onClose }: { cafeName: string; wifi: { ssid: string; password: string | null }; onClose: () => void }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(wifi.password!);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch { /* clipboard unavailable: the password is shown, long-press to copy */ }
  }
  const field = (label: string, value: string) => (
    <div style={{ background: '#fff', border: '1px solid var(--gb-line)', borderRadius: 14, padding: '11px 14px', textAlign: 'left' }}>
      <div style={{ fontSize: 11.5, fontWeight: 700, color: 'var(--gb-muted)' }}>{label}</div>
      <div style={{ fontSize: 15.5, fontWeight: 700, fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', overflowWrap: 'anywhere', color: 'var(--gb-text-strong)' }}>{value}</div>
    </div>
  );
  return (
    <Sheet onClose={onClose}>
      <div style={{ display: 'grid', gap: 10, textAlign: 'center', justifyItems: 'center' }}>
        <span style={{ width: 52, height: 52, borderRadius: 16, background: 'var(--gb-primary-soft)', display: 'grid', placeItems: 'center' }}>
          <MS name="wifi" size={28} color="var(--gb-primary)" />
        </span>
        <b style={{ fontSize: 19, fontWeight: 800, color: 'var(--gb-text-strong)' }}>{cafeName} Wi-Fi</b>
        <small style={{ fontSize: 13.5, color: 'var(--gb-muted)', marginTop: -6 }}>Free for guests at the cafe</small>
      </div>
      <div style={{ display: 'grid', gap: 8, marginTop: 16 }}>
        {field('Network', wifi.ssid)}
        {field('Password', wifi.password ?? 'Open network, no password')}
      </div>
      {wifi.password && (
        <button type="button" onClick={copy} className="gb-press" style={{ marginTop: 16, minHeight: 50, borderRadius: 16, border: 'none', background: 'var(--gb-primary)', color: '#fff', fontSize: 15.5, fontWeight: 800, cursor: 'pointer' }}>
          <span aria-live="polite">{copied ? 'Password copied' : 'Copy password'}</span>
        </button>
      )}
      <small style={{ marginTop: 10, textAlign: 'center', fontSize: 12, color: 'var(--gb-muted)' }}>Open Wi-Fi settings, pick {wifi.ssid} and paste the password.</small>
    </Sheet>
  );
}

function FeedbackSheet({ slug, cafeName, logoUrl, ring, tableCode, onClose }: { slug: string; cafeName: string; logoUrl?: string | null; ring?: string | null; tableCode: string | null; onClose: () => void }) {
  const [rating, setRating] = useState(0);
  const [text, setText] = useState('');
  const [state, setState] = useState<'edit' | 'sending' | 'error'>('edit');
  const [sent, setSent] = useState(false);

  async function send() {
    setState('sending');
    try {
      const r = await fetch(`/api/proxy/grabit/cafes/${encodeURIComponent(slug)}/table-feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating, comment: text.trim() || null, table_code: tableCode }),
      });
      if (!r.ok) throw new Error(String(r.status));
      setSent(true);
    } catch {
      setState('error');
    }
  }

  if (sent) {
    return (
      <Sheet onClose={onClose} tall>
        <div style={{ display: 'grid', justifyItems: 'center', gap: 8, paddingTop: 36, textAlign: 'center' }}>
          <span className="gb-tt-pop"><Logo cafeName={cafeName} logoUrl={logoUrl} size={64} ring={ring} /></span>
          <b style={{ fontSize: 24, fontWeight: 800, color: 'var(--gb-text-strong)', marginTop: 6 }}>Thank you!</b>
          <small style={{ fontSize: 14, color: 'var(--gb-muted)', maxWidth: 280, lineHeight: 1.45 }}>Your feedback has been sent to the team at {cafeName}.</small>
          <button type="button" onClick={onClose} style={{ marginTop: 22, border: 'none', background: 'none', color: 'var(--gb-primary)', fontSize: 15, fontWeight: 800, cursor: 'pointer', minHeight: 44 }}>Done</button>
        </div>
      </Sheet>
    );
  }

  return (
    <Sheet onClose={onClose} tall>
      <b style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-0.02em', color: 'var(--gb-text-strong)', paddingRight: 40 }}>Honest feedback</b>
      <small style={{ fontSize: 14, color: 'var(--gb-muted)', marginTop: 4, lineHeight: 1.4 }}>Speak freely. Only the team at {cafeName} reads this.</small>
      <div role="radiogroup" aria-label="Rating" style={{ display: 'flex', gap: 4, marginTop: 14 }}>
        {[1, 2, 3, 4, 5].map((n) => (
          <button key={n} type="button" role="radio" aria-checked={rating === n} aria-label={`${n} star${n > 1 ? 's' : ''}`} onClick={() => setRating(n)}
            style={{ width: 44, height: 44, border: 'none', background: 'none', padding: 0, cursor: 'pointer', fontSize: 32, lineHeight: 1, color: n <= rating ? '#F5A524' : 'var(--gb-line-2)' }}>★</button>
        ))}
      </div>
      <textarea
        autoFocus
        value={text}
        onChange={(e) => setText(e.target.value)}
        maxLength={1000}
        rows={5}
        aria-label="Your feedback"
        placeholder="Tell us what you loved, or what we could do better."
        style={{ marginTop: 10, width: '100%', resize: 'none', border: '1px solid var(--gb-line)', borderRadius: 16, background: '#fff', padding: '14px 16px', fontSize: 16, lineHeight: 1.45, fontFamily: 'inherit', color: 'var(--gb-text-strong)', outline: 'none' }}
      />
      <button type="button" onClick={send} disabled={rating === 0 || state === 'sending'} className="gb-press"
        style={{ marginTop: 14, minHeight: 52, borderRadius: 999, border: 'none', background: 'var(--gb-primary)', color: '#fff', fontSize: 16, fontWeight: 800, cursor: rating ? 'pointer' : 'default', opacity: rating === 0 ? 0.45 : 1 }}>
        {state === 'sending' ? 'Sending…' : 'Send feedback'}
      </button>
      {state === 'error' && <div role="alert" style={{ marginTop: 8, fontSize: 13, color: 'var(--gb-danger)', textAlign: 'center' }}>Could not send just now. Try again.</div>}
      <small style={{ marginTop: 10, textAlign: 'center', fontSize: 12, color: 'var(--gb-muted)' }}>{rating === 0 ? 'Pick a rating to send.' : 'Anonymous. No name or number is attached.'}</small>
    </Sheet>
  );
}

function StampBlock({ stamp, slug }: { stamp: StampStatus; slug: string }) {
  const reward = stamp.next?.reward_label.toLowerCase();
  // `next` wraps to the first tier once the card is full: count the current card towards it.
  const goal = stamp.next && stamp.next.stamps > stamp.stamps ? stamp.next.stamps : stamp.card_size;
  return (
    <section aria-label={`Stamp card: ${stamp.stamps} of ${stamp.card_size} stamps`} style={{ margin: '0 16px 12px', padding: '14px 16px', background: '#fff', borderRadius: 18, border: '1px solid var(--gb-line)', boxShadow: 'var(--gb-elev-1)' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ width: 34, height: 34, flex: 'none', borderRadius: 10, background: 'var(--gb-primary-soft)', display: 'grid', placeItems: 'center' }}>
          <MS name="redeem" size={20} fill color="var(--gb-primary)" />
        </span>
        <b style={{ fontSize: 14.5, fontWeight: 800, color: 'var(--gb-text-strong)', lineHeight: 1.3 }}>
          {Math.min(stamp.stamps, goal)} / {goal} stamps{reward ? ` towards ${reward}` : ''}
        </b>
      </div>
      <ol aria-hidden style={{ display: 'flex', flexWrap: 'wrap', gap: 6, listStyle: 'none', margin: '12px 0 0', padding: 0 }}>
        {Array.from({ length: stamp.card_size }, (_, i) => i < stamp.stamps).map((on, i) => (
          <li key={i} style={{ width: 22, height: 22, borderRadius: '50%', display: 'grid', placeItems: 'center', background: on ? 'var(--gb-primary)' : 'transparent', border: on ? 'none' : '1.5px solid var(--gb-line-2)' }}>
            {on && <MS name="coffee" size={13} fill color="#fff" />}
          </li>
        ))}
      </ol>
      <WalletButtons slug={slug} />
    </section>
  );
}

export default function DineInLanding({ slug, cafeName, logoUrl, coverUrl, bio, brandColor, instagramHandle, table, tableCode, stamp, onStart }: {
  slug: string; cafeName: string; logoUrl?: string | null; coverUrl?: string | null; bio?: string | null; brandColor?: string | null;
  instagramHandle?: string | null; table: string; tableCode: string | null; stamp?: StampStatus | null; onStart: () => void;
}) {
  // The cafe's own colour is only a ring around its logo: the Grabbit blue stays the action colour.
  const ring = brandColor && HEX.test(brandColor) ? brandColor : null;
  const cafePath = useCafePath(slug);
  const wifi = useCafeWifi(slug);
  const googleReviewUrl = useGoogleReviewUrl(slug);
  const [splash, setSplash] = useState(true);
  const [promo, setPromo] = useState(false);
  const [sheet, setSheet] = useState<'wifi' | 'feedback' | null>(null);
  const insta = instagramHandle?.trim().replace(/^@/, '');

  useEffect(() => {
    const a = setTimeout(() => { setSplash(false); setPromo(true); }, SPLASH_MS);
    const b = setTimeout(() => setPromo(false), SPLASH_MS + PROMO_MS);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, []);

  if (splash) return <Splash cafeName={cafeName} logoUrl={logoUrl} ring={ring} />;

  type Row = { key: string; label: string; icon: ReactNode; tone: keyof typeof TONES; onClick?: () => void; href?: string; external?: boolean };
  const rows: Row[] = [
    { key: 'order', label: 'Order from the table', icon: <MS name="shopping_bag" size={22} fill />, tone: 'green', onClick: onStart },
    ...(googleReviewUrl ? [{ key: 'google', label: 'Leave a Google review', icon: GoogleG, tone: 'white' as const, href: googleReviewUrl, external: true }] : []),
    ...(wifi ? [{ key: 'wifi', label: 'Connect to Wi-Fi', icon: <MS name="wifi" size={22} />, tone: 'blue' as const, onClick: () => setSheet('wifi') }] : []),
    { key: 'feedback', label: 'Honest feedback', icon: <MS name="chat_bubble" size={21} fill />, tone: 'violet', onClick: () => setSheet('feedback') },
    { key: 'games', label: 'Play a game', icon: <MS name="grid_view" size={22} fill />, tone: 'amber', href: cafePath('/play') },
  ];

  const rowStyle = { display: 'flex', alignItems: 'center', gap: 12, width: '100%', minHeight: 56, padding: '8px 12px', borderRadius: 16, background: '#fff', border: '1px solid var(--gb-line)', boxShadow: 'var(--gb-elev-1)', fontSize: 15.5, fontWeight: 700, color: 'var(--gb-text-strong)', textAlign: 'left' as const, textDecoration: 'none', cursor: 'pointer', fontFamily: 'inherit' };
  const rowInner = (r: Row) => (
    <>
      <span style={{ width: 38, height: 38, flex: 'none', borderRadius: 11, display: 'grid', placeItems: 'center', background: TONES[r.tone].bg, color: TONES[r.tone].fg, boxShadow: r.tone === 'white' ? 'inset 0 0 0 1px var(--gb-line-2)' : undefined }}>{r.icon}</span>
      <span style={{ flex: 1 }}>{r.label}</span>
      <MS name="chevron_right" size={20} color="var(--gb-muted)" />
    </>
  );

  return (
    <div className="gb-shell gb-tt-fade" style={{ background: 'var(--gb-surface)', minHeight: '100dvh', display: 'flex', flexDirection: 'column', paddingBottom: 'calc(16px + env(safe-area-inset-bottom))' }}>
      <div style={{ position: 'relative', height: 190, flex: 'none', overflow: 'hidden', background: 'linear-gradient(135deg, var(--gb-primary) 0%, #3B82F6 100%)' }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {coverUrl && <img src={coverUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />}
        <span style={{ position: 'absolute', top: 'calc(14px + env(safe-area-inset-top))', right: 14, background: 'rgba(255,255,255,.92)', color: 'var(--gb-primary)', fontSize: 12.5, fontWeight: 800, letterSpacing: '0.1em', padding: '6px 12px', borderRadius: 999, boxShadow: '0 4px 12px -6px rgba(0,0,0,.4)' }}>
          TABLE {table}
        </span>
        <div className={promo ? 'gb-tt-promo' : 'gb-tt-promo is-out'} aria-hidden={!promo}
          style={{ position: 'absolute', top: 'calc(56px + env(safe-area-inset-top))', left: 12, right: 12, display: 'flex', alignItems: 'center', gap: 10, padding: '10px 12px', borderRadius: 16, background: 'rgba(255,255,255,.94)', backdropFilter: 'blur(10px)', WebkitBackdropFilter: 'blur(10px)', boxShadow: '0 10px 24px -12px rgba(0,0,0,.5)' }}>
          <span style={{ width: 36, height: 36, flex: 'none', borderRadius: 10, background: 'var(--gb-primary)', color: '#fff', display: 'grid', placeItems: 'center', fontSize: 20, fontWeight: 800 }}>g</span>
          <span style={{ display: 'grid', lineHeight: 1.25 }}>
            <small style={{ fontSize: 11.5, color: 'var(--gb-muted)', fontWeight: 600 }}>Powered by</small>
            <b style={{ fontSize: 15, fontWeight: 800, color: 'var(--gb-text-strong)' }}>Grabbit</b>
            <small style={{ fontSize: 11.5, color: 'var(--gb-muted)', fontWeight: 600 }}>Order, earn and play at your table</small>
          </span>
        </div>
      </div>

      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12, marginTop: -34, padding: '0 16px 14px', position: 'relative' }}>
        <Logo cafeName={cafeName} logoUrl={logoUrl} size={72} ring={ring} />
        <div style={{ minWidth: 0, paddingTop: 38 }}>
          <h1 style={{ fontSize: 21, fontWeight: 800, letterSpacing: '-0.01em', lineHeight: 1.15, margin: 0, color: 'var(--gb-text-strong)' }}>{cafeName}</h1>
          {bio && <p style={{ fontSize: 13.5, color: 'var(--gb-muted)', fontWeight: 500, lineHeight: 1.4, margin: '4px 0 0' }}>{bio}</p>}
        </div>
      </div>

      {stamp && <StampBlock stamp={stamp} slug={slug} />}

      <ul style={{ display: 'grid', gap: 8, listStyle: 'none', margin: 0, padding: '0 16px' }}>
        {rows.map((r) => (
          <li key={r.key}>
            {r.href
              ? <a href={r.href} target={r.external ? '_blank' : undefined} rel={r.external ? 'noopener noreferrer' : undefined} className="gb-press" style={rowStyle}>{rowInner(r)}</a>
              : <button type="button" onClick={r.onClick} className="gb-press" style={rowStyle}>{rowInner(r)}</button>}
          </li>
        ))}
      </ul>

      <div style={{ flex: 1, minHeight: 24 }} />
      <div style={{ display: 'grid', justifyItems: 'center', gap: 10, paddingTop: 8 }}>
        {insta && (
          <a href={`https://instagram.com/${encodeURIComponent(insta)}`} target="_blank" rel="noopener noreferrer" aria-label={`${cafeName} on Instagram`} style={{ color: '#C13584', minWidth: 44, minHeight: 44, display: 'grid', placeItems: 'center' }}>
            {InstagramIcon}
          </a>
        )}
        <Link href={cafePath('/table')} style={{ fontSize: 13.5, fontWeight: 700, color: 'var(--gb-primary)', minHeight: 32 }}>
          Not Table {table}? Scan the tag on your table
        </Link>
        <small style={{ fontSize: 12, color: 'var(--gb-muted)', fontWeight: 600 }}>Powered by <b style={{ color: 'var(--gb-primary)' }}>Grabbit</b></small>
      </div>

      {sheet === 'wifi' && wifi && <WifiSheet cafeName={cafeName} wifi={wifi} onClose={() => setSheet(null)} />}
      {sheet === 'feedback' && <FeedbackSheet slug={slug} cafeName={cafeName} logoUrl={logoUrl} ring={ring} tableCode={tableCode} onClose={() => setSheet(null)} />}

      <style>{`
        @keyframes gb-tt-fade { from { opacity: 0 } to { opacity: 1 } }
        @keyframes gb-tt-load { 0% { transform: translateX(-100%) } 100% { transform: translateX(250%) } }
        @keyframes gb-tt-breathe { 0%, 100% { transform: scale(1) } 50% { transform: scale(1.05) } }
        @keyframes gb-tt-drop { from { transform: translateY(-140%); opacity: 0 } to { transform: none; opacity: 1 } }
        @keyframes gb-tt-pop { from { transform: scale(.6); opacity: 0 } 70% { transform: scale(1.08) } to { transform: none; opacity: 1 } }
        @keyframes gb-tt-up { from { transform: translateY(100%) } to { transform: none } }
        .gb-tt-fade { animation: gb-tt-fade 240ms ease both }
        .gb-tt-sheet { animation: gb-tt-up 320ms var(--gb-ease-drawer) both }
        .gb-tt-load { animation: gb-tt-load 1s ease-in-out infinite }
        .gb-tt-breathe { display: inline-block; animation: gb-tt-breathe 1.2s ease-in-out infinite }
        .gb-tt-pop { display: inline-block; animation: gb-tt-pop 420ms var(--gb-ease-out) both }
        @keyframes gb-tt-lift { to { transform: translateY(-160%); opacity: 0 } }
        .gb-tt-promo { animation: gb-tt-drop 420ms var(--gb-ease-out) both }
        .gb-tt-promo.is-out { animation: gb-tt-lift 380ms var(--gb-ease-out) forwards; pointer-events: none }
        @media (prefers-reduced-motion: reduce) {
          .gb-tt-fade, .gb-tt-sheet, .gb-tt-load, .gb-tt-breathe, .gb-tt-pop, .gb-tt-promo { animation: none }
          .gb-tt-promo.is-out { visibility: hidden }
        }
      `}</style>
    </div>
  );
}
