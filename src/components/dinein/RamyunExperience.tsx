'use client';
/**
 * Ramyun House (ramyun.letsgrabbit.com, Rohini): a browse-only cafe page. Guests look through the menu here
 * and order at the counter.
 *
 * It opens on a landing (RamyunHome): the Grabbit bunny greets the guest, then hands over to a bento of what
 * there is to do, each card led by its action, the menu first. A card grows into its place's page: the menu
 * (RamyunMenu, where a dish opens in a sheet, RamyunDishSheet), opened at the top or at a section, or the
 * Wi-Fi, feedback (with the stars tapped on the card) or games (RamyunPlace). Instagram and Google reviews
 * link out. Another cafe can bring its own cards (a Grabbit cafe's rewards and offers, LandingExperience)
 * and a row of round buttons under them (the map and booking a table open pages too).
 * Each step adds a history entry, so the phone's back button retraces them, the page
 * shrinking back into its card. Where the browser has view transitions every step animates, the landing's
 * host bunny flying into the page and back; elsewhere, and under reduced motion, the steps switch over.
 *
 * Items, prices and veg marks come live from Omega. Notes, heat and pairings are editorial (lib/ramyunCatalog),
 * and the photos are representative (lib/ramyunPhotos) until the cafe adds its own.
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import type { GrabbitMenuItem } from '@gradient365/gradient-commons';
import { inr } from '@/components/gb/format';
import { enrichRamyunItem } from '@/lib/ramyunCatalog';
import { ramyunPhotoFor } from '@/lib/ramyunPhotos';
import { SHEET_CSS } from './DineInParts';
import type { CafeHours } from './DineInLanding';
import RamyunHome, {
  type Card,
  type DishRows,
  type FooterCafeInfo,
  type HomeTalk,
  type MenuSection,
  type Place,
  type PlaceStart,
  type Reach,
} from './RamyunHome';
import type { ShowcaseConfig } from './StudioShowcase';
import { MASCOT_CSS, landBunny } from './GrabbitMascot';
import RamyunMenu from './RamyunMenu';
import RamyunPlace, { type GrabbitPlaces } from './RamyunPlace';
import RamyunDishSheet from './RamyunDishSheet';
import { RAMYUN_CSS } from './ramyunStyles';
import { POP_CSS, POP_SOFT_CSS, type CafeFlair } from './popFlair';
import {
  GROUP_ORDER,
  ROW_GROUPS,
  canTransition,
  dailyHours,
  nameForTransition,
  openStatus,
  preloadPhoto,
  runTransition,
  type CafePalette,
  type Dish,
} from './ramyunKit';

type View = 'home' | Place;
/** What a cafe's own menu page (instead of RamyunMenu) gets to work with. */
export type MenuSlot = {
  dishes: Dish[];
  groups: string[];
  status: { open: boolean; text: string } | null;
  /** Where the page starts: at a section, when the Menu card's shortcut to it was tapped. */
  start: PlaceStart;
  /** Back to the landing, the page shrinking into the Menu card. */
  onBack: () => void;
  /** Opens another of the landing's places from the menu: back returns to the menu. */
  onPlace: (place: Place) => void;
};
type Layer = { kind: 'dish'; dish: Dish; backdrop: string | null; morph: boolean; animate: boolean };
/** What this page keeps in a history entry, next to Next's own state. */
type Entry = { rmView?: View; rmLayer?: 1 };

/** The menu's page: Grabbit's pale slate. */
const SURFACE = '#F8FAFC';
/** The landing's ground, for the browser's bar; a place's page is white. */
const MIST = '#F4F6FA';
const WHITE = '#FFFFFF';
const VIEWS: View[] = ['home', 'menu', 'wifi', 'feedback', 'games', 'directions', 'rewards', 'offers', 'book'];
/**
 * Ramyun House's cards, in order. Any can go: the rest close up around the gap. ('directions' has its page
 * too, should it come back.) Without a "write a review" link from Omega, Google reviews opens the cafe on
 * Google Maps, where its reviews are.
 */
