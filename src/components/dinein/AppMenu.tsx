'use client';
/**
 * A cafe's menu as an app (menuApp in lib/cafeLanding: The Hims Cafe's), after the ordering app of a coffee chain
 * the user sent (2026-12-31), in the cafe's own yellow and black: the menu page of the landing (RamyunExperience's
 * renderMenu), ordering through Grabbit's cart (MenuClient's, as DistrictMenu does).
 *
 * A tab bar runs along the bottom: Home, Category, the day's offers (the raised circle), Rewards and the Cart.
 * - Home: a dark header with the greeting and the outlet, search and Order again, the cafe's hours over its own lit
 *   sign in its photo (or its name drawn lit up, without a photo) and a row of coins (its offers and a few
 *   sections); then Top picks!, on a phone's first screen, its offer banners, one section as a photo banner over its
 *   dishes, and a grid of dishes.
 * - Category: every section as a photo tile; a tile opens the sections in a sidebar with its dishes beside it.
 * - Offers: the cafe's own offer banners, Grabbit's live offers and a way to bring a friend.
 * - Rewards: the cafe's stamp card and coins as cards (Explore), and where the guest is on them (Active).
 * - Cart: Grabbit's cart page.
 * The avatar opens a profile: the guest's account, orders, rewards, help and the legal pages.
 *
 * A dish is its photo, its name and its price, with Add in the photo's corner and nothing else on it: where every dish
 * is veg, that's said once (AllVeg) rather than marked on each. Add puts it straight in the cart, where it flies to
 * the cart's tab, when it has nothing to choose, and opens the add-on sheet when it has (the dish's sheet without its
 * photo); once in, Add turns into a stepper. Each screen and sheet adds a history entry on
 * the menu's own (rmView: 'menu'), so the phone's back button retraces them; tabs replace one another rather than
 * piling up. Screens slide between one another, tiles rise in as they come into view, and it all holds still
 * under reduced motion.
 */
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type ComponentProps,
  type CSSProperties,
  type PointerEvent as RPointerEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import Link from 'next/link';
import { getImageProps } from 'next/image';
import type { GrabbitMenuItem, GrabbitMenuOptionGroup } from '@gradient365/gradient-commons';
import { inr } from '@/components/gb/format';
import { MS } from '@/components/gb/kit';
import { CafeSoldBy } from '@/components/gb/CafeSoldBy';
import { offerHeadline, offerTerms, type GrabbitOffer } from '@/components/gb/offers';
import { stampProgressLine, type LoyaltyBalance, type StampStatus, type StampTier } from '@/lib/loyalty';
import type { MenuApp, MenuCircle } from '@/lib/cafeLanding';
import { useCafePath } from '@/lib/skinContext';
import { useBodyScrollLock } from '@/lib/useBodyScrollLock';
import type { DistrictCart } from './DistrictMenu';
import GrabbitMascot from './GrabbitMascot';
import { MascotKindContext } from './mascotKind';
import { NewYearContext } from './NewYear';
import { YAK_FACE } from './YakMascot';
import type { MenuSlot } from './RamyunExperience';
import type { Place } from './RamyunHome';
import type { ShowcaseBanner } from './StudioShowcase';
import { DishPhoto, paletteVars, reducedMotion, type CafePalette, type Dish } from './ramyunKit';
import { APP_MENU_CSS } from './appMenuStyles';
import { allVeg, dishesOf, featureDishes, greetingFor, indiaHour, kindOf, resolvePicks, searchDishes, sectionCover, type Kind } from './appMenuData';

type Item = GrabbitMenuItem;
type View = 'home' | 'category' | 'browse' | 'offers' | 'rewards' | 'profile';
/** What's open over the menu: a dish (`shot`: its photo as shown where it was opened from), the search, what to order again, or the cafe's details. */
type Sheet = { kind: 'dish'; dish: Dish; shot?: string | null } | { kind: 'search' } | { kind: 'again' } | { kind: 'info' };
/** What this menu keeps in a history entry, on top of RamyunExperience's own. */
type Entry = { rmView?: string; rmLayer?: 1; amView?: View; amGroup?: string; amDepth?: number; amSheet?: 1 };

/** A dish the guest has ordered here before (the orders API's top items). */
export type AgainItem = { menu_item_id: number; menu_item_name?: string; total_ordered?: number };

export type AppMenuCafe = {
  id: number;
  name: string;
  logo_url?: string | null;
  legal_name?: string | null;
  address?: string | null;
  fssai_number?: string | null;
  outlet_area?: string | null;
};

/** The screens that are tabs, in the bar's order (the cart, last, is its own page). */
const TABS: View[] = ['home', 'category', 'offers', 'rewards'];
/** Where each screen sits, left to right, so a move slides the right way. */
const ORDER: Record<View, number> = { home: 0, category: 1, browse: 1.5, offers: 2, rewards: 3, profile: -1 };
const STAMP_RULES = ['Any paid order', 'One stamp a day', 'Shows up at checkout'];
const AS_GUEST = { 'x-grabbit-actor': 'customer' };

const entry = (): Entry => ((typeof window === 'undefined' ? null : window.history.state) ?? {}) as Entry;
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/* ---------- small pieces ---------- */

const svg = (d: string, size = 24, sw = 1.7, fill = 'none') => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={fill} stroke="currentColor" strokeWidth={sw} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);
const I = {
  back: (s = 24) => svg('M15 5l-7 7 7 7', s, 2.2),
  right: (s = 20) => svg('M9 5l7 7-7 7', s, 2),
  down: (s = 16) => svg('M6 9l6 6 6-6', s, 2.2),
  search: (s = 24) => svg('M10.5 3.5a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM20.5 20.5l-5-5', s, 2),
  close: (s = 22) => svg('M6 6l12 12M18 6L6 18', s, 2.2),
  minus: (s = 16) => svg('M5 12h14', s, 2.6),
  plus: (s = 16) => svg('M12 5v14M5 12h14', s, 2.6),
  pin: (s = 18) => svg('M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0C18.5 15.4 12 21 12 21zm0-8.5a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z', s, 0, 'currentColor'),
  home: (s = 26) => svg('M3.5 10.5 12 3.5l8.5 7V20a.5.5 0 0 1-.5.5h-5v-6h-6v6H4a.5.5 0 0 1-.5-.5z', s, 1.7),
  grid: (s = 26) => svg('M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 16.7a3.2 3.2 0 1 0 6.4 0 3.2 3.2 0 1 0-6.4 0', s, 1.7),
  card: (s = 26) => svg('M3 6.5h18v11H3zM3 10h18M6.5 14.5h4', s, 1.7),
  cart: (s = 26) => svg('M3 4h2.2l2.3 10.4h10.3L20 7H6.4M9.5 19.5a1 1 0 1 0 0-.01M17 19.5a1 1 0 1 0 0-.01', s, 1.7),
  edit: (s = 20) => svg('M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4', s, 1.8),
  check: (s = 14) => svg('M5 12.5l4.5 4.5L19 7.5', s, 3),
  spark: (s = 16) => svg('M12 2.5c.7 4.6 2.5 6.6 7 7.5-4.5.9-6.3 2.9-7 7.5-.7-4.6-2.5-6.6-7-7.5 4.5-.9 6.3-2.9 7-7.5z', s, 0, 'currentColor'),
  info: (s = 18) => svg('M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 7.6v.01', s, 1.8),
};

/** An icon from the app's set, kept out of what's read out (its ligature text would be). */
const Ms = ({ name, size = 22 }: { name: string; size?: number }) => (
  <span className="am-ms" aria-hidden="true">
    <MS name={name} size={size} />
  </span>
);

const KIND_LABEL: Record<Kind, string> = { veg: 'Vegetarian', non: 'Non-vegetarian', egg: 'Contains egg' };
/** Every dish on this menu is veg (allVeg). */
const AllVegContext = createContext(false);
/** The veg, non-veg or egg mark. Left off lists where every dish is veg, unless `always` (a dish's own sheet). */
function Mark({ item, className = '', always }: { item: Item; className?: string; always?: boolean }) {
  const same = useContext(AllVegContext);
  const k = kindOf(item);
  return k && (always || !same) ? <span className={`am-mark ${className}`} data-kind={k} role="img" aria-label={KIND_LABEL[k]} /> : null;
}
/** That every dish is veg, said once beside a heading. */
function AllVeg() {
  return useContext(AllVegContext) ? (
    <span className="am-allveg">
      <span className="am-mark" data-kind="veg" aria-hidden="true" />
      All veg
    </span>
  ) : null;
}

/** Words with their rupee sign set apart (.am-rs): the display face has none, and the text face's stand-in runs heavy. */
const withRupee = (text: string): ReactNode => text.split(/(₹)/).map((part, i) => (part === '₹' ? <span key={i} className="am-rs">₹</span> : part));

const desc = (i: Item) => i.description?.trim() ?? '';
/** "Knowledge Park", from an outlet named "The Hims Cafe - Knowledge Park", where it has no area of its own. */
const areaOf = (c: AppMenuCafe) => c.outlet_area?.trim() || c.name.split(/\s+[-–]\s+/)[1]?.trim() || '';
/** "HIMS" for the lit-up sign, from "The Hims Cafe". */
const signWord = (name: string) =>
  name
    .replace(/^the\s+/i, '')
    .replace(/\s+(cafe|café|coffee)$/i, '')
    .trim()
    .toUpperCase();

/** The cafe's logo, for a dish with no photo of its own (Photo). */
const LogoContext = createContext<string | null>(null);

/**
 * A dish's photo. Where the menu has none for it, the cafe's logo on a plain tile, rather than the drawing of a
 * dish that DishPhoto falls back on, which may not look like this one.
 */
function Photo(props: ComponentProps<typeof DishPhoto>) {
  const logo = useContext(LogoContext);
  if (props.dish.photo || !logo) return <DishPhoto {...props} />;
  return <span className={`rm-ph am-ph-logo ${props.className ?? ''}`} style={{ '--logo': `url("${logo}")` } as CSSProperties} />;
}

