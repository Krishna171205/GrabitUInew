'use client';
/** Pieces the table page and its sheets share: sheet shell, Wi-Fi, feedback, Google review link, icons. */
import { useEffect, useState, type ReactNode } from 'react';
import { MS } from '@/components/gb/kit';
import { useBodyScrollLock } from '@/lib/useBodyScrollLock';
import { WalletButtons } from '@/components/gb/WalletButtons';
import type { StampStatus } from '@/lib/loyalty';

/** Google's "G", in its four colours. */
export const GoogleG = (
  <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.7 13.3l7.8 6c1.9-5.6 7.2-9.8 13.5-9.8Z" />
    <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.5 5.8c4.4-4 6.8-10 6.8-17.2Z" />
    <path fill="#FBBC05" d="M10.5 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.8-4.7l-7.8-6A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.7l7.9-6Z" />
    <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.2-13.5-9.9l-7.9 6C6.6 42.6 14.6 48 24 48Z" />
  </svg>
);

export const InstagramIcon = (
  <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
    <defs><radialGradient id="ig" cx="30%" cy="107%" r="140%"><stop offset="0" stopColor="#FED576" /><stop offset=".26" stopColor="#F47133" /><stop offset=".61" stopColor="#BC3081" /><stop offset="1" stopColor="#4C63D2" /></radialGradient></defs>
    <rect width="24" height="24" rx="6.5" fill="url(#ig)" />
    <rect x="5" y="5" width="14" height="14" rx="4.2" fill="none" stroke="#fff" strokeWidth="1.7" />
    <circle cx="12" cy="12" r="3.3" fill="none" stroke="#fff" strokeWidth="1.7" />
    <circle cx="16.4" cy="7.6" r="1" fill="#fff" />
  </svg>
);

/** The cafe's Google "write a review" link, offered to every guest (no rating gate). Null when no Place ID is set. */
export function useGoogleReviewUrl(slug: string) {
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

export function Logo({ cafeName, logoUrl, size, ring }: { cafeName: string; logoUrl?: string | null; size: number; ring?: string | null }) {
  return (
    <span style={{ width: size, height: size, flex: 'none', borderRadius: '50%', background: '#fff', display: 'grid', placeItems: 'center', overflow: 'hidden', border: `3px solid ${ring ?? '#fff'}`, boxShadow: '0 8px 20px -10px rgba(15,23,42,.45)' }}>
      {logoUrl
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={logoUrl} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        : <span style={{ fontSize: size * 0.42, fontWeight: 800, color: 'var(--gb-primary)' }}>{cafeName.trim().charAt(0).toUpperCase()}</span>}
    </span>
  );
}

/** A bottom sheet over the dimmed page. */
export function Sheet({ onClose, children, tall }: { onClose: () => void; children: ReactNode; tall?: boolean }) {
  useBodyScrollLock();
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  // iOS Safari doesn't shrink the page for the keyboard: lift the sheet by what the keyboard covers, and cap it to what is left.
  const [kb, setKb] = useState(0);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const sync = () => setKb(Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop)));
    sync();
    // iOS can skip the resize when the keyboard goes away: look again once focus has left a field.
    const onOut = () => window.setTimeout(sync, 300);
    document.addEventListener('focusout', onOut);
    vv.addEventListener('resize', sync);
    vv.addEventListener('scroll', sync);
    return () => { document.removeEventListener('focusout', onOut); vv.removeEventListener('resize', sync); vv.removeEventListener('scroll', sync); };
  }, []);
  return (
    <div style={{ position: 'fixed', inset: `0 0 ${kb}px`, zIndex: 90, display: 'flex', alignItems: 'flex-end', justifyContent: 'center' }}>
      <div className="gb-tt-fade" onClick={onClose} style={{ position: 'absolute', inset: 0, background: 'rgba(15,23,42,.45)' }} />
      <div role="dialog" aria-modal="true" className="gb-tt-sheet" onPointerDown={(e) => { if ((e.target as HTMLElement).closest('button')) e.preventDefault(); /* tapping a button must not blur the field: the keyboard would drop and the sheet move out from under the tap */ }} style={{ position: 'relative', width: '100%', maxWidth: 480, minHeight: tall ? '78dvh' : undefined, maxHeight: kb ? '100%' : '92dvh', overflowY: 'auto', background: tall ? 'var(--gb-surface)' : '#fff', borderRadius: '24px 24px 0 0', padding: '10px 20px calc(24px + env(safe-area-inset-bottom))', display: 'flex', flexDirection: 'column' }}>
        <span aria-hidden style={{ alignSelf: 'center', width: 38, height: 4, borderRadius: 2, background: 'var(--gb-line-2)', marginBottom: 10 }} />
        <button type="button" onClick={onClose} aria-label="Close" style={{ position: 'absolute', top: 12, right: 12, width: 36, height: 36, borderRadius: '50%', border: 'none', background: 'var(--gb-line)', display: 'grid', placeItems: 'center', cursor: 'pointer' }}>
          <MS name="close" size={18} color="var(--gb-text)" />
        </button>
        {children}
      </div>
    </div>
  );
}

