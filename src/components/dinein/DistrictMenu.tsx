'use client';
/**
 * A cafe's menu laid out like District's table menu, for the cafes in lib/districtMenu (Cookie Pookie): the
 * menu page of the Ramyun House landing (RamyunExperience's renderMenu), ordering through Grabbit's cart.
 *
 * The front page: the cafe's name over a blue glow (and the table, from a table tag), the offer strip, Quick
 * Bites as a cover flow, "What's on / The menu" with a navy book per part of the menu (Food, Beverages), and a
 * row of dishes for a few sections. A book opens the full menu for its part: a tinted header with the book
 * switcher, search and a tab per section, veg / non-veg / egg filters, and a list of dishes. A dish opens a
 * sheet with its photo and choices (sizes, option groups, add-ons) and "Add item"; a dish with no choices is
 * added straight from its Add button, which then turns into a stepper. A dock floats at the bottom: Wi-Fi,
 * games and feedback, and the rest under ^; once something is in the cart, "Order now" instead.
 *
 * Books and sheets each add a history entry (kept on the menu's own entry, rmView: 'menu'), so the phone's back
 * button closes them in turn, and a book left open is open again on coming back from another place.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as RPointerEvent, type ReactNode } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import type {
  GrabbitMenuAddon,
  GrabbitMenuCategory,
  GrabbitMenuItem,
  GrabbitMenuOptionGroup,
  GrabbitMenuVariation,
} from '@gradient365/gradient-commons';
import { inr } from '@/components/gb/format';
import { offerHeadline, offerTerms, type GrabbitOffer } from '@/components/gb/offers';
import type { CustomizeSelection } from '@/components/gb/CustomizeSheet';
import { CafeSoldBy } from '@/components/gb/CafeSoldBy';
import { menuImageSrc, hasRealPhoto } from '@/lib/menu-image';
import { splitNutrition } from '@/lib/nutrition';
import { useSkin } from '@/lib/skinContext';
import { useBodyScrollLock } from '@/lib/useBodyScrollLock';
import { beVietnam, eduHand, libreBaskerville } from '@/fonts/google';
import { FeedbackSheet, GoogleG, InstagramIcon, WifiSheet } from './DineInParts';
import type { MenuSlot } from './RamyunExperience';
import type { Place } from './RamyunHome';
import { paletteVars, type CafePalette, type Dish } from './ramyunKit';
import { DISTRICT_CSS } from './districtStyles';
import type { CafeFlair } from './popFlair';

type Item = GrabbitMenuItem;

/** What the menu needs from the cart (MenuClient's). */
export type DistrictCart = {
  count: number;
  /** The cart page. */
  href: string;
  /** How many of a dish's plain line (no choices) are in the cart. */
  qtyOf: (id: number) => number;
  /** Steps a dish's plain line to `qty` (0 takes it out). */
  onQty: (id: number, qty: number) => void;
  /** Adds one of a dish that has no choices to make. */
  onAdd: (item: Item) => void;
  /** Adds a dish with the choices made on its sheet. False when it could not go in (the cafe is closed). */
  onAddWith: (item: Item, selection: CustomizeSelection) => boolean;
  /** How many of a dish are in the cart, whatever was chosen on each. */
  allOf: (id: number) => number;
  /** Takes out one of a dish that has choices, the newest in the cart first, and gives what was chosen on it ("Large, Oat Milk"). */
  takeOne: (id: number) => string;
  variationsFor: (item: Item) => GrabbitMenuVariation[];
  groupsFor: (item: Item) => GrabbitMenuOptionGroup[];
  addonsFor: (item: Item) => GrabbitMenuAddon[];
};

export type DistrictCafeInfo = {
  name: string;
  logo_url?: string | null;
  legal_name?: string | null;
  address?: string | null;
  fssai_number?: string | null;
  quick_bite_ids?: number[] | null;
};

type Layer =
  | { kind: 'dish'; item: Item }
  | { kind: 'offers' }
  | { kind: 'more' }
  | { kind: 'disc' }
  | { kind: 'wifi' }
  | { kind: 'feedback' };
/** What this menu keeps in a history entry, on top of RamyunExperience's own. */
type Entry = { rmView?: string; rmLayer?: 1; dmBook?: string; dmSheet?: 1 };

const BOOK_TITLE: Record<GrabbitMenuCategory, string> = {
  food: 'Food',
  drinks: 'Beverages',
  desserts: 'Desserts',
  specials: 'Specials',
  addons: 'Add-ons',
};
const FONTS = `${beVietnam.variable} ${libreBaskerville.variable} ${eduHand.variable}`;

const entry = () => ((typeof window === 'undefined' ? null : window.history.state) ?? {}) as Entry;
const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/* ---------- small pieces ---------- */