/** The photo already showing on the tile or row `el` is in: it stands behind the dish sheet's own while that loads. */
const shotOf = (el: Element | null) => el?.closest('.am-tile, .am-row')?.querySelector('img')?.currentSrc || null;

/** Tiles and rows rise in as they come into view, once. */
function useReveal<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reducedMotion() || typeof IntersectionObserver === 'undefined') {
      el.dataset.in = '';
      return;
    }
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting) {
          el.dataset.in = '';
          io.disconnect();
        }
      },
      { rootMargin: '0px 0px -8% 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return ref;
}

/** The cafe's coins and stamp card, and the guest's place on them once logged in. Null: it has none. */
type Loyalty = { coins: LoyaltyBalance | null; stamps: StampStatus | null };
function useLoyalty(cafeId: number, on: boolean): Loyalty | null | 'loading' {
  const [got, setGot] = useState<Loyalty | null | 'loading'>('loading');
  useEffect(() => {
    if (!on) return;
    let live = true;
    const get = async <T,>(path: string) => {
      const r = await fetch(`/api/proxy/grabit/${path}?cafeId=${cafeId}`, { headers: AS_GUEST });
      if (!r.ok) throw new Error(String(r.status));
      return (await r.json()) as T;
    };
    void Promise.allSettled([get<LoyaltyBalance>('loyalty'), get<StampStatus>('loyalty/stamps')]).then(([c, s]) => {
      if (!live) return;
      const coins = c.status === 'fulfilled' && c.value?.active ? c.value : null;
      const stamps = s.status === 'fulfilled' && s.value?.active && s.value.tiers?.length ? s.value : null;
      setGot(coins || stamps ? { coins, stamps } : null);
    });
    return () => {
      live = false;
    };
  }, [cafeId, on]);
  return got;
}

/** A takeaway cup in the cafe's colours, standing in Order again with its lid over the edge. */
function Cup() {
  const stop = (offset: number, stopColor: string) => <stop offset={offset} style={{ stopColor }} />;
  const accent = (keep: number, other: string) => `color-mix(in srgb, var(--am-accent) ${keep}%, ${other})`;
  return (
    <svg className="am-cup" viewBox="0 0 46 70" aria-hidden="true">
      <defs>
        <linearGradient id="am-cup-paper">
          {stop(0, '#D9D5CC')}
          {stop(0.24, '#FFFFFF')}
          {stop(0.66, '#F4F2ED')}
          {stop(1, '#C4BFB4')}
        </linearGradient>
        <linearGradient id="am-cup-sleeve">
          {stop(0, accent(74, '#7A2E00'))}
          {stop(0.24, accent(74, '#FFFFFF'))}
          {stop(0.6, 'var(--am-accent)')}
          {stop(1, accent(68, '#7A2E00'))}
        </linearGradient>
        <linearGradient id="am-cup-lid">
          {stop(0, '#0E0D0C')}
          {stop(0.26, '#5B574F')}
          {stop(0.62, '#24221F')}
          {stop(1, '#080807')}
        </linearGradient>
      </defs>
      <path d="M7 17h32l-3.4 47.6a3.4 3.4 0 0 1-3.4 3.2H13.8a3.4 3.4 0 0 1-3.4-3.2z" fill="url(#am-cup-paper)" />
      <path d="M8.1 30.5h29.8l-1.7 23.6H9.8z" fill="url(#am-cup-sleeve)" />
      <path d="M10 9.5 11.4 5a2.8 2.8 0 0 1 2.7-2h17.8a2.8 2.8 0 0 1 2.7 2L36 9.5z" fill="url(#am-cup-lid)" />
      <rect x="4.5" y="9" width="37" height="8.6" rx="3" fill="url(#am-cup-lid)" />
    </svg>
  );
}

/**
 * The cafe's mascot as the guest's picture, its face framed in the circle it sits in, whose size is --s. The Grabbit bunny is
 * the landing's own, in 3D, in its sunglasses once it has put them on there; the yak's is a portrait drawn by its 3D one, as
 * its hair would be lost on a live one this small.
 */
function MascotFace() {
  return useContext(MascotKindContext) === 'yak' ? (
    // eslint-disable-next-line @next/next/no-img-element -- a small picture of its own
    <img className="am-yak" src={YAK_FACE} alt="" decoding="async" draggable={false} />
  ) : (
    <span className="am-bun" aria-hidden="true">
      <GrabbitMascot pose="hello" still shades />
    </span>
  );
}

/** The cafe's photo at the width the header shows it (Next's optimiser), or as it is where that can't take it. */
function coverSources(src: string): { src: string; srcSet?: string; sizes?: string } {
  try {
    const { props } = getImageProps({ src, alt: '', fill: true, sizes: '(min-width: 480px) 538px, 112vw' });
    return { src: props.src, srcSet: props.srcSet, sizes: props.sizes };
  } catch {
    return { src };
  }
}

/**
 * The cafe's photo in Home's dark header: from under the search bar, where the truck's own lit sign stands for the
 * cafe's name, sinking back into the dark before the coins. It drifts slowly closer and back.
 */
function HeroPhoto({ src }: { src: string }) {
  const s = useMemo(() => coverSources(src), [src]);
  const [ready, setReady] = useState(false);
  // A cached photo can finish loading before React is listening for it.
  const seen = useCallback((el: HTMLImageElement | null) => {
    if (el?.complete && el.naturalWidth > 0) setReady(true);
  }, []);
  return (
    <span className="am-hero-photo" data-ready={ready ? '' : undefined} aria-hidden="true">
      {/* eslint-disable-next-line @next/next/no-img-element -- sized by its srcset, drifting under CSS */}
      <img ref={seen} {...s} alt="" decoding="async" fetchPriority="high" draggable={false} onLoad={() => setReady(true)} />
      <span className="am-hero-lamp" />
    </span>
  );
}

/** Home's dark, as in the stylesheet (--am-night). */
const NIGHT = '#161513';
/**
 * While Home's dark header is at the top of a phone's screen, the browser's own strip above the page is that dark too,
 * and so is the gap a pull down opens: not a white band over it. iPhones read it off the page's background (iOS 26) or
 * the theme colour (before it), Android off the theme colour. Put back as it was once the header has scrolled away.
 */
function useDarkTop(header: RefObject<HTMLElement | null>, on: boolean) {
  useEffect(() => {
    const el = header.current;
    if (!on || !el || typeof IntersectionObserver === 'undefined' || !window.matchMedia('(max-width: 480px)').matches) return;
    const metas = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')];
    const pages = [document.documentElement, document.body];
    let undo: (() => void) | null = null;
    const set = (dark: boolean) => {
      if (dark === !!undo) return;
      if (!dark) {
        undo?.();
        undo = null;
        return;
      }
      const colours = metas.map((m) => m.content);
      const grounds = pages.map((p) => p.style.backgroundColor);
      metas.forEach((m) => (m.content = NIGHT));
      pages.forEach((p) => (p.style.backgroundColor = NIGHT));
      undo = () => {
        metas.forEach((m, i) => (m.content = colours[i]));
        pages.forEach((p, i) => (p.style.backgroundColor = grounds[i]));
      };
    };
    // Watches the line along the very top of the screen. Its first answer comes after RamyunExperience has set the
    // view's own colours, which are then what this puts back.
    const io = new IntersectionObserver(([e]) => set(e.isIntersecting), { rootMargin: '0px 0px -99% 0px' });
    io.observe(el);
    return () => {
      io.disconnect();
      set(false);
    };
  }, [header, on]);
}

/* ---------- Add, and the stepper it becomes ---------- */

function AddControl({
  dish,
  cart,
  onAdd,
  look,
  choices,
}: {
  dish: Dish;
  cart: DistrictCart;
  onAdd: (d: Dish, el: HTMLElement) => void;
  /** 'tile': in the corner of a tile's photo; 'row': at the end of a dish's row. */
  look: 'tile' | 'row';
  choices: boolean;
}) {
  const qty = cart.qtyOf(dish.id);
  if (qty > 0) {
    return (
      <span className={`am-step am-step-${look}`} role="group" aria-label={`${dish.name} in your order`}>
        <button type="button" onClick={() => cart.onQty(dish.id, qty - 1)} aria-label={`Remove one ${dish.name}`}>
          {I.minus(15)}
        </button>
        <b key={qty} aria-live="polite">
          {qty}
        </b>
        <button type="button" onClick={(e) => (choices ? onAdd(dish, e.currentTarget) : cart.onQty(dish.id, qty + 1))} aria-label={`Add one more ${dish.name}`}>
          {I.plus(15)}
        </button>
      </span>
    );
  }
  return (
    <button type="button" className={`am-add am-add-${look}`} onClick={(e) => onAdd(dish, e.currentTarget)} aria-label={`Add ${dish.name}${choices ? ', with choices' : ''}`}>
      {look === 'row' ? 'ADD' : 'Add'}
    </button>
  );
}

/** A dish as a tile: its photo with Add in its corner, then its name and price. */
function Tile({
  dish,
  cart,
  onOpen,
  onAdd,
  choices,
  eager,
  i = 0,
}: {
  dish: Dish;
  cart: DistrictCart;
  onOpen: (d: Dish, el: HTMLElement) => void;
  onAdd: (d: Dish, el: HTMLElement) => void;
  choices: boolean;
  eager?: boolean;
  i?: number;
}) {
  return (
    <article className="am-tile" style={{ '--i': i } as CSSProperties}>
      <div className="am-tile-ph">
        <button type="button" className="am-tile-open" onClick={(e) => onOpen(dish, e.currentTarget)} aria-label={`${dish.name}, details`}>
          <Photo dish={dish} variant="card" eager={eager} />
        </button>
        <Mark item={dish} className="am-tile-mark" />
        <AddControl dish={dish} cart={cart} onAdd={onAdd} look="tile" choices={choices} />
      </div>
      <h3 className="am-tile-name">{dish.name}</h3>
      <p className="am-tile-price">{inr(dish.price)}</p>
    </article>
  );
}

