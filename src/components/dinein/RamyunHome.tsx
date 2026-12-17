'use client';
/**
 * Ramyun House's landing: the Grabbit bunny greets the guest, then hands over to a bento of what there is to
 * do here, each card no more than its name and its action. The menu comes first and biggest, with a way
 * straight into each of its sections; then the rest two by two, in the order they're given: the Wi-Fi (a
 * tap copies the password), the games, feedback (the stars, right on the card), and the links out to the
 * cafe's Instagram and its Google reviews. Leave a card out and the rest close up: one left alone on the
 * last row takes the whole row.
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
import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { MS } from '@/components/gb/kit';
import { GoogleG, InstagramIcon, Logo, WifiConnectSheet } from './DineInParts';
import GrabbitMascot, { landBunny, type MascotHandle } from './GrabbitMascot';
import {
  DishPhoto,
  canTransition,
  copyText,
  preloadPhoto,
  reducedMotion,
  runTransition,
  type Dish,
} from './ramyunKit';
import { Said, Swap, talkMs } from './ramyunTalk';

/** A place with its own page here, which its card grows into. */
export type Place = 'menu' | 'wifi' | 'feedback' | 'games' | 'directions';
/** A card that links out instead, opening in a new tab. */
export type Out = 'instagram' | 'google';
/** A card on the landing. */
export type Card = Place | Out;
/** A section of the menu, for the Menu card's way straight into it: a short name, and a photo from it. */
export type MenuSection = { group: string; label: string; dish: Dish };
/** Where a place's page starts: the menu at a section, the feedback with a rating already picked. */
export type PlaceStart = { group?: string; rating?: number };

const LABEL: Record<Card, string> = {
  menu: 'Menu',
  wifi: 'Wi-Fi',
  games: 'Games',
  feedback: 'Honest Review',
  directions: 'Directions',
  instagram: 'Instagram',
  google: 'Google reviews',
};
const ICON: Record<Place, string> = {
  menu: 'restaurant_menu',
  wifi: 'wifi',
  games: 'sports_esports',
  feedback: 'chat_bubble',
  directions: 'location_on',
};
/** The links out wear their own marks, in their own colours. */
const BRAND: Record<Out, ReactNode> = { instagram: InstagramIcon, google: GoogleG };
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

/** The greeting, in ms from the moment the bunny starts popping up: then it hands over to the bento. */
const GREET_MS = 600;
/** Over the bento the bunny waves for a moment, then rests its paw for a good while before waving again. */
const WAVE_MS = 2600;
const REST_MS = [12000, 18000];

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
const HINTS: { place: Place; line: (c: { when: Daypart; password: boolean; talk: HomeTalk }) => string }[] = [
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
    line: ({ password }) => (password ? 'Need Wi-Fi? Copy the password here!' : 'Need Wi-Fi? It’s free for guests!'),
  },
];
const HINT_IDLE = [6500, 15000];
const HINT_MS = 3800;
const hinted = new Set<Card>();
const visited = new Set<Card>();

const v = (vars: Record<string, string | number>) => vars as CSSProperties;
const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** An icon kept out of its button's or line's accessible name: its ligature text would be read out. */
const Ic = (props: { name: string; size?: number; fill?: boolean }) => (
  <span className="rm-ic" aria-hidden="true">
    <MS {...props} />
  </span>
);

/** When the entrance began: its own animation's start, else the first paint (it starts with the page), else now. */
function entranceStart(root: HTMLElement | null) {
  const enter = root
    ?.querySelector('.rm-c-mascot')
    ?.getAnimations()
    .find((a) => (a as CSSAnimation).animationName === 'rm-c-enter');
  if (typeof enter?.startTime === 'number') return enter.startTime;
  return performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? performance.now();
}

/** Tells the styles the cover's shape, so the cards start where it ends. The ref covers a photo that loaded before hydration. */
function fitCover(img: HTMLImageElement | null) {
  if (!img?.naturalWidth) return;
  img.closest<HTMLElement>('.rm-root')?.style.setProperty('--cover-ratio', String(img.naturalHeight / img.naturalWidth));
}