const svg = (d: string, size = 24, sw = 1.6, extra?: CSSProperties) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={extra}>
    <path d={d} />
  </svg>
);
const I = {
  back: (s = 24) => svg('M20 12H4M10 5l-7 7 7 7', s, 2),
  down: (s = 16) => svg('M6 9l6 6 6-6', s, 2),
  up: (s = 22) => svg('M6 15l6-6 6 6', s, 2.2),
  right: (s = 20) => svg('M9 5l7 7-7 7', s, 2.4),
  search: (s = 22) => svg('M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13zM20 20l-4.6-4.6', s, 1.8),
  close: (s = 20) => svg('M6 6l12 12M18 6L6 18', s, 2),
  minus: (s = 16) => svg('M5 12h14', s, 2.2),
  plus: (s = 16) => svg('M12 5v14M5 12h14', s, 2.2),
  check: (s = 14) => svg('M5 12.5l4.5 4.5L19 7.5', s, 3),
  wifi: (s = 24) => svg('M2.5 9a14 14 0 0 1 19 0M5.5 12.4a9.5 9.5 0 0 1 13 0M8.6 15.7a5 5 0 0 1 6.8 0M12 19.2h.01', s, 1.6),
  games: (s = 24) => svg('M7 9v4M5 11h4M15 10h.01M17.5 12.5h.01M6.5 6h11a4 4 0 0 1 3.9 4.9l-1.1 5.3a2.6 2.6 0 0 1-4.6 1.1L14 15.5h-4l-1.7 1.8a2.6 2.6 0 0 1-4.6-1.1l-1.1-5.3A4 4 0 0 1 6.5 6z', s, 1.6),
  chat: (s = 24) => svg('M4 5.5h16v11H9.5L5 20v-3.5H4z M8 10h8M8 13h5', s, 1.6),
  bag: (s = 22) => svg('M5 8h14l-1 12H6zM9 8V6.5a3 3 0 0 1 6 0V8', s, 1.6),
};

const hasEgg = (i: Item) => (i.dietary ?? []).includes('contains_egg') || (i.allergens ?? []).includes('eggs');
type Kind = 'veg' | 'non' | 'egg';
const kindOf = (i: Item): Kind | null => (hasEgg(i) ? 'egg' : i.is_veg === true ? 'veg' : i.is_veg === false ? 'non' : null);
const MARK_COLOR: Record<Kind, string> = { veg: '#17A34A', non: '#D93025', egg: '#E8A400' };
const MARK_LABEL: Record<Kind, string> = { veg: 'Vegetarian', non: 'Non-vegetarian', egg: 'Contains egg' };
/** District's marks: a green dot, a red triangle, a yellow dot, each in a square of its colour. */
function Mark({ kind }: { kind: Kind | null }) {
  if (!kind) return null;
  return (
    <span className="dm-mark" role="img" aria-label={MARK_LABEL[kind]} style={{ '--c': MARK_COLOR[kind] } as CSSProperties}>
      {kind === 'non' ? (
        <svg viewBox="0 0 8 8" aria-hidden="true">
          <path d="M4 .6 7.6 7.2H.4z" fill="currentColor" style={{ color: MARK_COLOR.non }} />
        </svg>
      ) : (
        <i />
      )}
    </span>
  );
}

function Photo({ item, sizes, priority }: { item: Item; sizes: string; priority?: boolean }) {
  const skin = useSkin();
  return <Image src={menuImageSrc(item.image_url, skin)} alt="" fill sizes={sizes} priority={priority} style={{ objectFit: 'cover' }} draggable={false} />;
}

const desc = (i: Item) => (i.description ? splitNutrition(i.description).text : '');

/** "Add", or once the dish is in the cart, a black stepper. `chev` marks a dish that has choices to make. */
function AddOrStep({ item, cart, onAdd, label = 'Add', chev }: { item: Item; cart: DistrictCart; onAdd: () => void; label?: string; chev?: boolean }) {
  const qty = cart.qtyOf(item.id);
  if (qty > 0) {
    return (
      <span className="dm-step" role="group" aria-label={`${item.name} in your order`}>
        <button type="button" onClick={() => cart.onQty(item.id, qty - 1)} aria-label={`Remove one ${item.name}`}>{I.minus(14)}</button>
        <b aria-live="polite">{qty}</b>
        <button type="button" onClick={() => cart.onQty(item.id, qty + 1)} aria-label={`Add one more ${item.name}`}>{I.plus(14)}</button>
      </span>
    );
  }
  return (
    <button type="button" className="dm-add" onClick={onAdd} aria-label={`${label} ${item.name}`}>
      {label}
      {chev && I.down(14)}
    </button>
  );
}

/* ---------- Quick Bites ---------- */

/**
 * District's cover flow: the dish in front faces you, each neighbour sits 63% of the row's width aside, turned
 * 50° away. Swipe or drag to turn it (it wraps round), tap a neighbour to bring it to the front, tap the front
 * dish to open it. It turns by itself every 3.4s while nobody touches it (not at all under reduced motion).
 */