const RAMYUN_CARDS: Card[] = ['menu', 'wifi', 'games', 'feedback', 'instagram', 'google'];

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;
const currentEntry = () => (window.history.state ?? {}) as Entry;
const keptView = (): View => {
  const v = currentEntry().rmView;
  return v && VIEWS.includes(v) ? v : 'home';
};

/**
 * When the page first mounted in this page load. Mounting again later (back from another page) skips the
 * entrance. A timestamp rather than a flag, so React's development double-mount still counts as the first.
 */
let firstMountAt: number | null = null;
/**
 * A later mount in this page load. It renders in the browser alone, so it can open straight on what the
 * history entry kept rather than greeting the guest and jumping there after.
 */
const remounted = () => firstMountAt !== null && performance.now() - firstMountAt > 1500;

/** Whether an element is on screen below the menu's sticky bar, so a photo can fly to or from it. */
function onScreen(el: Element) {
  const r = el.getBoundingClientRect();
  const top = document.querySelector('.rm-bar')?.getBoundingClientRect().bottom ?? 0;
  return r.width > 0 && r.bottom > top + 12 && r.top < window.innerHeight - 12;
}

/** What a place's page grows out of and shrinks back into: its card, or its round button under the cards. */
const cardOf = (p: View) => (p === 'home' ? null : document.querySelector<HTMLElement>(`.rm-b [data-place="${p}"]`));
/** The landing's one bunny, which flies into a place's page and back. */
const hostBunny = () => document.querySelector<HTMLElement>('.rm-hs-host');
/** A card's main control (it opens the card's page), or the round button itself, for focus to land on when the page closes. */
const focusCard = (card: HTMLElement | null) =>
  (card?.matches('.rm-x-btn') ? card : card?.querySelector<HTMLElement>('.rm-b-open'))?.focus({ preventScroll: true });

/** The Menu card's shortcut into each section: a short name, and a photo from it (an editorial pick, not a best seller). */
const SECTION_LABEL: Record<string, string> = {
  'Ramen & Rapokki': 'Ramen',
  'Instant Ramen': 'Instant',
  Snacks: 'Snacks',
  Drinks: 'Drinks',
  Desserts: 'Desserts',
};
const SECTION_COVER: Record<string, string[]> = {
  'Ramen & Rapokki': ['bowl-nonveg', 'bowl-veg', 'bowl-rapokki'],
  'Instant Ramen': ['buldak-2x', 'buldak-carbonara', 'shin-red'],
  Snacks: ['korean-fried-chicken', 'corn-dog'],
  Drinks: ['binggrae', 'korean-drinks'],
  Desserts: ['korean-ice-cream'],
};

/** Ramyun House's dishes: section, notes and heat from its catalog, stock photos where it has none of its own. */
const ramyunDish = (i: GrabbitMenuItem): Dish => {
  const group = i.subcategory_name || 'Ramen & Rapokki';
  return { ...i, group, meta: enrichRamyunItem(i.name, group), photo: ramyunPhotoFor(i.name, group, i.image_url) };
};

const CARD_VARS = ['x', 'y', 's', 'ct', 'cr', 'cb', 'cl', 'rad'];

/**
 * Where a card sits on screen, for the page that grows out of it and shrinks back into it (the rm-vt-grow
 * and rm-vt-shrink keyframes): the page, scaled down until it covers the card's box (--rm-card-s), moved
 * onto it (-x, -y), and cut to the part of it that box shows (the -c* insets, in the page's own px, with
 * the card's corners). Without a card the page just fades. A round button's page grows out of its circle.
 */
function markCard(given: HTMLElement | null) {
  const style = document.documentElement.style;
  const card = given?.querySelector<HTMLElement>(':scope > .rm-x-ic') ?? given;
  const r = card?.getBoundingClientRect();
  if (!card || !r?.width) {
    for (const k of CARD_VARS) style.removeProperty(`--rm-card-${k}`);
    return;
  }
  const w = document.documentElement.clientWidth;
  const h = window.innerHeight;
  const k = Math.max(r.width / w, r.height / h);
  // The part of the page the card shows: its top, across the middle where the card is taller for its width.
  const left = (w - r.width / k) / 2;
  const bottom = h - r.height / k;
  const radius = parseFloat(getComputedStyle(card).borderTopLeftRadius) || 22;
  const set = (name: string, px: number) => style.setProperty(`--rm-card-${name}`, `${px}px`);
  set('x', r.left - k * left);
  set('y', r.top);
  style.setProperty('--rm-card-s', String(k));
  set('ct', 0);
  set('cr', left);
  set('cb', bottom);
  set('cl', left);
  set('rad', radius / k);
}