/** A dish as a row: its photo, its name and price, and ADD. */
function Row({
  dish,
  cart,
  onOpen,
  onAdd,
  choices,
  i = 0,
}: {
  dish: Dish;
  cart: DistrictCart;
  onOpen: (d: Dish, el: HTMLElement) => void;
  onAdd: (d: Dish, el: HTMLElement) => void;
  choices: boolean;
  i?: number;
}) {
  return (
    <article className="am-row" style={{ '--i': i } as CSSProperties}>
      <button type="button" className="am-row-open" onClick={(e) => onOpen(dish, e.currentTarget)} aria-label={`${dish.name}, details`}>
        <Photo dish={dish} variant="thumb" className="am-row-ph" />
      </button>
      <div className="am-row-body">
        <h3 className="am-row-name">
          <Mark item={dish} />
          <span>{dish.name}</span>
        </h3>
        {desc(dish) && <p className="am-row-desc">{desc(dish)}</p>}
        <div className="am-row-foot">
          <b>{inr(dish.price)}</b>
          <AddControl dish={dish} cart={cart} onAdd={onAdd} look="row" choices={choices} />
        </div>
      </div>
    </article>
  );
}

/* ---------- carousels ---------- */

/** The cafe's offer banners, whole, stepping along by themselves; each opens its section. */
function Banners({ banners, onOpen }: { banners: ShowcaseBanner[]; onOpen: (b: ShowcaseBanner) => void }) {
  const track = useRef<HTMLDivElement>(null);
  const [on, setOn] = useState(0);
  const held = useRef(false);
  const n = banners.length;

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const sync = () => setOn(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
    el.addEventListener('scroll', sync, { passive: true });
    return () => el.removeEventListener('scroll', sync);
  }, []);

  const goTo = useCallback((i: number) => {
    const el = track.current;
    if (!el) return;
    el.scrollTo({ left: el.clientWidth * i, behavior: reducedMotion() ? 'instant' : 'smooth' });
  }, []);

  useEffect(() => {
    if (n < 2 || reducedMotion()) return;
    const t = window.setInterval(() => {
      const el = track.current;
      if (!el || held.current || document.hidden) return;
      const r = el.getBoundingClientRect();
      if (r.bottom < 0 || r.top > window.innerHeight) return;
      goTo((Math.round(el.scrollLeft / el.clientWidth) + 1) % n);
    }, 4200);
    return () => window.clearInterval(t);
  }, [n, goTo]);

  if (!n) return null;
  return (
    <section className="am-banners" aria-roledescription="carousel" aria-label="Offers">
      <div
        ref={track}
        className="am-banner-track"
        onPointerDown={() => (held.current = true)}
        onPointerUp={() => window.setTimeout(() => (held.current = false), 2400)}
        onMouseEnter={() => (held.current = true)}
        onMouseLeave={() => (held.current = false)}
      >
        {banners.map((b, i) => (
          <button key={b.src} type="button" className="am-banner" onClick={() => onOpen(b)} aria-label={b.alt} data-on={i === on ? '' : undefined}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={b.src} alt="" loading={i <= on + 1 ? 'eager' : 'lazy'} decoding="async" draggable={false} />
          </button>
        ))}
      </div>
      {n > 1 && (
        <div className="am-dots" role="group" aria-label="Offer banners">
          {banners.map((b, i) => (
            <button key={b.src} type="button" className="am-dot" data-on={i === on ? '' : undefined} aria-label={`Show offer ${i + 1}`} aria-current={i === on ? 'true' : undefined} onClick={() => goTo(i)} />
          ))}
        </div>
      )}
    </section>
  );
}

/** A round story as a plain coin, its words as big as fit across its face. The coin is drawing only: the button is read
    out by its label. */
function Circle({ c, i, onOpen }: { c: MenuCircle; i: number; onOpen: (c: MenuCircle) => void }) {
  // Spaces, I and 1 take half a letter's room.
  const size = Math.min(92 / Math.max(...c.art.map((line) => line.length - (line.match(/[ I1]/g)?.length ?? 0) / 2)), 15.5);
  return (
    <li style={{ '--i': i, '--t': size } as CSSProperties}>
      <button type="button" className="am-circle" onClick={() => onOpen(c)}>
        <span className="am-coin" aria-hidden="true">
          {c.art.map((line) => (
            <span key={line}>{withRupee(line)}</span>
          ))}
        </span>
        <span className="am-circle-label">{c.label}</span>
      </button>
    </li>
  );
}

/* ---------- the dish's sheet ---------- */

/** A takeaway cup on a drink's sizes, each a little taller than the one before (`k`: 0 the smallest, 1 the biggest). */
const CupMark = ({ k }: { k: number }) => (
  <svg className="am-size-cup" viewBox="0 0 18 26" fill="currentColor" fillRule="evenodd" style={{ height: 19.5 + 6 * k }} aria-hidden="true">
    <path d="M4 0h10l2 5h2v3h-1.4L14.9 26H3.1L1.4 8H0V5h2zM5.2 1.8 4 5h10l-1.2-3.2zM3.4 8l.4 4.2h10.4l.4-4.2zM4.5 19.8l.4 4h8.2l.4-4z" />
  </svg>
);

/** The close mark of the add-on sheet: a bold capital X. */
const BoldX = () => (
  <svg width="10" height="11" viewBox="0 0 10 11" fill="currentColor" aria-hidden="true">
    <path d="M0 0h3.3L5 3.2 6.7 0H10L6.8 5.4 10 11H6.7L5 7.6 3.3 11H0l3.2-5.6z" />
  </svg>
);

/** One thing to choose, on a card of its own: a tick box, its name and what it adds to the price. */
function Choice({ name, adds, on, single, onPick }: { name: string; adds: number; on: boolean; /** One of its group has to be picked. */ single?: boolean; onPick: () => void }) {
  return (
    <button type="button" role={single ? 'radio' : 'checkbox'} aria-checked={on} className="am-opt" onClick={onPick}>
      <span className="am-box">{on && I.check(13)}</span>
      <span className="am-opt-t">{name}</span>
      {adds > 0 && <b>+{withRupee(inr(adds))}</b>}
    </button>
  );
}

/**
 * A dish. One with something to choose opens the add-on sheet, however it's opened (Add, or a tap on it), and it's the coffee
 * chain's own to the measure: no photo, its name over a heavy rule, the sizes, each group of add-ons, and Add Item. One with
 * nothing to choose shows its photo and what it is.
 */