function CoverFlow({ items, cart, onOpen, onAdd }: { items: Item[]; cart: DistrictCart; onOpen: (i: Item) => void; onAdd: (i: Item) => void }) {
  const n = items.length;
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(390);
  const [pos, setPos] = useState(0);
  const [settle, setSettle] = useState(true);
  const drag = useRef<{ x: number; y: number; from: number; moved: boolean; id: number } | null>(null);
  // The click that ends a drag is not a tap.
  const dragged = useRef(false);
  const pausedUntil = useRef(0);

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => setW(el.clientWidth));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    if (n < 2 || reduced()) return;
    const t = window.setInterval(() => {
      const el = box.current;
      const r = el?.getBoundingClientRect();
      if (!r || document.hidden || drag.current || Date.now() < pausedUntil.current) return;
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      setSettle(true);
      setPos((p) => Math.round(p) + 1);
    }, 3400);
    return () => window.clearInterval(t);
  }, [n]);

  const step = w * 0.627;
  const offset = (i: number) => {
    const o = (((i - pos) % n) + n) % n;
    return o > n / 2 ? o - n : o;
  };
  const front = ((Math.round(pos) % n) + n) % n;
  const go = (to: number) => {
    pausedUntil.current = Date.now() + 7000;
    setSettle(true);
    setPos(to);
  };

  const onDown = (e: RPointerEvent) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    drag.current = { x: e.clientX, y: e.clientY, from: pos, moved: false, id: e.pointerId };
    pausedUntil.current = Date.now() + 7000;
  };
  const onMove = (e: RPointerEvent) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const dx = e.clientX - d.x;
    if (!d.moved) {
      if (Math.abs(dx) < 6) return;
      if (Math.abs(e.clientY - d.y) > Math.abs(dx)) {
        drag.current = null; // a vertical scroll, not a turn
        return;
      }
      d.moved = true;
      box.current?.setPointerCapture(e.pointerId);
      setSettle(false);
    }
    setPos(d.from - dx / step);
  };
  const onUp = (e: RPointerEvent) => {
    const d = drag.current;
    drag.current = null;
    if (!d || d.id !== e.pointerId || !d.moved) return;
    dragged.current = true;
    window.setTimeout(() => (dragged.current = false), 0);
    const dx = e.clientX - d.x;
    const p = d.from - dx / step;
    // A flick turns at least one dish, whichever way it went.
    const to = Math.abs(dx) > 30 && Math.round(p) === Math.round(d.from) ? Math.round(d.from) - Math.sign(dx) : Math.round(p);
    go(to);
  };

  const item = items[front];
  return (
    <>
      <div
        ref={box}
        className="dm-flow"
        data-settle={settle ? '' : undefined}
        role="group"
        aria-roledescription="carousel"
        aria-label="Quick bites"
        tabIndex={0}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={() => {
          drag.current = null;
          go(Math.round(pos));
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') go(Math.round(pos) + 1);
          else if (e.key === 'ArrowLeft') go(Math.round(pos) - 1);
        }}
      >
        {items.map((it, i) => {
          const o = offset(i);
          const c = Math.max(-1, Math.min(1, o));
          const hidden = Math.abs(o) > 1.6;
          return (
            <button
              key={it.id}
              type="button"
              className="dm-slide"
              tabIndex={i === front ? 0 : -1}
              aria-hidden={i !== front}
              aria-label={i === front ? `${it.name}, details` : undefined}
              onClick={(e) => {
                if (dragged.current) return e.preventDefault();
                if (i === front) onOpen(it);
                else go(Math.round(pos) + Math.round(o));
              }}
              style={{
                transform: `translateX(${(o * step).toFixed(1)}px) rotateY(${(-c * 50).toFixed(2)}deg)`,
                opacity: hidden ? 0 : 1,
                pointerEvents: hidden ? 'none' : undefined,
                zIndex: 10 - Math.round(Math.abs(o) * 2),
              }}
            >
              <Photo item={it} sizes="(min-width: 480px) 264px, 55vw" priority={Math.abs(o) < 1.5} />
            </button>
          );
        })}
      </div>
      {item && (
        <div className="dm-flow-meta" key={item.id} data-swap="">
          <div className="dm-flow-name">
            <Mark kind={kindOf(item)} />
            <span>{item.name}</span>
          </div>
          {desc(item) && <p className="dm-flow-desc">{desc(item)}</p>}
          <span className="dm-flow-price">{inr(item.price)}</span>
          <AddOrStep item={item} cart={cart} onAdd={() => onAdd(item)} label="Add to cart" />
        </div>
      )}
    </>
  );
}

/* ---------- a book, open ---------- */