export function WifiSheet({ cafeName, wifi, onClose }: { cafeName: string; wifi: { ssid: string; password: string | null }; onClose: () => void }) {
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

export function WifiConnectSheet({ wifi, onClose, justCopied = false }: { wifi: { ssid: string; password: string | null }; onClose: () => void; justCopied?: boolean }) {
  // justCopied: the tap that opened the sheet already put the password on the clipboard.
  const [copied, setCopied] = useState(justCopied);
  async function copy() {
    try {
      await navigator.clipboard.writeText(wifi.password!);
      setCopied(true);
    } catch { /* clipboard unavailable: the password is shown, long-press to copy */ }
  }
  return (
    <Sheet onClose={onClose}>
      <style>{SHEET_CSS}</style>
      <div style={{ display: 'grid', gap: 8, textAlign: 'center', justifyItems: 'center', paddingTop: 8 }}>
        <span style={{ width: 60, height: 60, borderRadius: 16, background: 'var(--gb-primary-soft)', display: 'grid', placeItems: 'center' }}>
          <MS name="wifi" size={32} color="var(--gb-primary)" />
        </span>
        <b style={{ marginTop: 8, fontSize: 20, fontWeight: 800, color: 'var(--gb-text-strong)' }}>Connect to Wi-Fi</b>
        <span style={{ fontSize: 14, color: 'var(--gb-muted)' }}>Switch to the cafe Wi-Fi for a faster experience</span>
      </div>
      <div style={{ marginTop: 18, display: 'grid', gap: 12, justifyItems: 'center', background: 'var(--gb-line)', borderRadius: 14, padding: '16px 14px', textAlign: 'center' }}>
        <b style={{ fontSize: 16, color: 'var(--gb-text-strong)', overflowWrap: 'anywhere' }}>{wifi.ssid}</b>
        {wifi.password ? (
          <button type="button" onClick={copy} className="gb-press" aria-label="Copy password" style={{ display: 'flex', alignItems: 'center', gap: 10, minHeight: 44, maxWidth: '100%', padding: '0 16px', borderRadius: 10, border: '1px solid var(--gb-line-2)', background: '#fff', fontSize: 15, color: 'var(--gb-text-strong)', cursor: 'pointer' }}>
            <span style={{ overflowWrap: 'anywhere' }}>Password - {wifi.password}</span>
            <MS name={copied ? 'check' : 'content_copy'} size={18} color="var(--gb-primary)" />
          </button>
        ) : (
          <span style={{ fontSize: 14, color: 'var(--gb-muted)' }}>Open network, no password</span>
        )}
      </div>
      {wifi.password && (
        <small aria-live="polite" style={{ marginTop: 12, textAlign: 'center', fontSize: 13, color: 'var(--gb-muted)' }}>
          {copied ? 'Password copied. ' : ''}Open Wi-Fi settings, pick {wifi.ssid} and paste.
        </small>
      )}
      <button type="button" onClick={onClose} className="gb-press" style={{ marginTop: 16, minHeight: 50, borderRadius: 14, border: 'none', background: 'var(--gb-primary)', color: '#fff', fontSize: 16, fontWeight: 800, cursor: 'pointer' }}>
        Okay
      </button>
    </Sheet>
  );
}

export function FeedbackSheet({ slug, cafeName, logoUrl, ring, tableCode, onClose, endpoint }: { endpoint?: string; slug: string; cafeName: string; logoUrl?: string | null; ring?: string | null; tableCode: string | null; onClose: () => void }) {
  const [rating, setRating] = useState(0);
  const [text, setText] = useState('');
  const [state, setState] = useState<'edit' | 'sending' | 'error'>('edit');
  const [sent, setSent] = useState(false);

  async function send() {
    setState('sending');
    try {
      const r = await fetch(endpoint ?? `/api/proxy/grabit/cafes/${encodeURIComponent(slug)}/table-feedback`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ rating, comment: text.trim() || null, ...(endpoint ? {} : { table_code: tableCode }) }),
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

export function StampBlock({ stamp, slug }: { stamp: StampStatus; slug: string }) {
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

/** Keyframes + reduced-motion rules the sheets above rely on. Render once next to any sheet. */
export const SHEET_CSS = `
  @keyframes gb-tt-fade { from { opacity: 0 } to { opacity: 1 } }
  @keyframes gb-tt-pop { from { transform: scale(.6); opacity: 0 } 70% { transform: scale(1.08) } to { transform: none; opacity: 1 } }
  @keyframes gb-tt-up { from { transform: translateY(100%) } to { transform: none } }
  .gb-tt-fade { animation: gb-tt-fade 240ms ease both }
  .gb-tt-sheet { animation: gb-tt-up 320ms var(--gb-ease-drawer) both }
  .gb-tt-pop { display: inline-block; animation: gb-tt-pop 420ms var(--gb-ease-out) both }
  @media (prefers-reduced-motion: reduce) { .gb-tt-fade, .gb-tt-sheet, .gb-tt-pop { animation: none } }
`;