function DishSheet({
  dish,
  shot,
  cart,
  onClose,
  onAdded,
}: {
  dish: Dish;
  /** Its photo as the tile or row it was opened from shows it (shotOf). */
  shot?: string | null;
  cart: DistrictCart;
  onClose: () => void;
  onAdded: (el: HTMLElement | null) => void;
}) {
  const variations = cart.variationsFor(dish);
  const groups = cart.groupsFor(dish);
  const addons = cart.addonsFor(dish);
  const pick = variations.length > 0 || groups.length > 0 || addons.length > 0;
  const [variationId, setVariationId] = useState<number | null>(variations[0]?.id ?? null);
  // A group whose every option is required is no choice at all: those come picked.
  const [optionIds, setOptionIds] = useState<Set<number>>(
    () => new Set(groups.filter((g) => g.min_select > 0 && g.min_select === g.options.length).flatMap((g) => g.options.map((o) => o.id))),
  );
  const [addonIds, setAddonIds] = useState<Set<number>>(new Set());
  const [quantity, setQuantity] = useState(1);
  const [want, setWant] = useState<number | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const cta = useRef<HTMLButtonElement>(null);

  const variation = variations.find((v) => v.id === variationId) ?? null;
  const options = groups.flatMap((g) => g.options.filter((o) => optionIds.has(o.id)));
  const chosenAddons = addons.filter((a) => addonIds.has(a.id));
  const each =
    (variation ? variation.price : dish.price) + options.reduce((s, o) => s + o.price_delta, 0) + chosenAddons.reduce((s, a) => s + a.price, 0);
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
      scroller.current?.querySelector(`[data-grp="${unmet.id}"]`)?.scrollIntoView({ behavior: reducedMotion() ? 'auto' : 'smooth', block: 'center' });
      return;
    }
    const ok = cart.onAddWith(dish, {
      variation: variation ? { id: variation.id, name: variation.name, price: variation.price } : undefined,
      options: options.map((o) => ({ id: o.id, name: o.name, price: o.price_delta })),
      addons: chosenAddons.map((a) => ({ id: a.id, name: a.name, price: a.price })),
      quantity,
    });
    if (ok) onAdded(cta.current);
  };

  /** How many of a group to choose: "Choose 1" where something has to be, "Max 1" where it's up to the guest. */
  const rule = (g: GrabbitMenuOptionGroup) => {
    const most = Math.min(g.max_select, g.options.length);
    if (g.min_select > 0) return g.min_select === most ? `Choose ${most}` : `Choose ${g.min_select}–${most}`;
    return `Max ${most}`;
  };

  return (
    <SheetFrame label={dish.name} onClose={onClose} className={pick ? 'am-dish am-pick' : 'am-dish'} cross={pick ? <BoldX /> : undefined}>
      <div ref={scroller} className="am-sheet-scroll">
        {!pick && (
          <div className="am-dish-ph">
            <Photo dish={dish} variant="hero" eager backdrop={shot} />
          </div>
        )}
        <div className="am-dish-body">
          {pick ? (
            <h2 className="am-pick-name">{dish.name}</h2>
          ) : (
            <div className="am-dish-h">
              <h2 className="am-dish-name">
                <Mark item={dish} always />
                <span>{dish.name}</span>
              </h2>
              <p className="am-dish-price">{inr(dish.price)}</p>
              {desc(dish) && <p className="am-dish-desc">{desc(dish)}</p>}
            </div>
          )}

          {variations.length > 0 && (
            <div className="am-grp" role="radiogroup" aria-label="Size">
              <p className="am-grp-h">Size</p>
              <div className="am-sizes">
                {variations.map((v, i) => (
                  <button key={v.id} type="button" role="radio" aria-checked={v.id === variationId} className="am-size" onClick={() => setVariationId(v.id)}>
                    {dish.category === 'drinks' && <CupMark k={variations.length > 1 ? i / (variations.length - 1) : 1} />}
                    <span>
                      <b>{v.name}</b>
                      <span>{withRupee(inr(v.price))}</span>
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {groups.map((g) => {
            const must = g.min_select > 0 && g.max_select === 1;
            return (
              <div key={g.id} className="am-grp" data-grp={g.id} data-want={want === g.id ? '' : undefined} role={must ? 'radiogroup' : 'group'} aria-label={g.name}>
                <p className="am-grp-h">
                  {g.name}
                  <small>{want === g.id ? 'Pick one to continue' : rule(g)}</small>
                </p>
                {g.options.map((o) => (
                  <Choice key={o.id} name={o.name} adds={o.price_delta} on={optionIds.has(o.id)} single={must} onPick={() => toggle(g, o.id)} />
                ))}
              </div>
            );
          })}

          {addons.length > 0 && (
            <div className="am-grp" role="group" aria-label="Add-ons">
              <p className="am-grp-h">
                Add-ons<small>Optional</small>
              </p>
              {addons.map((a) => (
                <Choice
                  key={a.id}
                  name={a.name}
                  adds={a.price}
                  on={addonIds.has(a.id)}
                  onPick={() =>
                    setAddonIds((p) => {
                      const nx = new Set(p);
                      if (nx.has(a.id)) nx.delete(a.id);
                      else nx.add(a.id);
                      return nx;
                    })
                  }
                />
              ))}
            </div>
          )}
        </div>
      </div>
      <div className="am-dish-foot">
        {/* One at a time where there's something to choose: each can be made differently. */}
        {!pick && (
          <span className="am-step am-step-big" role="group" aria-label="Quantity">
            <button type="button" onClick={() => setQuantity((x) => Math.max(1, x - 1))} aria-label="One fewer" disabled={quantity <= 1}>
              {I.minus(18)}
            </button>
            <b key={quantity} aria-live="polite">
              {quantity}
            </b>
            <button type="button" onClick={() => setQuantity((x) => Math.min(20, x + 1))} aria-label="One more">
              {I.plus(18)}
            </button>
          </span>
        )}
        <button ref={cta} type="button" className="am-cta" onClick={add}>
          Add Item <i aria-hidden="true">|</i> {withRupee(inr(each * quantity))}
        </button>
      </div>
    </SheetFrame>
  );
}

/**
 * A sheet up from the bottom over a scrim: tap the scrim, press Escape or drag the sheet down to close it.
 * The page behind holds still.
 */
function SheetFrame({
  label,
  onClose,
  className = '',
  full,
  cross = I.close(),
  children,
}: {
  label: string;
  onClose: () => void;
  className?: string;
  full?: boolean;
  /** What its close button shows. */
  cross?: ReactNode;
  children: ReactNode;
}) {
  useBodyScrollLock(true);
  const sheet = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; dy: number; id: number } | null>(null);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  // Focus moves into the sheet, and back where it was when it closes.
  useEffect(() => {
    const before = document.activeElement as HTMLElement | null;
    sheet.current?.focus({ preventScroll: true });
    return () => before?.focus?.({ preventScroll: true });
  }, []);

  const down = (e: RPointerEvent) => {
    const scroll = sheet.current?.querySelector('.am-sheet-scroll');
    if (full || (scroll && scroll.scrollTop > 0)) return;
    drag.current = { y: e.clientY, dy: 0, id: e.pointerId };
  };
  const move = (e: RPointerEvent) => {
    const d = drag.current;
    const el = sheet.current;
    if (!d || !el || d.id !== e.pointerId) return;
    d.dy = Math.max(0, e.clientY - d.y);
    if (d.dy > 6) {
      el.style.transition = 'none';
      el.style.transform = `translateY(${d.dy}px)`;
    }
  };
  const up = () => {
    const d = drag.current;
    const el = sheet.current;
    drag.current = null;
    if (!d || !el) return;
    el.style.transition = '';
    el.style.transform = '';
    if (d.dy > 110) onClose();
  };

  return (
    <>
      <div className="am-scrim" onClick={onClose} aria-hidden="true" />
      <div
        ref={sheet}
        className={`am-sheet ${className}`}
        data-full={full ? '' : undefined}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        onPointerDown={down}
        onPointerMove={move}
        onPointerUp={up}
        onPointerCancel={up}
      >
        {!full && <span className="am-grab" aria-hidden="true" />}
        <button type="button" className="am-x" onClick={onClose} aria-label="Close">
          {cross}
        </button>
        {children}
      </div>
    </>
  );
}

/* ---------- the menu ---------- */

export default function AppMenu({
  slot,
  slug,
  cafe,
  displayName,
  table,
  offers,
  isLoggedIn,
  customerName,
  topItems,
  cart,
  palette,
  app,
  banners,
  picks: pickNames,
  cover,
  coverSigned = false,
  logo,
}: {
  slot: MenuSlot;
  slug: string;
  cafe: AppMenuCafe;
  /** The cafe's name as the landing shows it ("The Hims Cafe"). */
  displayName: string;
  table: string | null;
  offers: GrabbitOffer[];
  isLoggedIn: boolean;
  customerName: string | null;
  /** What the guest has ordered here before (logged in), for Order again. */
  topItems: AgainItem[];
  cart: DistrictCart;
  palette?: CafePalette | null;
  app: MenuApp;
  /** The cafe's own offer banners (lib/cafeLanding). */
  banners: ShowcaseBanner[];
  /** The cafe's own top picks, by name. */
  picks?: string[];
  /** The cafe's photo, behind Home's header (the outlet's cover, else the brand's: lib/cafeLanding). */
  cover?: string | null;
  /** That photo has the cafe's own lit sign near its top, which then stands for the name the header draws. */
  coverSigned?: boolean;
  /** The cafe's logo, where a dish has no photo. */
  logo?: string | null;
}) {
  const { dishes, groups, status, start, onBack, onPlace } = slot;
  const cafePath = useCafePath(slug);
  const everyVeg = useMemo(() => allVeg(dishes), [dishes]);

  const [view, setView] = useState<View>(() => entry().amView ?? 'home');
  const [group, setGroup] = useState<string | null>(() => entry().amGroup ?? null);
  const [sheet, setSheet] = useState<Sheet | null>(null);
  const [dir, setDir] = useState<'fwd' | 'back' | 'none'>('none');
  const [toast, setToast] = useState<{ id: number; text: string } | null>(null);
  const live = useRef({ view, sheet });
  useIsoLayoutEffect(() => {
    live.current = { view, sheet };
  });

  // Each screen keeps where it was scrolled to, for coming back to it.
  const scrolls = useRef<Partial<Record<View, number>>>({});
  const restore = useRef<number | null>(null);
  const moveTo = useCallback((v: View, how: 'push' | 'pop') => {
    const from = live.current.view;
    scrolls.current[from] = window.scrollY;
    setDir(how === 'pop' || ORDER[v] < ORDER[from] ? 'back' : 'fwd');
    restore.current = how === 'pop' ? (scrolls.current[v] ?? 0) : 0;
    setView(v);
  }, []);
  useIsoLayoutEffect(() => {
    if (restore.current === null) return;
    window.scrollTo({ top: restore.current, behavior: 'instant' });
    restore.current = null;
  }, [view, group]);

  /** Opens a screen: a tab replaces the tab before it, anything else piles on. */
  const go = useCallback(
    (v: View, g?: string) => {
      const e = entry();
      const depth = e.amDepth ?? 0;
      const cur = e.amView ?? 'home';
      if (v === 'home') {
        if (depth > 0) {
          window.history.go(-depth);
          return;
        }
        window.history.replaceState({ ...e, rmView: 'menu', amView: 'home', amGroup: undefined, amSheet: undefined, amDepth: 0 } satisfies Entry, '');
      } else if (TABS.includes(v) && TABS.includes(cur) && cur !== 'home' && depth === 1) {
        window.history.replaceState({ ...e, rmView: 'menu', amView: v, amGroup: g, amSheet: undefined, amDepth: 1 } satisfies Entry, '');
      } else {
        window.history.pushState({ ...e, rmView: 'menu', amView: v, amGroup: g, amSheet: undefined, amDepth: depth + 1 } satisfies Entry, '');
      }
      if (g !== undefined) setGroup(g);
      moveTo(v, 'push');
    },
    [moveTo],
  );
  /** The screen's own back arrow: one step back, as the phone's back button. */
  const back = useCallback(() => window.history.back(), []);

  const openSheet = useCallback((s: Sheet) => {
    if (!live.current.sheet && !entry().amSheet) window.history.pushState({ ...entry(), rmView: 'menu', amSheet: 1 } satisfies Entry, '');
    setSheet(s);
  }, []);
  const closeSheet = useCallback(() => {
    if (entry().amSheet) window.history.back();
    else setSheet(null);
  }, []);

  // Back and forward: whatever the entry says is open, is.
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const s = (e.state ?? {}) as Entry;
      if (s.rmView !== 'menu') return; // leaving the menu: RamyunExperience moves on
      if (!s.amSheet) setSheet(null);
      const v = s.amView ?? 'home';
      setGroup(s.amGroup ?? null);
      if (v !== live.current.view) moveTo(v, 'pop');
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [moveTo]);

  // From the landing: a banner or a section opens the sidebar at it, in place of the menu's own entry (back goes
  // straight back to the landing); a top pick opens that dish's sheet over Home. Only on arriving: the entry is
  // stamped with its screen, so coming back to the menu from another place (Refer, Feedback) opens nothing again.
  useEffect(() => {
    const e = entry();
    if (e.amView || e.amSheet) return;
    if (start.group && groups.includes(start.group)) {
      window.history.replaceState({ ...e, rmView: 'menu', amView: 'browse', amGroup: start.group, amDepth: 0 } satisfies Entry, '');
      setGroup(start.group);
      setView('browse');
      return;
    }
    window.history.replaceState({ ...e, rmView: 'menu', amView: 'home', amDepth: 0 } satisfies Entry, '');
    const d = start.dish ? dishes.find((x) => x.id === start.dish) : undefined;
    if (d) openSheet({ kind: 'dish', dish: d });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on arriving
  }, []);

  /* --- adding --- */

  const hasChoices = useCallback(
    (i: Item) => cart.variationsFor(i).length > 0 || cart.groupsFor(i).length > 0 || cart.addonsFor(i).length > 0,
    [cart],
  );
  // The dish just added flies from its button to the cart's tab, once the cart has it (a closed cafe adds nothing).
  const flight = useRef<{ from: DOMRect; src: string | null; at: number } | null>(null);
  const lastCount = useRef(cart.count);
  const [bump, setBump] = useState(0);
  useEffect(() => {
    const was = lastCount.current;
    lastCount.current = cart.count;
    if (cart.count <= was) return;
    const f = flight.current;
    flight.current = null;
    setBump((b) => b + 1);
    if (!f || Date.now() - f.at > 1500 || reducedMotion()) return;
    const to = document.querySelector('.am-tab-cart .am-tab-ic')?.getBoundingClientRect();
    if (!to) return;
    const dot = document.createElement('span');
    dot.className = 'am-fly';
    if (f.src) dot.style.backgroundImage = `url("${f.src}")`;
    document.body.appendChild(dot);
    const x0 = f.from.left + f.from.width / 2 - 22;
    const y0 = f.from.top + f.from.height / 2 - 22;
    const x1 = to.left + to.width / 2 - 22;
    const y1 = to.top + to.height / 2 - 22;
    const peak = Math.min(y0, y1) - 90;
    dot
      .animate(
        [
          { transform: `translate(${x0}px, ${y0}px) scale(.6)`, opacity: 0 },
          { transform: `translate(${x0}px, ${y0}px) scale(1.15)`, opacity: 1, offset: 0.14 },
          { transform: `translate(${(x0 + x1) / 2}px, ${peak}px) scale(.9)`, opacity: 1, offset: 0.55 },
          { transform: `translate(${x1}px, ${y1}px) scale(.32)`, opacity: 0.85 },
        ],
        { duration: 720, easing: 'cubic-bezier(.45,0,.2,1)' },
      )
      .finished.finally(() => dot.remove());
  }, [cart.count]);

  const say = useCallback((text: string) => setToast({ id: Date.now(), text }), []);
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(t);
  }, [toast]);

  const openDish = useCallback((d: Dish, el: HTMLElement) => openSheet({ kind: 'dish', dish: d, shot: shotOf(el) }), [openSheet]);
  /** Add: straight in when there's nothing to choose, else the dish's sheet, to choose on. */
  const add = useCallback(
    (d: Dish, el: HTMLElement) => {
      if (hasChoices(d)) return openDish(d, el);
      flight.current = { from: el.getBoundingClientRect(), src: shotOf(el), at: Date.now() };
      cart.onAdd(d);
    },
    [cart, hasChoices, openDish],
  );
  const added = useCallback(
    (el: HTMLElement | null) => {
      const s = live.current.sheet?.kind === 'dish' ? live.current.sheet : null;
      if (el) flight.current = { from: el.getBoundingClientRect(), src: document.querySelector<HTMLImageElement>('.am-dish-ph img')?.currentSrc || s?.shot || null, at: Date.now() };
      closeSheet();
      if (s) say(`${s.dish.name} added`);
    },
    [closeSheet, say],
  );

  /* --- what the screens show --- */

  const picks = useMemo(() => resolvePicks(dishes, pickNames, groups), [dishes, pickNames, groups]);
  const covers = useMemo(() => groups.map((g) => ({ group: g, dish: sectionCover(dishes, g) })).filter((c): c is { group: string; dish: Dish } => !!c.dish), [dishes, groups]);
  const feature = useMemo<Feature | null>(() => {
    const f = app.feature;
    if (!f || !groups.includes(f.group)) return null;
    const shown = featureDishes(dishes, f.group, 8);
    if (!shown.length) return null;
    return { ...f, dishes: shown, count: dishesOf(dishes, [f.group]).length, cover: sectionCover(dishes, f.group) ?? null };
  }, [app.feature, dishes, groups]);
  const grid = useMemo(() => (app.grid ? dishesOf(dishes, app.grid.groups.filter((g) => groups.includes(g))) : []), [app.grid, dishes, groups]);
  const byId = useMemo(() => new Map(dishes.map((d) => [d.id, d])), [dishes]);
  const again = useMemo(() => topItems.map((t) => byId.get(t.menu_item_id)).filter((d): d is Dish => !!d).slice(0, 12), [topItems, byId]);

  const openCircle = (c: MenuCircle) => {
    if ('group' in c.to) {
      if (groups.includes(c.to.group)) go('browse', c.to.group);
      else go('category');
    } else if ('tab' in c.to) go(c.to.tab);
    else onPlace(c.to.place);
  };
  const openBanner = (b: ShowcaseBanner) => (b.group && groups.includes(b.group) ? go('browse', b.group) : go('category'));
  const login = () => {
    window.location.href = `/login?next=${encodeURIComponent(window.location.pathname + window.location.search)}`;
  };

  const tabOf: Record<View, View> = { home: 'home', category: 'category', browse: 'category', offers: 'offers', rewards: 'rewards', profile: 'profile' };
  const activeTab = tabOf[view];
  const common = { cart, onOpen: openDish, onAdd: add, hasChoices };

  return (
    <LogoContext.Provider value={logo ?? null}>
      <AllVegContext.Provider value={everyVeg}>
      <div className="am-root" data-palette={palette ? '' : undefined} style={paletteVars(palette)}>
        <main key={view} className="am-view" data-view={view} data-dir={dir}>
          {view === 'home' && (
            <HomeView
              {...common}
              app={app}
              cafe={cafe}
              displayName={displayName}
              table={table}
              status={status}
              isLoggedIn={isLoggedIn}
              customerName={customerName}
              banners={banners}
              picks={picks}
              feature={feature}
              grid={grid}
              cover={cover ?? null}
              signed={coverSigned}
              onBack={onBack}
              onGroup={(g) => go('browse', g)}
              onProfile={() => go('profile')}
              onSearch={() => openSheet({ kind: 'search' })}
              onAgain={() => openSheet({ kind: 'again' })}
              onCircle={openCircle}
              onBanner={openBanner}
              onLogin={login}
              onInfo={() => openSheet({ kind: 'info' })}
            />
          )}
          {view === 'category' && <CategoryView covers={covers} onBack={back} onPick={(g) => go('browse', g)} />}
          {view === 'browse' && (
            <BrowseView
              {...common}
              covers={covers}
              dishes={dishes}
              group={group && groups.includes(group) ? group : (groups[0] ?? '')}
              onBack={back}
              onGroup={(g) => {
                window.history.replaceState({ ...entry(), amGroup: g } satisfies Entry, '');
                setGroup(g);
                window.scrollTo({ top: 0, behavior: 'instant' });
              }}
              onSearch={() => openSheet({ kind: 'search' })}
            />
          )}
          {view === 'offers' && (
            <OffersView
              banners={banners}
              offers={offers}
              cafeName={displayName}
              onBack={back}
              onBanner={openBanner}
              onRefer={() => onPlace('offers')}
            />
          )}
          {view === 'rewards' && <RewardsView cafeId={cafe.id} cafeName={displayName} isLoggedIn={isLoggedIn} onBack={back} onLogin={login} />}
          {view === 'profile' && (
            <ProfileView
              cafeId={cafe.id}
              cafeName={displayName}
              isLoggedIn={isLoggedIn}
              customerName={customerName}
              cafePath={cafePath}
              onBack={back}
              onLogin={login}
              onRewards={() => go('rewards')}
              onPlace={onPlace}
              onInfo={() => openSheet({ kind: 'info' })}
            />
          )}
        </main>

        {view !== 'profile' && (
          <nav className="am-tabs" aria-label="Menu">
            <span className="am-tabs-bar" data-on={activeTab} aria-hidden="true" />
            <button type="button" className="am-tab" aria-current={activeTab === 'home' ? 'page' : undefined} onClick={() => (view === 'home' ? window.scrollTo({ top: 0, behavior: reducedMotion() ? 'instant' : 'smooth' }) : go('home'))}>
              <span className="am-tab-ic">{I.home()}</span>
              Home
            </button>
            <button type="button" className="am-tab" aria-current={activeTab === 'category' ? 'page' : undefined} onClick={() => (view === 'category' ? undefined : go('category'))}>
              <span className="am-tab-ic">{I.grid()}</span>
              Category
            </button>
            <button type="button" className="am-tab am-tab-offer" aria-current={activeTab === 'offers' ? 'page' : undefined} onClick={() => (view === 'offers' ? undefined : go('offers'))} aria-label="Today's offers">
              <span className="am-offer-ring" aria-hidden="true">
                <span className="am-offer-face">
                  <small>TODAY&apos;S</small>
                  <b>OFFERS</b>
                </span>
              </span>
            </button>
            <button type="button" className="am-tab" aria-current={activeTab === 'rewards' ? 'page' : undefined} onClick={() => (view === 'rewards' ? undefined : go('rewards'))}>
              <span className="am-tab-ic">{I.card()}</span>
              Rewards
            </button>
            <Link href={cart.href} className="am-tab am-tab-cart" aria-label={cart.count ? `Cart, ${cart.count} item${cart.count === 1 ? '' : 's'}` : 'Cart'}>
              <span className="am-tab-ic">
                {I.cart()}
                {cart.count > 0 && (
                  <b key={bump} className="am-badge" data-bump={bump ? '' : undefined}>
                    {cart.count}
                  </b>
                )}
              </span>
              Cart
            </Link>
          </nav>
        )}

        {toast && (
          <div key={toast.id} className="am-toast" role="status">
            <span>{toast.text}</span>
            <Link href={cart.href}>View cart</Link>
          </div>
        )}

        {sheet?.kind === 'dish' && <DishSheet key={sheet.dish.id} dish={sheet.dish} shot={sheet.shot} cart={cart} onClose={closeSheet} onAdded={added} />}
        {sheet?.kind === 'search' && (
          <SearchSheet
            {...common}
            dishes={dishes}
            covers={covers}
            words={app.searchWords}
            onClose={closeSheet}
            onDish={(d, el) => setSheet({ kind: 'dish', dish: d, shot: shotOf(el) })}
            onGroup={(g) => {
              setSheet(null);
              window.history.replaceState({ ...entry(), rmView: 'menu', amView: 'browse', amGroup: g, amSheet: undefined, amDepth: (entry().amDepth ?? 0) + 1 } satisfies Entry, '');
              setGroup(g);
              moveTo('browse', 'push');
            }}
          />
        )}
        {sheet?.kind === 'again' && (
          <SheetFrame label="Order again" onClose={closeSheet} className="am-again">
            <div className="am-sheet-scroll">
              <h2 className="am-sheet-title">Order again</h2>
              {!isLoggedIn ? (
                <div className="am-empty">
                  <p>Log in to see the dishes you&apos;ve ordered here before.</p>
                  <button type="button" className="am-cta am-cta-inline" onClick={login}>
                    Log in
                  </button>
                </div>
              ) : again.length === 0 ? (
                <div className="am-empty">
                  <p>Nothing yet. Once you&apos;ve ordered here, your usuals show up for a quick repeat.</p>
                </div>
              ) : (
                <div className="am-rows">
                  {again.map((d, i) => (
                    <Row key={d.id} dish={d} i={i} cart={cart} onOpen={(x, el) => setSheet({ kind: 'dish', dish: x, shot: shotOf(el) })} onAdd={add} choices={hasChoices(d)} />
                  ))}
                </div>
              )}
            </div>
          </SheetFrame>
        )}
        {sheet?.kind === 'info' && (
          <SheetFrame label="General info" onClose={closeSheet} className="am-info">
            <div className="am-sheet-scroll">
              <h2 className="am-sheet-title">General info</h2>
              <nav className="am-list am-list-flat" aria-label="General info">
                {[
                  ['Terms & conditions', '/terms', 'description'],
                  ['Privacy policy', '/privacy', 'lock'],
                  ['Refund policy', '/refunds', 'replay'],
                  ['FAQs', '/faq', 'help'],
                ].map(([t, href, ic]) => (
                  <Link key={href} href={href} className="am-li">
                    <span className="am-li-ic">
                      <Ms name={ic} />
                    </span>
                    <span className="am-li-t">
                      <b>{t}</b>
                    </span>
                    <span className="am-li-go">{I.right(18)}</span>
                  </Link>
                ))}
              </nav>
              <div className="am-sold">
                <CafeSoldBy tradingName={cafe.name} legalName={cafe.legal_name} address={cafe.address} fssai={cafe.fssai_number} />
              </div>
            </div>
          </SheetFrame>
        )}

        <style>{APP_MENU_CSS}</style>
      </div>
      </AllVegContext.Provider>
    </LogoContext.Provider>
  );
}

