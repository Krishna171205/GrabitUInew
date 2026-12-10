'use client';
/** The table guest's page (/{slug}?t=<code>): offers, quick bites, the menu as category rows,
 *  and a floating order pill that opens the assistance sheet. Cart and item-options flows
 *  belong to MenuClient and come in through onAdd / onOpen. */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type { GrabbitMenuCategory, GrabbitMenuItem } from '@gradient365/gradient-commons';
import { MS } from '@/components/gb/kit';
import { inr } from '@/components/gb/format';
import { offerHeadline, offerTerms, type GrabbitOffer } from '@/components/gb/offers';
import { useCafeWifi } from '@/components/gb/WifiCard';
import { useTableRequests, type Kind } from '@/components/gb/TableHelp';
import { CafeSoldBy } from '@/components/gb/CafeSoldBy';
import { menuImageSrc, hasRealPhoto } from '@/lib/menu-image';
import { splitNutrition } from '@/lib/nutrition';
import { useSkin, useCafePath } from '@/lib/skinContext';
import { useBodyScrollLock } from '@/lib/useBodyScrollLock';
import type { StampStatus } from '@/lib/loyalty';
import { FeedbackSheet, GoogleG, InstagramIcon, SHEET_CSS, StampBlock, WifiSheet, useGoogleReviewUrl } from './DineInParts';

const CATEGORY_LABELS: Record<GrabbitMenuCategory, string> = {
  drinks: 'Drinks', food: 'Food', specials: 'Specials', desserts: 'Desserts', addons: 'Add-ons',
};
const CHIP = { background: '#F1F1F2', border: '1px solid #1E1E20', color: '#131316' } as const;
const SERIF = 'var(--gb-serif)';
const HAND = 'var(--font-caveat), var(--gb-serif)';

export type TableCafe = {
  name: string; logo_url?: string | null; brand_color?: string | null; instagram_handle?: string | null;
  address?: string | null; legal_name?: string | null; fssai_number?: string | null;
  table_service_enabled?: boolean | null; table_call_waiter?: boolean | null; table_call_water?: boolean | null;
  table_call_cutlery?: boolean | null; table_call_bill?: boolean | null; quick_bite_ids?: number[] | null;
};

type Item = GrabbitMenuItem;

const icon = (d: string, size = 20, sw = 1.7) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const ICONS = {
  back: 'M19 12H5M11 6l-6 6 6 6',
  bell: 'M4 18h16M6 18a6 6 0 0 1 12 0M12 8V6M10 6h4',
  bill: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  wifi: 'M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19h.01',
  waiter: 'M3 15h18M5 15a7 7 0 0 1 14 0M12 8V6M10 6h4M4 19c3 1 6 1 8 0l5-2',
  water: 'M6 4h12l-1.5 16h-9zM7 9h10',
  cutlery: 'M7 3v8M5 3v5a2 2 0 0 0 4 0V3M7 11v10M17 3c-2 2-2.5 5 0 8v10',
  feedback: 'M4 5h16v11H9l-5 4z',
  games: 'M5.5 4h4a1.5 1.5 0 0 1 1.5 1.5v4a1.5 1.5 0 0 1-1.5 1.5h-4A1.5 1.5 0 0 1 4 9.5v-4A1.5 1.5 0 0 1 5.5 4zM14.5 4h4A1.5 1.5 0 0 1 20 5.5v4a1.5 1.5 0 0 1-1.5 1.5h-4A1.5 1.5 0 0 1 13 9.5v-4A1.5 1.5 0 0 1 14.5 4zM5.5 13h4a1.5 1.5 0 0 1 1.5 1.5v4A1.5 1.5 0 0 1 9.5 20h-4A1.5 1.5 0 0 1 4 18.5v-4A1.5 1.5 0 0 1 5.5 13zM14.5 13h4a1.5 1.5 0 0 1 1.5 1.5v4a1.5 1.5 0 0 1-1.5 1.5h-4a1.5 1.5 0 0 1-1.5-1.5v-4a1.5 1.5 0 0 1 1.5-1.5z',
  up: 'M6 15l6-6 6 6',
  check: 'M5 12.5l4.5 4.5L19 7.5',
};

const hasEgg = (i: Item) => (i.dietary ?? []).includes('contains_egg') || (i.allergens ?? []).includes('eggs');
type MarkKind = 'veg' | 'non' | 'egg' | null;
const kindOf = (i: Item): MarkKind => (hasEgg(i) ? 'egg' : i.is_veg === true ? 'veg' : i.is_veg === false ? 'non' : null);
const MARK_LABEL = { veg: 'Vegetarian', non: 'Non-vegetarian', egg: 'Contains egg' } as const;
/** Veg: green dot in a green square. Non-veg: red triangle in a red square. Egg: yellow dot in a yellow square. */
function Mark({ kind }: { kind: MarkKind }) {
  if (!kind) return null;
  const c = kind === 'veg' ? '#3E8E4E' : kind === 'non' ? '#C0392B' : '#E0A100';
  return (
    <span role="img" aria-label={MARK_LABEL[kind]} style={{ width: 14, height: 14, flex: 'none', border: `1.5px solid ${c}`, borderRadius: 3, background: '#fff', display: 'inline-grid', placeItems: 'center' }}>
      {kind === 'non'
        ? <svg width="7" height="7" viewBox="0 0 8 8" aria-hidden="true"><path d="M4 .5 7.6 7.2H.4z" fill={c} /></svg>
        : <span style={{ width: 6, height: 6, borderRadius: '50%', background: c }} />}
    </span>
  );
}

const keyOf = (i: Item) => i.subcategory_name || CATEGORY_LABELS[i.category];

/** The item's own photo, or the shared placeholder every other Grabbit menu screen uses (a cafe's own art when it has some). */
function Photo({ item, skin, sizes }: { item: Item; skin: string | undefined; sizes: string }) {
  return <Image src={menuImageSrc(item.image_url, skin)} alt="" fill sizes={sizes} style={{ objectFit: 'cover' }} />;
}

/** Quantity stepper: the "Add" button turns into  -  n  +  once the dish is in the cart, like everywhere else on Grabbit. */
function Stepper({ qty, name, onQty, h = 32 }: { qty: number; name: string; onQty: (q: number) => void; h?: number }) {
  const b = { width: h + 4, height: h, border: 0, background: 'none', display: 'grid', placeItems: 'center', cursor: 'pointer', color: '#131316', fontSize: 20, fontWeight: 500, lineHeight: 1, padding: 0, fontFamily: 'inherit' } as const;
  return (
    <span role="group" aria-label={`${name} quantity`} style={{ ...CHIP, display: 'inline-flex', alignItems: 'center', height: h, borderRadius: h > 32 ? 10 : 8 }}>
      <button type="button" aria-label={`Remove one ${name}`} onClick={() => onQty(qty - 1)} style={b}>{'\u2212'}</button>
      <b aria-live="polite" style={{ minWidth: 22, textAlign: 'center', fontSize: 14, fontWeight: 700 }}>{qty}</b>
      <button type="button" aria-label={`Add one ${name}`} onClick={() => onQty(qty + 1)} style={b}>+</button>
    </span>
  );
}