export default function RamyunExperience({
  slug,
  cafeName,
  logoUrl,
  coverUrl,
  menuCoverUrl,
  bio,
  instagramHandle,
  address,
  hours,
  wifi,
  reviewUrl,
  items,
  talk,
  toDish = ramyunDish,
  groupOrder = GROUP_ORDER,
  shortcuts = SECTION_LABEL,
  renderMenu,
  menuColor = SURFACE,
  feedback,
  cards = RAMYUN_CARDS,
  acts,
  reach,
  grabbit,
  menuLook,
  look,
  showcase,
  footerInfo,
  instagramUrl,
  topPicks,
  palette,
  nameLogo,
  flair,
  soft = false,
  exploreRow = true,
  pickTiles,
}: {
  /** The studio look's "Explore more" row of sections: off for a cafe whose menu app has its own (AppMenu). */
  exploreRow?: boolean;
  /** The top picks as the menu app's tiles (a photo with Add on its corner, then the name and price). */
  pickTiles?: 'app';
  /** The cafe's own colours on the landing and its places, in place of Grabbit's blue. */
  palette?: CafePalette | null;
  /** The cafe's logo, at the top of the landing in place of its name (which stays as its text alternative). */
  nameLogo?: string | null;
  /** A bolder dress over the same layout (popFlair.ts), on the landing and its places: none keeps the look's own. */
  flair?: CafeFlair;
  /** The flair without its hard edges, on the landing and its places (POP_SOFT_CSS). */
  soft?: boolean;
  /**
   * The studio look's "Top picks" row of photos: these dishes, by name (those on this menu with a photo, in
   * this order; its best sellers where too few are). An empty list: its best sellers, else Explore more alone.
   */
  topPicks?: string[];
  /** The landing's look (RamyunHome): Ramyun House's bento, or the studio look. */
  look?: 'classic' | 'studio';
  /** Food, drinks, offers & vibe carousel content for the studio landing's hero card. */
  showcase?: ShowcaseConfig;
  /** Optional Naked Bowl–style dark cafe info footer card with storefront photo. */
  footerInfo?: FooterCafeInfo;
  /** Where the Instagram card goes, in place of the handle's profile. */
  instagramUrl?: string | null;
  /** The bunny's lines that belong to the cafe (RamyunHome's default: Ramyun House's). */
  talk?: HomeTalk;
  /** Turns a menu item into a dish: its section, notes and photo. */
  toDish?: (item: GrabbitMenuItem) => Dish;
  /** The menu's sections in this order; any other section follows in the order the menu lists it. */
  groupOrder?: string[];
  /** The Menu card's shortcuts, section to short name: these sections, in this order, else every section. */
  shortcuts?: Record<string, string>;
  /** The cafe's own menu page, in place of RamyunMenu. */
  renderMenu?: (slot: MenuSlot) => ReactNode;
  /** The browser's bar over the menu page. */
  menuColor?: string;
  /**
   * Where the Feedback page sends a guest's rating, and what goes with it. By default the browse-only
   * route (/api/cafe-feedback/<slug>, filed in the cafe's Omega inbox), which knows only browse-only cafes:
   * a Grabbit cafe passes its own.
   */
  feedback?: { endpoint: string; extra?: Record<string, string | null> };
  /** The landing's cards, in order (Ramyun House's by default). */
  cards?: Card[];
  /** What a card says it does, where that's the cafe's to say (RamyunHome). */
  acts?: Partial<Record<Place, string>>;
  /** The round buttons under the cards (RamyunHome). */
  reach?: Reach;
  /** What a Grabbit cafe's own places (rewards, offers, booking a table) work from. */
  grabbit?: GrabbitPlaces;
  /** RamyunMenu's heat guide (Ramyun House's own) and its search box's hint. */
  menuLook?: { heatGuide?: boolean; searchHint?: string };
  slug: string;
  cafeName: string;
  logoUrl?: string | null;
  coverUrl?: string | null;
  /** The cover over the menu, where the landing goes without one (the studio look opening on the name): else the cover. */
  menuCoverUrl?: string | null;
  bio?: string | null;
  instagramHandle?: string | null;
  address?: string | null;
  hours?: CafeHours[];
  wifi?: { ssid: string; password: string | null } | null;
  reviewUrl?: string | null;
  items: GrabbitMenuItem[];
}) {
  const [view, setView] = useState<View>(() => (remounted() ? keptView() : 'home'));
  const [layer, setLayer] = useState<Layer | null>(null);
  const [intro, setIntro] = useState(() => !remounted());
  const [status, setStatus] = useState<{ open: boolean; text: string } | null>(null);
  // How the open place starts: the menu at a section, the feedback with a rating (from the landing's card).
  const [start, setStart] = useState<PlaceStart>({});

  // Handlers registered once (popstate) read the latest view and layer from here.
  const live = useRef<{ view: View; layer: Layer | null }>({ view, layer });
  useIsoLayoutEffect(() => {
    live.current = { view, layer };
  });
  // Where the landing was scrolled to when a card opened, so its card is back in place on the way back.
  const homeScroll = useRef(0);
  const ownMenu = useRef(!!renderMenu);

  useIsoLayoutEffect(() => {
    const now = performance.now();
    if (firstMountAt === null) firstMountAt = now;
    else if (now - firstMountAt > 1500) setIntro(false);
    // A history entry left on a place (back from another page, or a reload) reopens that place.
    const kept = keptView();
    if (kept !== 'home') {
      setIntro(false);
      setView(kept);
    }
  }, []);

  // Open/closed depends on the clock, so it is worked out here rather than during render (no server/client mismatch).
  useEffect(() => {
    const tick = () => setStatus(openStatus(hours));
    tick();
    const t = window.setInterval(tick, 60_000);
    return () => window.clearInterval(t);
  }, [hours]);

  // This page puts the scroll back itself when it moves between views. Left to the browser, a back press
  // would jump the page to the top before it had shrunk away.
  useEffect(() => {
    const h = window.history;
    const before = h.scrollRestoration;
    h.scrollRestoration = 'manual';
    return () => {
      h.scrollRestoration = before;
    };
  }, []);

  // The browser's bar and overscroll follow the view: the landing's mist, a place's white, the menu's cream.
  useEffect(() => {
    const color = view === 'home' ? MIST : view === 'menu' ? menuColor : WHITE;
    const metas = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')];
    const metaBefore = metas.map((m) => m.content);
    const html = document.documentElement;
    const bgBefore = html.style.backgroundColor;
    metas.forEach((m) => (m.content = color));
    html.style.backgroundColor = color;
    return () => {
      metas.forEach((m, i) => (m.content = metaBefore[i]));
      html.style.backgroundColor = bgBefore;
    };
  }, [view, menuColor]);

  const dishes = useMemo<Dish[]>(
    () => items.filter((i) => i.is_available && i.category !== 'addons').map(toDish),
    [items, toDish],
  );

  // Pairings name items; when a name is on the menu twice, the first listing wins.
  const byName = useMemo(() => {
    const m = new Map<string, Dish>();
    for (const d of dishes) if (!m.has(d.name)) m.set(d.name, d);
    return m;
  }, [dishes]);

  const groups = useMemo(() => {
    const rank = (g: string) => (groupOrder.includes(g) ? groupOrder.indexOf(g) : groupOrder.length);
    return [...new Set(dishes.map((d) => d.group))].sort((a, b) => rank(a) - rank(b));
  }, [dishes, groupOrder]);

  const fromPrice = dishes.length ? Math.min(...dishes.map((d) => d.price)) : null;

  /** A section's cover dish: its chosen stock photo, else its first dish with a photo, else its first dish. */
  const coverOf = useCallback(
    (group: string) => {
      const inGroup = dishes.filter((d) => d.group === group);
      return (
        (SECTION_COVER[group] ?? [])
          .map((key) => inGroup.find((d) => d.photo?.kind === 'stock' && d.photo.key === key))
          .find(Boolean) ??
        inGroup.find((d) => d.photo) ??
        inGroup[0]
      );
    },
    [dishes],
  );

  const sections = useMemo<MenuSection[]>(
    () =>
      (groups.some((g) => g in shortcuts) ? Object.keys(shortcuts).filter((g) => groups.includes(g)) : groups).flatMap((group) => {
        const cover = coverOf(group);
        return cover ? [{ group, label: shortcuts[group] ?? group, dish: cover }] : [];
      }),
    [groups, shortcuts, coverOf],
  );

  // The studio look's dish rows: every section with a photo to show, in the menu's order, and the top picks
  // (the cafe's own, else its best sellers, else a photographed dish per section).
  const dishRows = useMemo<DishRows | undefined>(() => {
    if (!topPicks) return undefined;
    const explore = groups.flatMap((group) => {
      const cover = coverOf(group);
      return cover?.photo ? [{ group, label: shortcuts[group] ?? group, dish: cover }] : [];
    });
    const shot = dishes.filter((d) => d.photo);
    const named = topPicks
      .map((n) => shot.find((d) => d.name.trim().toLowerCase() === n.trim().toLowerCase()))
      .filter((d): d is Dish => !!d);
    const best = shot.filter((d) => d.is_bestseller);
    // With no picks named, only the menu's own best sellers: no row rather than picks made up.
    const picks =
      named.length >= 3 ? named : best.length >= 3 ? best.slice(0, 8) : topPicks.length ? explore.map((s) => s.dish).slice(0, 8) : [];
    return { explore: exploreRow ? explore : [], picks, tiles: pickTiles };
  }, [topPicks, groups, dishes, shortcuts, coverOf, exploreRow, pickTiles]);

  // Once the landing has settled, fetch what its cards open on: the photos the menu starts with, so they
  // are there as it grows in rather than fading in after, and the games.
  useEffect(() => {
    if (view !== 'home') return;
    const t = window.setTimeout(() => {
      const opening = groups.flatMap((g) => dishes.filter((d) => d.group === g)).slice(0, 6);
      for (const d of opening) preloadPhoto(d, ROW_GROUPS.has(d.group) ? 'thumb' : 'card');
      void import('@/components/games/TableGames').catch(() => undefined);
    }, 1200);
    return () => window.clearTimeout(t);
  }, [view, groups, dishes]);

  /**
   * Grows a card into its place's page: the page opens out of the card's box while the landing's bunny flies
   * into the page's, then lands. `push` adds the history entry (not when the browser's forward led here).
   * `from` starts the page somewhere: the menu at a section (scrolled there, its heading focused; the bunny,
   * up in the banner and out of sight, doesn't fly), the feedback with a rating picked.
   */
  const enterPlace = useCallback((place: Place, card: HTMLElement | null, push: boolean, from: PlaceStart = {}) => {
    homeScroll.current = window.scrollY;
    if (push) window.history.pushState({ rmView: place } satisfies Entry, '');
    markCard(card);
    // Into the menu at a section or a dish, the page doesn't open on its banner: the bunny stays put.
    const deep = !!(from.group || from.dish);
    const bunny = deep ? null : hostBunny();
    nameForTransition(bunny, 'rm-card-bunny');
    void runTransition(
      'card-open',
      () => {
        setIntro(false);
        setStart(from);
        setView(place);
      },
      () => {
        // A cafe's own menu page opens at a section, or with a dish open, by itself.
        if (deep && ownMenu.current) return;
        const section = from.group
          ? document.querySelector<HTMLElement>(`.rm-menu section[data-group="${CSS.escape(from.group)}"]`)
          : null;
        if (section) {
          const bar = document.querySelector<HTMLElement>('.rm-bar')?.offsetHeight ?? 0;
          window.scrollTo({ top: section.getBoundingClientRect().top + window.scrollY - bar - 10, behavior: 'instant' });
          section.querySelector<HTMLElement>('h2')?.focus({ preventScroll: true });
          return;
        }
        window.scrollTo({ top: 0, behavior: 'instant' });
        document.getElementById(place === 'menu' ? 'rm-menu-title' : 'rm-place-title')?.focus({ preventScroll: true });
      },
    ).then(() => {
      nameForTransition(bunny, '');
      if (!deep) landBunny(document.querySelector('.rm-place-bunny'));
    });
  }, []);

  const openPlace = useCallback(
    (place: Place, card: HTMLElement, from?: PlaceStart) => enterPlace(place, card, true, from),
    [enterPlace],
  );

  /** Shrinks a place's page back into its card, the bunny flying back to the landing; focus goes back to the card. */
  const leavePlace = useCallback((from: View, uaAnimated: boolean) => {
    const update = () => {
      setLayer(null);
      setIntro(false);
      setView('home');
    };
    const back = () => {
      window.scrollTo({ top: homeScroll.current, behavior: 'instant' });
      const card = cardOf(from);
      focusCard(card);
      return card;
    };
    // Where the browser animated the step itself (a swipe back), don't animate it again.
    if (uaAnimated) {
      flushSync(update);
      back();
      return;
    }
    void runTransition('card-close', update, () => {
      markCard(back());
      nameForTransition(hostBunny(), 'rm-card-bunny');
    }).then(() => {
      const bunny = hostBunny();
      nameForTransition(bunny, '');
      landBunny(bunny);
    });
  }, []);

  const goHome = useCallback(() => {
    // The popstate handler below does the moving.
    if (keptView() !== 'home') {
      window.history.back();
      return;
    }
    // No entry to step back over: switch in place.
    leavePlace(live.current.view, false);
  }, [leavePlace]);

  /** Sheets get a history entry too, so back closes the sheet rather than leaving the menu. */
  const pushLayerEntry = useCallback(() => {
    if (!live.current.layer) window.history.pushState({ rmView: live.current.view, rmLayer: 1 } satisfies Entry, '');
  }, []);

  const openDish = useCallback(
    (dish: Dish, photo: HTMLElement | null) => {
      // The tapped photo is already loaded: the sheet shows it while its own, larger copy loads.
      const backdrop = photo?.querySelector('img')?.currentSrc || null;
      if (live.current.layer?.kind === 'dish') {
        // A pairing: the sheet stays up and its contents change over. Once the sheet is scrolled its
        // photo is partly out of sight, and the browser would draw it whole, over the sheet's edge:
        // then the photo changes over with the rest instead of on its own.
        const scrolled = (document.querySelector('.rm-sheet-scroll')?.scrollTop ?? 0) > 0;
        void runTransition(scrolled ? 'swap-scrolled' : 'swap', () =>
          setLayer({ kind: 'dish', dish, backdrop, morph: true, animate: false }),
        );
        return;
      }
      pushLayerEntry();
      const viaTransition = canTransition();
      const morph = viaTransition && photo && onScreen(photo) ? photo : null;
      // The card's photo and the sheet's carry the same name in turn: the browser flies one into the other.
      nameForTransition(morph, 'rm-dish');
      void runTransition('sheet-open', () => {
        nameForTransition(morph, '');
        setLayer({ kind: 'dish', dish, backdrop, morph: !!morph, animate: !viaTransition });
      });
    },
    [pushLayerEntry],
  );

  /** Takes the open sheet away: a dish's photo flies back into its card when that card is on screen. */
  const dismissLayer = useCallback((uaAnimated: boolean) => {
    const open = live.current.layer;
    if (!open) return;
    if (uaAnimated || !canTransition()) {
      flushSync(() => setLayer(null));
      return;
    }
    const card = document.querySelector<HTMLElement>(`.rm-menu [data-photo="${open.dish.id}"]`);
    const morph = card && onScreen(card) ? card : null;
    document.querySelector('.rm-sheet-scroll')?.scrollTo({ top: 0 });
    nameForTransition(document.querySelector<HTMLElement>('.rm-sheet-photo'), morph ? 'rm-dish' : 'none');
    void runTransition('sheet-close', () => {
      setLayer(null);
      nameForTransition(morph, 'rm-dish');
    }).then(() => nameForTransition(morph, ''));
  }, []);

  const closeLayer = useCallback(() => {
    if (currentEntry().rmLayer) window.history.back();
    else dismissLayer(false);
  }, [dismissLayer]);

  // Back and forward: move to whatever the entry says, closing any sheet on the way.
  useEffect(() => {
    const onPop = (e: PopStateEvent) => {
      const to = (e.state ?? {}) as Entry;
      const next: View = to.rmView && VIEWS.includes(to.rmView) ? to.rmView : 'home';
      const { view: from, layer: open } = live.current;
      const uaAnimated = (e as PopStateEvent & { hasUAVisualTransition?: boolean }).hasUAVisualTransition === true;

      if (next !== from) {
        if (next === 'home') leavePlace(from, uaAnimated);
        else if (from === 'home' && !uaAnimated) enterPlace(next, cardOf(next), false);
        else
          flushSync(() => {
            setLayer(null);
            setIntro(false);
            setView(next);
          });
        return;
      }
      if (open && !to.rmLayer) dismissLayer(uaAnimated);
    };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, [dismissLayer, enterPlace, leavePlace]);

  const insta = instagramHandle?.trim().replace(/^@/, '');
  const mapsHref = address
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${cafeName} ${address}`)}`
    : null;
  const sheetDish = layer?.kind === 'dish' ? layer : null;
  const pairing = sheetDish?.dish.meta.pairing ? byName.get(sheetDish.dish.meta.pairing) : undefined;

  return (
    <>
      {view === 'home' ? (
        <RamyunHome
          cafeName={cafeName}
          coverUrl={coverUrl}
          cards={cards}
          links={{
            instagram: instagramUrl ?? (insta ? `https://instagram.com/${encodeURIComponent(insta)}` : null),
            google: reviewUrl || mapsHref,
          }}
          acts={acts}
          reach={reach}
          menu={{ count: dishes.length, from: fromPrice !== null ? inr(fromPrice) : null, sections }}
          wifi={wifi ?? null}
          intro={intro}
          onOpen={openPlace}
          talk={talk}
          look={look}
          showcase={showcase}
          footerInfo={footerInfo && { hours: dailyHours(hours), ...footerInfo }}
          dishRows={dishRows}
          palette={palette}
          nameLogo={nameLogo}
          flair={flair}
          soft={soft}
        />
      ) : view === 'menu' && renderMenu ? (
        renderMenu({ dishes, groups, status, start, onBack: goHome, onPlace: (p) => enterPlace(p, null, true) })
      ) : view === 'menu' ? (
        <RamyunMenu
          cafeName={cafeName}
          logoUrl={logoUrl}
          coverUrl={menuCoverUrl ?? coverUrl}
          status={status}
          dishes={dishes}
          groups={groups}
          onBack={goHome}
          onOpen={openDish}
          heatGuide={menuLook?.heatGuide}
          searchHint={menuLook?.searchHint}
          palette={palette}
          flair={flair}
        />
      ) : (
        <RamyunPlace
          key={view}
          place={view}
          cafeName={cafeName}
          onBack={goHome}
          wifi={wifi ?? null}
          address={address}
          hoursLine={dailyHours(hours)}
          mapsHref={mapsHref}
          reviewUrl={reviewUrl}
          feedbackEndpoint={feedback?.endpoint ?? `/api/cafe-feedback/${encodeURIComponent(slug)}`}
          feedbackExtra={feedback?.extra}
          initialRating={view === 'feedback' ? start.rating : undefined}
          grabbit={grabbit}
          palette={palette}
          flair={flair}
          soft={soft}
        />
      )}

      {sheetDish && (
        <RamyunDishSheet
          dish={sheetDish.dish}
          pairing={pairing && pairing.id !== sheetDish.dish.id ? pairing : null}
          backdrop={sheetDish.backdrop}
          morph={sheetDish.morph}
          animate={sheetDish.animate}
          onPick={openDish}
          onClose={closeLayer}
          palette={palette}
          flair={flair}
        />
      )}

      <style>{RAMYUN_CSS + MASCOT_CSS + SHEET_CSS + (flair === 'pop' ? POP_CSS + (soft ? POP_SOFT_CSS : '') : '')}</style>
    </>
  );
}