type Common = {
  cart: DistrictCart;
  onOpen: (d: Dish, el: HTMLElement) => void;
  onAdd: (d: Dish, el: HTMLElement) => void;
  hasChoices: (i: Item) => boolean;
};

/** One section's banner on Home: its cover photo, its photographed dishes (up to eight) and how many it has in all. */
type Feature = NonNullable<MenuApp['feature']> & { dishes: Dish[]; count: number; cover: Dish | null };

/** A screen's bar: back, the title in the middle, and what sits on its right. */
function Bar({ title, onBack, right }: { title: string; onBack: () => void; right?: ReactNode }) {
  return (
    <header className="am-bar">
      <button type="button" className="am-bar-back" onClick={onBack} aria-label="Back">
        {I.back()}
      </button>
      <h1 id="rm-menu-title" tabIndex={-1}>
        {title}
      </h1>
      <span className="am-bar-right">{right}</span>
    </header>
  );
}

/* ---------- Home ---------- */

function HomeView({
  app,
  cafe,
  displayName,
  table,
  status,
  isLoggedIn,
  customerName,
  banners,
  picks,
  feature,
  grid,
  cover,
  signed,
  onBack,
  onGroup,
  onProfile,
  onSearch,
  onAgain,
  onCircle,
  onBanner,
  onLogin,
  onInfo,
  ...common
}: Common & {
  app: MenuApp;
  cafe: AppMenuCafe;
  displayName: string;
  table: string | null;
  status: { open: boolean; text: string } | null;
  isLoggedIn: boolean;
  customerName: string | null;
  banners: ShowcaseBanner[];
  picks: Dish[];
  feature: Feature | null;
  grid: Dish[];
  cover: string | null;
  /** The cover shows the cafe's own lit sign, so its name isn't drawn over it as well. */
  signed: boolean;
  onBack: () => void;
  /** Opens a section in the sidebar. */
  onGroup: (group: string) => void;
  onProfile: () => void;
  onSearch: () => void;
  onAgain: () => void;
  onCircle: (c: MenuCircle) => void;
  onBanner: (b: ShowcaseBanner) => void;
  onLogin: () => void;
  onInfo: () => void;
}) {
  const { cart, onOpen, onAdd, hasChoices } = common;
  // The hint's dish changes every couple of seconds, rolling up like a ticker.
  const [word, setWord] = useState(0);
  useEffect(() => {
    if (app.searchWords.length < 2 || reducedMotion()) return;
    const t = window.setInterval(() => setWord((w) => (w + 1) % app.searchWords.length), 2400);
    return () => window.clearInterval(t);
  }, [app.searchWords.length]);
  // The greeting reads the clock, so it's set after the page is up (no server/client mismatch).
  const [greeting, setGreeting] = useState<string | null>(null);
  useEffect(() => setGreeting(greetingFor(indiaHour())), []);

  const area = areaOf(cafe);
  const first = customerName?.trim().split(/\s+/)[0];
  const newYear = useContext(NewYearContext);
  const header = useRef<HTMLElement>(null);
  useDarkTop(header, !!cover);
  const picksRef = useReveal<HTMLElement>();
  const featureRef = useReveal<HTMLElement>();
  const gridRef = useReveal<HTMLElement>();

  return (
    <>
      <header ref={header} className="am-hero" data-cover={cover ? '' : undefined}>
        {cover ? (
          <HeroPhoto src={cover} />
        ) : (
          <>
            <span className="am-hero-beams" aria-hidden="true" />
            <span className="am-hero-glow" aria-hidden="true" />
            <span className="am-sparks" aria-hidden="true">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <i key={i} style={{ '--i': i } as CSSProperties}>
                  {I.spark(10 + (i % 3) * 4)}
                </i>
              ))}
            </span>
          </>
        )}

        <div className="am-hello">
          <button type="button" className="am-hello-back" onClick={onBack} aria-label={`Back to ${displayName}`}>
            {I.back(22)}
          </button>
          <button type="button" className="am-avatar" onClick={onProfile} aria-label="Your profile">
            <MascotFace />
          </button>
          <div className="am-hello-t">
            <h1 id="rm-menu-title" tabIndex={-1}>
              {!newYear ? `Welcome ${first || 'Guest'}` : first ? `Happy ${newYear}, ${first}` : 'Happy New Year!'}
            </h1>
            <p>
              {I.pin(16)}
              <span>{table ? `Dine-in · Table ${table}` : `Pickup · ${area || displayName}`}</span>
            </p>
          </div>
          {!isLoggedIn ? (
            <button type="button" className="am-hello-pill" onClick={onLogin}>
              Log in
            </button>
          ) : table ? (
            <span className="am-hello-pill">Table {table}</span>
          ) : null}
        </div>

        <div className="am-find">
          <button type="button" className="am-search" onClick={onSearch} aria-label="Search the menu">
            {I.search(22)}
            <span className="am-search-t" aria-hidden="true">
              Search for &ldquo;
              <span className="am-ticker">
                <span key={word}>{app.searchWords[word] ?? 'Momos'}</span>
              </span>
              &rdquo;
            </span>
          </button>
          <button type="button" className="am-again-btn" onClick={onAgain}>
            Order again
            <Cup />
          </button>
        </div>

        {cover && signed ? (
          // The photo's own lit sign is the cafe's name here: over it, until when it's open.
          <div className="am-stage">
            <p className="am-hours" data-open={status ? (status.open ? 'yes' : 'no') : undefined}>
              {status && <i aria-hidden="true" />}
              <span>{status?.text ?? greeting ?? displayName}</span>
            </p>
          </div>
        ) : (
          <div className="am-sign">
            <p className="am-sign-line">
              <i aria-hidden="true" />
              <span>{(status?.text ?? greeting ?? displayName).toUpperCase()}</span>
              <i aria-hidden="true" />
            </p>
            <p className="am-sign-word" data-text={signWord(displayName)} aria-hidden="true">
              {signWord(displayName)}
            </p>
          </div>
        )}

        {app.circles.length > 0 && (
          <ul className="am-circles" aria-label="Offers and favourites">
            {app.circles.map((c, i) => (
              <Circle key={c.label + i} c={c} i={i} onOpen={onCircle} />
            ))}
          </ul>
        )}
      </header>

      {/* Top picks straight under the header, so they're on the first screen (the user's ask, 2026-12-31); the
          cafe's offer banners follow them. */}
      {picks.length > 0 && (
        <section ref={picksRef} className="am-sec am-sec-picks am-reveal" aria-labelledby="am-picks">
          <div className="am-sec-head">
            <h2 id="am-picks">Top picks!</h2>
            <AllVeg />
            <p>{newYear ? `Start ${newYear} with the cafe’s own favourites.` : app.picksSub}</p>
          </div>
          <div className="am-picks">
            {picks.map((d, i) => (
              <Tile key={d.id} dish={d} i={i} eager={i < 3} cart={cart} onOpen={onOpen} onAdd={onAdd} choices={hasChoices(d)} />
            ))}
          </div>
        </section>
      )}

      <Banners banners={banners} onOpen={onBanner} />

      {feature && (
        <section ref={featureRef} className="am-feature am-reveal" aria-labelledby="am-feature">
          <div className="am-feature-art">
            {feature.cover && <DishPhoto dish={feature.cover} variant="hero" className="am-feature-bg" />}
            <div className="am-feature-head">
              <h2 id="am-feature">{feature.title}</h2>
              <p>{feature.sub}</p>
              <button type="button" className="am-feature-all" onClick={() => onGroup(feature.group)} aria-label={`See all ${feature.count} in ${feature.title}`}>
                See all {feature.count}
                {I.right(15)}
              </button>
            </div>
          </div>
          <div className="am-picks">
            {feature.dishes.map((d, i) => (
              <Tile key={d.id} dish={d} i={i} cart={cart} onOpen={onOpen} onAdd={onAdd} choices={hasChoices(d)} />
            ))}
          </div>
        </section>
      )}

      {app.grid && grid.length > 0 && (
        <section ref={gridRef} className="am-sec am-reveal" aria-labelledby="am-grid">
          <div className="am-sec-head">
            <h2 id="am-grid">{app.grid.title}</h2>
            <p>{app.grid.sub}</p>
          </div>
          <div className="am-grid">
            {grid.map((d, i) => (
              <Tile key={d.id} dish={d} i={i % 6} cart={cart} onOpen={onOpen} onAdd={onAdd} choices={hasChoices(d)} />
            ))}
          </div>
        </section>
      )}

      <footer className="am-foot">
        <button type="button" onClick={onInfo}>
          Legal, FSSAI &amp; policies
        </button>
      </footer>
    </>
  );
}