export default function RamyunHome({
  cafeName,
  logoUrl,
  coverUrl,
  bio,
  status,
  cards: given,
  links,
  menu,
  wifi,
  intro,
  onOpen,
  talk = RAMYUN_TALK,
}: {
  /** The bunny's lines that belong to the cafe. */
  talk?: HomeTalk;
  cafeName: string;
  logoUrl?: string | null;
  /** The cafe's cover photo, washed in behind the top of the page. */
  coverUrl?: string | null;
  bio?: string | null;
  status?: { open: boolean; text: string } | null;
  /** The cards, in the grid's order: the menu first. A link out without its link is left out. */
  cards: Card[];
  /** Where the links out go. */
  links: Partial<Record<Out, string | null>>;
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
  const [phase, setPhase] = useState<'greet' | 'bento'>(intro ? 'greet' : 'bento');
  // Over the bento the bunny asks what the guest would like to do, once it has landed there.
  const [asked, setAsked] = useState(!intro);
  // Something said in place of that for a moment: a giggle when tapped, a hint, "Copied!".
  const [aside, setAside] = useState<string | null>(null);
  const [wifiSheet, setWifiSheet] = useState<{ copied: boolean } | null>(null);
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
  const timers = useRef<{ aside?: number; move?: number; open?: number }>({});
  const giggle = useRef(0);

  const settle = useRef(() => {});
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

  // The greeting runs on the clock of the bunny's entrance, which starts with the first paint, not with
  // hydration: a slow phone shouldn't keep the guest waiting for longer.
  useEffect(() => {
    const t = timers.current;
    if (!intro) return;
    if (reducedMotion()) {
      setPhase('bento');
      setAsked(true);
      return;
    }
    const t0 = entranceStart(root.current);
    const after = (ms: number) => Math.max(0, t0 + ms - performance.now());
    t.move = window.setTimeout(() => settle.current(), Math.max(300, after(GREET_MS)));
    return () => {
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
      say(h.line({ when: daypart(), password, talk }), HINT_MS);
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

  const line = aside ?? (phase === 'greet' ? talk.hi : asked ? ASK : null);
  const bubbleKey = line ?? '';
  // The bunny's mouth moves for as long as the line takes to type out.
  useEffect(() => {
    if (line) host.current?.talk(talkMs(line));
    // eslint-disable-next-line react-hooks/exhaustive-deps -- on each new line
  }, [bubbleKey]);

  const tickle = () => {
    const t = timers.current;
    host.current?.hop('small');
    host.current?.hearts();
    setHint(null);
    const lines = giggles(talk);
    say(lines[giggle.current++ % lines.length], 2600);
    // Still saying hello: time to read the giggle before moving on.
    if (t.move !== undefined) {
      window.clearTimeout(t.move);
      t.move = window.setTimeout(() => settle.current(), 2000);
    }
  };

  /**
   * Opens a card's page from `el`, anything on the card: the bunny looks over and jumps, and just after it
   * leaves the ground the card starts growing into the page.
   */
  const open = (p: Place, el: HTMLElement, from?: PlaceStart, wait = 140) => {
    const t = timers.current;
    const card = el.closest<HTMLElement>('.rm-b-card');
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

  // The Wi-Fi card's one tap: the password goes to the clipboard and the sheet names the network to join.
  // A web page can't join a network itself.
  const openWifi = async () => {
    const copiedIt = !!wifi?.password && (await copyText(wifi.password));
    setWifiSheet({ copied: copiedIt });
    visited.add('wifi');
    setHint(null);
  };

  /** A link out, opening in a new tab: the bunny sees the guest off (with hearts, for a review). */
  const leave = (c: Out, el: HTMLElement) => {
    visited.add(c);
    setHint(null);
    host.current?.look(el.closest('.rm-b-card'), 700);
    host.current?.hop('small');
    if (c === 'google') host.current?.hearts();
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
      {/* Games drops the tile and fills the box, to sit as large as Instagram's mark. */}
      <span className="rm-b-chip" data-brand={isOut(c) || c === 'games' ? '' : undefined} aria-hidden="true">
        {glyph(c, c === 'games' ? 32 : 18)}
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
          <button type="button" className="rm-b-open" onClick={(e) => (c === 'wifi' && wifi ? void openWifi() : open(c, e.currentTarget))}>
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
                        {/* The whole card opens the Wi-Fi sheet (its name, .rm-b-open). */}
            {act(wifi ? 'Connect' : 'Ask at the counter')}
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

  // Two cards to a row after the menu: one left alone on the last row takes the whole row (data-wide).
  const rest = cards.filter((c) => c !== 'menu');
  const wide = rest.length % 2 ? rest[rest.length - 1] : null;

  return (
    <div
      ref={root}
      className={`rm-root rm-c${phase === 'greet' ? ' rm-intro' : ''}`}
      data-phase={phase}
    >
      <div className="rm-c-bg" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {coverUrl && <img ref={fitCover} onLoad={(e) => fitCover(e.currentTarget)} src={coverUrl} alt="" className="rm-c-cover" decoding="async" />}
      </div>

      <header className="rm-c-head">
        <Logo cafeName={cafeName} logoUrl={logoUrl} size={38} ring="#fff" />
        <div className="rm-c-brand">
          <h1>{cafeName}</h1>
          {/* Its row is kept while the status is worked out (client-side), so the name doesn't jump. */}
          <span className="rm-c-status">
            {status && (
              <>
                <i data-open={status.open ? '' : undefined} />
                {status.text}
              </>
            )}
          </span>
        </div>
      </header>

      {phase === 'greet' ? (
        <main className="rm-g">
          <div className="rm-c-stage">
            <div className="rm-c-scene">
              <span className="rm-c-floor" aria-hidden="true" />
              <div className="rm-c-move">
                <div className="rm-c-say">
                  <Swap k={bubbleKey} kind="pop">
                    <p className="rm-c-bubble">
                      <Said text={line ?? talk.hi} />
                    </p>
                  </Swap>
                </div>
                <button type="button" className="rm-c-mascot" onClick={tickle} aria-label="Say hi to the Grabbit bunny">
                  <GrabbitMascot ref={host} pose="hello" />
                </button>
              </div>
            </div>
          </div>
          <div className="rm-g-copy">
            <h2 className="rm-g-title">Welcome to {cafeName}</h2>
            <p>{bio || talk.blurb}</p>
          </div>
        </main>
      ) : (
        <main className={`rm-b${enter ? ' rm-b-enter' : ''}`}>
          {/* The bunny peeks over the Menu card, saying what it has to say beside it. */}
          <div className="rm-hs">
            <button type="button" className="rm-hs-host" onClick={tickle} aria-label="Say hi to the Grabbit bunny">
              <GrabbitMascot ref={host} pose="hello" still={still} />
            </button>
            <div className="rm-hs-say" aria-live="polite">
              <Swap k={line ?? ''} kind="pop">
                {line && (
                  <p className="rm-hs-bubble">
                    {!aside && (
                      <span className="rm-hs-hi">
                        <span lang={talk.hiLang}>{talk.hi}</span>
                        {when && <span className="rm-hs-when">{GREETING[when]}</span>}
                      </span>
                    )}
                    <Said text={line} />
                  </p>
                )}
              </Swap>
            </div>
          </div>

          {/* --rows: how many rows the cards after the menu take, for the menu beside them (desktop). */}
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

          <p className="rm-c-powered">
            Powered by
            {/* eslint-disable-next-line @next/next/no-img-element -- an SVG wordmark: nothing for next/image to optimise */}
            <img src="/new-logo.svg" alt="Grabbit" width={1131} height={325} decoding="async" />
          </p>
        </main>
      )}
      {wifiSheet && wifi && <WifiConnectSheet wifi={wifi} justCopied={wifiSheet.copied} onClose={() => setWifiSheet(null)} />}
    </div>
  );
}