function QuickBites({ items, skin, onAdd, qtyOf, onQty, browse }: { browse?: boolean; items: Item[]; skin: string | undefined; onAdd: (i: Item) => void; qtyOf: (id: number) => number; onQty: (id: number, q: number) => void }) {
  const rail = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = rail.current;
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    let raf = 0;
    const update = () => {
      raf = 0;
      const c = el.scrollLeft + el.clientWidth / 2;
      for (const s of Array.from(el.children) as HTMLElement[]) {
        // District's coverflow, without 3D: side dishes sit back (smaller, washed out) and tuck in towards the
        // middle one, so a slice of both neighbours shows on each side.
        const step = s.offsetWidth + 60;
        const dx = s.offsetLeft + s.offsetWidth / 2 - c;
        const d = Math.min(1, Math.abs(dx) / step);
        s.style.transform = `translateX(${(-Math.sign(dx) * Math.min(Math.abs(dx), step) * 0.27).toFixed(1)}px) scale(${1 - 0.25 * d})`;
        const wash = s.querySelector<HTMLElement>('[data-wash]');
        const meta = s.querySelector<HTMLElement>('[data-meta]');
        if (wash) wash.style.opacity = String(0.6 * d);
        if (meta) { meta.style.opacity = String(1 - 0.7 * d); meta.style.pointerEvents = d > 0.5 ? 'none' : 'auto'; }
      }
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(update); };
    update();
    el.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => { el.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll); if (raf) cancelAnimationFrame(raf); };
  }, [items.length]);

  // One controller for every way the rail moves, so they cannot fight each other:
  //  - the guest swipes: the browser's own snap carries it, and 160ms after they let go a rail left between two
  //    dishes settles on the nearest one;
  //  - every 3.4s the rail turns to the next dish by itself (snap switched off for the glide so the browser's snap
  //    cannot pull it back mid-way), pausing 7s after any touch, while the tab is hidden or the rail is off screen,
  //    and not at all for guests who ask for reduced motion.
  useEffect(() => {
    const el = rail.current;
    if (!el || items.length < 2) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const kids = () => Array.from(el.children) as HTMLElement[];
    const centreOf = (k: HTMLElement) => k.offsetLeft + k.offsetWidth / 2 - el.clientWidth / 2;
    const nearest = () => {
      const c = el.scrollLeft + el.clientWidth / 2;
      return kids().reduce((b, k, i, all) => (Math.abs(k.offsetLeft + k.offsetWidth / 2 - c) < Math.abs(all[b].offsetLeft + all[b].offsetWidth / 2 - c) ? i : b), 0);
    };
    let user = false;      // a guest gesture is in play (or just ended): only then does a scroll mean "settle me"
    let touching = false;
    let pausedUntil = 0;
    let gliding = 0;       // timestamp until which an automatic glide owns the scroll
    let settleTimer = 0;
    const settle = () => {
      if (touching || Date.now() < gliding) return;
      user = false;
      const want = centreOf(kids()[nearest()]);
      if (Math.abs(el.scrollLeft - want) > 2) el.scrollTo({ left: want, behavior: reduced ? 'auto' : 'smooth' });
    };
    const onScroll = () => { if (!user) return; window.clearTimeout(settleTimer); settleTimer = window.setTimeout(settle, 160); };
    const grab = () => { user = true; touching = true; pausedUntil = Date.now() + 7000; };
    const release = () => { touching = false; onScroll(); };
    const wheel = () => { user = true; pausedUntil = Date.now() + 7000; onScroll(); };
    el.addEventListener('scroll', onScroll, { passive: true });
    el.addEventListener('touchstart', grab, { passive: true });
    el.addEventListener('pointerdown', grab, { passive: true });
    el.addEventListener('wheel', wheel, { passive: true });
    el.addEventListener('keydown', grab);
    el.addEventListener('touchend', release, { passive: true });
    el.addEventListener('touchcancel', release, { passive: true });
    window.addEventListener('pointerup', release, { passive: true });

    const auto = reduced ? 0 : window.setInterval(() => {
      const r = el.getBoundingClientRect();
      if (document.hidden || touching || Date.now() < pausedUntil || r.bottom < 0 || r.top > window.innerHeight) return;
      const all = kids();
      const now = nearest();
      const wrap = now === all.length - 1;
      const left = centreOf(all[wrap ? 0 : now + 1]);
      gliding = Date.now() + 700;
      el.style.scrollSnapType = 'none';
      // Past the last dish, jump back to the first instead of rewinding through all of them.
      el.scrollTo({ left, behavior: wrap ? 'auto' : 'smooth' });
      window.setTimeout(() => { el.style.scrollSnapType = 'x mandatory'; }, 700);
    }, 3400);

    return () => {
      window.clearTimeout(settleTimer);
      if (auto) window.clearInterval(auto);
      el.style.scrollSnapType = 'x mandatory';
      el.removeEventListener('scroll', onScroll);
      el.removeEventListener('touchstart', grab);
      el.removeEventListener('pointerdown', grab);
      el.removeEventListener('wheel', wheel);
      el.removeEventListener('keydown', grab);
      el.removeEventListener('touchend', release);
      el.removeEventListener('touchcancel', release);
      window.removeEventListener('pointerup', release);
    };
  }, [items.length]);

  return (
    <div ref={rail} className="tp-rail" style={{ position: 'relative', display: 'flex', gap: 60, overflowX: 'auto', scrollSnapType: 'x mandatory', padding: '8px 0 16px', scrollbarWidth: 'none', WebkitOverflowScrolling: 'touch' }}>
      {items.map((i, n) => (
        // Widths and the end margins are all percentages of the rail itself, so the first and last card centre
        // exactly whatever the layout viewport is (iOS Safari's vw can differ from the rail's real width).
        <div key={i.id} style={{ flex: 'none', width: 'min(70%, 340px)', scrollSnapAlign: 'center', marginLeft: n === 0 ? 'calc((100% - min(70%, 340px)) / 2)' : 0, marginRight: n === items.length - 1 ? 'calc((100% - min(70%, 340px)) / 2)' : 0, willChange: 'transform' }}>
          <div style={{ position: 'relative', aspectRatio: '33 / 40', borderRadius: 24, overflow: 'hidden', border: '1px solid rgba(0,0,0,.08)', boxShadow: '0 2px 18px #00000026', background: '#EEE' }}>
            <Photo item={i} skin={skin} sizes="340px" />
            <div data-wash aria-hidden style={{ position: 'absolute', inset: 0, background: '#fff', opacity: 0.6, pointerEvents: 'none' }} />
          </div>
          {/* Name, blurb, price and Add sit centred under the photo, and only the card in the middle shows them. */}
          <div data-meta style={{ marginTop: 14, textAlign: 'center', padding: '0 8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, fontSize: 16, fontWeight: 700, lineHeight: '20px', letterSpacing: '-.01em' }}>
              <Mark kind={kindOf(i)} />
              <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{i.name}</span>
            </div>
            {i.description && <p style={{ margin: '4px 0 0', fontSize: 12, lineHeight: '16px', color: 'var(--gb-muted)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{splitNutrition(i.description).text}</p>}
            <div style={{ marginTop: 6, fontSize: 14, fontWeight: 700 }}>{inr(i.price)}</div>
            {browse ? null : qtyOf(i.id) > 0
              ? <span style={{ display: 'inline-block', marginTop: 10 }}><Stepper qty={qtyOf(i.id)} name={i.name} onQty={(q) => onQty(i.id, q)} /></span>
              : <button type="button" onClick={() => onAdd(i)} aria-label={`Add ${i.name} to cart`} style={{ ...CHIP, marginTop: 10, borderRadius: 8, padding: '6px 14px', minHeight: 32, fontWeight: 600, fontSize: 12, lineHeight: '18px', fontFamily: 'inherit', cursor: 'pointer' }}>Add to cart</button>}
          </div>
        </div>
      ))}
    </div>
  );
}

/** Section heading with a rule each side that fades out away from the label, as on District's pages
 *  (1px, white at the outer edge to 24% black beside the text, 24px each side of the words). */
const RULE = 'rgba(0,0,0,.24)'; // District's --color-border-intense (#0000003d)
function Label({ children }: { children: ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', margin: '30px 16px 14px' }}>
      <i style={{ flex: 1, height: 0, borderTop: '1px solid', borderImage: `linear-gradient(90deg, #fff 0%, ${RULE} 100%) 1` }} />
      <span style={{ flex: 'none', padding: '0 24px', fontFamily: HAND, fontSize: 22, lineHeight: '24px' }}>{children}</span>
      <i style={{ flex: 1, height: 0, borderTop: '1px solid', borderImage: `linear-gradient(270deg, #fff 0%, ${RULE} 100%) 1` }} />
    </div>
  );
}

function Book({ label, tilt, onClick }: { label: string; tilt: 'a' | 'b'; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} aria-label={`Open ${label} menu`} className="tp-book"
      style={{ width: 146, height: 189, flex: 'none', border: 0, borderRadius: '6px 10px 10px 6px', cursor: 'pointer', display: 'flex', alignItems: 'flex-end', textAlign: 'left', padding: '0 12px 16px 20px', color: '#fff', fontFamily: SERIF, fontSize: 19, lineHeight: 1.15,
        background: 'linear-gradient(90deg,color-mix(in srgb,var(--gb-primary) 72%,#000) 0 7%,color-mix(in srgb,var(--gb-primary) 86%,#000) 7% 10%,var(--gb-primary) 10%)',
        boxShadow: '0 14px 20px -10px rgba(0,40,120,.55),inset -2px 0 0 rgba(255,255,255,.08)',
        transform: tilt === 'a' ? 'rotate(-2deg) translateX(8px)' : 'rotate(2deg) translateX(-8px) translateY(-2px)' }}>
      {label}
    </button>
  );
}

function Card({ item, skin, qty, onAdd, onQty, onOpen, browse }: { browse?: boolean; item: Item; skin: string | undefined; qty: number; onAdd: () => void; onQty: (q: number) => void; onOpen: () => void }) {
  return (
    <div style={{ flex: 'none', width: 142, scrollSnapAlign: 'start' }}>
      <div style={{ position: 'relative', width: 142, height: 142, borderRadius: 24, overflow: 'hidden', background: '#EEE' }}>
        <button type="button" onClick={onOpen} disabled={browse} aria-label={`${item.name}, details`} style={{ position: 'absolute', inset: 0, border: 0, padding: 0, background: 'none', cursor: browse ? 'default' : 'pointer' }}>
          <Photo item={item} skin={skin} sizes="142px" />
        </button>
        {browse ? null : qty > 0 ? (
          <span style={{ position: 'absolute', right: 8, top: 8 }}><Stepper qty={qty} name={item.name} onQty={onQty} /></span>
        ) : (
          /* 32px visible, 44px hit area */
          <button type="button" onClick={onAdd} aria-label={`Add ${item.name}`} style={{ position: 'absolute', right: 0, top: 0, width: 48, height: 48, border: 0, background: 'none', padding: 0, display: 'grid', placeItems: 'center', cursor: 'pointer' }}>
            <span style={{ ...CHIP, width: 32, height: 32, borderRadius: 8, display: 'grid', placeItems: 'center', fontSize: 22, fontWeight: 700, lineHeight: 1 }}>+</span>
          </button>
        )}
        <span style={{ position: 'absolute', left: 8, bottom: 8, background: '#fff', borderRadius: 3, display: 'inline-flex' }}><Mark kind={kindOf(item)} /></span>
      </div>
      <div style={{ fontSize: 14, fontWeight: 600, lineHeight: '18px', marginTop: 10, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>{item.name}</div>
      <div style={{ fontSize: 14, fontWeight: 500, marginTop: 6 }}>{inr(item.price)}</div>
    </div>
  );
}

function Backdrop({ onClose, children, label }: { onClose: () => void; children: ReactNode; label: string }) {
  useBodyScrollLock();
  useEffect(() => {
    const k = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <>
      <div className="tp-scrim" onClick={onClose} style={{ position: 'fixed', inset: 0, zIndex: 60, background: 'rgba(10,12,20,.45)' }} />
      <div role="dialog" aria-modal="true" aria-label={label} className="tp-sheet" style={{ position: 'fixed', left: 8, right: 8, bottom: 8, margin: '0 auto', maxWidth: 464, zIndex: 61, background: '#fff', borderRadius: 32, padding: '24px 16px calc(16px + env(safe-area-inset-bottom))', border: '1px solid var(--gb-line)', maxHeight: '88dvh', overflowY: 'auto' }}>
        {children}
        <button type="button" onClick={onClose} aria-label="Close" style={{ display: 'grid', placeItems: 'center', width: 44, height: 44, borderRadius: '50%', background: '#F1F1F2', border: 0, margin: '0 auto', cursor: 'pointer' }}>
          <MS name="close" size={20} color="var(--gb-text)" />
        </button>
      </div>
    </>
  );
}

type Opt = { key: string; label: string; icon: ReactNode; on?: () => void; href?: string; external?: boolean; sent?: boolean };

function Group({ title, opts }: { title: string; opts: Opt[] }) {
  if (opts.length === 0) return null;
  return (
    <div style={{ marginBottom: 32 }}>
      <h5 style={{ fontSize: 13, fontWeight: 500, letterSpacing: '.12em', color: '#545459', margin: '0 0 16px 2px', textTransform: 'uppercase' }}>{title}</h5>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        {opts.map((o, n) => {
          const st = { display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '16px 8px', minHeight: 54, borderRadius: 999, background: o.sent ? 'var(--gb-primary-soft)' : '#EBEBEB', border: `1px solid ${o.sent ? 'var(--gb-primary)' : 'var(--gb-line)'}`, color: o.sent ? 'var(--gb-primary)' : '#131316', fontWeight: 500, fontSize: 14, lineHeight: '20px', fontFamily: 'inherit', textDecoration: 'none', cursor: 'pointer', gridColumn: n === opts.length - 1 && opts.length % 2 ? '1 / -1' : undefined } as const;
          const inner = <>{o.sent ? icon(ICONS.check) : o.icon}{o.label}</>;
          return o.href
            ? (o.external
              ? <a key={o.key} href={o.href} target="_blank" rel="noopener noreferrer" style={st}>{inner}</a>
              : <Link key={o.key} href={o.href} style={st}>{inner}</Link>)
            : <button key={o.key} type="button" onClick={o.on} aria-pressed={o.sent} style={st}>{inner}</button>;
        })}
      </div>
    </div>
  );
}

/** Full-screen menu for one top-level category: subcategory tabs, search, veg / non-veg / egg filters, list rows. */
function MenuPage({ cafeName, avail, addons, categories, cat, setCat, qtyOf, onAdd, onQty, onOpen, onBack, skin, browse }: {
  browse?: boolean;
  cafeName: string; avail: Item[]; addons: Item[]; categories: GrabbitMenuCategory[]; cat: GrabbitMenuCategory;
  setCat: (c: GrabbitMenuCategory) => void; qtyOf: (id: number) => number; onAdd: (i: Item) => void; onQty: (id: number, q: number) => void; onOpen: (i: Item) => void; onBack: () => void; skin: string | undefined;
}) {
  useBodyScrollLock();
  const [q, setQ] = useState('');
  const [drop, setDrop] = useState(false);
  const [f, setF] = useState<Set<'veg' | 'non' | 'egg'>>(new Set());
  const [active, setActive] = useState(0);
  // The blue top block slides away while the guest scrolls down and comes back on the first scroll up.
  const [headerHidden, setHeaderHidden] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const top = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);
  const flip = (k: 'veg' | 'non' | 'egg') => setF((p) => { const n = new Set(p); if (n.has(k)) n.delete(k); else n.add(k); return n; });
  // The Veg / Non-veg / Egg strip only earns its row when the menu actually mixes them (an all-veg cafe has nothing to filter).
  const showFilters = avail.some((i) => i.is_veg === true) && avail.some((i) => i.is_veg === false || hasEgg(i));
  const needle = q.trim().toLowerCase();
  const rows = avail.filter((i) => i.category === cat
    && (!needle || i.name.toLowerCase().includes(needle))
    && (f.size === 0 || (f.has('veg') && i.is_veg === true) || (f.has('non') && i.is_veg === false) || (f.has('egg') && hasEgg(i))));
  const subs: { key: string; items: Item[]; hero?: number }[] = [];
  for (const i of rows) {
    const k = i.subcategory_name || CATEGORY_LABELS[i.category];
    let s = subs.find((x) => x.key === k);
    if (!s) { s = { key: k, items: [] }; subs.push(s); }
    s.items.push(i);
  }
  // One wide photo per subcategory: its first bestseller with a photo, else its first item with a photo.
  for (const s of subs) {
    const withPhoto = s.items.filter((i) => hasRealPhoto(i.image_url, skin));
    s.hero = (withPhoto.find((i) => i.is_bestseller) ?? withPhoto[0])?.id;
  }
  // The cafe's stand-alone add-ons (extra cheese, a dip, a water bottle) close every category's page as their own
  // section and tab: no photo, same search and diet filters as the dishes.
  const addonRows = addons.filter((i) => (!needle || i.name.toLowerCase().includes(needle))
    && (f.size === 0 || (f.has('veg') && i.is_veg === true) || (f.has('non') && i.is_veg === false) || (f.has('egg') && hasEgg(i))));
  if (addonRows.length) subs.push({ key: CATEGORY_LABELS.addons, items: addonRows });
  const reduce = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const subKeys = subs.map((x) => x.key).join('|');
  useEffect(() => { setActive(0); root.current?.scrollTo({ top: 0 }); }, [cat]);

  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let last = el.scrollTop;
    const onScroll = () => {
      const y = el.scrollTop;
      const dy = y - last;
      if (y < 60) setHeaderHidden(false);
      else if (dy > 8) setHeaderHidden(true);
      else if (dy < -8) setHeaderHidden(false);
      if (Math.abs(dy) > 8 || y < 60) last = y;
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => el.removeEventListener('scroll', onScroll);
  }, []);

  // Scroll-spy: the active tab is the last heading that has reached the bottom of the sticky block.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const spy = () => {
      const line = el.getBoundingClientRect().top + (top.current?.offsetHeight ?? 0) + 12;
      let idx = 0;
      el.querySelectorAll<HTMLElement>('[data-sub]').forEach((h, n) => { if (h.getBoundingClientRect().top <= line) idx = n; });
      setActive(idx);
    };
    spy();
    el.addEventListener('scroll', spy, { passive: true });
    return () => el.removeEventListener('scroll', spy);
  }, [subKeys]);

  // Keep the active tab in view inside the bar (horizontal only).
  useEffect(() => {
    const b = bar.current;
    const t = b?.children[active] as HTMLElement | undefined;
    if (b && t) b.scrollTo({ left: t.offsetLeft - (b.clientWidth - t.offsetWidth) / 2, behavior: reduce() ? 'auto' : 'smooth' });
  }, [active]);

  const goSub = (n: number) => {
    const el = root.current;
    const h = el?.querySelectorAll<HTMLElement>('[data-sub]')[n];
    if (!el || !h) return;
    const delta = h.getBoundingClientRect().top - el.getBoundingClientRect().top - (top.current?.offsetHeight ?? 0) - 4;
    el.scrollTo({ top: el.scrollTop + delta, behavior: reduce() ? 'auto' : 'smooth' });
  };

  const chip = (k: 'veg' | 'non' | 'egg', label: string) => (
    <button key={k} type="button" aria-pressed={f.has(k)} onClick={() => flip(k)} style={{ height: 32, minWidth: 44, padding: '0 12px', borderRadius: 8, border: `1px solid ${f.has(k) ? '#1E1E20' : 'var(--gb-line)'}`, background: f.has(k) ? '#F1F1F2' : '#fff', fontWeight: 600, fontSize: 12, fontFamily: 'inherit', cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6, color: '#131316' }}>
      <Mark kind={k} />{label}
    </button>
  );
  const pill = { height: 40, borderRadius: 999, padding: '0 14px', display: 'inline-flex', alignItems: 'center', gap: 8, background: 'rgba(0,0,0,.07)', border: 0, fontWeight: 600, fontSize: 14, fontFamily: 'inherit', color: '#131316' } as const;
  return (
    <div ref={root} className="tp-menu" role="dialog" aria-label={`${CATEGORY_LABELS[cat]} menu`} style={{ position: 'fixed', inset: 0, zIndex: 25, background: '#fff', overflowY: 'auto' }}>
      <div style={{ maxWidth: 480, margin: '0 auto' }}>
        <div ref={top} style={{ position: 'sticky', top: 0, zIndex: 2, transform: headerHidden ? 'translateY(-110%)' : 'none', transition: reduce() ? 'none' : 'transform .28s cubic-bezier(.2,.8,.2,1)' }}>
          <div style={{ background: '#DCE8FB', borderRadius: '0 0 24px 24px', boxShadow: '0 10px 20px -16px rgba(0,0,0,.4)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, padding: 'calc(10px + env(safe-area-inset-top)) 8px 6px' }}>
              <button type="button" onClick={onBack} aria-label="Back" style={{ width: 44, height: 44, display: 'grid', placeItems: 'center', border: 0, background: 'none', cursor: 'pointer', color: '#131316' }}>{icon(ICONS.back, 22, 2.2)}</button>
              <b style={{ fontFamily: SERIF, fontWeight: 400, fontSize: 20, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{cafeName}</b>
            </div>
            <div style={{ position: 'relative', display: 'flex', alignItems: 'center', gap: 10, padding: '12px 16px 8px', borderTop: '1px solid rgba(0,0,0,.06)' }}>
              <button type="button" onClick={() => setDrop((d) => !d)} aria-haspopup="listbox" aria-expanded={drop} style={{ ...pill, cursor: 'pointer' }}>
                {CATEGORY_LABELS[cat]}{icon('M6 9l6 6 6-6', 14, 2.4)}
              </button>
              {drop && (
                <ul role="listbox" aria-label="Category" style={{ position: 'absolute', left: 16, top: 58, margin: 0, padding: 6, listStyle: 'none', minWidth: 160, background: '#fff', borderRadius: 16, boxShadow: '0 12px 28px -8px rgba(0,0,0,.35)', zIndex: 3 }}>
                  {categories.map((c) => (
                    <li key={c} role="option" aria-selected={c === cat}>
                      <button type="button" onClick={() => { setCat(c); setDrop(false); }} style={{ width: '100%', minHeight: 44, padding: '0 14px', border: 0, borderRadius: 10, background: c === cat ? '#F1F1F2' : 'none', textAlign: 'left', fontWeight: 600, fontSize: 14, fontFamily: 'inherit', cursor: 'pointer', color: '#131316' }}>{CATEGORY_LABELS[c]}</button>
                    </li>
                  ))}
                </ul>
              )}
              <label style={{ ...pill, marginLeft: 'auto', minWidth: 120, flex: '0 1 170px' }}>
                {icon('M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20 20l-4-4', 16, 2.2)}
                <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" aria-label="Search dishes" style={{ border: 0, background: 'none', fontWeight: 600, fontSize: 14, fontFamily: 'inherit', width: '100%', minWidth: 0, outline: 'none', color: '#131316' }} />
              </label>
            </div>
            {subs.length > 0 && (
              <div ref={bar} role="tablist" aria-label="Sections" className="tp-tabs" style={{ display: 'flex', gap: 24, overflowX: 'auto', scrollSnapType: 'x proximity', padding: '0 16px', scrollbarWidth: 'none' }}>
                {subs.map((s, n) => (
                  <button key={s.key} type="button" role="tab" aria-selected={n === active} onClick={() => goSub(n)} style={{ flex: 'none', scrollSnapAlign: 'center', minHeight: 44, padding: '0 0 2px', border: 0, borderBottom: `2px solid ${n === active ? '#131316' : 'transparent'}`, background: 'none', fontWeight: 500, fontSize: 16, fontFamily: 'inherit', color: n === active ? '#131316' : '#545459', whiteSpace: 'nowrap', cursor: 'pointer' }}>{s.key}</button>
                ))}
              </div>
            )}
          </div>
          {showFilters && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 16px', background: '#fff', borderRadius: '0 0 24px 24px', marginTop: -1, boxShadow: '0 10px 20px -18px rgba(0,0,0,.4)' }}>
              <small style={{ fontSize: 12, color: 'var(--gb-muted)', paddingRight: 8, borderRight: '1px solid var(--gb-line)' }}>Filters</small>
              {chip('veg', 'Veg')}{chip('non', 'Non-veg')}{chip('egg', 'Egg')}
            </div>
          )}
        </div>
        <div style={{ padding: '20px 16px 140px' }}>
          <h2 style={{ fontFamily: SERIF, fontWeight: 400, fontSize: 28, textAlign: 'center', margin: 0 }}>{CATEGORY_LABELS[cat]}</h2>
          {subs.length === 0 && <p style={{ textAlign: 'center', color: 'var(--gb-muted)', fontSize: 14, margin: '24px 0' }}>Nothing matches. Try clearing the filters.</p>}
          {subs.map((s) => (
            <section key={s.key} aria-label={s.key}>
              <h3 data-sub style={{ fontFamily: HAND, fontWeight: 400, fontSize: 24, textAlign: 'center', margin: '10px 0 14px' }}>{s.key}</h3>
              {s.items.map((i) => {
                const qty = qtyOf(i.id);
                const desc = i.description ? splitNutrition(i.description).text : '';
                return (
                  <div key={i.id} style={{ padding: '16px 0', borderBottom: '1px solid var(--gb-line)' }}>
                    <button type="button" onClick={() => onOpen(i)} disabled={browse} style={{ display: 'block', width: '100%', padding: 0, border: 0, background: 'none', textAlign: 'left', cursor: browse ? 'default' : 'pointer', fontFamily: 'inherit', color: 'inherit' }}>
                      {s.hero === i.id && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={menuImageSrc(i.image_url, skin)} alt={i.name} loading="lazy" style={{ display: 'block', width: '100%', height: 180, borderRadius: 20, objectFit: 'cover', background: '#EEE', marginBottom: 12 }} />
                      )}
                      <span style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 16, fontWeight: 700, letterSpacing: '-.01em' }}><Mark kind={kindOf(i)} />{i.name}</span>
                      {desc && <span style={{ display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', fontSize: 13, color: 'var(--gb-muted)', margin: '6px 0 0', lineHeight: 1.35 }}>{desc}</span>}
                    </button>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: 10 }}>
                      <span style={{ fontSize: 14, fontWeight: 600 }}>{inr(i.price)}</span>
                      {browse ? null : qty > 0 ? <Stepper qty={qty} name={i.name} onQty={(q) => onQty(i.id, q)} h={44} /> : (
                        <button type="button" onClick={() => onAdd(i)} aria-label={`Add ${i.name}`} style={{ ...CHIP, padding: '8px 24px', minHeight: 44, borderRadius: 10, fontWeight: 600, fontSize: 14, fontFamily: 'inherit', cursor: 'pointer' }}>Add</button>
                      )}
                    </div>
                  </div>
                );
              })}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function TablePage({ slug, cafe, items, offers, isLoggedIn, stamp, table, tableCode, cartCount, qtyOf, onAdd, onQty, onOpen, browseOnly, onBack }: {
  /** Browse-only cafes: the menu is for looking at. No add buttons, offers, stamp card or cart; a back arrow leads to the landing. */
  browseOnly?: boolean; onBack?: () => void;
  slug: string; cafe: TableCafe; items: Item[]; offers: GrabbitOffer[]; isLoggedIn: boolean; stamp: StampStatus | null;
  table: string | null; tableCode: string | null; cartCount: number; qtyOf: (id: number) => number; onAdd: (i: Item) => void; onQty: (id: number, q: number) => void; onOpen: (i: Item) => void;
}) {
  const skin = useSkin();
  const router = useRouter();
  const cafePath = useCafePath(slug);
  const wifi = useCafeWifi(slug);
  const googleUrl = useGoogleReviewUrl(slug);
  const { sent, busy, note, ask } = useTableRequests(slug, tableCode ?? '');
  const hero = useRef<HTMLElement>(null);
  const [slim, setSlim] = useState(false);
  const [sheet, setSheet] = useState<'help' | 'offers' | 'wifi' | 'feedback' | null>(null);
  const close = () => setSheet(null);
  // The category menu page is a layer over this page with its own history entry, so back closes it.
  const [menuCat, setMenuCat] = useState<GrabbitMenuCategory | null>(null);
  const openMenu = (c: GrabbitMenuCategory) => { window.history.pushState({ tpMenu: 1 }, ''); setMenuCat(c); };
  useEffect(() => {
    if (!menuCat) return;
    const onPop = () => setMenuCat(null);
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [menuCat]);

  useEffect(() => {
    const on = () => setSlim(window.scrollY > (hero.current?.offsetHeight ?? 120) - 40);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  // Add-on rows are extras picked inside an item's options, not dishes to browse.
  const avail = items.filter((i) => i.is_available && i.category !== 'addons');
  const addonItems = items.filter((i) => i.is_available && i.category === 'addons');
  const byId = new Map(avail.map((i) => [i.id, i]));
  const picked = (cafe.quick_bite_ids ?? []).map((id) => byId.get(id)).filter((i): i is Item => !!i);
  const quick = picked.length ? picked : avail.filter((i) => i.is_bestseller && hasRealPhoto(i.image_url, skin)).slice(0, 7);

  const sections: { key: string; category: GrabbitMenuCategory; items: Item[] }[] = [];
  for (const i of avail) {
    const k = keyOf(i);
    let s = sections.find((x) => x.key === k);
    if (!s) { s = { key: k, category: i.category, items: [] }; sections.push(s); }
    s.items.push(i);
  }
  const categories = Array.from(new Set(sections.map((s) => s.category)));
  const back = () => window.history.back();
  const login = () => router.push(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
  const insta = cafe.instagram_handle?.trim().replace(/^@/, '');
  const serviceOn = cafe.table_service_enabled !== false && !!tableCode;
  const callOpts: Opt[] = serviceOn ? ([
    ['waiter', 'Call waiter', cafe.table_call_waiter, ICONS.waiter],
    ['water', 'Ask for water', cafe.table_call_water, ICONS.water],
    ['cutlery', 'Ask for cutlery', cafe.table_call_cutlery, ICONS.cutlery],
    ['bill', 'Ask for the bill', cafe.table_call_bill, ICONS.bill],
  ] as [Kind, string, boolean | null | undefined, string][])
    .filter(([, , on]) => on !== false)
    .map(([k, label, , d]) => ({ key: k, label, icon: icon(d), on: () => ask(k), sent: !!sent[k] })) : [];
  const assist: Opt[] = serviceOn ? [
    ...(wifi ? [{ key: 'wifi', label: 'Connect to wifi', icon: icon(ICONS.wifi), on: () => setSheet('wifi') }] : []),
    ...callOpts,
  ] : [];
  const cafeOpts: Opt[] = [
    ...(googleUrl ? [{ key: 'google', label: 'Google review', icon: GoogleG, href: googleUrl, external: true }] : []),
    { key: 'feedback', label: 'Honest feedback', icon: icon(ICONS.feedback), on: () => setSheet('feedback') },
    { key: 'games', label: 'Play a game', icon: icon(ICONS.games), href: cafePath('/play') },
    ...(insta ? [{ key: 'insta', label: `@${insta}`, icon: InstagramIcon, href: `https://instagram.com/${encodeURIComponent(insta)}`, external: true }] : []),
  ];

  // Over the menu page the collapsed pill offers quick staff calls instead of Your order.
  const shortcuts = menuCat ? assist.filter((o) => o.key === 'wifi' || o.key === 'waiter' || o.key === 'water') : [];
  const SHORT: Record<string, string> = { wifi: 'Wi-Fi', waiter: 'Waiter', water: 'Water' };
  const [toast, setToast] = useState(false);
  useEffect(() => {
    if (!note) return;
    setToast(true);
    const t = setTimeout(() => setToast(false), 3500);
    return () => clearTimeout(t);
  }, [note]);
  // More than one offer: the strip slides through them like District's (a 400ms ease slide to the left every
  // 3.4s, 12px between slides, looping the same way on). A copy of the first offer sits after the last so the loop
  // never runs backwards: when the slide lands on the copy it jumps, unanimated, to the real first one.
  // Paused while the offers sheet is open or the tab is hidden; still for reduced motion.
  const [pos, setPos] = useState(0);
  const [jump, setJump] = useState(false);
  useEffect(() => {
    if (offers.length < 2 || sheet === 'offers' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = setInterval(() => { if (!document.hidden) setPos((p) => (p >= offers.length ? p : p + 1)); }, 3400);
    return () => clearInterval(t);
  }, [offers.length, sheet]);
  useEffect(() => {
    if (offers.length < 2 || pos < offers.length) return;
    const t = setTimeout(() => { setJump(true); setPos(0); requestAnimationFrame(() => requestAnimationFrame(() => setJump(false))); }, 420);
    return () => clearTimeout(t);
  }, [pos, offers.length]);
  const offerIdx = offers.length ? pos % offers.length : 0;
  const first = offers[offerIdx];
  // No back arrow on the table page itself: a guest who tapped a tag has nothing behind it inside the
  // cafe, so 'back' would only eject them. The menu page keeps its own arrow (it closes back to here).

  return (
    <div className="gb-app" style={{ minHeight: '100dvh', background: 'var(--gb-surface)' }}>
      <div style={{ position: 'fixed', top: 0, left: 0, right: 0, margin: '0 auto', maxWidth: 480, zIndex: 20, height: 56, display: 'flex', alignItems: 'center', gap: 4, padding: '0 8px', background: '#fff', boxShadow: '0 6px 18px -12px rgba(0,0,0,.35)', transform: slim ? 'none' : 'translateY(-110%)', transition: 'transform .28s cubic-bezier(.2,.8,.2,1)', visibility: slim ? 'visible' : 'hidden' }}>
        <div style={{ minWidth: 0, paddingLeft: 8 }}>
          <b style={{ display: 'block', fontFamily: SERIF, fontWeight: 400, fontSize: 17, lineHeight: 1.15, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{cafe.name}</b>
          {table && <small style={{ fontSize: 12, fontWeight: 600, color: 'var(--gb-muted)' }}>Table {table}</small>}
        </div>
      </div>

      <div style={{ maxWidth: 480, margin: '0 auto', background: '#fff', minHeight: '100dvh', paddingBottom: 150, overflowX: 'clip' }}>
        <header ref={hero} style={{ position: 'relative', textAlign: 'center', padding: 'calc(10px + env(safe-area-inset-top)) 16px 16px', background: 'radial-gradient(120% 90% at 50% -10%,#CFE0FF 0%,#EAF2FF 45%,#fff 100%)' }}>
          {onBack && (
            <button type="button" onClick={onBack} aria-label="Back" style={{ position: 'absolute', left: 8, top: 'calc(8px + env(safe-area-inset-top))', width: 44, height: 44, border: 0, background: 'none', display: 'grid', placeItems: 'center', cursor: 'pointer', color: '#131316' }}>
              {icon('M15 5l-7 7 7 7', 22, 2)}
            </button>
          )}
          <h1 style={{ fontFamily: SERIF, fontWeight: 400, fontSize: 30, lineHeight: 1.1, margin: '20px 0 0' }}>{cafe.name}</h1>
          {table && <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--gb-muted)', marginTop: 6 }}>Table {table}</div>}
        </header>

        {first && !browseOnly && (
          <button type="button" onClick={() => setSheet('offers')} aria-label="View available offers" style={{ display: 'flex', alignItems: 'center', gap: 12, width: 'calc(100% - 32px)', margin: '14px 16px 0', minHeight: 56, padding: '0 14px', borderRadius: 20, border: '1px solid #DCE6FA', background: 'linear-gradient(100deg,#EAF2FF 0%,#F4EEFF 100%)', textAlign: 'left', cursor: 'pointer', fontFamily: 'inherit', color: 'inherit' }}>
            <span style={{ width: 28, height: 28, borderRadius: 9, background: '#fff', display: 'grid', placeItems: 'center', flex: 'none' }}><MS name="redeem" size={18} fill color="var(--gb-primary)" /></span>
            <span style={{ minWidth: 0, flex: 1, overflow: 'hidden' }}>
              <span style={{ display: 'flex', gap: 12, width: '100%', transform: `translateX(calc(${-pos} * (100% + 12px)))`, transition: jump ? 'none' : 'transform .4s ease' }}>
                {(offers.length > 1 ? [...offers, offers[0]] : offers).map((o, n) => (
                  <span key={n} aria-hidden={n !== pos} style={{ flex: '0 0 100%', minWidth: 0 }}>
                    <b style={{ display: 'block', fontSize: 14, fontWeight: 700, lineHeight: '18px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{offerHeadline(o)}</b>
                    <small style={{ display: 'block', fontSize: 12, fontWeight: 500, color: 'var(--gb-muted)', lineHeight: '16px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{offerTerms(o)[0] ?? 'Applied at checkout'}</small>
                  </span>
                ))}
              </span>
            </span>
            <span style={{ flex: 'none', display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6 }}>
              <span style={{ fontSize: 12, fontWeight: 700, textDecoration: isLoggedIn ? 'none' : 'underline dotted', textUnderlineOffset: 3 }}>{isLoggedIn ? 'Available' : 'Login to avail'}</span>
              {offers.length > 1 && (
                <span aria-label={`Offer ${offerIdx + 1} of ${offers.length}`} style={{ display: 'flex', gap: 4 }}>
                  {offers.map((o, n) => <i key={n} style={{ width: n === offerIdx ? 14 : 5, height: 5, borderRadius: 3, background: n === offerIdx ? '#131316' : 'rgba(0,0,0,.2)', transition: 'width .25s' }} />)}
                </span>
              )}
            </span>
          </button>
        )}

        {stamp && !browseOnly && <div style={{ marginTop: 14 }}><StampBlock stamp={stamp} slug={slug} /></div>}

        {quick.length > 0 && (<><Label>Quick Bites</Label><QuickBites browse={browseOnly} items={quick} skin={skin} onAdd={onAdd} qtyOf={qtyOf} onQty={onQty} /></>)}

        {sections.length > 0 && (
          <>
            <div style={{ textAlign: 'center', marginTop: 34 }}>
              <small style={{ display: 'block', fontFamily: HAND, fontSize: 22 }}>What&apos;s on</small>
              <h2 style={{ fontFamily: SERIF, fontWeight: 400, fontSize: 28, lineHeight: '42px', margin: 0 }}>The menu</h2>
            </div>
            <div style={{ display: 'flex', justifyContent: 'center', flexWrap: 'wrap', rowGap: 18, columnGap: 14, margin: '22px 0 8px' }}>
              {categories.map((c, n) => <Book key={c} label={CATEGORY_LABELS[c]} tilt={n % 2 ? 'b' : 'a'} onClick={() => openMenu(c)} />)}
            </div>
          </>
        )}

        {sections.map((s, n) => (
          <section key={s.key} id={`tp-sec-${n}`} aria-label={s.key} style={{ scrollMarginTop: 64 }}>
            <Label>{s.key}</Label>
            <div className="tp-row" style={{ display: 'flex', gap: 16, overflowX: 'auto', padding: '0 16px 4px', scrollSnapType: 'x proximity', scrollPaddingInline: 16, scrollbarWidth: 'none' }}>
              {s.items.map((i) => <Card key={i.id} browse={browseOnly} item={i} skin={skin} qty={qtyOf(i.id)} onAdd={() => onAdd(i)} onQty={(q) => onQty(i.id, q)} onOpen={() => onOpen(i)} />)}
            </div>
          </section>
        ))}

        <CafeSoldBy tradingName={cafe.name} legalName={cafe.legal_name} address={cafe.address} fssai={cafe.fssai_number} />
      </div>

      {menuCat && (
        <MenuPage browse={browseOnly} cafeName={cafe.name} avail={avail} addons={addonItems} categories={categories} cat={menuCat} setCat={setMenuCat} qtyOf={qtyOf} onAdd={onAdd} onQty={onQty} onOpen={onOpen} onBack={back} skin={skin} />
      )}

      {sheet !== 'help' && sheet !== 'offers' && (
        <div className="tp-pill" style={{ position: 'fixed', left: 0, right: 0, margin: '0 auto', width: 'fit-content', bottom: 'calc(18px + env(safe-area-inset-bottom))', zIndex: 30, display: 'flex', alignItems: 'center', height: 58, borderRadius: 999, background: '#F1F1F2', boxShadow: '0 10px 26px -8px rgba(0,0,0,.45),0 0 0 1px rgba(0,0,0,.06)' }}>
          {/* Your order is always here, whichever page is open: a guest adding dishes on the menu page must still see the cart. */}
          {!browseOnly && (          <Link href={cafePath('/cart')} style={{ position: 'relative', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, padding: '0 18px', height: '100%', minWidth: 44, fontWeight: 500, fontSize: 11, lineHeight: '14px', color: '#131316', textDecoration: 'none' }}>
              <span style={{ position: 'relative', display: 'inline-flex' }}>
                {icon(ICONS.bell, 22, 1.8)}
                {cartCount > 0
                  ? <b style={{ position: 'absolute', right: -9, top: -7, minWidth: 16, height: 16, borderRadius: 8, padding: '0 4px', background: 'var(--gb-primary)', color: '#fff', fontSize: 10, lineHeight: '16px', textAlign: 'center' }}>{cartCount}</b>
                  : <i style={{ position: 'absolute', right: -3, top: -1, width: 7, height: 7, borderRadius: '50%', background: '#22C55E', border: '1.5px solid #F1F1F2' }} />}
              </span>
              Your order
            </Link>)}
          {shortcuts.filter((o) => o.key !== 'wifi').map((o) => (
            <span key={o.key} style={{ display: 'flex', alignItems: 'center', height: '100%' }}>
              <i style={{ width: 1, height: 26, background: 'rgba(0,0,0,.14)' }} />
              <button type="button" onClick={o.on} disabled={busy !== null} aria-label={`Call ${SHORT[o.key].toLowerCase()}`} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 4, padding: '0 14px', height: '100%', minWidth: 44, border: 0, background: 'none', cursor: 'pointer', fontWeight: 500, fontSize: 11, lineHeight: '14px', fontFamily: 'inherit', color: o.sent ? 'var(--gb-primary)' : '#131316' }}>
                {o.sent ? icon(ICONS.check, 22, 2) : icon(o.key === 'waiter' ? ICONS.waiter : ICONS.water, 22, 1.8)}
                {SHORT[o.key]}
              </button>
            </span>
          ))}
          <i style={{ width: 1, height: 26, background: 'rgba(0,0,0,.14)' }} />
          <button type="button" onClick={() => setSheet('help')} aria-label="Table help and more" style={{ border: 0, background: 'none', padding: '0 16px', height: '100%', minWidth: 44, cursor: 'pointer', color: '#131316' }}>{icon(ICONS.up, 20, 2.2)}</button>
        </div>
      )}

      {menuCat && toast && note && sheet === null && (
        <div role="status" style={{ position: 'fixed', left: 0, right: 0, margin: '0 auto', width: 'fit-content', maxWidth: 'calc(100% - 32px)', bottom: 'calc(88px + env(safe-area-inset-bottom))', zIndex: 31, padding: '8px 14px', borderRadius: 999, background: '#131316', color: '#fff', fontSize: 12.5, fontWeight: 600 }}>{note}</div>
      )}

      {sheet === 'help' && (
        <Backdrop onClose={close} label="Table help">
          {!browseOnly && <div style={{ marginBottom: 32 }}>
            <h5 style={{ fontSize: 13, fontWeight: 500, letterSpacing: '.12em', color: '#545459', margin: '0 0 16px 2px' }}>YOUR TABLE</h5>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 12 }}>
              {!browseOnly && (              <Link href={cafePath('/cart')} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8, padding: '16px 8px', minHeight: 54, borderRadius: 999, background: '#EBEBEB', border: '1px solid var(--gb-line)', color: '#131316', fontWeight: 500, fontSize: 14, lineHeight: '20px', textDecoration: 'none' }}>
                {icon(ICONS.bell)}Your order{cartCount > 0 ? ` (${cartCount})` : ''}
              </Link>)}
            </div>
          </div>}
          <Group title="Assistance" opts={assist} />
          <p aria-live="polite" style={{ margin: note ? '-18px 4px 24px' : 0, fontSize: 12, color: 'var(--gb-muted)', lineHeight: 1.4 }}>{busy ? 'Sending…' : note}</p>
          <Group title={cafe.name} opts={cafeOpts} />
        </Backdrop>
      )}

      {sheet === 'offers' && (
        <Backdrop onClose={close} label="Available offers">
          <h5 style={{ textAlign: 'center', fontFamily: HAND, fontSize: 24, fontWeight: 400, margin: '0 0 16px' }}>Available offers</h5>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8, marginBottom: 20 }}>
            {offers.map((o) => (
              <div key={o.id} style={{ display: 'flex', gap: 12, alignItems: 'center', background: '#F6F7FB', border: '1px solid var(--gb-line)', borderRadius: 16, padding: '12px 14px' }}>
                <span style={{ width: 36, height: 36, borderRadius: 12, background: '#fff', display: 'grid', placeItems: 'center', flex: 'none' }}><MS name="local_offer" size={20} fill color="var(--gb-primary)" /></span>
                <div style={{ minWidth: 0 }}>
                  <b style={{ display: 'block', fontSize: 14, lineHeight: '18px' }}>{offerHeadline(o)}</b>
                  <small style={{ display: 'block', fontSize: 12, color: 'var(--gb-muted)', lineHeight: '16px' }}>{o.description || offerTerms(o).join(' · ')}</small>
                </div>
              </div>
            ))}
          </div>
          {!isLoggedIn && (
            <>
              <button type="button" onClick={login} style={{ width: '100%', height: 52, borderRadius: 999, border: 0, background: 'var(--gb-primary)', color: '#fff', fontWeight: 700, fontSize: 15, fontFamily: 'inherit', cursor: 'pointer', boxShadow: '0 12px 22px -12px rgba(0,85,212,.7)' }}>Login to Grabbit to avail</button>
              <p style={{ textAlign: 'center', margin: '10px 0 14px', fontSize: 11.5, color: 'var(--gb-muted)', lineHeight: 1.4 }}>Quick login with your phone number. You come straight back to this table.</p>
            </>
          )}
        </Backdrop>
      )}

      {sheet === 'wifi' && wifi && <WifiSheet cafeName={cafe.name} wifi={wifi} onClose={close} />}
      {sheet === 'feedback' && <FeedbackSheet slug={slug} cafeName={cafe.name} logoUrl={cafe.logo_url} ring={cafe.brand_color && /^#[0-9a-f]{6}$/i.test(cafe.brand_color) ? cafe.brand_color : null} tableCode={tableCode} onClose={close} />}

      <style>{`${SHEET_CSS}
        .tp-rail::-webkit-scrollbar, .tp-row::-webkit-scrollbar { display: none }
        .tp-book { transition: transform .35s cubic-bezier(.2,.8,.2,1) }
        .tp-book:active { transform: scale(.97) !important }
        @keyframes tp-up { from { transform: translateY(110%) } to { transform: none } }
        @keyframes tp-in { from { opacity: 0 } to { opacity: 1 } }
        .tp-tabs::-webkit-scrollbar { display: none }
        .tp-menu { animation: tp-up .35s cubic-bezier(.2,.9,.2,1) both }
        .tp-sheet { animation: tp-up .38s cubic-bezier(.2,.9,.2,1) both }
        .tp-scrim { animation: tp-in .25s ease both }
        @media (prefers-reduced-motion: reduce) { .tp-menu, .tp-sheet, .tp-scrim { animation: none } .tp-book { transition: none } }
      `}</style>
    </div>
  );
}