/* ---------- Category: every section ---------- */

function CategoryView({ covers, onBack, onPick }: { covers: { group: string; dish: Dish }[]; onBack: () => void; onPick: (g: string) => void }) {
  return (
    <>
      <Bar title="All Categories" onBack={onBack} />
      <ul className="am-cats">
        {covers.map((c, i) => (
          <li key={c.group} style={{ '--i': i } as CSSProperties}>
            <button type="button" className="am-cat" onClick={() => onPick(c.group)}>
              <Photo dish={c.dish} variant="card" className="am-cat-ph" eager={i < 6} />
              <span className="am-cat-name">{c.group}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

/* ---------- a section, in the sidebar ---------- */

function BrowseView({
  covers,
  dishes,
  group,
  onBack,
  onGroup,
  onSearch,
  ...common
}: Common & {
  covers: { group: string; dish: Dish }[];
  dishes: Dish[];
  group: string;
  onBack: () => void;
  onGroup: (g: string) => void;
  onSearch: () => void;
}) {
  const { cart, onOpen, onAdd, hasChoices } = common;
  const side = useRef<HTMLUListElement>(null);
  const [mark, setMark] = useState<{ top: number; height: number } | null>(null);
  const items = dishes.filter((d) => d.group === group);

  // The mark slides to the section picked, and the sidebar keeps it in view.
  useIsoLayoutEffect(() => {
    const el = side.current?.querySelector<HTMLElement>(`[data-group="${CSS.escape(group)}"]`);
    if (!el) return;
    setMark({ top: el.offsetTop, height: el.offsetHeight });
    const box = side.current!;
    if (el.offsetTop < box.scrollTop || el.offsetTop + el.offsetHeight > box.scrollTop + box.clientHeight) {
      box.scrollTo({ top: el.offsetTop - box.clientHeight / 3, behavior: reducedMotion() ? 'instant' : 'smooth' });
    }
  }, [group]);

  return (
    <>
      <Bar
        title="Categories"
        onBack={onBack}
        right={
          <button type="button" className="am-bar-btn" onClick={onSearch} aria-label="Search the menu">
            {I.search(22)}
          </button>
        }
      />
      <div className="am-browse">
        <ul ref={side} className="am-side" aria-label="Sections">
          {mark && <li className="am-side-mark" aria-hidden="true" style={{ transform: `translateY(${mark.top}px)`, height: mark.height }} />}
          {covers.map((c) => (
            <li key={c.group} data-group={c.group}>
              <button type="button" className="am-side-btn" aria-current={c.group === group ? 'true' : undefined} onClick={() => onGroup(c.group)}>
                <Photo dish={c.dish} variant="thumb" className="am-side-ph" />
                <span>{c.group}</span>
              </button>
            </li>
          ))}
        </ul>
        <section className="am-list-col" aria-labelledby="am-group">
          <header className="am-group-bar" key={group}>
            <h2 id="am-group">{group}</h2>
            <AllVeg />
          </header>
          <div className="am-rows" key={`r-${group}`}>
            {items.map((d, i) => (
              <Row key={d.id} dish={d} i={i} cart={cart} onOpen={onOpen} onAdd={onAdd} choices={hasChoices(d)} />
            ))}
          </div>
        </section>
      </div>
    </>
  );
}

/* ---------- search ---------- */

function SearchSheet({
  dishes,
  covers,
  words,
  onClose,
  onDish,
  onGroup,
  ...common
}: Common & {
  dishes: Dish[];
  covers: { group: string; dish: Dish }[];
  words: string[];
  onClose: () => void;
  onDish: (d: Dish, el: HTMLElement) => void;
  onGroup: (g: string) => void;
}) {
  const { cart, onAdd, hasChoices } = common;
  const [q, setQ] = useState('');
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const t = window.setTimeout(() => input.current?.focus(), 60);
    return () => window.clearTimeout(t);
  }, []);
  const found = useMemo(() => searchDishes(dishes, q), [dishes, q]);
  return (
    <SheetFrame label="Search the menu" onClose={onClose} className="am-search-sheet" full>
      <div className="am-search-top">
        <label className="am-search am-search-live">
          {I.search(22)}
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={`Search for “${words[0] ?? 'Momos'}”`}
            aria-label="Search the menu"
            type="search"
            enterKeyHint="search"
          />
        </label>
      </div>
      <div className="am-sheet-scroll">
        {!q.trim() ? (
          <>
            <p className="am-search-h">Popular right here</p>
            <div className="am-chips">
              {words.map((w) => (
                <button key={w} type="button" className="am-chip" onClick={() => setQ(w)}>
                  {I.search(15)}
                  {w}
                </button>
              ))}
            </div>
            <p className="am-search-h">Browse a section</p>
            <div className="am-chips">
              {covers.map((c) => (
                <button key={c.group} type="button" className="am-chip am-chip-ph" onClick={() => onGroup(c.group)}>
                  <Photo dish={c.dish} variant="thumb" className="am-chip-img" />
                  {c.group}
                </button>
              ))}
            </div>
          </>
        ) : found.length === 0 ? (
          <div className="am-empty">
            <p>No dish matches &ldquo;{q.trim()}&rdquo;. Try another word.</p>
          </div>
        ) : (
          <div className="am-rows">
            <p className="am-search-h">
              {found.length} dish{found.length === 1 ? '' : 'es'}
            </p>
            {found.map((d, i) => (
              <Row key={d.id} dish={d} i={Math.min(i, 8)} cart={cart} onOpen={onDish} onAdd={onAdd} choices={hasChoices(d)} />
            ))}
          </div>
        )}
      </div>
    </SheetFrame>
  );
}

/* ---------- Offers ---------- */

function OffersView({
  banners,
  offers,
  cafeName,
  onBack,
  onBanner,
  onRefer,
}: {
  banners: ShowcaseBanner[];
  offers: GrabbitOffer[];
  cafeName: string;
  onBack: () => void;
  onBanner: (b: ShowcaseBanner) => void;
  onRefer: () => void;
}) {
  return (
    <>
      <Bar title="Today's offers" onBack={onBack} />
      <div className="am-pad">
        {banners.length > 0 && (
          <section className="am-offer-sec" aria-labelledby="am-cafe-offers">
            <h2 id="am-cafe-offers" className="am-h2">
              From {cafeName}
            </h2>
            {banners.map((b, i) => (
              <button key={b.src} type="button" className="am-offer-card" style={{ '--i': i } as CSSProperties} onClick={() => onBanner(b)}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={b.src} alt="" loading={i ? 'lazy' : 'eager'} decoding="async" draggable={false} />
                <span className="am-offer-cap">
                  <span>{b.alt}</span>
                  <b>
                    Order now {I.right(16)}
                  </b>
                </span>
              </button>
            ))}
            <p className="am-note">These are {cafeName}&apos;s own offers: ask at the counter how they apply. Coupons below apply at checkout.</p>
          </section>
        )}

        <section className="am-offer-sec" aria-labelledby="am-coupons">
          <h2 id="am-coupons" className="am-h2">
            Coupons
          </h2>
          {offers.length === 0 ? (
            <p className="am-note am-note-box">No coupons right now. When {cafeName} runs one on Grabbit, it shows up here and at checkout.</p>
          ) : (
            offers.map((o, i) => (
              <article key={o.id} className="am-coupon" style={{ '--i': i } as CSSProperties}>
                <span className="am-coupon-ic" aria-hidden="true">
                  %
                </span>
                <span className="am-coupon-t">
                  <b>{offerHeadline(o)}</b>
                  <small>{offerTerms(o).join(' · ') || o.description || o.title}</small>
                </span>
              </article>
            ))
          )}
        </section>

        <button type="button" className="am-refer" onClick={onRefer}>
          <span>
            <b>Refer a friend</b>
            <small>Bring a friend along next time!</small>
          </span>
          {I.right(22)}
        </button>
      </div>
    </>
  );
}

/* ---------- Rewards ---------- */

/** A tier's name for its card. */
const tierWords = (t: StampTier): ReactNode => withRupee(t.reward_label.toUpperCase());

function RewardsView({ cafeId, cafeName, isLoggedIn, onBack, onLogin }: { cafeId: number; cafeName: string; isLoggedIn: boolean; onBack: () => void; onLogin: () => void }) {
  const [tab, setTab] = useState<'explore' | 'active'>('explore');
  const got = useLoyalty(cafeId, true);
  const coins = got && got !== 'loading' ? got.coins : null;
  const stamps = got && got !== 'loading' ? got.stamps : null;
  return (
    <>
      <Bar
        title="Rewards"
        onBack={onBack}
        right={
          coins && coins.earn_pct > 0 ? (
            <span className="am-pct">
              {coins.earn_pct}% BACK
              <i aria-hidden="true">{I.spark(16)}</i>
            </span>
          ) : undefined
        }
      />
      <div className="am-pad">
        <div className="am-seg" role="tablist" aria-label="Rewards">
          <span className="am-seg-pill" data-on={tab} aria-hidden="true" />
          <button type="button" role="tab" aria-selected={tab === 'explore'} onClick={() => setTab('explore')}>
            Explore
          </button>
          <button type="button" role="tab" aria-selected={tab === 'active'} onClick={() => setTab('active')}>
            Active
          </button>
        </div>

        {got === 'loading' ? (
          <div className="am-rcards">
            {[0, 1].map((i) => (
              <div key={i} className="am-rcard am-skel" />
            ))}
          </div>
        ) : !got ? (
          <div className="am-empty">
            <p>{cafeName} hasn&apos;t started coins or a stamp card on Grabbit yet.</p>
          </div>
        ) : tab === 'explore' ? (
          <div className="am-rcards" key="explore">
            {stamps?.tiers.map((t, i) => (
              <div key={t.stamps} className="am-rrow" style={{ '--i': i } as CSSProperties}>
                <article className="am-rcard" data-tone={i % 3}>
                  <p className="am-rcard-kicker">STAMP CARD</p>
                  <h3 className="am-rcard-title">{tierWords(t)}</h3>
                  <p className="am-rcard-big">
                    {t.stamps}
                    <small>stamps</small>
                  </p>
                  <p className="am-rcard-sub">Collect {t.stamps} stamps</p>
                  <span className="am-rcard-chip">{t.reward_type === 'flat_off' ? 'Off your next order' : t.reward_type === 'coins' ? 'Coins to your wallet' : 'On the house'}</span>
                  <span className="am-rcard-wm" aria-hidden="true">
                    ★
                  </span>
                </article>
                <div className="am-rside">
                  <span className="am-rside-chip">Included</span>
                  <ul>
                    {STAMP_RULES.map((r) => (
                      <li key={r}>
                        <Ms name="check_circle" size={15} />
                        {r}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
            {coins && (
              <div className="am-rrow" style={{ '--i': stamps?.tiers.length ?? 0 } as CSSProperties}>
                <article className="am-rcard" data-tone="coin">
                  <p className="am-rcard-kicker">EVERY ORDER</p>
                  <h3 className="am-rcard-title">COINS</h3>
                  <p className="am-rcard-big">
                    {coins.earn_pct}%<small>back</small>
                  </p>
                  <p className="am-rcard-sub">As coins on what you pay</p>
                  <span className="am-rcard-chip">1 coin = {inr(coins.redeem_value_per_point)}</span>
                  <span className="am-rcard-wm" aria-hidden="true">
                    ₹
                  </span>
                </article>
                <div className="am-rside">
                  <span className="am-rside-chip">Included</span>
                  <ul>
                    {coins.min_points_to_redeem > 0 && (
                      <li>
                        <Ms name="check_circle" size={15} />
                        Use from {coins.min_points_to_redeem} coins
                      </li>
                    )}
                    {coins.max_redeem_pct > 0 && (
                      <li>
                        <Ms name="check_circle" size={15} />
                        Up to {coins.max_redeem_pct}% of a bill
                      </li>
                    )}
                    <li>
                      <Ms name="check_circle" size={15} />
                      Redeem at checkout
                    </li>
                  </ul>
                </div>
              </div>
            )}
          </div>
        ) : !isLoggedIn ? (
          <div className="am-empty am-empty-card" key="active">
            <span className="am-empty-bun" aria-hidden="true">
              <GrabbitMascot pose="rewards" shades />
            </span>
            <p>Log in to see the stamps and coins you&apos;ve collected at {cafeName}.</p>
            <button type="button" className="am-cta am-cta-inline" onClick={onLogin}>
              Log in
            </button>
          </div>
        ) : (
          <div className="am-active" key="active">
            {stamps && (
              <article className="am-acard">
                <p className="am-acard-h">
                  Your stamp card
                  <b>
                    {stamps.stamps}/{stamps.card_size}
                  </b>
                </p>
                <ol className="am-stamps" aria-label={`${stamps.stamps} of ${stamps.card_size} stamps`}>
                  {Array.from({ length: stamps.card_size }, (_, i) => {
                    const tier = stamps.tiers.find((t) => t.stamps === i + 1);
                    return (
                      <li key={i} data-on={i < stamps.stamps ? '' : undefined} data-tier={tier ? '' : undefined} style={{ '--i': i } as CSSProperties}>
                        {tier ? '★' : i + 1}
                      </li>
                    );
                  })}
                </ol>
                <p className="am-acard-next">
                  {stampProgressLine(stamps) ?? 'One stamp a day on any paid order'}
                  {stamps.stamped_today && ' · Stamped today'}
                </p>
              </article>
            )}
            {coins && (
              <article className="am-acard">
                <p className="am-acard-h">
                  Your coins
                  <b>{coins.points}</b>
                </p>
                <p className="am-acard-next">
                  Worth {inr(coins.points * coins.redeem_value_per_point)}
                  {coins.points < coins.min_points_to_redeem ? ` · use them from ${coins.min_points_to_redeem}` : ' · use them at checkout'}
                </p>
              </article>
            )}
          </div>
        )}
      </div>
    </>
  );
}

/* ---------- Profile ---------- */

function ProfileView({
  cafeId,
  cafeName,
  isLoggedIn,
  customerName,
  cafePath,
  onBack,
  onLogin,
  onRewards,
  onPlace,
  onInfo,
}: {
  cafeId: number;
  cafeName: string;
  isLoggedIn: boolean;
  customerName: string | null;
  cafePath: (rest?: string) => string;
  onBack: () => void;
  onLogin: () => void;
  onRewards: () => void;
  onPlace: (p: Place) => void;
  onInfo: () => void;
}) {
  const [me, setMe] = useState<{ name?: string | null; phone?: string | null } | null>(null);
  useEffect(() => {
    if (!isLoggedIn) return;
    let live = true;
    fetch('/api/proxy/grabit/auth/me', { headers: AS_GUEST })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => live && d && setMe({ name: d.name, phone: d.phone }))
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [isLoggedIn]);
  const newYear = useContext(NewYearContext);
  const got = useLoyalty(cafeId, isLoggedIn);
  const stamps = got && got !== 'loading' ? got.stamps : null;
  const ring = stamps ? Math.min(1, stamps.stamps / Math.max(1, stamps.card_size)) : 0;
  const name = me?.name?.trim() || customerName?.trim() || (isLoggedIn ? 'You' : 'Guest');

  const logout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' }).catch(() => undefined);
    window.location.reload();
  };

  type Li = { t: string; s: string; ic: string; href?: string; on?: () => void; hide?: boolean; danger?: boolean };
  const rows: Li[] = [
    { t: 'Account', s: 'Manage your account', ic: 'person', href: isLoggedIn ? cafePath('/profile') : undefined, on: isLoggedIn ? undefined : onLogin },
    { t: 'Rewards', s: 'Turn your cafe runs into rewards.', ic: 'workspace_premium', on: onRewards },
    { t: 'Wallet', s: 'Top up and pay in a tap', ic: 'account_balance_wallet', href: isLoggedIn ? cafePath('/wallet') : undefined, on: isLoggedIn ? undefined : onLogin },
    { t: 'Refer a friend', s: 'Refer and earn', ic: 'group', on: () => onPlace('offers') },
    { t: 'My orders', s: 'View your order details', ic: 'receipt_long', href: '/orders' },
    { t: 'Favourites', s: 'Dishes you’ve saved', ic: 'favorite', href: '/favourites' },
    { t: 'Feedback', s: 'Rate your visit', ic: 'feedback', on: () => onPlace('feedback') },
    { t: 'Customer support', s: 'Go to help section', ic: 'chat', href: '/support' },
    { t: 'General info', s: 'T&C, privacy policy, FAQs', ic: 'info', on: onInfo },
    { t: 'Logout', s: 'Log out of Grabbit', ic: 'logout', on: logout, hide: !isLoggedIn },
    { t: 'Delete account', s: 'Remove your details, orders and wallet balance', ic: 'delete', href: '/data-deletion', hide: !isLoggedIn, danger: true },
  ];

  return (
    <>
      <Bar title="Profile" onBack={onBack} />
      <div className="am-pad am-profile">
        <div className="am-me">
          <span className="am-me-ring" style={{ '--p': ring } as CSSProperties}>
            <span className="am-me-face">
              <MascotFace />
            </span>
            {stamps && <b className="am-me-pct">{stamps.stamps}/{stamps.card_size}</b>}
          </span>
          <div className="am-me-t">
            <p className="am-me-name">
              {name}
              {isLoggedIn && (
                <Link href={cafePath('/profile')} className="am-me-edit" aria-label="Edit your profile">
                  {I.edit()}
                </Link>
              )}
            </p>
            {isLoggedIn ? (
              me?.phone && <p className="am-me-sub">{me.phone}</p>
            ) : (
              <button type="button" className="am-me-login" onClick={onLogin}>
                Log in with your phone
              </button>
            )}
          </div>
        </div>

        <button type="button" className="am-promo" onClick={onRewards}>
          <span>{newYear ? 'New year, new stamps. Start collecting' : 'Never miss a reward. Start collecting'}</span>
          <span aria-hidden="true">→</span>
        </button>

        <nav className="am-list" aria-label="Your account">
          {rows
            .filter((r) => !r.hide)
            .map((r, i) => {
              const inner = (
                <>
                  <span className="am-li-ic">
                    <Ms name={r.ic} />
                  </span>
                  <span className="am-li-t">
                    <b>{r.t}</b>
                    <small>{r.s}</small>
                  </span>
                </>
              );
              const style = { '--i': i } as CSSProperties;
              return r.href ? (
                <Link key={r.t} href={r.href} className="am-li" data-danger={r.danger ? '' : undefined} style={style}>
                  {inner}
                </Link>
              ) : (
                <button key={r.t} type="button" className="am-li" onClick={r.on} data-danger={r.danger ? '' : undefined} style={style}>
                  {inner}
                </button>
              );
            })}
        </nav>
        <p className="am-note am-note-c">Ordering at {cafeName} by Grabbit</p>
      </div>
    </>
  );
}