function BookView({
  cafeName,
  books,
  book,
  setBook,
  dishes,
  groups,
  focusGroup,
  cart,
  onAdd,
  onOpen,
  onClose,
  hasChoices,
}: {
  cafeName: string;
  books: GrabbitMenuCategory[];
  book: GrabbitMenuCategory;
  setBook: (b: GrabbitMenuCategory) => void;
  dishes: Dish[];
  groups: string[];
  focusGroup: string | null;
  cart: DistrictCart;
  onAdd: (i: Item) => void;
  onOpen: (i: Item) => void;
  onClose: () => void;
  hasChoices: (i: Item) => boolean;
}) {
  const skin = useSkin();
  const root = useRef<HTMLDivElement>(null);
  const head = useRef<HTMLDivElement>(null);
  const tint = useRef<HTMLDivElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const [q, setQ] = useState('');
  const [searching, setSearching] = useState(false);
  const [drop, setDrop] = useState(false);
  const [f, setF] = useState<Set<Kind>>(new Set());
  const [active, setActive] = useState(0);
  const [slim, setSlim] = useState(false);

  const inBook = dishes.filter((d) => d.category === book);
  const kinds = new Set(inBook.map(kindOf));
  // The filters only earn their row when the book mixes veg with non-veg or egg.
  const showFilters = kinds.has('veg') && (kinds.has('non') || kinds.has('egg'));
  const needle = q.trim().toLowerCase();
  const shown = inBook.filter(
    (d) =>
      (!needle || d.name.toLowerCase().includes(needle) || (d.description ?? '').toLowerCase().includes(needle)) &&
      (f.size === 0 || f.has(kindOf(d) as Kind)),
  );
  const secs = groups.map((g) => ({ group: g, items: shown.filter((d) => d.group === g) })).filter((s) => s.items.length);
  const secKey = secs.map((s) => s.group).join('|');

  // Opened at a section (the landing's shortcut to it): there, with its title focused.
  useIsoLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const h = focusGroup ? el.querySelector<HTMLElement>(`[data-group="${CSS.escape(focusGroup)}"]`) : null;
    if (h) {
      h.scrollIntoView({ block: 'start' });
      h.querySelector<HTMLElement>('h3')?.focus({ preventScroll: true });
    } else {
      el.scrollTop = 0;
      el.querySelector<HTMLElement>('.dm-bookbody > h2')?.focus({ preventScroll: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- on opening a book, and on switching books
  }, [book]);

  // The filters slide away while the guest reads down, and come back on the first scroll up; the tab of
  // the section being read is the one lit.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    let last = el.scrollTop;
    const on = () => {
      const y = el.scrollTop;
      const dy = y - last;
      if (y < 80) setSlim(false);
      else if (dy > 6) setSlim(true);
      else if (dy < -6) setSlim(false);
      if (Math.abs(dy) > 6 || y < 80) last = y;
      const line = (tint.current?.getBoundingClientRect().bottom ?? 0) + 24;
      let idx = 0;
      el.querySelectorAll<HTMLElement>('.dm-bsec').forEach((s, i) => {
        if (s.getBoundingClientRect().top <= line) idx = i;
      });
      setActive(idx);
    };
    on();
    el.addEventListener('scroll', on, { passive: true });
    return () => el.removeEventListener('scroll', on);
  }, [secKey]);

  useEffect(() => {
    const b = tabs.current;
    const t = b?.children[active] as HTMLElement | undefined;
    if (b && t) b.scrollTo({ left: t.offsetLeft - (b.clientWidth - t.offsetWidth) / 2, behavior: reduced() ? 'auto' : 'smooth' });
  }, [active]);

  const goTo = (i: number) => {
    root.current?.querySelectorAll<HTMLElement>('.dm-bsec')[i]?.scrollIntoView({ block: 'start', behavior: reduced() ? 'auto' : 'smooth' });
  };
  const flip = (k: Kind) =>
    setF((p) => {
      const nx = new Set(p);
      if (nx.has(k)) nx.delete(k);
      else nx.add(k);
      return nx;
    });

  return (
    <div ref={root} className="dm-book-view" role="dialog" aria-modal="true" aria-label={`${BOOK_TITLE[book]} menu`}>
      <div className="dm-col">
        <div className="dm-bh-top">
          <button type="button" className="dm-back" onClick={onClose} aria-label="Back to the menu">
            {I.back()}
          </button>
          <b>{cafeName}</b>
        </div>
        <div ref={head} className="dm-bh" data-slim={slim ? '' : undefined}>
          <div ref={tint} className="dm-bh-tint">
            <div className="dm-bh-row">
              <button
                type="button"
                className="dm-pick"
                aria-haspopup="listbox"
                aria-expanded={drop}
                onClick={() => setDrop((d) => !d)}
                disabled={books.length < 2}
              >
                {BOOK_TITLE[book]}
                {books.length > 1 && <i>{I.down(14)}</i>}
              </button>
              {drop && (
                <ul className="dm-drop" role="listbox" aria-label="Menus">
                  {books.map((b) => (
                    <li key={b} role="option" aria-selected={b === book}>
                      <button
                        type="button"
                        onClick={() => {
                          setDrop(false);
                          setQ('');
                          setBook(b);
                        }}
                      >
                        {BOOK_TITLE[b]}
                        {b === book && I.check(16)}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <label className="dm-search" data-open={searching || q ? '' : undefined}>
                {I.search(20)}
                <input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  onFocus={() => setSearching(true)}
                  onBlur={() => setSearching(false)}
                  placeholder="Search"
                  aria-label={`Search ${BOOK_TITLE[book]}`}
                  type="search"
                  enterKeyHint="search"
                />
              </label>
            </div>
            {secs.length > 0 && (
              <div ref={tabs} className="dm-tabs" role="tablist" aria-label="Sections">
                {secs.map((s, i) => (
                  <button key={s.group} type="button" role="tab" className="dm-tab" aria-selected={i === active} onClick={() => goTo(i)}>
                    {s.group}
                  </button>
                ))}
              </div>
            )}
          </div>
          {showFilters && (
            <div className="dm-filters">
              <small>Filters</small>
              {(['veg', 'non', 'egg'] as Kind[])
                .filter((k) => kinds.has(k))
                .map((k) => (
                  <button key={k} type="button" className="dm-chipf" aria-pressed={f.has(k)} onClick={() => flip(k)}>
                    <Mark kind={k} />
                    {k === 'veg' ? 'Veg' : k === 'non' ? 'Non-veg' : 'Egg'}
                  </button>
                ))}
            </div>
          )}
        </div>

        <div className="dm-bookbody">
          <h2 tabIndex={-1}>{BOOK_TITLE[book]}</h2>
          {secs.length === 0 && <p className="dm-empty">Nothing matches. Try another word, or clear the filters.</p>}
          {secs.map((s) => (
            <section key={s.group} className="dm-bsec" data-group={s.group} aria-labelledby={`dm-s-${s.group}`}>
              <h3 id={`dm-s-${s.group}`} tabIndex={-1}>
                {s.group}
              </h3>
              {s.items.map((d) => (
                <div key={d.id} className="dm-row">
                  <button type="button" className="dm-row-open" onClick={() => onOpen(d)} aria-label={`${d.name}, details`}>
                    {hasRealPhoto(d.image_url, skin) && (
                      <span className="dm-row-ph" style={{ position: 'relative' }}>
                        <Photo item={d} sizes="(min-width: 480px) 448px, 92vw" />
                      </span>
                    )}
                    <span className="dm-row-name">
                      <Mark kind={kindOf(d)} />
                      <span>{d.name}</span>
                    </span>
                    {desc(d) && <span className="dm-row-desc">{desc(d)}</span>}
                  </button>
                  <div className="dm-row-foot">
                    <span>{inr(d.price)}</span>
                    <AddOrStep item={d} cart={cart} onAdd={() => onAdd(d)} chev={hasChoices(d)} />
                  </div>
                </div>
              ))}
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

/* ---------- a dish's sheet ---------- */

function DishSheet({ item, cart, onClose }: { item: Item; cart: DistrictCart; onClose: () => void }) {
  const skin = useSkin();
  const variations = cart.variationsFor(item);
  const groups = cart.groupsFor(item);
  const addons = cart.addonsFor(item);
  const [variationId, setVariationId] = useState<number | null>(variations[0]?.id ?? null);
  // A group whose every option is required is no choice at all: those come picked.
  const [optionIds, setOptionIds] = useState<Set<number>>(
    () => new Set(groups.filter((g) => g.min_select > 0 && g.min_select === g.options.length).flatMap((g) => g.options.map((o) => o.id))),
  );
  const [addonIds, setAddonIds] = useState<Set<number>>(new Set());
  const [quantity, setQuantity] = useState(1);
  const [want, setWant] = useState<number | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  const variation = variations.find((v) => v.id === variationId) ?? null;
  const options = groups.flatMap((g) => g.options.filter((o) => optionIds.has(o.id)));
  const chosenAddons = addons.filter((a) => addonIds.has(a.id));
  const each = (variation ? variation.price : item.price) + options.reduce((s, o) => s + o.price_delta, 0) + chosenAddons.reduce((s, a) => s + a.price, 0);
  const unmet = groups.find((g) => g.min_select > 0 && g.options.filter((o) => optionIds.has(o.id)).length < g.min_select);

  const toggle = (g: GrabbitMenuOptionGroup, id: number) => {
    setWant(null);
    setOptionIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        if (!(g.max_select === 1 && g.min_select > 0)) next.delete(id);
        return next;
      }
      const inGroup = g.options.filter((o) => next.has(o.id));
      // A full group swaps rather than refusing: a third topping on a "pick 2" replaces the first.
      if (inGroup.length >= g.max_select) next.delete(inGroup[0].id);
      next.add(id);
      return next;
    });
  };

  const add = () => {
    if (unmet) {
      setWant(unmet.id);
      scroller.current?.querySelector(`[data-grp="${unmet.id}"]`)?.scrollIntoView({ behavior: reduced() ? 'auto' : 'smooth', block: 'center' });
      return;
    }
    const ok = cart.onAddWith(item, {
      variation: variation ? { id: variation.id, name: variation.name, price: variation.price } : undefined,
      options: options.map((o) => ({ id: o.id, name: o.name, price: o.price_delta })),
      addons: chosenAddons.map((a) => ({ id: a.id, name: a.name, price: a.price })),
      quantity,
    });
    if (ok) onClose();
  };

  const rule = (g: GrabbitMenuOptionGroup) =>
    g.min_select > 0
      ? g.min_select === g.max_select
        ? `Required · Choose ${g.min_select}`
        : `Required · Choose ${g.min_select}–${Math.min(g.max_select, g.options.length)}`
      : g.max_select === 1
        ? 'Optional · Choose 1'
        : g.max_select < g.options.length
          ? `Optional · Up to ${g.max_select}`
          : 'Optional';

  const photo = hasRealPhoto(item.image_url, skin);
  const close = (
    <button type="button" className="dm-x" onClick={onClose} aria-label="Close">
      {I.close()}
    </button>
  );

  return (
    <Modal onClose={onClose}>
      <div className="dm-sheet" role="dialog" aria-modal="true" aria-label={item.name}>
        <div ref={scroller} className="dm-sheet-scroll">
          {photo ? (
            <div className="dm-sheet-ph">
              <Photo item={item} sizes="(min-width: 480px) 464px, 96vw" priority />
              {close}
            </div>
          ) : (
            <div className="dm-sheet-top">{close}</div>
          )}
          <div className="dm-sheet-body">
            <h2 className="dm-sheet-name">
              <Mark kind={kindOf(item)} />
              <span>{item.name}</span>
            </h2>
            {desc(item) && <p className="dm-sheet-desc">{desc(item)}</p>}
            <div className="dm-sheet-price">{variations.length ? `From ${inr(Math.min(...variations.map((v) => v.price)))}` : inr(item.price)}</div>

            {variations.length > 0 && (
              <div className="dm-grp" role="radiogroup" aria-label="Size">
                <p className="dm-grp-h">
                  Size<small>Required · Choose 1</small>
                </p>
                <ul className="dm-opts">
                  {variations.map((v) => (
                    <li key={v.id}>
                      <button type="button" role="radio" aria-checked={v.id === variationId} className="dm-opt" onClick={() => setVariationId(v.id)}>
                        <span>{v.name}</span>
                        <em>{inr(v.price)}</em>
                        <span className="dm-box" data-round="">{v.id === variationId && <i />}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {groups.map((g) => {
              const single = g.max_select === 1;
              return (
                <div key={g.id} className="dm-grp" data-grp={g.id} data-want={want === g.id ? '' : undefined} role={single ? 'radiogroup' : 'group'} aria-label={g.name}>
                  <p className="dm-grp-h">
                    {g.name}
                    <small>{want === g.id ? 'Pick one to continue' : rule(g)}</small>
                  </p>
                  <ul className="dm-opts">
                    {g.options.map((o) => {
                      const on = optionIds.has(o.id);
                      return (
                        <li key={o.id}>
                          <button type="button" role={single ? 'radio' : 'checkbox'} aria-checked={on} className="dm-opt" onClick={() => toggle(g, o.id)}>
                            <span>{o.name}</span>
                            {o.price_delta > 0 && <em>{inr(o.price_delta)}</em>}
                            <span className="dm-box" data-round={single ? '' : undefined}>
                              {on && (single ? <i /> : I.check(14))}
                            </span>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}

            {addons.length > 0 && (
              <div className="dm-grp" role="group" aria-label="Add-ons">
                <p className="dm-grp-h">
                  Add-ons<small>Optional</small>
                </p>
                <ul className="dm-opts">
                  {addons.map((a) => {
                    const on = addonIds.has(a.id);
                    return (
                      <li key={a.id}>
                        <button
                          type="button"
                          role="checkbox"
                          aria-checked={on}
                          className="dm-opt"
                          onClick={() =>
                            setAddonIds((p) => {
                              const nx = new Set(p);
                              if (nx.has(a.id)) nx.delete(a.id);
                              else nx.add(a.id);
                              return nx;
                            })
                          }
                        >
                          <span>{a.name}</span>
                          <em>{inr(a.price)}</em>
                          <span className="dm-box">{on && I.check(14)}</span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}
          </div>
        </div>
        <div className="dm-sheet-foot">
          <span className="dm-qty" role="group" aria-label="Quantity">
            <button type="button" onClick={() => setQuantity((x) => Math.max(1, x - 1))} aria-label="One fewer" disabled={quantity <= 1}>
              {I.minus(18)}
            </button>
            <b aria-live="polite">{quantity}</b>
            <button type="button" onClick={() => setQuantity((x) => Math.min(20, x + 1))} aria-label="One more">
              {I.plus(18)}
            </button>
          </span>
          <button type="button" className="dm-cta" onClick={add}>
            Add item - {inr(each * quantity)}
          </button>
        </div>
      </div>
    </Modal>
  );
}

/** A scrim behind a sheet: tap it or press Escape to close; the page behind holds still. */
function Modal({ onClose, children }: { onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <>
      <div className="dm-scrim" onClick={onClose} aria-hidden="true" />
      {children}
    </>
  );
}

/** A card floating over the page, District's way of showing the offers and the table's things. */
function Float({ label, onClose, children, xAbove, below }: { label: string; onClose: () => void; children: ReactNode; xAbove?: boolean; below?: ReactNode }) {
  const x = (
    <button type="button" className="dm-x" onClick={onClose} aria-label="Close">
      {I.close()}
    </button>
  );
  return (
    <Modal onClose={onClose}>
      <div className="dm-float" role="dialog" aria-modal="true" aria-label={label}>
        {xAbove && x}
        <div className="dm-float-card">
          {children}
          {!xAbove && x}
        </div>
        {below}
      </div>
    </Modal>
  );
}

/* ---------- the menu ---------- */

export default function DistrictMenu({
  slot,
  slug,
  cafe,
  table,
  tableCode,
  offers,
  isLoggedIn,
  wifi,
  reviewUrl,
  instagramHandle,
  rails,
  cart,
  palette,
  flair,
}: {
  slot: MenuSlot;
  slug: string;
  cafe: DistrictCafeInfo;
  table: string | null;
  tableCode: string | null;
  offers: GrabbitOffer[];
  isLoggedIn: boolean;
  wifi: { ssid: string; password: string | null } | null;
  reviewUrl: string | null;
  instagramHandle?: string | null;
  /** Sections shown as rows of dishes on the front page. */
  rails: string[];
  cart: DistrictCart;
  /** The cafe's own colours for District's blue (the glow, the books, the tints): none keeps District's. */
  palette?: CafePalette | null;
  /** The landing's flair (popFlair.ts, whose sheet the landing brings): its type and Add buttons here too. */
  flair?: CafeFlair;
}) {
  const { dishes, groups, start, onBack, onPlace } = slot;
  const router = useRouter();
  const skin = useSkin();

  // The parts of the menu, a book each, in the order their first section comes.
  const books = useMemo(() => {
    const out: GrabbitMenuCategory[] = [];
    for (const g of groups) {
      const c = dishes.find((d) => d.group === g)?.category;
      if (c && !out.includes(c)) out.push(c);
    }
    return out;
  }, [dishes, groups]);
  const bookOf = useCallback((g: string) => dishes.find((d) => d.group === g)?.category ?? null, [dishes]);

  const [book, setBookState] = useState<GrabbitMenuCategory | null>(() => {
    const b = entry().dmBook as GrabbitMenuCategory | undefined;
    return b && books.includes(b) ? b : null;
  });
  const [focusGroup, setFocusGroup] = useState<string | null>(null);
  const [layer, setLayer] = useState<Layer | null>(null);
  const live = useRef({ book, layer });
  useIsoLayoutEffect(() => {
    live.current = { book, layer };
  });

  const openBook = useCallback((b: GrabbitMenuCategory, group: string | null = null) => {
    window.history.pushState({ ...entry(), rmView: 'menu', dmBook: b, dmSheet: undefined } satisfies Entry, '');
    setFocusGroup(group);
    setBookState(b);
  }, []);
  /** Switching books from the open one's picker: the same history entry, now on the other book. */
  const switchBook = (b: GrabbitMenuCategory) => {
    window.history.replaceState({ ...entry(), dmBook: b } satisfies Entry, '');
    setFocusGroup(null);
    setBookState(b);
  };
  const openLayer = useCallback((l: Layer) => {
    if (!live.current.layer) window.history.pushState({ ...entry(), rmView: 'menu', dmSheet: 1 } satisfies Entry, '');
    setLayer(l);
  }, []);
  const closeLayer = useCallback(() => {
    if (entry().dmSheet) window.history.back();
    else setLayer(null);
  }, []);
  const closeBook = useCallback(() => {
    if (entry().dmBook) window.history.back();
    else setBookState(null);
  }, []);

  // Back and forward: whatever the entry says is open, is.
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const s = (e.state ?? {}) as Entry;
      if (s.rmView !== 'menu') return; // leaving the menu: RamyunExperience moves on
      if (!s.dmSheet) setLayer(null);
      const b = (s.dmBook as GrabbitMenuCategory | undefined) ?? null;
      if (b !== live.current.book) {
        setFocusGroup(null);
        setBookState(b && books.includes(b) ? b : null);
      }
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [books]);

  // From the landing's shortcut into a section: straight into its book, at it. From one of its top picks: the
  // menu with that dish's sheet open over it.
  useEffect(() => {
    if (start.dish && !entry().dmSheet) {
      const d = dishes.find((x) => x.id === start.dish);
      if (d) openLayer({ kind: 'dish', item: d });
      return;
    }
    if (!start.group || entry().dmBook) return;
    const b = bookOf(start.group);
    if (b) openBook(b, start.group);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on arriving
  }, []);

  // A sheet over the menu, or a book open over it: the page behind holds still.
  useBodyScrollLock(!!book || !!layer);

  // The books come in stacked and fan out as they scroll into view.
  const booksRef = useRef<HTMLDivElement>(null);
  const [booksIn, setBooksIn] = useState(false);
  useEffect(() => {
    const el = booksRef.current;
    if (!el) return;
    if (reduced()) return setBooksIn(true);
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          setBooksIn(true);
          io.disconnect();
        }
      },
      { rootMargin: '0px 0px -18% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const hasChoices = useCallback(
    (i: Item) => cart.variationsFor(i).length > 0 || cart.groupsFor(i).length > 0 || cart.addonsFor(i).length > 0,
    [cart],
  );
  const openDish = useCallback((i: Item) => openLayer({ kind: 'dish', item: i }), [openLayer]);
  /** Add: straight in when there's nothing to choose, else the dish's sheet to choose on. */
  const add = useCallback((i: Item) => (hasChoices(i) ? openDish(i) : cart.onAdd(i)), [cart, hasChoices, openDish]);

  // Quick bites: the cafe's own picks, else its best sellers with photos, else a photographed dish from each section.
  const quick = useMemo(() => {
    const byId = new Map(dishes.map((d) => [d.id, d]));
    const picked = (cafe.quick_bite_ids ?? []).map((id) => byId.get(id)).filter((d): d is Dish => !!d);
    if (picked.length) return picked;
    const photo = dishes.filter((d) => hasRealPhoto(d.image_url, skin));
    const best = photo.filter((d) => d.is_bestseller);
    if (best.length >= 3) return best.slice(0, 7);
    return groups.map((g) => photo.find((d) => d.group === g)).filter((d): d is Dish => !!d).slice(0, 7);
  }, [dishes, groups, cafe.quick_bite_ids, skin]);

  // A row is a teaser: its photographed dishes, unless too few of them have photos to make a row.
  const railSecs = rails
    .map((g) => {
      const all = dishes.filter((d) => d.group === g);
      const shot = all.filter((d) => hasRealPhoto(d.image_url, skin));
      return { group: g, items: shot.length >= 3 ? shot : all };
    })
    .filter((s) => s.items.length > 0);
  // An outlet's name carries its area ("CookiePookie - Ashok Vihar"): the brand is the title, the area under it.
  const [title, area] = cafe.name.split(/\s+[-–]\s+/, 2);

  const offer = offers[0];
  const insta = instagramHandle?.trim().replace(/^@/, '');
  const login = () => router.push(`/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`);
  /** Another of the landing's places: a sheet open over the menu closes first, its history entry with it. */
  const goPlace = (p: Place) => {
    if (!live.current.layer || !entry().dmSheet) return onPlace(p);
    const once = () => {
      window.removeEventListener('popstate', once);
      onPlace(p);
    };
    window.addEventListener('popstate', once);
    window.history.back();
  };
  const openWifi = () => (wifi ? openLayer({ kind: 'wifi' }) : goPlace('wifi'));

  const dock =
    layer === null &&
    (cart.count > 0 ? (
      <div className="dm-dock">
        <button type="button" className="dm-dock-round" onClick={() => openLayer({ kind: 'more' })} aria-label="More for your table">
          {I.up()}
        </button>
        <Link href={cart.href} className="dm-order">
          <b>{cart.count}</b>Order now{I.right()}
        </Link>
      </div>
    ) : (
      <div className="dm-dock">
        <div className="dm-pill">
          <button type="button" className="dm-dock-btn" onClick={openWifi}>
            {I.wifi()}Wi-Fi
          </button>
          <i />
          <button type="button" className="dm-dock-btn" onClick={() => goPlace('games')}>
            {I.games()}Games
          </button>
          <i />
          <button type="button" className="dm-dock-btn" onClick={() => openLayer({ kind: 'feedback' })}>
            {I.chat()}Feedback
          </button>
          <i />
          <button type="button" className="dm-dock-btn dm-dock-more" onClick={() => openLayer({ kind: 'more' })} aria-label="More for your table">
            {I.up()}
          </button>
        </div>
      </div>
    ));

  return (
    <div className={`dm-root ${FONTS}`} data-palette={palette ? '' : undefined} data-flair={flair} style={paletteVars(palette)}>
      <main className="dm-page" aria-hidden={book ? true : undefined}>
        <header className="dm-hero">
          <button type="button" className="dm-back" onClick={onBack} aria-label="Back">
            {I.back()}
          </button>
          <h1 id="rm-menu-title" className="dm-name" tabIndex={-1}>
            {title}
            {area && <span className="sr-only"> {area}</span>}
          </h1>
          {area && (
            <span className="dm-area" aria-hidden="true">
              {area}
            </span>
          )}
          {table && <span className="dm-table">Table No. {table}</span>}
        </header>

        {offer && (
          <button type="button" className="dm-offer" onClick={() => openLayer({ kind: 'offers' })} aria-label={`${offerHeadline(offer)}. See the offers`}>
            <span className="dm-offer-ic" aria-hidden="true">🎁</span>
            <span className="dm-offer-txt">
              <b>
                {offerHeadline(offer)}
                {I.right(16)}
              </b>
              <small>{offerTerms(offer)[0] ?? 'Exclusively for you'}</small>
            </span>
            {!isLoggedIn && <span className="dm-offer-cta">Login to avail</span>}
          </button>
        )}

        {quick.length > 0 && (
          <section className="dm-block" aria-labelledby="dm-quick">
            <div className="dm-label">
              <h2 id="dm-quick">Quick Bites</h2>
            </div>
            <CoverFlow items={quick} cart={cart} onOpen={openDish} onAdd={add} />
          </section>
        )}

        {books.length > 0 && (
          <section aria-labelledby="dm-menu-h">
            <div className="dm-menuhead">
              <div>
                <small>What&apos;s on</small>
                <h2 id="dm-menu-h">The menu</h2>
              </div>
            </div>
            <div ref={booksRef} className="dm-books" data-in={booksIn ? '' : undefined}>
              {books.map((b) => (
                <button key={b} type="button" className="dm-book" data-cat={b} onClick={() => openBook(b)} aria-label={`Open the ${BOOK_TITLE[b]} menu`}>
                  <span>{BOOK_TITLE[b]}</span>
                </button>
              ))}
            </div>
          </section>
        )}

        {railSecs.map((s) => (
          <section key={s.group} className="dm-block" aria-labelledby={`dm-r-${s.group}`}>
            <div className="dm-label">
              <h2 id={`dm-r-${s.group}`}>{s.group}</h2>
            </div>
            <div className="dm-rail">
              {s.items.map((d) => (
                <div key={d.id} className="dm-card">
                  <div className="dm-card-ph">
                    <button type="button" className="dm-card-open" onClick={() => openDish(d)} aria-label={`${d.name}, details`}>
                      <Photo item={d} sizes="126px" />
                    </button>
                    <Mark kind={kindOf(d)} />
                    <AddOrStep item={d} cart={cart} onAdd={() => add(d)} chev={hasChoices(d)} />
                  </div>
                  <div className="dm-card-txt">
                    <b>{d.name}</b>
                    <span>{inr(d.price)}</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}

        <div className="dm-disc">
          <button type="button" onClick={() => openLayer({ kind: 'disc' })}>
            Disclaimers
          </button>
        </div>
      </main>

      {book && (
        <BookView
          cafeName={title}
          books={books}
          book={book}
          setBook={switchBook}
          dishes={dishes}
          groups={groups}
          focusGroup={focusGroup}
          cart={cart}
          onAdd={add}
          onOpen={openDish}
          onClose={closeBook}
          hasChoices={hasChoices}
        />
      )}

      {dock}

      {layer?.kind === 'dish' && <DishSheet key={layer.item.id} item={layer.item} cart={cart} onClose={closeLayer} />}

      {layer?.kind === 'offers' && (
        <Float
          label="Available offers"
          onClose={closeLayer}
          xAbove
          below={
            !isLoggedIn && (
              <button type="button" className="dm-black" onClick={login}>
                Login to avail
              </button>
            )
          }
        >
          <div className="dm-offers-h">
            <h2>Available offers</h2>
          </div>
          <div className="dm-offer-rows">
            {offers.map((o) => (
              <div key={o.id} className="dm-offer-row">
                <span className="dm-offer-ic" aria-hidden="true">🎁</span>
                <span>
                  <b>{offerHeadline(o)}</b>
                  <small>{offerTerms(o).join(' · ') || o.description}</small>
                </span>
              </div>
            ))}
          </div>
        </Float>
      )}

      {layer?.kind === 'more' && (
        <Float label="For your table" onClose={closeLayer}>
          {cart.count > 0 && (
            <>
              <h3 className="dm-grp-title">Your order</h3>
              <div className="dm-tiles">
                <Link href={cart.href} className="dm-tile">
                  {I.bag()}View your order ({cart.count})
                </Link>
              </div>
            </>
          )}
          <h3 className="dm-grp-title">At the cafe</h3>
          <div className="dm-tiles">
            <button type="button" className="dm-tile" onClick={openWifi}>
              {I.wifi(20)}Wi-Fi
            </button>
            <button type="button" className="dm-tile" onClick={() => goPlace('games')}>
              {I.games(20)}Play a game
            </button>
            <button type="button" className="dm-tile" onClick={() => openLayer({ kind: 'feedback' })}>
              {I.chat(20)}Feedback
            </button>
            {reviewUrl && (
              <a className="dm-tile" href={reviewUrl} target="_blank" rel="noopener noreferrer">
                {GoogleG}Google reviews
              </a>
            )}
            {insta && (
              <a className="dm-tile" href={`https://instagram.com/${encodeURIComponent(insta)}`} target="_blank" rel="noopener noreferrer">
                {InstagramIcon}@{insta}
              </a>
            )}
          </div>
        </Float>
      )}

      {layer?.kind === 'disc' && (
        <Float label="Disclaimers" onClose={closeLayer}>
          <h3 className="dm-grp-title">Disclaimers</h3>
          <CafeSoldBy tradingName={cafe.name} legalName={cafe.legal_name} address={cafe.address} fssai={cafe.fssai_number} />
        </Float>
      )}

      {layer?.kind === 'wifi' && wifi && <WifiSheet cafeName={cafe.name} wifi={wifi} onClose={closeLayer} />}
      {layer?.kind === 'feedback' && (
        <FeedbackSheet slug={slug} cafeName={cafe.name} logoUrl={cafe.logo_url} ring={null} tableCode={tableCode} onClose={closeLayer} />
      )}

      <style>{DISTRICT_CSS}</style>
    </div>
  );
}
