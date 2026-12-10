'use client';
/** First page of a browse-only cafe's NFC tag (/{slug}, or /{slug}?t=<code>): a short branded loading
 *  screen, then the cafe's own page. One big card opens the menu (TablePage in browse-only mode); the
 *  other things to do at the cafe sit in one list. Rows whose data the cafe has not set are hidden.
 *  The cafe's brand colour is the accent, so every cafe's page looks like theirs. */
import { useEffect, useState, type ReactNode } from 'react';
import { MS } from '@/components/gb/kit';
import { useCafePath } from '@/lib/skinContext';
import type { StampStatus } from '@/lib/loyalty';
import type { GrabbitMenuItem } from '@gradient365/gradient-commons';
import { FeedbackSheet, GoogleG, InstagramIcon, Logo, SHEET_CSS, StampBlock, WifiSheet } from './DineInParts';

const HEX = /^#[0-9a-f]{6}$/i;
const SPLASH_MS = 1200;
const INK = '#0C2530';

export type CafeHours = { day_of_week: number; opens: string; closes: string };

/** Black or white, whichever reads on the accent. */
function onColor(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.45 ? INK : '#fff';
}

const clock = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'AM' : 'PM'}`;
};

/** "Open until 10 PM" / "Opens 9 AM" / "Closed today", in the cafe's own timezone (India). */
function openStatus(hours: CafeHours[] | undefined): { open: boolean; text: string } | null {
  if (!hours?.length) return null;
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map((x) => [x.type, x.value]));
  const dow = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday) + 1;
  const now = `${p.hour}:${p.minute}`;
  const today = hours.find((h) => h.day_of_week === dow);
  if (!today) return { open: false, text: 'Closed today' };
  if (now >= today.opens.slice(0, 5) && now < today.closes.slice(0, 5)) return { open: true, text: `Open until ${clock(today.closes)}` };
  return now < today.opens.slice(0, 5) ? { open: false, text: `Opens ${clock(today.opens)}` } : { open: false, text: 'Closed for today' };
}

function Splash({ cafeName, logoUrl, ring, accent }: { cafeName: string; logoUrl?: string | null; ring?: string | null; accent: string }) {
  return (
    <div className="gb-shell gb-tt-fade" role="status" aria-label={`Opening ${cafeName}`} style={{ minHeight: '100dvh', display: 'grid', alignContent: 'center', justifyItems: 'center', gap: 12, background: INK, position: 'relative' }}>
      <span className="gb-tt-breathe"><Logo cafeName={cafeName} logoUrl={logoUrl} size={84} ring={ring} /></span>
      <b style={{ fontSize: 19, fontWeight: 800, color: '#fff', padding: '0 24px', textAlign: 'center' }}>{cafeName}</b>
      <span style={{ width: 96, height: 3, marginTop: 4, borderRadius: 2, background: 'rgba(255,255,255,.18)', overflow: 'hidden' }}>
        <i className="gb-tt-load" style={{ display: 'block', width: '40%', height: '100%', borderRadius: 2, background: accent }} />
      </span>
      <small style={{ position: 'absolute', bottom: 'calc(28px + env(safe-area-inset-bottom))', fontSize: 12.5, color: 'rgba(255,255,255,.6)', fontWeight: 600 }}>
        Powered by <b style={{ color: '#fff' }}>Grabbit</b>
      </small>
    </div>
  );
}

type Row = { key: string; title: string; sub: string; icon: ReactNode; tint: string; onClick?: () => void; href?: string; external?: boolean };

export default function DineInLanding({ slug, cafeName, logoUrl, coverUrl, bio, brandColor, instagramHandle, table, tableCode, stamp, onMenu, skipSplash, items, hours, address, lat, lng, reviewUrl, wifi }: {
  slug: string; cafeName: string; logoUrl?: string | null; coverUrl?: string | null; bio?: string | null; brandColor?: string | null;
  instagramHandle?: string | null; table?: string | null; tableCode: string | null; stamp?: StampStatus | null; onMenu: () => void; skipSplash?: boolean;
  items: GrabbitMenuItem[]; hours?: CafeHours[]; address?: string | null; lat?: number | null; lng?: number | null;
  /** Google review link and Wi-Fi, from the cafe's own data; a row is hidden when its data is null. */
  reviewUrl?: string | null; wifi?: { ssid: string; password: string | null } | null;
}) {
  const accent = brandColor && HEX.test(brandColor) ? brandColor : '#0055D4';
  const onAccent = onColor(accent);
  const ring = brandColor && HEX.test(brandColor) ? brandColor : null;
  const cafePath = useCafePath(slug);
  const googleReviewUrl = reviewUrl;
  const [splash, setSplash] = useState(!skipSplash);
  const [sheet, setSheet] = useState<'wifi' | 'feedback' | null>(null);
  const insta = instagramHandle?.trim().replace(/^@/, '');

  useEffect(() => {
    const a = setTimeout(() => setSplash(false), SPLASH_MS);
    return () => clearTimeout(a);
  }, []);

  if (splash) return <Splash cafeName={cafeName} logoUrl={logoUrl} ring={ring} accent={accent} />;

  const dishes = items.filter((i) => i.is_available && i.category !== 'addons');
  const groups = [...new Set(dishes.map((i) => i.subcategory_name).filter((n): n is string => !!n))];
  const menuLine = groups.length > 1 ? `${groups.slice(0, -1).join(', ')} and ${groups[groups.length - 1]}` : groups[0] ?? '';
  const status = openStatus(hours);

  const rows: Row[] = [
    ...(wifi ? [{ key: 'wifi', title: 'Connect to Wi-Fi', sub: 'Network and password, one tap to copy', icon: <MS name="wifi" size={22} />, tint: '#E3F1FF', onClick: () => setSheet('wifi') }] : []),
    ...(googleReviewUrl ? [{ key: 'google', title: 'Review us on Google', sub: 'Takes ten seconds', icon: GoogleG, tint: '#fff', href: googleReviewUrl, external: true }] : []),
    { key: 'feedback', title: 'Help us improve', sub: 'So we can serve you better next time', icon: <MS name="chat_bubble" size={21} fill />, tint: '#EFE9FF', onClick: () => setSheet('feedback') },
    { key: 'games', title: 'Play while you wait', sub: 'Ludo, tic-tac-toe, 2048 and sudoku', icon: <MS name="grid_view" size={22} fill />, tint: '#FFF0CF', href: cafePath('/play') },
  ];
  const rowInner = (r: Row) => (
    <>
      <span style={{ width: 42, height: 42, flex: 'none', borderRadius: 13, display: 'grid', placeItems: 'center', background: r.tint, color: INK, boxShadow: 'inset 0 0 0 1px rgba(12,37,48,.08)' }}>{r.icon}</span>
      <span style={{ flex: 1, minWidth: 0, display: 'grid', gap: 1 }}>
        <b style={{ fontSize: 15.5, fontWeight: 700, color: INK, lineHeight: '20px' }}>{r.title}</b>
        <small style={{ fontSize: 12.5, color: '#5B6B73', fontWeight: 500, lineHeight: '17px' }}>{r.sub}</small>
      </span>
      <MS name="chevron_right" size={20} color="#9AA7AD" />
    </>
  );
  const rowStyle = { display: 'flex', alignItems: 'center', gap: 14, width: '100%', minHeight: 68, padding: '12px 16px', background: 'transparent', border: 0, textAlign: 'left' as const, textDecoration: 'none', cursor: 'pointer', fontFamily: 'inherit' };

  return (
    <div className="gb-shell gb-tt-fade" style={{ background: '#F3F5F5', minHeight: '100dvh', display: 'flex', flexDirection: 'column', paddingBottom: 'calc(12px + env(safe-area-inset-bottom))' }}>
      {/* Hero: the cafe's own photo, a slow push-in as the page opens, name and status sitting on it. */}
      <header style={{ position: 'relative', flex: '1 0 auto', minHeight: 250, maxHeight: 440, overflow: 'hidden', background: INK }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {coverUrl && <img className="gb-tt-push" src={coverUrl} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />}
        <div aria-hidden style={{ position: 'absolute', inset: 0, background: `linear-gradient(180deg, rgba(5,22,28,.35) 0%, rgba(5,22,28,0) 30%, color-mix(in srgb, ${accent} 12%, #05161C) 100%)`, opacity: 0.96 }} />
        {table && (
          <span style={{ position: 'absolute', top: 'calc(14px + env(safe-area-inset-top))', right: 14, background: 'rgba(255,255,255,.92)', color: INK, fontSize: 13, fontWeight: 800, padding: '6px 12px', borderRadius: 999 }}>Table {table}</span>
        )}
        <div style={{ position: 'absolute', left: 20, right: 20, bottom: 52, display: 'grid', gap: 10, justifyItems: 'start' }}>
          <Logo cafeName={cafeName} logoUrl={logoUrl} size={64} ring="#fff" />
          <h1 style={{ margin: 0, fontSize: 34, lineHeight: 1.04, fontWeight: 800, letterSpacing: '-0.025em', color: '#fff', textWrap: 'balance' as never }}>{cafeName}</h1>
          <p style={{ margin: 0, fontSize: 15, lineHeight: 1.4, fontWeight: 500, color: 'rgba(255,255,255,.86)', maxWidth: 320 }}>{bio || 'The menu, Wi-Fi and more, right from your phone.'}</p>
          {status && (
            <span style={{ display: 'inline-flex', alignItems: 'center', gap: 8, padding: '6px 12px 6px 10px', borderRadius: 999, background: 'rgba(255,255,255,.16)', backdropFilter: 'blur(8px)', WebkitBackdropFilter: 'blur(8px)', color: '#fff', fontSize: 13, fontWeight: 700 }}>
              <i style={{ width: 8, height: 8, borderRadius: '50%', background: status.open ? '#34D27B' : '#F5A524' }} />
              {status.text}
            </span>
          )}
        </div>
      </header>

      <main style={{ position: 'relative', marginTop: -28, borderRadius: '28px 28px 0 0', background: '#F3F5F5', padding: '16px 16px 0', display: 'grid', gap: 10, flex: 1, alignContent: 'start' }}>
        {/* The one big action. */}
        <button type="button" onClick={onMenu} className="gb-press" style={{ position: 'relative', overflow: 'hidden', display: 'grid', gap: 6, width: '100%', textAlign: 'left', border: 0, borderRadius: 24, padding: '20px 20px 18px', cursor: 'pointer', fontFamily: 'inherit', color: onAccent, background: `linear-gradient(135deg, ${accent} 0%, color-mix(in srgb, ${accent} 80%, #000) 100%)`, boxShadow: `0 18px 32px -18px color-mix(in srgb, ${accent} 80%, #000)` }}>
          <span style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
            <b style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: '28px' }}>See the menu</b>
            <span style={{ width: 40, height: 40, borderRadius: '50%', display: 'grid', placeItems: 'center', background: onAccent === '#fff' ? 'rgba(255,255,255,.2)' : 'rgba(12,37,48,.12)' }}><MS name="arrow_forward" size={22} color={onAccent} /></span>
          </span>
          {menuLine && <span style={{ fontSize: 14, fontWeight: 500, opacity: 0.88, lineHeight: 1.4 }}>{menuLine}</span>}
        </button>

        {stamp && <div style={{ margin: '0 -16px' }}><StampBlock stamp={stamp} slug={slug} /></div>}

        <ul style={{ listStyle: 'none', margin: 0, padding: 0, background: '#fff', borderRadius: 22, boxShadow: '0 1px 0 rgba(12,37,48,.06), 0 10px 24px -18px rgba(12,37,48,.35)', overflow: 'hidden' }}>
          {rows.map((r, n) => (
            <li key={r.key} style={{ borderTop: n ? '1px solid #EBEFF0' : undefined }}>
              {r.href
                ? <a href={r.href} target={r.external ? '_blank' : undefined} rel={r.external ? 'noopener noreferrer' : undefined} className="gb-press" style={rowStyle}>{rowInner(r)}</a>
                : <button type="button" onClick={r.onClick} className="gb-press" style={rowStyle}>{rowInner(r)}</button>}
            </li>
          ))}
        </ul>

        {(address || insta) && (
          <section aria-label="Visit" style={{ display: 'grid', gap: 12, padding: '4px 4px 0' }}>
            {insta && (
              <a href={`https://instagram.com/${encodeURIComponent(insta)}`} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', gap: 10, color: INK, fontSize: 13.5, fontWeight: 700, textDecoration: 'none', width: 'fit-content', justifySelf: 'center', minHeight: 44 }}>
                <span style={{ color: '#C13584', display: 'grid' }}>{InstagramIcon}</span>
                Follow @{insta}
              </a>
            )}
            {address && (
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                <MS name="location_on" size={20} fill color={INK} />
                <span style={{ flex: 1, minWidth: 0, fontSize: 13.5, lineHeight: 1.45, color: '#46565E', fontWeight: 500 }}>{address}</span>
                {lat != null && lng != null && (
                  <a href={`https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`} target="_blank" rel="noopener noreferrer" style={{ flex: 'none', padding: '7px 14px', borderRadius: 999, border: `1.5px solid ${INK}`, color: INK, fontSize: 13, fontWeight: 700, textDecoration: 'none' }}>Directions</a>
                )}
              </div>
            )}
          </section>
        )}

        <small style={{ textAlign: 'center', fontSize: 12, color: '#7B8A91', fontWeight: 600, padding: '4px 0 0' }}>Powered by <b style={{ color: INK }}>Grabbit</b></small>
      </main>

      {sheet === 'wifi' && wifi && <WifiSheet cafeName={cafeName} wifi={wifi} onClose={() => setSheet(null)} />}
      {sheet === 'feedback' && <FeedbackSheet endpoint={`/api/cafe-feedback/${encodeURIComponent(slug)}`} slug={slug} cafeName={cafeName} logoUrl={logoUrl} ring={ring} tableCode={tableCode} onClose={() => setSheet(null)} />}

      <style>{`${SHEET_CSS}
        @keyframes gb-tt-load { 0% { transform: translateX(-100%) } 100% { transform: translateX(250%) } }
        @keyframes gb-tt-breathe { 0%, 100% { transform: scale(1) } 50% { transform: scale(1.05) } }
        @keyframes gb-tt-push { from { transform: scale(1.12) } to { transform: scale(1) } }
        .gb-tt-load { animation: gb-tt-load 1s ease-in-out infinite }
        .gb-tt-breathe { display: inline-block; animation: gb-tt-breathe 1.2s ease-in-out infinite }
        .gb-tt-push { animation: gb-tt-push 1600ms cubic-bezier(.2,.8,.2,1) both }
        @media (prefers-reduced-motion: reduce) { .gb-tt-load, .gb-tt-breathe, .gb-tt-push { animation: none } }
      `}</style>
    </div>
  );
}
