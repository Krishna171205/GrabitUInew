'use client';
/**
 * Ramyun House's landing: the Grabbit bunny greets the guest, then hands over to a bento of what there is to
 * do here, each card no more than its name and its action. The menu comes first and biggest, with a way
 * straight into each of its sections; then the rest two by two, in the order they're given: the Wi-Fi (a
 * tap copies the password), the games, feedback (the stars, right on the card), and the links out to the
 * cafe's Instagram and its Google reviews; a Grabbit cafe adds its rewards and its offers. Leave a card out
 * and the rest close up: one left alone on the last row takes the whole row. Under the cards a cafe can have
 * a row of round buttons, its ways to be reached (Reach): Instagram, the map (the directions page), a call,
 * sharing the page with a friend, and booking a table (its page), each there only when it can work.
 *
 * On a first visit the bunny pops up, raises a paw and waves while it says hi (typed into its speech bubble
 * as its mouth moves). Under a second later a circle opens out from it with the bento inside (a view
 * transition, 'greet'), while the bunny shrinks down to peek over the Menu card; once it has landed it asks
 * what the guest would like to do.
 * It waves now and then, looks over at the card under the pointer, and jumps when tapped. Opening a card
 * makes it jump, and RamyunExperience grows the card into its place's page, the bunny flying along into it.
 * While the guest looks around, the bunny now and then points out a place (HINTS): it says so and looks
 * over, and that card lifts, its action lit up.
 */
import { useContext, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { getImageProps } from 'next/image';
import { MS } from '@/components/gb/kit';
import { GoogleG, InstagramIcon } from './DineInParts';
import GrabbitMascot, { Prop3D, landBunny, wornShades, type MascotHandle } from './GrabbitMascot';
import type { PropIcon } from './mascot3d';
import { MascotKindContext, SAY_HI } from './mascotKind';
import { NewYearContext } from './NewYear';
import { StudioShowcase, type ShowcaseConfig } from './StudioShowcase';
import { StudioDishRows } from './StudioDishRows';
import type { CafeFlair } from './popFlair';
import {
  DishPhoto,
  canTransition,
  copyText,
  paletteVars,
  preloadPhoto,
  reducedMotion,
  runTransition,
  shareLink,
  useFlash,
  type CafePalette,
  type Dish,
} from './ramyunKit';
import { SPUN, Said, Swap, talkMs } from './ramyunTalk';

/** Optional Naked Bowl–style footer block showing the cafe photo and key details at the bottom of the landing. */
export type FooterCafeInfo = {
  photo: string;
  area: string;
  address?: string | null;
  hours?: string | null;
  phone?: string | null;
  amenities?: string[];
  fssai?: string | null;
  attribution?: string;
};

/** A place with its own page here, which its card (or its round button, under the cards) grows into. */
export type Place = 'menu' | 'wifi' | 'feedback' | 'games' | 'directions' | 'rewards' | 'offers' | 'book';
/** A card that links out instead, opening in a new tab. */
export type Out = 'instagram' | 'google';
/** A card on the landing. */
export type Card = Place | Out;
/** A section of the menu, for the Menu card's way straight into it: a short name, and a photo from it. */
export type MenuSection = { group: string; label: string; dish: Dish };
/**
 * Where a place's page starts: the menu at a section, or with a dish open over it (its item id); the feedback
 * with a rating already picked.
 */
export type PlaceStart = { group?: string; dish?: number; rating?: number };
/** The studio look's dish rows (StudioDishRows): a tile into each section, and the cafe's own picks. */
export type DishRows = { explore: MenuSection[]; picks: Dish[]; tiles?: 'app' };
/**
 * The round buttons under the cards, in this order: Instagram (its link), the map (the directions page), a
 * call (the number), sharing the page (its title and path here) and booking a table (its page). One left out
 * or empty isn't shown.
 */
export type Reach = {
  instagram?: string | null;
  directions?: boolean;
  phone?: string | null;
  share?: { title: string; path: string } | null;
  book?: boolean;
};

const LABEL: Record<Card, string> = {
  menu: 'Menu',
  wifi: 'Wi-Fi',
  games: 'Games',
  feedback: 'Feedback',
  directions: 'Directions',
  rewards: 'Rewards',
  offers: 'Offers',
  book: 'Book a table',
  instagram: 'Instagram',
  google: 'Google reviews',
};
const ICON: Record<Place, string> = {
  menu: 'restaurant_menu',
  wifi: 'wifi',
  games: 'sports_esports',
  feedback: 'chat_bubble',
  directions: 'location_on',
  rewards: 'workspace_premium',
  offers: 'local_offer',
  book: 'event_seat',
};
/** A card's action where the cafe doesn't say it (acts). */
const ACT: Partial<Record<Place, string>> = { rewards: 'See rewards', offers: 'See offers', book: 'Book now' };
/** The links out wear their own marks, in their own colours. */
const BRAND: Record<Out, ReactNode> = { instagram: InstagramIcon, google: GoogleG };

/*
 * The studio look (look="studio", a Grabbit cafe's): the menu a dark hero card, the rest in titled sections
 * under it, two big tiles first, then rows (an icon, a name in bold capitals, a grey line, a square button).
 */
/** Its sections, in this order: what each holds (in the order the cards are given), and whether as tiles.
    A card in none of them joins the middle one; a section left empty isn't shown. */
const SECTIONS: { title: string; cards: Card[]; tiles?: boolean }[] = [
  { title: 'Earn & save', cards: ['rewards', 'offers'], tiles: true },
  { title: 'While you’re here', cards: ['games', 'feedback', 'wifi'] },
  { title: 'Find us', cards: ['instagram', 'directions', 'google', 'book'] },
];
const sectionOf = (c: Card) => {
  const i = SECTIONS.findIndex((s) => s.cards.includes(c));
  return i < 0 ? 1 : i;
};
/** Its names, where they say more than the cards' own. */
const S_LABEL: Partial<Record<Card, string>> = { rewards: 'Earn rewards', games: 'Play a game', feedback: 'Rate your visit' };
/** The grey line under a name, where the cafe doesn't say it (acts). */
const S_SUB: Partial<Record<Card, string>> = {
  games: 'Play while you wait',
  feedback: 'Tap a star',
  directions: 'Get directions',
  instagram: 'Follow us',
  google: 'Review us',
  wifi: 'Free for guests',
  book: 'Book now',
};
/** Its icons in 3D: the mascot's own props (the flat icon stands in till three.js is in, its own where the
    card's would say otherwise: a star for rating the visit). */
const S_ICON: Partial<Record<Card, PropIcon>> = { rewards: 'coin', offers: 'tag', games: 'pad', feedback: 'star', directions: 'pin' };
const S_FLAT: Partial<Record<Place, string>> = { feedback: 'star' };
const isOut = (c: Card): c is Out => c === 'instagram' || c === 'google';
const glyph = (c: Card, size: number) => (isOut(c) ? BRAND[c] : <MS name={ICON[c]} size={size} />);

/**
 * What the bunny says that belongs to the cafe: its hello (in the cafe's own language, `hiLang`), a tip it
 * lets slip when tickled, the menu hint late at night, and the welcome line under it while it says hello.
 */
export type HomeTalk = { hi: string; hiLang?: string; tip?: string; lateNight: string; blurb: string };
export const RAMYUN_TALK: HomeTalk = {
  hi: '안녕하세요!',
  hiLang: 'ko',
  tip: 'Psst… the Buldak is spicy.',
  lateNight: 'Late-night ramyun? Menu’s here!',
  blurb: 'Korean ramyun, Buldak spice bowls, corn dogs and imported drinks.',
};
/** What the bunny asks over the bento, once it has landed there. */
const ASK = 'What would you like to do?';
const giggles = (talk: HomeTalk) => ['Hehe, that tickles!', 'Boing!', 'Again! Again!', ...(talk.tip ? [talk.tip] : [])];
/** Once the password is copied: the network to join, which the card itself leaves out. */
const copiedLine = (ssid: string) => `Copied! Now join ${ssid} in your Wi-Fi settings.`;

/**
 * The welcome, on a first visit: the 3D bunny alone, which pops up out of the floor as soon as three.js is in
 * and jumps for joy, turning right round in the air, quick (joy() in mascot3d, about 0.9s); LANDED_MS after
 * it's down, long enough to see it land, the bento. Till then its shadow waits on the floor where it'll pop
 * up (ramyunStyles). Without three.js by WAIT_3D from the first paint (a slow line, no WebGL), straight to
 * the bento: no flat stand-in here.
 */
const WAIT_3D = 1800;
const LANDED_MS = 220;
/** Over the bento the bunny waves for a moment, then rests its paw for a good while before waving again. */
const WAVE_MS = 2600;
const REST_MS = [12000, 18000];
/** The Gen-Z flair (pop): this long after it's over the cards, the bunny reaches behind its back for a pair of
    sunglasses and puts them on (once a visit: it comes back to the cards wearing them). */
const SHADES_MS = 1400;

type Daypart = 'morning' | 'afternoon' | 'evening' | 'night';
/** The part of the day on the guest's own clock: they're at the cafe, so it's the cafe's too. */
function daypart(hour = new Date().getHours()): Daypart {
  if (hour >= 5 && hour < 12) return 'morning';
  if (hour >= 12 && hour < 17) return 'afternoon';
  if (hour >= 17 && hour < 22) return 'evening';
  return 'night';
}
const GREETING: Record<Daypart, string> = {
  morning: 'Good morning',
  afternoon: 'Good afternoon',
  evening: 'Good evening',
  night: 'Hello, night owl',
};

/**
 * The places the bunny points out, in order, and what it says: one after the guest has been still for a
 * while (HINT_IDLE[0] in the bento, then HINT_IDLE[1]), each on screen for HINT_MS, never a place they've
 * already been to. Once each per page load, however often they come back to the landing.
 */
const HINTS: { place: Place; line: (c: { when: Daypart; password: boolean; wifi: boolean; talk: HomeTalk }) => string }[] = [
  {
    place: 'menu',
    line: ({ when, talk }) =>
      ({
        morning: 'Breakfast? The menu’s right here!',
        afternoon: 'Lunch time? Peek at the menu!',
        evening: 'Dinner time? Peek at the menu!',
        night: talk.lateNight,
      })[when],
  },
  { place: 'games', line: () => 'Waiting for your food? Play a game!' },
  {
    place: 'wifi',
    // Free only where the cafe has given its Wi-Fi (an open network); else asked about at the counter.
    line: ({ password, wifi }) =>
      password ? 'Need Wi-Fi? Copy the password here!' : wifi ? 'Need Wi-Fi? It’s free for guests!' : 'Need Wi-Fi? Ask at the counter!',
  },
];
const HINT_IDLE = [6500, 15000];
const HINT_MS = 3800;
const hinted = new Set<Card>();
const visited = new Set<Card>();

/** The round buttons under the cards, in this order. */
const WAYS = ['instagram', 'directions', 'phone', 'share', 'book'] as const;
type Way = (typeof WAYS)[number];

const v = (vars: Record<string, string | number>) => vars as CSSProperties;
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** An icon kept out of its button's or line's accessible name: its ligature text would be read out. */
const Ic = (props: { name: string; size?: number; fill?: boolean }) => (
  <span className="rm-ic" aria-hidden="true">
    <MS {...props} />
  </span>
);

/** When the page first painted (the welcome with it), else now. */
const firstPaint = () => performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? performance.now();

/** The cover cut to the screen's width by Next's optimiser, as the cafe's menu page has it: the photo
    itself can be 1440px across and 400KB, loading alongside three.js for the welcome. */
function coverSources(src: string) {
  const { props } = getImageProps({ src, alt: '', fill: true, sizes: '100vw' });
  return { src: props.src, srcSet: props.srcSet, sizes: props.sizes };
}

export default function RamyunHome({
  cafeName,
  coverUrl,
  cards: given,
  links,
  acts = {},
  reach,
  menu,
  wifi,
  intro,
  onOpen,
  talk = RAMYUN_TALK,
  look = 'classic',
  showcase,
  footerInfo,
  dishRows,
  palette,
  nameLogo,
  flair,
  soft,
}: {
  /** The cafe's own colours, in place of Grabbit's blue: none keeps Grabbit's. */
  palette?: CafePalette | null;
  /** The cafe's logo, at the top of the landing in place of its name (which stays as its text alternative). */
  nameLogo?: string | null;
  /** A bolder dress over the same layout (popFlair.ts): none keeps the look's own. */
  flair?: CafeFlair;
  /** That dress without its hard edges. */
  soft?: boolean;
  /** The studio look's rows of dishes under the menu card: none without them. */
  dishRows?: DishRows;
  /** The bunny's lines that belong to the cafe. */
  talk?: HomeTalk;
  /** The cards as a bento (Ramyun House's), or the studio look: light showcase carousel, the rest in sections. */
  look?: 'classic' | 'studio';
  /** Automatic food, drinks, offer & cafe vibe showcase carousel for the studio hero card. */
  showcase?: ShowcaseConfig;
  /** Optional dark cafe info footer card with storefront photo, address, hours, phone and chips. */
  footerInfo?: FooterCafeInfo;
  cafeName: string;
  /** The cafe's cover photo, in full colour across the top of the page, from its top edge. */
  coverUrl?: string | null;
  /** The cards, in the grid's order: the menu first. A link out without its link is left out. */
  cards: Card[];
  /** Where the links out go. */
  links: Partial<Record<Out, string | null>>;
  /** What a card says it does, where that's the cafe's to say: Rewards' "Start earning", Offers' "2 offers live". */
  acts?: Partial<Record<Place, string>>;
  /** The round buttons under the cards; none without it. */
  reach?: Reach;
  /** The Menu card: how many dishes, the lowest price, and a way into each section. */
  menu: { count: number; from: string | null; sections: MenuSection[] };
  /** The Wi-Fi card's network and password; null where the cafe hasn't given them. */
  wifi: { ssid: string; password: string | null } | null;
  /** Play the greeting: only on the first load of the page. */
  intro: boolean;
  /** A card was opened: grow it into its place's page, starting the page at `from`. */
  onOpen: (place: Place, card: HTMLElement, from?: PlaceStart) => void;
}) {
  const cards = given.filter((c) => !isOut(c) || !!links[c]);
  const root = useRef<HTMLDivElement>(null);
  const host = useRef<MascotHandle>(null);
  const mascot = useContext(MascotKindContext);
  const newYear = useContext(NewYearContext);
  const [phase, setPhase] = useState<'greet' | 'bento'>(intro ? 'greet' : 'bento');
  // Over the bento the bunny asks what the guest would like to do, once it has landed there.
  const [asked, setAsked] = useState(!intro);
  // Something said in place of that for a moment: a giggle when tapped, a hint, "Copied!".
  const [aside, setAside] = useState<string | null>(null);
  // Without view transitions, the bento's cards rise in on their own (.rm-b-enter).
  const [enter, setEnter] = useState(false);
  // The bunny comes in waving, then rests its paw between waves.
  const [still, setStill] = useState(false);
  // Worked out once mounted: the server doesn't know the guest's clock.
  const [when, setWhen] = useState<Daypart | null>(null);
  // The place the bunny is pointing out: its card lifts.
  const [hint, setHint] = useState<Card | null>(null);
  // The stars tapped on the Feedback card, lit while the card grows into the form.
  const [rated, setRated] = useState(0);
  // A cover that won't load leaves no empty band: the page lays out as it would without one.
  const [coverFailed, setCoverFailed] = useState(false);
  const cover = coverFailed ? null : coverUrl;
  const [copied, flash] = useFlash();
  const timers = useRef<{ aside?: number; move?: number; open?: number }>({});
  const giggle = useRef(0);

  const settle = useRef(() => { });
  useIsoLayoutEffect(() => {
    settle.current = () => {
      timers.current.move = undefined;
      const animate = canTransition();
      // The circle opens out from the bunny, as far as the screen's farthest corner (the 'greet' rules in
      // ramyunStyles).
      const style = document.documentElement.style;
      const bunny = root.current?.querySelector('.rm-g .rm-c-mascot')?.getBoundingClientRect();
      const w = window.innerWidth;
      const h = window.innerHeight;
      const x = bunny ? bunny.left + bunny.width / 2 : w / 2;
      const y = bunny ? bunny.top + bunny.height / 2 : h / 2;
      style.setProperty('--rm-iris-x', `${Math.round(x)}px`);
      style.setProperty('--rm-iris-y', `${Math.round(y)}px`);
      style.setProperty('--rm-iris-r', `${Math.ceil(Math.hypot(Math.max(x, w - x), Math.max(y, h - y)))}px`);
      void runTransition('greet', () => {
        setAside(null);
        setPhase('bento');
        if (animate) return;
        setAsked(true);
        if (!reducedMotion()) setEnter(true);
      }).then(() => {
        for (const k of ['x', 'y', 'r']) style.removeProperty(`--rm-iris-${k}`);
        // Landed: the bunny settles behind the Menu card, then asks.
        if (!animate) return;
        landBunny(root.current?.querySelector('.rm-hs-host'));
        setAsked(true);
      });
    };
  });

  // The welcome: the 3D bunny pops up as soon as it's in and jumps for joy, and once it's down, the bento.
  // Its wait for three.js runs from the first paint, not from hydration: a slow phone shouldn't keep the
  // guest waiting for longer.
  useEffect(() => {
    const t = timers.current;
    if (!intro) return;
    if (reducedMotion()) {
      setPhase('bento');
      setAsked(true);
      return;
    }
    let gone = false;
    const wait = Math.max(0, firstPaint() + WAIT_3D - performance.now());
    void (host.current?.joy(wait) ?? Promise.resolve(false)).then((jumped) => {
      if (!gone) t.move = window.setTimeout(() => settle.current(), jumped ? LANDED_MS : 0);
    });
    return () => {
      gone = true;
      window.clearTimeout(t.move);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on mount
  }, []);

  useEffect(() => {
    const t = timers.current;
    return () => {
      window.clearTimeout(t.aside);
      window.clearTimeout(t.move);
      window.clearTimeout(t.open);
    };
  }, []);

  useEffect(() => setWhen(daypart()), []);

  // The Menu card's section photos, fetched while the bunny says hello so they are there when it lands.
  useEffect(() => {
    for (const s of menu.sections.slice(0, 5)) preloadPhoto(s.dish, 'thumb');
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once, on mount
  }, []);

  // Over the bento: waves on arriving, then now and then.
  useEffect(() => {
    if (phase !== 'bento' || reducedMotion()) return;
    let t = 0;
    const cycle = (waving: boolean) => {
      setStill(!waving);
      const rest = REST_MS[0] + Math.random() * (REST_MS[1] - REST_MS[0]);
      t = window.setTimeout(() => cycle(!waving), waving ? WAVE_MS : rest);
    };
    cycle(true);
    return () => window.clearTimeout(t);
  }, [phase]);

  // The Gen-Z flair: once it has asked what the guest would like, the bunny puts its sunglasses on.
  useEffect(() => {
    if (flair !== 'pop' || phase !== 'bento' || !asked || wornShades()) return;
    const t = window.setTimeout(() => host.current?.shades(), SHADES_MS);
    return () => window.clearTimeout(t);
  }, [flair, phase, asked]);

  /** The bunny says `text` in place of its question for `ms`; a card it pointed out drops back after. */
  const say = (text: string, ms: number) => {
    const t = timers.current;
    setAside(text);
    window.clearTimeout(t.aside);
    t.aside = window.setTimeout(() => {
      setAside(null);
      setHint(null);
    }, ms);
  };

  // Pointing out a place (HINTS), once the guest has been still for a while: any tap, key, wheel or
  // swipe starts the wait over.
  const cardsKey = cards.join(' ');
  const password = !!wifi?.password;
  const known = !!wifi;
  useEffect(() => {
    if (phase !== 'bento' || reducedMotion()) return;
    let wait = 0;
    const next = () => HINTS.find(({ place }) => cards.includes(place) && !hinted.has(place) && !visited.has(place));
    const arm = () => {
      window.clearTimeout(wait);
      if (next()) wait = window.setTimeout(show, HINT_IDLE[hinted.size ? 1 : 0]);
    };
    const show = () => {
      const h = next();
      if (!h) return;
      if (document.hidden || timers.current.open !== undefined) return arm();
      hinted.add(h.place);
      const card = root.current?.querySelector(`.rm-b-card[data-place="${h.place}"]`);
      setHint(h.place);
      say(h.line({ when: daypart(), password, wifi: known, talk }), HINT_MS);
      host.current?.look(card?.querySelector('.rm-b-cta, .rm-b-act') ?? card, HINT_MS - 600);
      arm();
    };
    const opts = { passive: true } as const;
    const events = ['pointerdown', 'keydown', 'wheel', 'touchmove'] as const;
    events.forEach((e) => window.addEventListener(e, arm, opts));
    arm();
    return () => {
      window.clearTimeout(wait);
      events.forEach((e) => window.removeEventListener(e, arm));
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- cards by value
  }, [phase, cardsKey]);

  // The welcome is the bunny alone: it says nothing till it's over the bento.
  const line = phase === 'greet' ? null : (aside ?? (asked ? ASK : null));
  const bubbleKey = line ?? '';
  // The bunny's mouth moves for as long as the line takes to type out.
  useEffect(() => {
    if (line) host.current?.talk(talkMs(line));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- on each new line
  }, [bubbleKey]);

  // Picked up, it stops pointing a place out; flicked round in a spin, it giggles, with hearts.
  const grabbed = (what: 'start' | 'end' | 'spin') => {
    if (what === 'start') setHint(null);
    if (what !== 'spin') return;
    host.current?.hearts();
    say(SPUN[giggle.current++ % SPUN.length], 2200);
  };

  const tickle = () => {
    const t = timers.current;
    host.current?.hop('small');
    host.current?.hearts();
    // In its sunglasses, a peace sign.
    if (flair === 'pop' && wornShades()) host.current?.shades();
    setHint(null);
    const lines = newYear ? ['Happy New Year to you too!', ...giggles(talk)] : giggles(talk);
    say(lines[giggle.current++ % lines.length], 2600);
    // Still saying hello: time to read the giggle before moving on.
    if (t.move !== undefined) {
      window.clearTimeout(t.move);
      t.move = window.setTimeout(() => settle.current(), 2000);
    }
  };

  /**
   * Opens a card's page from `el`, anything on the card (or a round button under the cards): the bunny looks
   * over and jumps, and just after it leaves the ground the card starts growing into the page.
   */
  const open = (p: Place, el: HTMLElement, from?: PlaceStart, wait = 140) => {
    const t = timers.current;
    // The card the place's page grows out of: a card, a round button, or a top pick's photo.
    const card = el.closest<HTMLElement>('.rm-b-card, .rm-x-btn, [data-opens]');
    if (t.open !== undefined || !card) return;
    visited.add(p);
    setHint(null);
    host.current?.look(card, 700);
    host.current?.hop('small');
    t.open = window.setTimeout(
      () => {
        t.open = undefined;
        onOpen(p, card, from);
      },
      reducedMotion() ? 0 : wait,
    );
  };

  const copyPassword = async () => {
    if (!wifi?.password || !(await copyText(wifi.password))) return;
    flash('password');
    visited.add('wifi');
    setHint(null);
    host.current?.hop('small');
    say(copiedLine(wifi.ssid), 3600);
  };

  /** A link out, opening in a new tab: the bunny sees the guest off (with hearts, for a review). */
  const leave = (c: Out, el: HTMLElement) => {
    visited.add(c);
    setHint(null);
    host.current?.look(el.closest('.rm-b-card'), 700);
    host.current?.hop('small');
    if (c === 'google') host.current?.hearts();
  };

  /** A round button that does its thing right here (Instagram, a call): the bunny looks over and jumps. */
  const wave = (el: HTMLElement) => {
    setHint(null);
    host.current?.look(el, 700);
    host.current?.hop('small');
  };

  /** Shares the cafe's page (not this visit's: no table in it), or copies its link where there's no share sheet. */
  const sharePage = async (el: HTMLElement) => {
    if (!reach?.share) return;
    wave(el);
    const { title, path } = reach.share;
    const done = await shareLink({ title, url: new URL(path, window.location.origin).href });
    if (done === 'copied') say('Link copied! Send it to a friend.', 3200);
    else if (done === 'shared') host.current?.hearts();
  };

  /** A star on the Feedback card: it lights up to there, and the card opens into the form with it picked. */
  const rate = (n: number, el: HTMLElement) => {
    if (timers.current.open !== undefined) return;
    setRated(n);
    if (n >= 4) host.current?.hearts();
    open('feedback', el, { rating: n }, 300);
  };

  /**
   * A card's icon and name. The name, a button (a link, for a link out), works wherever the card is tapped
   * (.rm-b-open): it opens the card's page, or its link in a new tab.
   */
  const head = (c: Card) => (
    <div className="rm-b-head">
      <span className="rm-b-chip" data-brand={isOut(c) ? '' : undefined} aria-hidden="true">
        {glyph(c, 18)}
      </span>
      <h2 className="rm-b-label">
        {isOut(c) ? (
          <a
            className="rm-b-open"
            href={links[c] ?? undefined}
            target="_blank"
            rel="noopener noreferrer"
            onClick={(e) => leave(c, e.currentTarget)}
          >
            {LABEL[c]}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        ) : (
          <button type="button" className="rm-b-open" onClick={(e) => open(c, e.currentTarget)}>
            {LABEL[c]}
          </button>
        )}
      </h2>
    </div>
  );

  /** A card's action, shown on it: the whole card does it (its name, .rm-b-open), so it's left out of the name. */
  const act = (text: string, icon = 'arrow_forward') => (
    <span className="rm-b-act rm-b-go" aria-hidden="true">
      {text}
      <Ic name={icon} size={17} />
    </span>
  );

  const body = (c: Card) => {
    switch (c) {
      case 'menu':
        return (
          <>
            <div className="rm-b-head">
              <span className="rm-b-chip" aria-hidden="true">
                {glyph('menu', 18)}
              </span>
              <h2 className="rm-b-label">Menu</h2>
              {menu.count > 0 && (
                <span className="rm-b-meta">
                  {menu.count} dishes{menu.from && ` · from ${menu.from}`}
                </span>
              )}
            </div>
            {menu.sections.length > 0 && (
              <ul className="rm-b-tiles" aria-label="Jump to a section">
                {menu.sections.slice(0, 5).map((s) => (
                  <li key={s.group}>
                    <button
                      type="button"
                      className="rm-b-tile"
                      onClick={(e) => open('menu', e.currentTarget, { group: s.group })}
                    >
                      <DishPhoto dish={s.dish} variant="thumb" className="rm-b-tile-ph" eager />
                      <span className="rm-b-tile-label">{s.label}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <button type="button" className="rm-b-open rm-b-cta" onClick={(e) => open('menu', e.currentTarget)}>
              See the full menu
              <Ic name="arrow_forward" size={19} />
            </button>
          </>
        );
      case 'wifi':
        return (
          <>
            {head(c)}
            {/* The network and password are on its page; here, just the copy (the bunny names the network). */}
            {wifi?.password ? (
              <button
                type="button"
                className="rm-b-act rm-b-copy"
                data-done={copied ? '' : undefined}
                onClick={() => void copyPassword()}
              >
                <Ic name={copied ? 'check' : 'content_copy'} size={17} />
                {copied ? 'Copied' : 'Copy password'}
              </button>
            ) : (
              act(wifi ? 'No password' : 'Ask at the counter')
            )}
          </>
        );
      case 'games':
        return (
          <>
            {head(c)}
            {act('Play now')}
          </>
        );
      case 'feedback':
        return (
          <>
            {head(c)}
            <div className="rm-b-stars" role="group" aria-label="Rate your visit">
              {[1, 2, 3, 4, 5].map((n) => (
                <button
                  key={n}
                  type="button"
                  className="rm-b-star"
                  data-on={n <= rated ? '' : undefined}
                  style={v({ '--n': n })}
                  aria-label={`Rate ${n} star${n > 1 ? 's' : ''}`}
                  onClick={(e) => rate(n, e.currentTarget)}
                >
                  <Ic name="star" size={24} fill />
                </button>
              ))}
            </div>
          </>
        );
      case 'directions':
        return (
          <>
            {head(c)}
            {act('Get directions')}
          </>
        );
      case 'rewards':
      case 'offers':
      case 'book':
        return (
          <>
            {head(c)}
            {act(acts[c] ?? ACT[c] ?? 'Open')}
          </>
        );
      case 'instagram':
        return (
          <>
            {head(c)}
            {act('Follow us', 'arrow_outward')}
          </>
        );
      case 'google':
        return (
          <>
            {head(c)}
            {act('Review us', 'arrow_outward')}
          </>
        );
    }
  };

  /** A round button under the cards: an icon and its name, which opens a page, a link or the share sheet. */
  const way = (w: Way) => {
    const inner = (icon: ReactNode, label: string) => (
      <>
        <span className="rm-x-ic" aria-hidden="true">
          {icon}
        </span>
        <span className="rm-x-label">{label}</span>
      </>
    );
    switch (w) {
      case 'instagram':
        return (
          <a className="rm-x-btn" data-brand="" href={reach?.instagram ?? undefined} target="_blank" rel="noopener noreferrer" onClick={(e) => wave(e.currentTarget)}>
            {inner(InstagramIcon, 'Instagram')}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        );
      case 'directions':
        return (
          <button type="button" className="rm-x-btn" data-place="directions" onClick={(e) => open('directions', e.currentTarget)}>
            {inner(<MS name="location_on" size={22} />, 'Map')}
          </button>
        );
      case 'phone':
        return (
          <a className="rm-x-btn" href={`tel:${reach?.phone}`} onClick={(e) => wave(e.currentTarget)}>
            {inner(<MS name="call" size={22} />, 'Call')}
          </a>
        );
      case 'share':
        return (
          <button type="button" className="rm-x-btn" onClick={(e) => void sharePage(e.currentTarget)}>
            {inner(<MS name="share" size={22} />, 'Share')}
          </button>
        );
      case 'book':
        return (
          <button type="button" className="rm-x-btn" data-place="book" onClick={(e) => open('book', e.currentTarget)}>
            {inner(<MS name="event_seat" size={22} />, 'Book')}
          </button>
        );
    }
  };
  const ways = WAYS.filter((w) => (w === 'directions' || w === 'book' ? reach?.[w] === true : !!reach?.[w]));

  // Two cards to a row after the menu: one left alone on the last row takes the whole row (data-wide).
  const rest = cards.filter((c) => c !== 'menu');
  const wide = rest.length % 2 ? rest[rest.length - 1] : null;

  /* ── The studio look ── */
  const studio = look === 'studio';
  /** A card in the studio look: its place on the page, its hint, and the bunny looking over at the mouse. */
  const cardProps = (c: Card) => ({
    'data-place': c,
    'data-hint': hint === c ? '' : undefined,
    style: v({ '--i': cards.indexOf(c) }),
    onPointerEnter: (e: ReactPointerEvent<HTMLElement>) => {
      if (e.pointerType === 'mouse') host.current?.look(e.currentTarget, 1400);
    },
  });
  /** A card's name, which opens its page (or its link, in a new tab) wherever the card is tapped. */
  const opener = (c: Card) => {
    const label = S_LABEL[c] ?? LABEL[c];
    return isOut(c) ? (
      <a className="rm-b-open" href={links[c] ?? undefined} target="_blank" rel="noopener noreferrer" onClick={(e) => leave(c, e.currentTarget)}>
        {label}
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
    ) : (
      <button type="button" className="rm-b-open" onClick={(e) => open(c, e.currentTarget)}>
        {label}
      </button>
    );
  };
  const studioIcon = (c: Card, size = 24) => {
    const prop = S_ICON[c];
    return prop && !isOut(c) ? (
      <Prop3D name={prop} fallback={<MS name={S_FLAT[c] ?? ICON[c]} size={size} />} spin={hint === c} />
    ) : (
      glyph(c, size)
    );
  };
  // Wi-Fi the page knows nothing of: asked at the counter, not "Free for guests", which nobody has said.
  const sub = (c: Card) =>
    (isOut(c) ? S_SUB[c] : (acts[c] ?? (c === 'wifi' && !wifi ? 'Ask at the counter' : (S_SUB[c] ?? ACT[c])))) ?? '';
  const stars = (
    <div className="rm-b-stars" role="group" aria-label="Rate your visit">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          className="rm-b-star"
          data-on={n <= rated ? '' : undefined}
          style={v({ '--n': n })}
          aria-label={`Rate ${n} star${n > 1 ? 's' : ''}`}
          onClick={(e) => rate(n, e.currentTarget)}
        >
          <Ic name="star" size={22} fill />
        </button>
      ))}
    </div>
  );
  /** The studio showcase card: automatic carousel of food, drinks, offers & vibe + Explore menu button. */
  const hero = (
    <StudioShowcase
      menu={menu}
      showcase={showcase}
      onOpen={(place, el, from) => open(place, el, from)}
    />
  );
  /** A big tile: its icon and a round arrow over its name and its grey line. */
  const tile = (c: Card) => (
    <div key={c} className={`rm-b-card rm-s-tile rm-b-card-${c}`} {...cardProps(c)}>
      <span className="rm-s-ic" aria-hidden="true">
        {studioIcon(c, 30)}
      </span>
      <span className="rm-s-go" aria-hidden="true">
        <Ic name={isOut(c) ? 'arrow_outward' : 'arrow_forward'} size={18} />
      </span>
      <h3 className="rm-s-name">{opener(c)}</h3>
      <p className="rm-s-sub">{sub(c)}</p>
    </div>
  );
  /** A row: its icon, its name and grey line (Feedback: its stars), and its action (the copy, else a square arrow). */
  const row = (c: Card) => (
    <li key={c} className={`rm-b-card rm-s-row rm-b-card-${c}`} {...cardProps(c)}>
      <span className="rm-s-ic" data-brand={isOut(c) ? '' : undefined} aria-hidden="true">
        {studioIcon(c)}
      </span>
      <div className="rm-s-txt">
        <h3 className="rm-s-name">{opener(c)}</h3>
        {c === 'feedback' ? stars : <p className="rm-s-sub">{sub(c)}</p>}
      </div>
      {c === 'feedback' ? null : c === 'wifi' && wifi?.password ? (
        <button
          type="button"
          className="rm-b-act rm-b-copy rm-s-copy"
          data-done={copied ? '' : undefined}
          onClick={() => void copyPassword()}
        >
          <Ic name={copied ? 'check' : 'content_copy'} size={17} />
          {copied ? 'Copied' : 'Copy'}
        </button>
      ) : (
        <span className="rm-s-sq" aria-hidden="true">
          <Ic name={isOut(c) ? 'arrow_outward' : 'arrow_forward'} size={20} />
        </span>
      )}
    </li>
  );
  const sections = SECTIONS.map((s, i) => ({ ...s, cards: rest.filter((c) => sectionOf(c) === i) })).filter((s) => s.cards.length);

  /** The bunny, peeking over the menu, and what it says beside it. */
  const hostAndSay = (
    <div className="rm-hs">
      <button type="button" className="rm-hs-host" onClick={tickle} aria-label={SAY_HI[mascot]}>
        <GrabbitMascot ref={host} pose="hello" still={still} uid="rmm-host" onGrab={grabbed} shades={flair === 'pop'} />
      </button>
      <div className="rm-hs-say" aria-live="polite">
        <Swap k={line ?? ''} kind="pop">
          {line && (
            <p className="rm-hs-bubble">
              {studio && !cover && (
                <svg className="rm-hs-voice" width="16" height="24" viewBox="0 0 16 24" fill="none" aria-hidden="true">
                  <path d="M2.5 8L8.5 3.5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                  <path d="M4 12.8L11.5 11.4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                  <path d="M3 17.5L8.5 21" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
                </svg>
              )}
              {!aside && (
                <span className="rm-hs-hi">
                  <span lang={talk.hiLang}>{talk.hi}</span>
                  {when && <span className="rm-hs-when">{newYear ? 'Happy New Year' : GREETING[when]}</span>}
                </span>
              )}
              <Said text={line} />
              {studio && !cover && !aside && (
                <svg className="rm-hs-arrow" width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                  <path d="M4 3.5C12.5 5 16 10.5 16 19.5" stroke="currentColor" strokeWidth="1.95" strokeLinecap="round" />
                  <path d="M11.5 15.5L16 20L20.5 15" stroke="currentColor" strokeWidth="1.95" strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              )}
            </p>
          )}
        </Swap>
      </div>
    </div>
  );

  return (
    <div
      ref={root}
      className={`gb-wide rm-root rm-c${phase === 'greet' ? ' rm-intro' : ''}`}
      data-phase={phase}
      data-look={look === 'studio' ? 'studio' : undefined}
      data-cover={cover ? '' : undefined}
      data-palette={palette ? '' : undefined}
      data-flair={flair}
      data-soft={soft ? '' : undefined}
      style={paletteVars(palette)}
    >
      <div className="rm-c-bg" aria-hidden="true" />
      {/* Part of the page rather than the fixed backdrop, so it scrolls away with the cards (in the studio look
          it stays put and the cards slide up over it). The ref catches a photo that failed before hydration,
          which onError would miss. */}
      {cover && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={(img) => {
            if (img?.complete && !img.naturalWidth) setCoverFailed(true);
          }}
          {...coverSources(cover)}
          alt=""
          className="rm-c-cover"
          decoding="async"
          onError={() => setCoverFailed(true)}
        />
      )}

      {/* When a studio cafe omits the top cover photo, show a clean normal text header instead. */}
      {!(studio && !cover) && <h1 className="sr-only">{cafeName}</h1>}

      {phase === 'greet' ? (
        // The welcome: pure 3D bunny alone, jumping for joy (no flat-to-3D snap transition).
        <main className="rm-g" aria-label={`Welcome to ${cafeName}`}>
          <div className="rm-c-mascot" aria-hidden="true">
            <GrabbitMascot ref={host} pose="hello" only3d />
          </div>
          {newYear && <p className="ny-wish">Happy New Year!</p>}
        </main>
      ) : (
        <main className={`rm-b${studio ? ' rm-s' : ''}${enter ? ' rm-b-enter' : ''}`}>
          {studio && !cover && (
            <header className="rm-s-plain-head" data-logo={nameLogo ? '' : undefined}>
              <h1 className="rm-s-plain-name">
                {nameLogo ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img className="rm-s-plain-logo" src={nameLogo} alt={cafeName} fetchPriority="high" />
                ) : (
                  cafeName
                )}
              </h1>
              {talk.blurb && <p className="rm-s-plain-sub">{talk.blurb}</p>}
            </header>
          )}

          {/* The bunny peeks over the Menu card, saying what it has to say beside it. */}
          {hostAndSay}

          {studio ? (
            // The menu the hero; the rest in sections beside it (desktop) or under it.
            <nav className="rm-s-grid" data-rows={dishRows ? '' : undefined} aria-label="Explore the cafe">
              {cards.includes('menu') && hero}
              {/* Under the menu card on a phone; on a wide screen, across the page under it and the sections. */}
              {dishRows && <StudioDishRows explore={dishRows.explore} picks={dishRows.picks} onOpen={(p, el, from) => open(p, el, from)} flair={flair} tiles={dishRows.tiles} />}
              {sections.length > 0 && (
                <div className="rm-s-side">
                  {sections.map((s) => (
                    <section key={s.title} className="rm-s-sec" aria-label={s.title}>
                      <h2 className="rm-s-title">{s.title}</h2>
                      {s.tiles ? (
                        <div className="rm-s-tiles">{s.cards.map(tile)}</div>
                      ) : (
                        <ul className={`rm-s-rows${s.cards.length === 2 && s.cards.every(isOut) ? ' rm-s-rows-pair' : ''}`}>
                          {s.cards.map(row)}
                        </ul>
                      )}
                    </section>
                  ))}
                </div>
              )}
            </nav>
          ) : (
            // --rows: how many rows the cards after the menu take, for the menu beside them (desktop).
            <nav className="rm-b-grid" aria-label="Explore the cafe" style={v({ '--rows': Math.ceil(rest.length / 2) || 1 })}>
              {cards.map((c, i) => (
                <div
                  key={c}
                  data-place={c}
                  data-hint={hint === c ? '' : undefined}
                  data-wide={c === wide ? '' : undefined}
                  className={`rm-b-card rm-b-card-${c}`}
                  style={v({ '--i': i })}
                  onPointerEnter={(e) => {
                    if (e.pointerType === 'mouse') host.current?.look(e.currentTarget, 1400);
                  }}
                >
                  {body(c)}
                </div>
              ))}
            </nav>
          )}

          {ways.length > 0 && (
            <ul className="rm-x" aria-label={`Reach ${cafeName}`}>
              {ways.map((w) => (
                <li key={w}>{way(w)}</li>
              ))}
            </ul>
          )}

          {!footerInfo && (
            <p className="rm-c-powered">
              Powered by
              {/* eslint-disable-next-line @next/next/no-img-element -- an SVG wordmark: nothing for next/image to optimise */}
              <img src="/new-logo.svg" alt="Grabbit" width={1131} height={325} decoding="async" />
            </p>
          )}
        </main>
      )}

      {phase !== 'greet' && footerInfo && (
        <footer className="rm-s-footer" aria-label={`About ${cafeName}`}>
          <div className="rm-s-footer-in">
            <div className="rm-s-footer-media">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={footerInfo.photo} alt={cafeName} loading="lazy" decoding="async" />
            </div>
            <div className="rm-s-footer-content">
              <div className="rm-s-footer-body">
                <h2 className="rm-s-footer-title">{footerInfo.area}</h2>
                {footerInfo.address && <address className="rm-s-footer-addr">{footerInfo.address}</address>}
                {(footerInfo.hours || footerInfo.phone) && (
                  <dl className="rm-s-footer-dl">
                    <div>
                      <dt>Hours today</dt>
                      <dd>{footerInfo.hours ?? 'See menu'}</dd>
                    </div>
                    {footerInfo.phone && (
                      <div>
                        <dt>Phone</dt>
                        <dd>
                          <a href={`tel:${footerInfo.phone.replace(/[^\d+]/g, '')}`}>{footerInfo.phone}</a>
                        </dd>
                      </div>
                    )}
                  </dl>
                )}
                {!!footerInfo.amenities?.length && (
                  <ul className="rm-s-footer-chips">
                    {footerInfo.amenities.map((a) => (
                      <li key={a}>{a}</li>
                    ))}
                  </ul>
                )}
                {footerInfo.fssai && <p className="rm-s-footer-meta">FSSAI {footerInfo.fssai}</p>}
              </div>
              <p className="rm-s-footer-credit">
                {footerInfo.attribution ?? `Powered by Grabbit. Photography by ${cafeName}.`}
              </p>
            </div>
          </div>
        </footer>
      )}
    </div>
  );
}
