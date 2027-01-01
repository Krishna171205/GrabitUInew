'use client';
/**
 * The Grabbit mascot, host of a cafe's landing: a round, soft-bodied Grabbit-blue creature with two small
 * round ears, big eyes and stubby arms and feet, shaded like a 3D render (a soft key light from the top
 * front, the edges turning away into shade, light bounced up off the floor). One pose per place (waving
 * hello, holding a ramen bowl, gaming, showing the Wi-Fi on a phone, cheering under rating stars, holding up
 * a map pin, a coin for rewards, a price tag for offers or a calendar for booking a table).
 *
 * Every pose's props are drawn all the time and shown by `data-pose`, so a change of pose is a set of CSS
 * transitions (arms swing on springs, props pop in, the eyes look over) rather than a redraw.
 * Life comes from small loops: breathing, ear twitches, glances, uneven blinks, eyes that follow the
 * pointer, a mouth that moves while it talks. `hop()` jumps with squash and stretch and the ears trail the
 * jump; `joy()` jumps for joy, turning right round in the air (the 3D one only); `shades()` pulls a pair of
 * sunglasses from behind its back and puts them on, then throws a peace sign; an ancestor
 * with `data-land` (landBunny) makes it squash down as if it had just landed.
 * A landing shows several at once, so each one's gradients and clips carry ids of its own.
 * MascotRoute is the prop too big to hold: a dotted way to the cafe, drawn beside it.
 * Styles live in MASCOT_CSS, rendered by the landing next to its own.
 *
 * A cafe can have a mascot of its own in the bunny's place (MascotKindContext): the default export draws whichever it is,
 * with the same props and handle.
 *
 * What the page shows is the mascot in real 3D (mascot3d.ts, three.js), loaded after first paint. This flat
 * drawing of it is the stand-in until then, and the fallback where WebGL isn't available.
 */
import {
  forwardRef,
  useContext,
  useEffect,
  useId,
  useImperativeHandle,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import type { IconView, MascotView, PropIcon } from './mascot3d';
import { MascotKindContext } from './mascotKind';
import YakMascot, { YAK_CSS } from './YakMascot';

export type MascotPose = 'hello' | 'menu' | 'games' | 'wifi' | 'feedback' | 'directions' | 'rewards' | 'offers' | 'book';

export interface MascotHandle {
  /** A jump: big on a change of pose, small when tapped. */
  hop: (size?: 'big' | 'small') => void;
  /**
   * Jumps for joy, turning right round in the air, quick (joyFrame in mascot3d). In 3D only: three.js may still be on its
   * way, so it waits up to `wait` ms for it. Settles once it's down (true; at once with motion reduced), or as
   * the wait runs out with no 3D one to jump (false).
   */
  joy: (wait?: number) => Promise<boolean>;
  /** Moves the mouth as if speaking, for about `ms`. */
  talk: (ms: number) => void;
  /** A few hearts float up off its head. */
  hearts: () => void;
  /** Looks over at `target` for `ms`, then back. */
  look: (target: Element | null | undefined, ms?: number) => void;
  /**
   * Reaches behind its back for a pair of sunglasses and puts them on, a glint off the lenses, then throws a
   * peace sign by its face; wearing them already, the peace sign alone. It keeps them on, and every mascot on
   * the page with `shades` wears them from then on.
   */
  shades: () => void;
}

/** Head and body in one: a flat-topped crown with rounded corners, the sides sloping out to a full, low belly. */
const BODY =
  'M120 60 C146 60 163 62 170 72 C179 86 183 104 187 124 C192 148 198 172 195 196 C191 222 162 233 120 233 C78 233 49 222 45 196 C42 172 48 148 53 124 C57 104 61 86 70 72 C77 62 94 60 120 60Z';
const BOWL = 'M75 191 H165 C163 216 146 230 120 230 C94 230 77 216 75 191Z';
const SPARKLE = 'M0 -8 C1 -2 2 -1 8 0 C2 1 1 2 0 8 C-1 2 -2 1 -8 0 C-2 -1 -1 -2 0 -8Z';
const STAR =
  'M0 -1 L.294 -.405 L.951 -.309 L.476 .155 L.588 .809 L0 .5 L-.588 .809 L-.476 .155 L-.951 -.309 L-.294 -.405Z';
const HEART = 'M0 3.2 C-3.4 .4 -6.4 -1.2 -6.4 -4.2 C-6.4 -6.6 -3.6 -7.8 0 -4.6 C3.6 -7.8 6.4 -6.6 6.4 -4.2 C6.4 -1.2 3.4 .4 0 3.2Z';
const ROUTE = 'M10 14 C52 14 60 50 110 47 S176 28 190 20';
/** The sunglasses' two lenses: flat along the top with the outer corners swept up, round underneath, cut in
    by the nose; big enough to cover the eyes. */
const LENSES =
  'M127 92 L168 88.5 Q176.5 88 175.8 96 C175 116 167 131 150 131 C136 131 128.5 121 127 108 Z M113 92 L72 88.5 Q63.5 88 64.2 96 C65 116 73 131 90 131 C104 131 111.5 121 113 108 Z';
/** The Wi-Fi signal between the ears: three arcs over a dot at (120, 58). */
const SIGNAL = [
  'M114.34 52.34 A8 8 0 0 1 125.66 52.34',
  'M109.39 47.39 A15 15 0 0 1 130.61 47.39',
  'M104.44 42.44 A22 22 0 0 1 135.56 42.44',
];

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const vars = (o: Record<string, string | number>) => o as CSSProperties;
/** An id prefix of this instance's own, safe in an SVG url(#…) reference. */
const useUid = (prefix: string) => `${prefix}${useId().replace(/[^a-zA-Z0-9]/g, '')}`;

/** Whether a mascot on this page has put its sunglasses on (shades()): those with `shades` wear them from then on. */
let shadesWorn = false;
export const wornShades = () => shadesWorn;
/** How long the sunglasses take going on (and the peace sign after), and the peace sign alone, in ms: SH and
    SH_POSE in mascot3d, and the flat drawing's animations (MASCOT_CSS). */
const SHADES_PUT_MS = 2440;
const SHADES_POSE_MS = 1260;

/** Makes the mascot inside `host` squash down as if it had just landed (after flying in from a card). */
export function landBunny(host: Element | null | undefined) {
  if (!host || reduced()) return;
  engine?.landWithin(host);
  host.removeAttribute('data-land');
  // Read layout in between, so the animation starts over rather than carrying on.
  void (host as HTMLElement).offsetWidth;
  host.setAttribute('data-land', '');
  window.setTimeout(() => host.removeAttribute('data-land'), 760);
}

/** Turns the eyes of the mascot drawn in `el` towards a point on the screen; nearer points, less far. */
function aim(el: SVGSVGElement, x: number, y: number) {
  const r = el.getBoundingClientRect();
  if (!r.width) return;
  const dx = x - (r.left + r.width / 2);
  const dy = y - (r.top + r.height * 0.43);
  const d = Math.hypot(dx, dy) || 1;
  const k = Math.min(1, d / (r.width * 0.9));
  el.style.setProperty('--px', `${((dx / d) * 2.6 * k).toFixed(2)}px`);
  el.style.setProperty('--py', `${((dy / d) * 2.2 * k).toFixed(2)}px`);
}
function unaim(el: SVGSVGElement) {
  el.style.setProperty('--px', '0px');
  el.style.setProperty('--py', '0px');
}

export interface MascotProps {
  pose: MascotPose;
  /** Waving hello, at rest between waves: the paw comes down and the wave stops. */
  still?: boolean;
  className?: string;
  /** A fixed id prefix for the flat drawing (see FlatMascot). */
  uid?: string;
  /** In 3D or not at all: no flat drawing stands in until three.js is in (the welcome's bunny). */
  only3d?: boolean;
  /** The 3D one was picked up ('start'), put down ('end') or flicked into a spin ('spin'). */
  onGrab?: (what: 'start' | 'end' | 'spin') => void;
  /** Can wear sunglasses (shades()), and does from the start once a mascot on the page has put them on. */
  shades?: boolean;
}

/** What the flat drawing can be asked: the page's handle, but for the jump for joy, which is 3D's alone. */
type FlatHandle = Omit<MascotHandle, 'joy'>;

type Engine = typeof import('./mascot3d');
let engine: Engine | null = null;
/** The longest a jump for joy is waited for (it takes about 0.9s), should its frames stop. */
const JOY_CAP_MS = 2500;
let loading: Promise<Engine | null> | null = null;
/** three.js and the 3D mascot, loaded once; null where WebGL isn't. Started (supported() makes the renderer
    and lights its studio, which holds the page for a moment) only once no view transition is playing: on a
    slow line it can come in after the welcome has gone on without it, as it hands over to the bento. */
function load3d() {
  loading ??= import('./mascot3d')
    .then(async (m) => {
      await m.pageStill();
      return m.supported() ? (engine = m) : null;
    })
    .catch(() => null);
  return loading;
}
// On its way as soon as this module is, rather than once the first mascot mounts: the welcome waits for it.
if (typeof window !== 'undefined') void load3d();

/**
 * The mascot: the flat drawing first (it renders on the server and paints at once), then the 3D one over it
 * as soon as three.js is in. Once loaded, a mascot that mounts later draws its first 3D frame before the
 * browser paints, so it never shows flat. The canvas reaches past the box on every side (BLEED in
 * mascot3d) so props held out past the drawing's edge aren't cut off. The 3D one can be picked up and
 * pulled about, and flicked into a spin (`onGrab` hears of it); a tap is still the page's. `only3d` leaves
 * the flat drawing out.
 */
const Bunny = forwardRef<MascotHandle, MascotProps>(function Bunny(
  { pose, still = false, className = '', uid, only3d = false, onGrab, shades = false },
  ref,
) {
  const flat = useRef<FlatHandle>(null);
  const box = useRef<HTMLSpanElement>(null);
  const gl = useRef<HTMLCanvasElement>(null);
  const view = useRef<MascotView | null>(null);
  const latest = useRef({ pose, still });
  const grabbed = useRef(onGrab);
  grabbed.current = onGrab;
  const [live, setLive] = useState(false);
  // Wearing sunglasses from the start: a mascot put them on earlier on this page (kept as it was at mount).
  const [wearing] = useState(() => shades && shadesWorn);
  const shadesNow = useRef(wearing);
  /** The 3D one shown over the flat drawing: now, not at React's next commit, so it's there before the next paint. */
  const show = () => {
    box.current?.setAttribute('data-live', '');
    setLive(true);
  };

  useImperativeHandle(
    ref,
    () => ({
      hop: (size) => (view.current ? view.current.hop(size) : flat.current?.hop(size)),
      joy: async (wait = 0) => {
        // three.js, then the 3D one's shaders: each waited for till `wait` runs out, no longer.
        const until = performance.now() + wait;
        const by = <T,>(p: Promise<T>) =>
          Promise.race([p, new Promise<null>((r) => window.setTimeout(() => r(null), Math.max(0, until - performance.now())))]);
        // The 3D one is put on in an earlier `then` of the same load, so it's there by the time this goes on.
        if (!view.current && !engine && loading) await by(loading);
        const v = view.current;
        if (!v || (await by(v.ready.then(() => true))) !== true || view.current !== v) return false;
        show();
        // Down once it has landed, by its own frames; should those stop (a tab put away), soon after anyway.
        await Promise.race([v.joy(), new Promise((r) => window.setTimeout(r, JOY_CAP_MS))]);
        return true;
      },
      talk: (ms) => (view.current ? view.current.talk(ms) : flat.current?.talk(ms)),
      hearts: () => (view.current ? view.current.hearts() : flat.current?.hearts()),
      look: (target, ms) => (view.current ? view.current.look(target, ms) : flat.current?.look(target, ms)),
      shades: () => {
        shadesWorn = true;
        shadesNow.current = true;
        const v = view.current;
        // The 3D one, once it's showing; till then the flat drawing does it, and the 3D one comes in wearing them.
        if (v && box.current?.hasAttribute('data-live')) v.shades();
        else {
          flat.current?.shades();
          v?.shades(false);
        }
      },
    }),
    [],
  );

  useLayoutEffect(() => {
    const bornAt = performance.now();
    let gone = false;
    const attach = (m: Engine | null) => {
      const cv = gl.current, el = box.current;
      if (gone || !m || !cv || !el) return;
      const intro = !!el.closest('.rm-intro');
      const v = m.mount(cv, el, {
        ...latest.current,
        bornAt,
        intro,
        shades: shadesNow.current,
        // Its sunglasses' frame in the cafe's accent (data-palette), as its icons are.
        tint: getComputedStyle(el).getPropertyValue('--pal-accent').trim() || undefined,
        onLost: () => {
          view.current = null;
          el.removeAttribute('data-live');
          setLive(false);
        },
        onGrab: (what) => grabbed.current?.(what),
      });
      if (!v) return;
      view.current = v;
      // Over the flat drawing once its shaders are in, which for every mascot after the first is before this
      // paint. The welcome's bunny waits for joy(): it pops up on the frames straight after it's shown.
      if (!intro) void v.ready.then(() => !gone && show());
    };
    if (engine) attach(engine);
    else void load3d().then(attach);
    return () => {
      gone = true;
      view.current?.dispose();
      view.current = null;
    };
  }, []);

  useEffect(() => {
    latest.current = { pose, still };
    view.current?.setPose(pose, still);
  }, [pose, still]);

  return (
    <span ref={box} className={`rm-m3 ${className}`} data-live={live ? '' : undefined}>
      {!only3d && <FlatMascot ref={flat} pose={pose} still={still} uid={uid} shades={wearing} />}
      <canvas ref={gl} className="rm-m3-gl" aria-hidden="true" />
    </span>
  );
});

/** The cafe's mascot: the bunny, unless it has one of its own. */
const GrabbitMascot = forwardRef<MascotHandle, MascotProps>(function GrabbitMascot(props, ref) {
  return useContext(MascotKindContext) === 'yak' ? <YakMascot ref={ref} {...props} /> : <Bunny ref={ref} {...props} />;
});

export default GrabbitMascot;

/**
 * A card's icon in 3D: one of the mascot's own props (a coin, a tag, a game pad, a star, a pin) on its own,
 * lit like the mascot (mountProp in mascot3d), in a cafe's accent where its palette sets one (--pal-accent).
 * `fallback`, the card's flat icon, shows until three.js is in
 * and stays where WebGL isn't. It spins round once when the pointer comes over its card or the card is
 * pressed, and when `spin` turns true (the bunny pointing the card out).
 */
export function Prop3D({ name, fallback, spin = false, className = '' }: { name: PropIcon; fallback: ReactNode; spin?: boolean; className?: string }) {
  const box = useRef<HTMLSpanElement>(null);
  const gl = useRef<HTMLCanvasElement>(null);
  const view = useRef<IconView | null>(null);
  const [live, setLive] = useState(false);

  useLayoutEffect(() => {
    let gone = false;
    const attach = (m: Engine | null) => {
      const cv = gl.current, el = box.current;
      if (gone || !m || !cv || !el) return;
      // A cafe in its own colours (data-palette) has its icons drawn in its accent.
      const tint = getComputedStyle(el).getPropertyValue('--pal-accent').trim() || undefined;
      const v = m.mountProp(
        cv,
        el,
        name,
        () => {
          view.current = null;
          el.removeAttribute('data-live');
          setLive(false);
        },
        tint,
      );
      if (!v) return;
      view.current = v;
      // Over the flat icon once it's drawn: before this paint, once a mascot has compiled the icons' shaders.
      void v.ready.then(() => {
        if (gone || view.current !== v) return;
        el.setAttribute('data-live', '');
        setLive(true);
      });
    };
    if (engine) attach(engine);
    else void load3d().then(attach);
    const card = box.current?.closest('.rm-b-card');
    const go = () => view.current?.spin();
    card?.addEventListener('pointerenter', go);
    card?.addEventListener('pointerdown', go);
    return () => {
      gone = true;
      card?.removeEventListener('pointerenter', go);
      card?.removeEventListener('pointerdown', go);
      view.current?.dispose();
      view.current = null;
    };
  }, [name]);

  useEffect(() => {
    if (spin) view.current?.spin();
  }, [spin]);

  return (
    <span ref={box} className={`rm-p3 ${className}`} data-live={live ? '' : undefined} aria-hidden="true">
      <span className="rm-p3-flat">{fallback}</span>
      <canvas ref={gl} className="rm-p3-gl" />
    </span>
  );
}

/** The flat drawing of the mascot, in SVG. */
const FlatMascot = forwardRef<
  FlatHandle,
  {
    pose: MascotPose;
    /** Waving hello, at rest between waves: the paw comes down and the wave stops. */
    still?: boolean;
    className?: string;
    /**
     * Its own fixed id prefix, for a mascot the server renders (the landing's), when only one is on the page at
     * a time. useId can't be trusted there: the page arrives through next/dynamic, and when React 19 replays
     * that lazy load mid-hydration it drops a level of the id path, so the server's and the browser's ids differ.
     */
    uid?: string;
    /** Wearing its sunglasses from the start. */
    shades?: boolean;
  }
>(function FlatMascot({ pose, still = false, className = '', uid: fixedUid, shades = false }, ref) {
  const svg = useRef<SVGSVGElement>(null);
  const hopEl = useRef<SVGGElement>(null);
  const shadow = useRef<SVGEllipseElement>(null);
  const flopL = useRef<SVGGElement>(null);
  const flopR = useRef<SVGGElement>(null);
  const heartEls = useRef<(SVGGElement | null)[]>([]);
  const talkTimer = useRef<number | undefined>(undefined);
  const lookTimer = useRef<number | undefined>(undefined);
  const shadesTimer = useRef<number | undefined>(undefined);
  const ownUid = useUid('rmm');
  const uid = fixedUid ?? ownUid;
  const id = (name: string) => `${uid}-${name}`;
  const url = (name: string) => `url(#${uid}-${name})`;

  useEffect(() => {
    return () => {
      window.clearTimeout(talkTimer.current);
      window.clearTimeout(lookTimer.current);
      window.clearTimeout(shadesTimer.current);
    };
  }, []);

  useImperativeHandle(
    ref,
    () => ({
      hop(size = 'big') {
        if (reduced()) return;
        const big = size === 'big';
        const ms = big ? 640 : 460;
        const ease = 'cubic-bezier(.33,0,.2,1)';
        hopEl.current?.animate(
          [
            { transform: 'translateY(0) scale(1, 1)' },
            { transform: 'translateY(3px) scale(1.08, .9)', offset: 0.18 },
            { transform: `translateY(${big ? -20 : -10}px) scale(.95, 1.07)`, offset: 0.5 },
            { transform: 'translateY(2px) scale(1.06, .93)', offset: 0.8 },
            { transform: 'translateY(0) scale(1, 1)' },
          ],
          { duration: ms, easing: ease },
        );
        shadow.current?.animate(
          [
            { transform: 'scale(1)', opacity: 1 },
            { transform: 'scale(1.06)', opacity: 1, offset: 0.18 },
            { transform: `scale(${big ? 0.7 : 0.84})`, opacity: 0.55, offset: 0.5 },
            { transform: 'scale(1.05)', opacity: 1, offset: 0.8 },
            { transform: 'scale(1)', opacity: 1 },
          ],
          { duration: ms, easing: ease },
        );
        // The ears trail the jump: tucked in on the crouch, flung out on the way up, flopping back on landing.
        const ear = (el: SVGGElement | null, s: 1 | -1) =>
          el?.animate(
            [
              { transform: 'rotate(0deg)' },
              { transform: `rotate(${5 * s}deg)`, offset: 0.2 },
              { transform: `rotate(${-18 * s}deg)`, offset: 0.52 },
              { transform: `rotate(${11 * s}deg)`, offset: 0.8 },
              { transform: `rotate(${-4 * s}deg)`, offset: 0.92 },
              { transform: 'rotate(0deg)' },
            ],
            { duration: ms + 160, easing: 'ease-out' },
          );
        ear(flopL.current, 1);
        ear(flopR.current, -1);
      },
      talk(ms) {
        const el = svg.current;
        if (!el || reduced()) return;
        el.setAttribute('data-talk', '');
        window.clearTimeout(talkTimer.current);
        talkTimer.current = window.setTimeout(() => el.removeAttribute('data-talk'), ms);
      },
      hearts() {
        if (reduced()) return;
        heartEls.current.forEach((h, i) =>
          h?.animate(
            [
              { opacity: 0, transform: 'translateY(6px) scale(.4)' },
              { opacity: 1, transform: 'translateY(-6px) scale(1.1)', offset: 0.3 },
              { opacity: 0, transform: `translate(${(i - 1) * 7}px, -32px) scale(.8)` },
            ],
            { duration: 1100, delay: i * 110, easing: 'cubic-bezier(.22,1,.36,1)', fill: 'backwards' },
          ),
        );
      },
      look(target, ms = 1600) {
        const el = svg.current;
        const r = target?.getBoundingClientRect();
        if (!el || !r || reduced()) return;
        aim(el, r.left + r.width / 2, r.top + r.height / 2);
        window.clearTimeout(lookTimer.current);
        lookTimer.current = window.setTimeout(() => unaim(el), ms);
      },
      shades() {
        const el = svg.current;
        if (!el) return;
        const was = el.getAttribute('data-shades');
        if (reduced()) return el.setAttribute('data-shades', 'on');
        // A run still going: it finishes.
        if (was === 'put' || was === 'pose') return;
        // Wearing them already: the peace sign alone.
        const run = was === 'on' ? 'pose' : 'put';
        el.setAttribute('data-shades', run);
        window.clearTimeout(shadesTimer.current);
        shadesTimer.current = window.setTimeout(() => el.setAttribute('data-shades', 'on'), run === 'put' ? SHADES_PUT_MS : SHADES_POSE_MS);
      },
    }),
    [],
  );

  // Life: blinks at uneven intervals (now and then twice), and eyes that turn towards the pointer (a mouse
  // as it moves, a finger where it taps).
  useEffect(() => {
    const el = svg.current;
    if (!el || reduced()) return;
    const timers = new Set<number>();
    const later = (fn: () => void, ms: number) => {
      const t = window.setTimeout(() => {
        timers.delete(t);
        fn();
      }, ms);
      timers.add(t);
    };
    const blink = () => {
      el.setAttribute('data-blink', '');
      later(() => el.removeAttribute('data-blink'), 120);
    };
    const loop = () =>
      later(() => {
        blink();
        if (Math.random() < 0.28) later(blink, 250);
        loop();
      }, 2300 + Math.random() * 3700);
    loop();

    let raf = 0;
    let back = 0;
    const look = (x: number, y: number) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => aim(el, x, y));
    };
    const settle = () => unaim(el);
    const onMove = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') look(e.clientX, e.clientY);
    };
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse') return;
      look(e.clientX, e.clientY);
      window.clearTimeout(back);
      back = window.setTimeout(settle, 1500);
    };
    const root = document.documentElement;
    window.addEventListener('pointermove', onMove, { passive: true });
    window.addEventListener('pointerdown', onDown, { passive: true });
    root.addEventListener('pointerleave', settle);
    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      cancelAnimationFrame(raf);
      window.clearTimeout(back);
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerdown', onDown);
      root.removeEventListener('pointerleave', settle);
    };
  }, []);

  return (
    <svg
      ref={svg}
      className={`rm-m ${className}`}
      data-pose={pose}
      data-still={still ? '' : undefined}
      data-shades={shades ? 'on' : undefined}
      viewBox="0 0 240 260"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        {/* Lit like a 3D render: a soft key light from the top front, a little to the right, so the crown and
            the belly come forward. In the drawing's own units, so ears, arms and feet share the body's light. */}
        <radialGradient
          id={id('skin')}
          gradientUnits="userSpaceOnUse"
          cx="126"
          cy="104"
          r="132"
          gradientTransform="translate(126 104) scale(1 1.12) translate(-126 -104)"
        >
          <stop offset="0" stopColor="#1C6CE6" />
          <stop offset=".34" stopColor="#0B5EDB" />
          <stop offset=".66" stopColor="#0055D4" />
          <stop offset=".88" stopColor="#004CC2" />
          <stop offset="1" stopColor="#0042AC" />
        </radialGradient>
        {/* The round body turning away from the light: darker towards every edge. */}
        <radialGradient
          id={id('turn')}
          gradientUnits="userSpaceOnUse"
          cx="122"
          cy="144"
          r="96"
          gradientTransform="translate(122 144) scale(.92 1.06) translate(-122 -144)"
        >
          <stop offset=".6" stopColor="#002E80" stopOpacity="0" />
          <stop offset=".86" stopColor="#002E80" stopOpacity=".2" />
          <stop offset="1" stopColor="#002E80" stopOpacity=".46" />
        </radialGradient>
        <radialGradient id={id('ear')} cx=".6" cy=".3" r=".75">
          <stop offset="0" stopColor="#2271E8" />
          <stop offset=".55" stopColor="#0055D4" />
          <stop offset="1" stopColor="#0044B0" />
        </radialGradient>
        <radialGradient id={id('arm')} cx=".44" cy=".24" r=".82">
          <stop offset="0" stopColor="#1D6CE6" />
          <stop offset=".55" stopColor="#0055D4" />
          <stop offset="1" stopColor="#0043AE" />
        </radialGradient>
        <radialGradient id={id('foot')} cx=".5" cy=".7" r=".72">
          <stop offset="0" stopColor="#0A5DDA" />
          <stop offset=".7" stopColor="#0050C8" />
          <stop offset="1" stopColor="#0040A6" />
        </radialGradient>
        <linearGradient id={id('ao')} x1="0" y1="0" x2="0" y2="1">
          <stop offset=".6" stopColor="#002A78" stopOpacity="0" />
          <stop offset="1" stopColor="#002A78" stopOpacity=".32" />
        </linearGradient>
        <radialGradient id={id('dark')}>
          <stop offset="0" stopColor="#0E2F86" stopOpacity=".34" />
          <stop offset="1" stopColor="#0E2F86" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('light')}>
          <stop offset="0" stopColor="#FFFFFF" stopOpacity=".36" />
          <stop offset="1" stopColor="#FFFFFF" stopOpacity="0" />
        </radialGradient>
        {/* Light bounced up off the floor. */}
        <radialGradient id={id('bounce')}>
          <stop offset="0" stopColor="#B4D7FF" stopOpacity=".5" />
          <stop offset="1" stopColor="#B4D7FF" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('cheek')}>
          <stop offset="0" stopColor="#A6CCFF" stopOpacity=".42" />
          <stop offset="1" stopColor="#A6CCFF" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('eye')} cx=".5" cy=".36" r=".7">
          <stop offset="0" stopColor="#FFFFFF" />
          <stop offset=".78" stopColor="#F8FBFF" />
          <stop offset="1" stopColor="#DAE7F8" />
        </radialGradient>
        {/* Iris: deep navy, lighter towards the light. */}
        <radialGradient id={id('iris')} cx=".4" cy=".34" r=".7">
          <stop offset="0" stopColor="#2C3F6A" />
          <stop offset=".6" stopColor="#16234A" />
          <stop offset="1" stopColor="#0B1430" />
        </radialGradient>
        {/* Light from behind, along the right edge. */}
        <linearGradient id={id('rim')} x1="0" y1="0" x2="1" y2="0">
          <stop offset=".72" stopColor="#CDE5FF" stopOpacity="0" />
          <stop offset="1" stopColor="#CDE5FF" stopOpacity=".55" />
        </linearGradient>
        <radialGradient id={id('ground')}>
          <stop offset="0" stopColor="#0F2A66" stopOpacity=".26" />
          <stop offset="1" stopColor="#0F2A66" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id('pad')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#24314F" />
          <stop offset="1" stopColor="#0B1222" />
        </linearGradient>
        <clipPath id={id('clip')}>
          <path d={BODY} />
        </clipPath>
        {/* The irises move inside the eyes, never past their edges. */}
        <clipPath id={id('eyes')}>
          <ellipse cx="91" cy="111" rx="20.5" ry="19.5" />
          <ellipse cx="149" cy="111" rx="20.5" ry="19.5" />
        </clipPath>
        {/* Sunglasses' lenses: smoky, a plum tint at the bottom; the glint kept inside them. */}
        <linearGradient id={id('lens')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#05070D" />
          <stop offset=".55" stopColor="#141626" />
          <stop offset="1" stopColor="#3B2C4F" />
        </linearGradient>
        <clipPath id={id('lenses')}>
          <path d={LENSES} />
        </clipPath>
      </defs>

      <ellipse ref={shadow} className="rm-m-shadow" cx="120" cy="247" rx="58" ry="8" fill={url('ground')} />

      {/* Feedback: three rating stars that fill one by one, in the air above the head. */}
      <g className="rm-m-prop rm-m-stars">
        {[
          [56, 50, 10, 0],
          [120, 20, 15, 1],
          [184, 50, 10, 2],
        ].map(([x, y, r, i]) => (
          // The animated groups carry no transform attribute: a CSS transform would replace it.
          <g key={i} transform={`translate(${x} ${y})`}>
            <g className="rm-m-star" style={{ animationDelay: `${i * 0.25}s` }}>
              <g transform={`scale(${r})`}>
                <path d={STAR} fill="#E6F0FF" stroke="#99BBFF" strokeWidth={1.8 / r} strokeLinejoin="round" />
                <path
                  className="rm-m-star-fill"
                  style={vars({ '--i': i })}
                  d={STAR}
                  fill={i === 1 ? '#0055D4' : '#2E7BE6'}
                  stroke="#fff"
                  strokeWidth={2 / r}
                  strokeLinejoin="round"
                />
              </g>
            </g>
          </g>
        ))}
      </g>

      {/* Games: an X and an O floating by */}
      <g className="rm-m-prop rm-m-xo">
        <g className="rm-m-x">
          <path d="M38 58 L52 72 M52 58 L38 72" fill="none" stroke="#0F172A" strokeWidth="5" strokeLinecap="round" />
        </g>
        <g className="rm-m-o">
          <circle cx="198" cy="60" r="8.5" fill="none" stroke="#0055D4" strokeWidth="5" />
        </g>
      </g>

      <g ref={hopEl} className="rm-m-hop">
        {/* Ears, behind the head: small and round. The outer group twitches; the inner one trails jumps.
            The light comes from the right, so the left ear sits a little in shade and the right one shines. */}
        <g className="rm-m-ear-l">
          <g ref={flopL} className="rm-m-flop-l">
            <ellipse cx="87" cy="67" rx="14.5" ry="14" transform="rotate(-18 87 67)" fill={url('ear')} />
            <ellipse cx="87" cy="67" rx="14.5" ry="14" transform="rotate(-18 87 67)" fill="#0E2F86" opacity=".14" />
          </g>
        </g>
        <g className="rm-m-ear-r">
          <g ref={flopR} className="rm-m-flop-r">
            <ellipse cx="153" cy="67" rx="14.5" ry="14" transform="rotate(18 153 67)" fill={url('ear')} />
            <ellipse cx="157" cy="60" rx="6" ry="3.4" transform="rotate(26 157 60)" fill={url('light')} />
          </g>
        </g>

        {/* Wi-Fi: the signal comes in between the ears, a bar at a time. */}
        <g className="rm-m-prop rm-m-signal" fill="none" stroke="#0055D4" strokeWidth="4.2" strokeLinecap="round">
          <circle className="rm-m-bar" cx="120" cy="58" r="3.6" fill="#0055D4" stroke="none" style={vars({ '--i': 0 })} />
          {SIGNAL.map((d, i) => (
            <path key={d} className="rm-m-bar" d={d} style={vars({ '--i': i + 1 })} />
          ))}
        </g>

        {/* Feet: two stubby, rounded legs, their soles catching the floor's light. */}
        <rect x="76" y="212" width="33" height="37" rx="15" fill={url('foot')} />
        <rect x="131" y="212" width="33" height="37" rx="15" fill={url('foot')} />
        <ellipse cx="92.5" cy="245" rx="12" ry="3.4" fill={url('bounce')} />
        <ellipse cx="147.5" cy="245" rx="12" ry="3.4" fill={url('bounce')} />

        {/* Body: the key light on the crown and the belly, every edge turning into shade, the arms' shadows,
            darker underneath with the floor's light coming back up, and a rim of light down the right side. */}
        <path d={BODY} fill={url('skin')} />
        <g clipPath={url('clip')}>
          <rect x="40" y="56" width="160" height="182" fill={url('turn')} />
          <ellipse cx="128" cy="74" rx="56" ry="22" fill={url('light')} />
          <ellipse cx="148" cy="71" rx="17" ry="7" transform="rotate(12 148 71)" fill={url('light')} />
          <ellipse cx="124" cy="178" rx="52" ry="40" fill={url('light')} opacity=".45" />
          <ellipse cx="60" cy="174" rx="13" ry="27" fill={url('dark')} />
          <ellipse cx="180" cy="174" rx="13" ry="27" fill={url('dark')} />
          <rect x="40" y="56" width="160" height="182" fill={url('ao')} />
          <ellipse cx="120" cy="236" rx="64" ry="14" fill={url('bounce')} />
          <path d={BODY} fill="none" stroke={url('rim')} strokeWidth="4" opacity=".7" />
        </g>
        {/* The body's shadow on the tops of the feet. */}
        <ellipse cx="92.5" cy="233" rx="17" ry="5" fill={url('dark')} />
        <ellipse cx="147.5" cy="233" rx="17" ry="5" fill={url('dark')} />

        {/* Face: the eyes sit a little into it (soft hollows round them), then a faint blush. */}
        <ellipse cx="91" cy="113" rx="26" ry="25" fill={url('dark')} opacity=".4" />
        <ellipse cx="149" cy="113" rx="26" ry="25" fill={url('dark')} opacity=".4" />
        <ellipse className="rm-m-cheek" cx="68" cy="132" rx="10" ry="6" fill={url('cheek')} />
        <ellipse className="rm-m-cheek" cx="172" cy="132" rx="10" ry="6" fill={url('cheek')} />

        <g className="rm-m-brows" fill="none" stroke="#14213B" strokeWidth="3.4" strokeLinecap="round">
          <path className="rm-m-brow-l" d="M77 88 Q91 82.5 105 86.5" />
          <path className="rm-m-brow-r" d="M135 86.5 Q149 82.5 163 88" />
        </g>

        {/* Big round eyes, looking a little inward: navy irises with a bright catchlight up and to the right. */}
        <g className="rm-m-eyes">
          <g className="rm-m-blink">
            <ellipse cx="91" cy="111" rx="20.5" ry="19.5" fill={url('eye')} />
            <ellipse cx="149" cy="111" rx="20.5" ry="19.5" fill={url('eye')} />
            <g clipPath={url('eyes')}>
              <g className="rm-m-glance">
                <g className="rm-m-look">
                  <circle cx="96.5" cy="112" r="11.8" fill={url('iris')} />
                  <circle cx="143.5" cy="112" r="11.8" fill={url('iris')} />
                  <circle className="rm-m-pupil" cx="96.5" cy="112" r="5.6" fill="#060B1A" opacity=".55" />
                  <circle className="rm-m-pupil" cx="143.5" cy="112" r="5.6" fill="#060B1A" opacity=".55" />
                  <circle cx="100.8" cy="107.4" r="3.8" fill="#fff" />
                  <circle cx="147.8" cy="107.4" r="3.8" fill="#fff" />
                  <circle cx="93" cy="116.6" r="1.5" fill="#fff" opacity=".85" />
                  <circle cx="140" cy="116.6" r="1.5" fill="#fff" opacity=".85" />
                </g>
              </g>
            </g>
          </g>
        </g>
        <g className="rm-m-happy" fill="none" stroke="#14213B" strokeWidth="4.4" strokeLinecap="round">
          <path d="M77 115 Q91 99 105 115" />
          <path d="M135 115 Q149 99 163 115" />
        </g>

        {/* A small smile between the eyes; open (eating, cheering) and talking. */}
        <g className="rm-m-smile">
          <path d="M112.5 125.6 Q120 132 127.5 125.6" fill="none" stroke="#14213B" strokeWidth="2.8" strokeLinecap="round" />
        </g>
        <g className="rm-m-open">
          <path d="M110.5 124.6 Q120 127.6 129.5 124.6 Q128.6 138 120 138.4 Q111.4 138 110.5 124.6Z" fill="#14213B" />
          <ellipse cx="120" cy="134.6" rx="5.6" ry="3" fill="#7FB2FF" />
        </g>
        <g className="rm-m-talk">
          <ellipse cx="120" cy="129.6" rx="5.6" ry="4.8" fill="#14213B" />
          <ellipse cx="120" cy="132.2" rx="3.2" ry="1.8" fill="#7FB2FF" />
        </g>

        {/* Sunglasses (shades): pulled from behind its back and put on, then worn. Oversized, a frame in the
            cafe's accent, smoky lenses and a glint that sweeps across them. */}
        <g className="rm-m-shades">
          <path d={LENSES} fill={url('lens')} />
          <g clipPath={url('lenses')}>
            <ellipse cx="80" cy="98" rx="9" ry="3.6" transform="rotate(-10 80 98)" fill="#fff" opacity=".2" />
            <ellipse cx="140" cy="98" rx="9" ry="3.6" transform="rotate(-10 140 98)" fill="#fff" opacity=".2" />
            <path className="rm-m-glint" d="M44 84 h10 l-17 54 h-10z M59 84 h3.5 l-17 54 h-3.5z" fill="#fff" />
          </g>
          <g className="rm-m-shades-rim" fill="none" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round">
            <path d={LENSES} />
            <path d="M112.5 95.5 Q120 91.5 127.5 95.5" />
          </g>
        </g>

        {/* Menu: a steaming bowl of ramen, chopsticks dipping in and out */}
        <g className="rm-m-prop rm-m-bowl">
          <g className="rm-m-steam" fill="none" stroke="#99BBFF" strokeWidth="3" strokeLinecap="round">
            <path d="M101 184 Q96 176 101 169 Q106 162 101 155" />
            <path d="M139 184 Q134 176 139 169 Q144 162 139 155" />
          </g>
          <ellipse cx="120" cy="191" rx="45" ry="8" fill="#E6F0FF" />
          <path
            d="M86 190 Q96 186 104 191 Q113 196 121 190 Q129 185 137 191 Q146 196 154 190"
            fill="none"
            stroke="#99BBFF"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <g className="rm-m-chop">
            <path d="M112 181 Q108.5 186 113 190.5" fill="none" stroke="#99BBFF" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M98 172 L119 190 M106 168 L123 189" stroke="#0F172A" strokeWidth="3.2" strokeLinecap="round" />
          </g>
          <path d={BOWL} fill="#fff" />
          <path d="M78.5 204 H161.5 C160 209 158 213 155 217 H85 C82 213 80 209 78.5 204Z" fill="#0055D4" />
          <path d="M96 210.5 H144" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeDasharray=".1 8" opacity=".85" />
          <path d={BOWL} fill="none" stroke="#CCE0FF" strokeWidth="1.5" />
        </g>

        {/* Games: a controller in both hands, buttons getting mashed */}
        <g className="rm-m-prop rm-m-pad">
          <path
            d="M93 177 H147 C162 177 170 190 170 203 C170 214 162 219 155 214 L146 206 H94 L85 214 C78 219 70 214 70 203 C70 190 78 177 93 177Z"
            fill={url('pad')}
          />
          <path d="M91 186 V198 M85 192 H97" stroke="#fff" strokeWidth="3.6" strokeLinecap="round" />
          <circle className="rm-m-pad-btn" cx="148" cy="187" r="4" fill="#99BBFF" />
          <circle className="rm-m-pad-btn" cx="156" cy="195" r="4" fill="#CCE0FF" />
          <circle className="rm-m-pad-btn" cx="140" cy="195" r="4" fill="#5A98FA" />
          <rect x="113" y="185" width="14" height="4" rx="2" fill="#3B4A6B" />
        </g>

        {/* Arms: short and stubby. Each turns about its shoulder (the pose sets the angle); the inner group
            waves, cheers and mashes. */}
        <g className="rm-m-arm rm-m-arm-l">
          <g className="rm-m-limb rm-m-limb-l">
            <rect x="40" y="146" width="24" height="46" rx="12" fill={url('arm')} />
          </g>
        </g>
        <g className="rm-m-arm rm-m-arm-r">
          <g className="rm-m-limb rm-m-limb-r">
            <g className="rm-m-wave">
              <rect x="176" y="146" width="24" height="46" rx="12" fill={url('arm')} />
              {/* The peace sign (shades): two fingers out of the paw, in a V. */}
              <g className="rm-m-vsign" fill={url('arm')}>
                <rect x="178.5" y="183" width="9" height="22" rx="4.5" transform="rotate(14 183 186)" />
                <rect x="190.5" y="183" width="9" height="22" rx="4.5" transform="rotate(-14 195 186)" />
              </g>
            </g>
          </g>
        </g>

        {/* Directions: a map pin, held up */}
        <g className="rm-m-prop rm-m-pin">
          <g className="rm-m-pin-bob">
            <path
              d="M212 136 C205 125 195 117 195 104 A17 17 0 1 1 229 104 C229 117 219 125 212 136Z"
              fill="#0055D4"
              stroke="#fff"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <circle cx="212" cy="104" r="6.5" fill="#fff" />
          </g>
        </g>

        {/* Wi-Fi: a phone held up, connected */}
        <g className="rm-m-prop rm-m-phone">
          <g className="rm-m-phone-tilt">
            <rect x="199" y="90" width="28" height="44" rx="7" fill="#0F172A" />
            <rect x="202" y="95" width="22" height="34" rx="4" fill="#E6F0FF" />
            <g fill="none" stroke="#0055D4" strokeWidth="2.2" strokeLinecap="round">
              <path d="M207.6 111.6 A7.8 7.8 0 0 1 218.4 111.6" />
              <path d="M210.4 114.6 A3.9 3.9 0 0 1 215.6 114.6" />
            </g>
            <circle cx="213" cy="118" r="1.7" fill="#0055D4" />
            <rect x="209" y="92" width="8" height="1.6" rx=".8" fill="#334155" />
          </g>
        </g>

        {/* Rewards: a coin, held up, that flips over now and then */}
        <g className="rm-m-prop rm-m-coin">
          <g className="rm-m-coin-flip">
            <circle cx="212" cy="112" r="19" fill="#0055D4" stroke="#fff" strokeWidth="2.5" />
            <circle cx="212" cy="112" r="13.5" fill="none" stroke="#99BBFF" strokeWidth="1.6" />
            <path d={STAR} transform="translate(212 112.8) scale(8.2)" fill="#fff" />
          </g>
        </g>

        {/* Offers: a price tag, held up, swaying */}
        <g className="rm-m-prop rm-m-tag">
          <g className="rm-m-tag-sway">
            <path
              d="M212 89 L226 103 V128 Q226 132 222 132 H202 Q198 132 198 128 V103Z"
              fill="#0055D4"
              stroke="#fff"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <circle cx="212" cy="101.5" r="3" fill="#fff" />
            <path d="M218 111 L206 125" stroke="#fff" strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="207" cy="112.5" r="2.6" fill="#fff" />
            <circle cx="217" cy="123.5" r="2.6" fill="#fff" />
          </g>
        </g>

        {/* Book a table: a calendar, held up, one day picked */}
        <g className="rm-m-prop rm-m-cal">
          <g className="rm-m-cal-bob">
            <rect x="195" y="96" width="34" height="36" rx="7" fill="#E6F0FF" stroke="#fff" strokeWidth="2.5" />
            <path d="M195 103 Q195 96 202 96 H222 Q229 96 229 103 V107 H195Z" fill="#0055D4" />
            <path d="M203 92 V100 M221 92 V100" stroke="#0F172A" strokeWidth="3.2" strokeLinecap="round" />
            <g fill="#99BBFF">
              <circle cx="203" cy="115" r="2.2" />
              <circle cx="212" cy="115" r="2.2" />
              <circle cx="221" cy="115" r="2.2" />
              <circle cx="203" cy="124" r="2.2" />
              <circle cx="221" cy="124" r="2.2" />
            </g>
            <circle cx="212" cy="124" r="4.6" fill="#0055D4" />
          </g>
        </g>
      </g>

      {/* Hello: sparkles by the waving hand */}
      <g className="rm-m-prop rm-m-sparkles">
        {[
          [222, 100, 0.9, '#0055D4', 0],
          [232, 128, 0.55, '#5A98FA', 0.5],
          [204, 88, 0.55, '#99BBFF', 0.9],
          [26, 120, 0.6, '#99BBFF', 1.3],
        ].map(([x, y, s, fill, delay]) => (
          <g key={`${x}`} transform={`translate(${x} ${y})`}>
            <g className="rm-m-twinkle" style={{ animationDelay: `${delay}s` }}>
              <path d={SPARKLE} transform={`scale(${s})`} fill={fill as string} />
            </g>
          </g>
        ))}
      </g>

      {/* Tapped: hearts float up */}
      {[
        [100, 74, '#5A98FA'],
        [122, 58, '#0055D4'],
        [146, 72, '#99BBFF'],
      ].map(([x, y, fill], i) => (
        <g key={i} transform={`translate(${x} ${y})`}>
          <g
            ref={(el) => {
              heartEls.current[i] = el;
            }}
            className="rm-m-heart"
          >
            <path d={HEART} transform="scale(1.25)" fill={fill as string} />
          </g>
        </g>
      ))}
    </svg>
  );
});

/** The way to the cafe: a dotted route that draws itself once `drawn`, marching towards a pulsing end. */
export function MascotRoute({ className = '', drawn = false }: { className?: string; drawn?: boolean }) {
  const mask = useUid('rmr');
  return (
    <svg
      className={`rm-mr ${className}`}
      data-drawn={drawn ? '' : undefined}
      viewBox="0 0 200 60"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <mask id={mask} maskUnits="userSpaceOnUse" x="0" y="0" width="200" height="60">
          <path className="rm-mr-reveal" d={ROUTE} pathLength={100} fill="none" stroke="#fff" strokeWidth="12" strokeLinecap="round" />
        </mask>
      </defs>
      <g mask={`url(#${mask})`}>
        <path className="rm-mr-dots" d={ROUTE} fill="none" stroke="#0055D4" strokeWidth="4" strokeLinecap="round" />
      </g>
      <g className="rm-mr-end">
        <circle className="rm-mr-ping" cx="190" cy="20" r="6" fill="none" stroke="#0055D4" strokeWidth="2" />
        <circle cx="190" cy="20" r="5" fill="#0055D4" stroke="#fff" strokeWidth="2" />
      </g>
    </svg>
  );
}

/**
 * Pose angles are degrees about each shoulder; at rest the arms flare a little outward. Transform origins
 * are in the SVG's own units (transform-box: view-box) unless a part turns about its own centre.
 */
export const MASCOT_CSS = `
/* The mascot's box: the flat drawing fills it; the 3D canvas reaches 14% past it on every side (BLEED in
   mascot3d) and fades in over the drawing once it has a frame. */
.rm-m3 { position: relative; display: block; width: 100%; height: 100%; }
.rm-m3 > .rm-m { position: absolute; inset: 0; transition: opacity 280ms ease, visibility 0s linear 280ms; }
.rm-m3-gl { position: absolute; left: -14%; top: -14%; width: 128%; height: 128%; pointer-events: none; opacity: 0; transition: opacity 280ms ease; }
.rm-m3[data-live] > .rm-m { opacity: 0; visibility: hidden; }
.rm-m3[data-live] > .rm-m, .rm-m3[data-live] > .rm-m * { animation-play-state: paused; }
.rm-m3[data-live] > .rm-m3-gl { opacity: 1; }
/* The 3D one can be picked up: a finger on it moves it rather than the page. */
.rm-m3[data-live] { touch-action: none; cursor: grab; -webkit-touch-callout: none; }
.rm-m3[data-grab] { cursor: grabbing; }
/* A card's icon in 3D (Prop3D): the flat icon until it's in. */
.rm-p3 { position: relative; display: block; width: 100%; height: 100%; }
.rm-p3-flat { position: absolute; inset: 0; display: grid; place-items: center; transition: opacity 240ms ease; }
.rm-p3-gl { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; transition: opacity 240ms ease; }
.rm-p3[data-live] > .rm-p3-flat { opacity: 0; }
.rm-p3[data-live] > .rm-p3-gl { opacity: 1; }

.rm-m { display: block; width: 100%; height: 100%; overflow: visible; transform-origin: 50% 96%; animation: rm-m-breathe 4.2s ease-in-out infinite; }
.rm-m * { transform-box: view-box; }
.rm-m-hop { transform-origin: 120px 248px; }
.rm-m-shadow { transform-origin: 120px 247px; }

.rm-m-ear-l, .rm-m-flop-l { transform-origin: 90px 78px; }
.rm-m-ear-r, .rm-m-flop-r { transform-origin: 150px 78px; }
.rm-m-ear-l { animation: rm-m-twitch-l 7.4s ease-in-out 3.4s infinite; }
.rm-m-ear-r { animation: rm-m-twitch-r 9.6s ease-in-out 5.6s infinite; }
/* Talking, the ears perk up and out a little. */
.rm-m-flop-l, .rm-m-flop-r { transition: transform 360ms cubic-bezier(.34,1.56,.64,1); }
.rm-m[data-talk] .rm-m-flop-l { transform: rotate(-4deg); }
.rm-m[data-talk] .rm-m-flop-r { transform: rotate(4deg); }


.rm-m-blink { transform-origin: 120px 111px; transition: transform 110ms ease-out; }
.rm-m[data-blink] .rm-m-blink { transform: scaleY(.08); transition: transform 55ms ease-in; }
.rm-m-glance { animation: rm-m-glance 10.5s ease-in-out 6s infinite; }
.rm-m-look { transform: translate(calc(var(--lx, 0px) + var(--px, 0px)), calc(var(--ly, 0px) + var(--py, 0px))); transition: transform 380ms cubic-bezier(.22,1,.36,1); }
/* Pupils widen when something catches its eye (the landing sets this on a card's hover). */
.rm-m-pupil { transform-box: fill-box; transform-origin: center; transition: transform 320ms cubic-bezier(.34,1.56,.64,1); }
.rm-m-cheek { transform-box: fill-box; transform-origin: center; transition: transform 420ms cubic-bezier(.34,1.56,.64,1), opacity 300ms ease; opacity: .85; }

.rm-m-brow-l { transform-origin: 91px 85px; }
.rm-m-brow-r { transform-origin: 149px 85px; }
.rm-m-brows path { transition: transform 320ms cubic-bezier(.34,1.56,.64,1); }
.rm-m-happy, .rm-m-open, .rm-m-talk, .rm-m-brows { opacity: 0; }
.rm-m-eyes, .rm-m-happy, .rm-m-smile, .rm-m-open, .rm-m-talk, .rm-m-brows { transition: opacity 150ms ease; }
.rm-m-talk { transform-origin: 120px 125px; }
.rm-m[data-talk] :is(.rm-m-smile, .rm-m-open) { opacity: 0 !important; }
.rm-m[data-talk] .rm-m-talk { opacity: 1 !important; animation: rm-m-talk 190ms ease-in-out infinite alternate; }

.rm-m-arm { transform: rotate(var(--a)); transition: transform 640ms cubic-bezier(.34,1.4,.64,1); }
.rm-m-arm-l, .rm-m-limb-l { transform-origin: 52px 156px; }
.rm-m-arm-r, .rm-m-limb-r { transform-origin: 188px 156px; }
.rm-m-arm-l { --a: 14deg; }
.rm-m-arm-r { --a: -14deg; }

/* Props: out quickly, in on a spring once the jump has peaked. */
.rm-m-prop { opacity: 0; transform: scale(.5); transition: opacity 120ms ease, transform 180ms ease-in; }
.rm-m-bowl { transform-origin: 120px 206px; }
.rm-m-pad { transform-origin: 120px 196px; }
.rm-m-pin { transform-origin: 212px 136px; }
.rm-m-phone { transform-origin: 213px 134px; }
.rm-m-signal { transform-origin: 120px 60px; }
.rm-m-stars, .rm-m-xo { transform-origin: 120px 64px; }
.rm-m-sparkles { transform-origin: 212px 112px; }
.rm-m-coin, .rm-m-tag, .rm-m-cal { transform-origin: 212px 132px; }
.rm-m[data-pose="hello"] .rm-m-sparkles,
.rm-m[data-pose="menu"] .rm-m-bowl,
.rm-m[data-pose="games"] :is(.rm-m-pad, .rm-m-xo),
.rm-m[data-pose="wifi"] :is(.rm-m-phone, .rm-m-signal),
.rm-m[data-pose="feedback"] .rm-m-stars,
.rm-m[data-pose="directions"] .rm-m-pin,
.rm-m[data-pose="rewards"] .rm-m-coin,
.rm-m[data-pose="offers"] .rm-m-tag,
.rm-m[data-pose="book"] .rm-m-cal { opacity: 1; transform: none; transition: opacity 220ms ease 170ms, transform 560ms cubic-bezier(.34,1.56,.64,1) 170ms; }

/* hello: right arm up and waving. The wave's size eases to nothing when it stops, rather than the arm
   snapping straight from wherever it was mid-wave. At rest between waves (data-still) the paw comes down. */
.rm-m-wave { transform-origin: 188px 156px; transform: rotate(calc(var(--rm-wave) * var(--rm-amp))); animation: rm-m-wave 1.15s ease-in-out 1.75s infinite; transition: --rm-amp 420ms ease; }
.rm-m:not([data-pose="hello"]) .rm-m-wave { animation-play-state: paused; }
.rm-m[data-pose="hello"] .rm-m-wave { --rm-amp: 1; }
.rm-m[data-pose="hello"] .rm-m-arm-r { --a: -150deg; }
.rm-m[data-pose="hello"][data-still] .rm-m-wave { --rm-amp: 0; }
.rm-m[data-pose="hello"][data-still] .rm-m-arm-r { --a: -14deg; }
.rm-m[data-pose="hello"][data-still] .rm-m-sparkles { opacity: 0; transform: scale(.5); transition: opacity 200ms ease, transform 260ms ease-in; }

/* menu: a bowl in both hands, looking down into it, mouth open */
.rm-m[data-pose="menu"] .rm-m-arm-l { --a: -40deg; }
.rm-m[data-pose="menu"] .rm-m-arm-r { --a: 40deg; }
.rm-m[data-pose="menu"] .rm-m-look { --ly: 3.6px; }
.rm-m[data-pose="menu"] .rm-m-open { opacity: 1; }
.rm-m[data-pose="menu"] .rm-m-smile { opacity: 0; }
.rm-m[data-pose="menu"] .rm-m-steam path { animation: rm-m-steam 2.4s ease-in-out infinite; }
.rm-m[data-pose="menu"] .rm-m-steam path + path { animation-delay: .8s; }
.rm-m-chop { transform-origin: 112px 188px; }
.rm-m[data-pose="menu"] .rm-m-chop { animation: rm-m-dip 2.2s ease-in-out .6s infinite; }

/* games: controller in both hands, game face */
.rm-m[data-pose="games"] .rm-m-arm-l { --a: -52deg; }
.rm-m[data-pose="games"] .rm-m-arm-r { --a: 52deg; }
.rm-m[data-pose="games"] .rm-m-limb-l { animation: rm-m-mash .34s ease-in-out .6s infinite alternate; }
.rm-m[data-pose="games"] .rm-m-limb-r { animation: rm-m-mash .34s ease-in-out .77s infinite alternate; }
.rm-m[data-pose="games"] .rm-m-brows { opacity: 1; }
.rm-m[data-pose="games"] .rm-m-brow-l { transform: rotate(12deg) translateY(1px); }
.rm-m[data-pose="games"] .rm-m-brow-r { transform: rotate(-12deg) translateY(1px); }
.rm-m[data-pose="games"] .rm-m-look { --ly: 1.6px; }
.rm-m-pad-btn, .rm-m-x, .rm-m-o { transform-box: fill-box; transform-origin: center; }
.rm-m[data-pose="games"] .rm-m-pad-btn { animation: rm-m-press .7s ease-in-out .6s infinite; }
.rm-m[data-pose="games"] .rm-m-pad-btn + .rm-m-pad-btn { animation-delay: .83s; }
.rm-m[data-pose="games"] .rm-m-pad-btn + .rm-m-pad-btn + .rm-m-pad-btn { animation-delay: 1.07s; }
.rm-m[data-pose="games"] .rm-m-x { animation: rm-m-bob 2.6s ease-in-out infinite; }
.rm-m[data-pose="games"] .rm-m-o { animation: rm-m-bob 2.6s ease-in-out -1.3s infinite; }

/* wifi: holds a phone up and looks at the signal coming in between its ears, a bar at a time */
.rm-m[data-pose="wifi"] .rm-m-arm-r { --a: -128deg; }
.rm-m[data-pose="wifi"] .rm-m-arm-l { --a: 22deg; }
.rm-m[data-pose="wifi"] .rm-m-look { --lx: 1.4px; --ly: -3px; }
.rm-m-phone-tilt { transform-origin: 213px 134px; transform: rotate(9deg); }
.rm-m[data-pose="wifi"] .rm-m-phone-tilt { animation: rm-m-tilt 2.6s ease-in-out .6s infinite; }
.rm-m-bar { opacity: .22; }
.rm-m[data-pose="wifi"] .rm-m-bar { animation: rm-m-bar 1.9s ease-in-out infinite; animation-delay: calc(400ms + var(--i) * 170ms); }

/* feedback: arms up, cheering, as the stars fill */
.rm-m[data-pose="feedback"] .rm-m-arm-l { --a: 140deg; }
.rm-m[data-pose="feedback"] .rm-m-arm-r { --a: -140deg; }
.rm-m[data-pose="feedback"] .rm-m-limb-l { animation: rm-m-cheer-l .9s ease-in-out .7s infinite; }
.rm-m[data-pose="feedback"] .rm-m-limb-r { animation: rm-m-cheer-r .9s ease-in-out .7s infinite; }
.rm-m[data-pose="feedback"] .rm-m-eyes { opacity: 0; }
.rm-m[data-pose="feedback"] .rm-m-happy { opacity: 1; }
.rm-m[data-pose="feedback"] .rm-m-open { opacity: 1; }
.rm-m[data-pose="feedback"] .rm-m-smile { opacity: 0; }
:is(.rm-m[data-pose="feedback"], .rm-m[data-pose="rewards"]) .rm-m-cheek { opacity: 1; transform: scale(1.18); }
.rm-m-star { transform-box: fill-box; transform-origin: center; animation: rm-m-star 2.8s ease-in-out infinite; }
.rm-m-star-fill { transform-box: fill-box; transform-origin: center; transform: scale(0); transition: transform 140ms ease-in; }
.rm-m[data-pose="feedback"] .rm-m-star-fill { transform: scale(1); transition: transform 520ms cubic-bezier(.34,1.56,.64,1) calc(380ms + var(--i) * 190ms); }

/* directions: holds up a map pin and looks at it */
.rm-m[data-pose="directions"] .rm-m-arm-r { --a: -128deg; }
.rm-m[data-pose="directions"] .rm-m-look { --lx: 3.4px; --ly: -2.6px; }
.rm-m-pin-bob { transform-origin: 212px 136px; }
.rm-m[data-pose="directions"] .rm-m-pin-bob { animation: rm-m-bob 2.2s ease-in-out .6s infinite; }

/* rewards, offers, book: hold up their coin, tag or calendar the way the pin is held, and look at it */
.rm-m:is([data-pose="rewards"], [data-pose="offers"], [data-pose="book"]) .rm-m-arm-r { --a: -128deg; }
.rm-m:is([data-pose="rewards"], [data-pose="offers"], [data-pose="book"]) .rm-m-look { --lx: 3.4px; --ly: -2.6px; }
.rm-m-coin-flip { transform-origin: 212px 112px; }
.rm-m[data-pose="rewards"] .rm-m-coin-flip { animation: rm-m-flip 3.4s ease-in-out .9s infinite; }
.rm-m-tag-sway, .rm-m-cal-bob { transform-origin: 212px 132px; }
.rm-m[data-pose="offers"] .rm-m-tag-sway { animation: rm-m-sway 2.6s ease-in-out .6s infinite; }
.rm-m[data-pose="book"] .rm-m-cal-bob { animation: rm-m-bob 2.2s ease-in-out .6s infinite; }

.rm-m-twinkle { transform-box: fill-box; transform-origin: center; animation: rm-m-twinkle 1.8s ease-in-out infinite; }
.rm-m-heart { opacity: 0; transform-box: fill-box; transform-origin: center; }

/* Just arrived (landBunny): squashes down on landing, ears flopping after. */
[data-land] .rm-m-hop { animation: rm-m-land 520ms cubic-bezier(.3,0,.3,1); }
[data-land] .rm-m-flop-l { animation: rm-m-land-ear-l 720ms ease-out; }
[data-land] .rm-m-flop-r { animation: rm-m-land-ear-r 720ms ease-out; }

/* The greeting, on a first visit: the ears flop as it pops up; it raises a hand and waves, its eyes
   closing into a smile while it says hello, then looks back at you. */
.rm-intro .rm-m-flop-l { animation: rm-m-flop-in-l 1200ms ease-out 160ms backwards; }
.rm-intro .rm-m-flop-r { animation: rm-m-flop-in-r 1200ms ease-out 160ms backwards; }
.rm-intro .rm-m[data-pose="hello"] .rm-m-arm-r { animation: rm-m-raise 760ms cubic-bezier(.34,1.4,.64,1) 1000ms backwards; }
.rm-intro .rm-m[data-pose="hello"] .rm-m-sparkles { animation: rm-m-spark-in 2.2s cubic-bezier(.34,1.56,.64,1) both; }
.rm-intro .rm-m[data-pose="hello"] :is(.rm-m-eyes, .rm-m-smile) { animation: rm-m-greet-a 4s linear both; }
.rm-intro .rm-m[data-pose="hello"] :is(.rm-m-happy, .rm-m-open) { animation: rm-m-greet-b 4s linear both; }

/* Sunglasses (shades()): worn once they're on (data-shades); on their way from behind its back to its face,
   then a peace sign by its face (data-shades="put", 2.44s); wearing them, a glint and the peace sign alone
   ("pose", 1.26s). In step with the 3D one's (SH in mascot3d): the paw behind its back at 12-19%, out at its
   side by 26%, up by its cheek by 34%, the pair on at 39%, the glint at 42-57%, the peace sign at 57-99%. */
.rm-m-shades { opacity: 0; transform-origin: 120px 110px; }
.rm-m[data-shades] .rm-m-shades { opacity: 1; }
.rm-m-shades-rim { stroke: var(--pal-accent, #15171F); }
.rm-m-glint { opacity: 0; }
.rm-m-vsign { opacity: 0; transform-origin: 188px 188px; transform: scale(.2); }
.rm-m:is([data-shades="put"], [data-shades="pose"]) .rm-m-wave { --rm-amp: 0; }
.rm-m[data-shades="put"] .rm-m-arm-r { animation: rm-m-sh-arm 2.44s cubic-bezier(.3,0,.2,1) both; }
.rm-m[data-shades="put"] .rm-m-limb-r { animation: rm-m-sh-limb 2.44s ease both; }
.rm-m[data-shades="put"] .rm-m-shades { animation: rm-m-sh-put 2.44s cubic-bezier(.3,0,.2,1) both; }
.rm-m[data-shades="put"] .rm-m-glint { animation: rm-m-sh-glint 2.44s linear both; }
.rm-m[data-shades="put"] .rm-m-vsign { animation: rm-m-sh-v 2.44s ease both; }
.rm-m[data-shades="pose"] .rm-m-arm-r { animation: rm-m-sh-arm-pose 1.26s cubic-bezier(.3,0,.2,1) both; }
.rm-m[data-shades="pose"] .rm-m-glint { animation: rm-m-sh-glint-pose 1.26s linear both; }
.rm-m[data-shades="pose"] .rm-m-vsign { animation: rm-m-sh-v-pose 1.26s ease both; }

/* The route to the cafe (MascotRoute), sized and placed where it is used. */
.rm-mr { display: block; overflow: visible; }
.rm-mr * { transform-box: view-box; }
.rm-mr-dots { stroke-dasharray: .1 9; animation: rm-mr-march 1.1s linear infinite; }
/* Hidden, the dash starts past the end of the path: a dash ending right on it would still draw its round cap. */
.rm-mr-reveal { stroke-dasharray: 100 120; stroke-dashoffset: 101; transition: stroke-dashoffset 160ms ease; }
.rm-mr[data-drawn] .rm-mr-reveal { stroke-dashoffset: 0; transition: stroke-dashoffset 1100ms cubic-bezier(.45,0,.2,1) 160ms; }
.rm-mr-end { opacity: 0; transition: opacity 160ms ease; }
.rm-mr[data-drawn] .rm-mr-end { opacity: 1; transition: opacity 260ms ease 1100ms; }
.rm-mr-ping { transform-box: fill-box; transform-origin: center; animation: rm-mr-ping 1.8s ease-out infinite; }

@keyframes rm-m-breathe { 50% { transform: scale(1.012, .99); } }
@keyframes rm-m-twitch-l { 0%, 90%, 100% { transform: rotate(0deg); } 92% { transform: rotate(-9deg); } 94.5% { transform: rotate(5deg); } 97% { transform: rotate(-2deg); } }
@keyframes rm-m-twitch-r { 0%, 88%, 100% { transform: rotate(0deg); } 90% { transform: rotate(10deg); } 92.5% { transform: rotate(-5deg); } 95% { transform: rotate(2deg); } }
@keyframes rm-m-glance { 0%, 70%, 100% { transform: none; } 73%, 80% { transform: translate(-2.4px, .4px); } 84%, 90% { transform: translate(2px, -.4px); } 93% { transform: none; } }
@keyframes rm-m-talk { from { transform: scaleY(.42); } to { transform: scaleY(1); } }
@property --rm-wave { syntax: '<angle>'; inherits: false; initial-value: 0deg; }
@property --rm-amp { syntax: '<number>'; inherits: false; initial-value: 0; }
@keyframes rm-m-wave { 0%, 100% { --rm-wave: 0deg; } 25% { --rm-wave: 18deg; } 75% { --rm-wave: -13deg; } }
@keyframes rm-m-raise { from { transform: rotate(-14deg); } }
@keyframes rm-m-spark-in { 0%, 78% { opacity: 0; transform: scale(.4); } 100% { opacity: 1; transform: scale(1); } }
@keyframes rm-m-greet-a { 0%, 41% { opacity: 1; } 43%, 76% { opacity: 0; } 78%, 100% { opacity: 1; } }
@keyframes rm-m-greet-b { 0%, 41% { opacity: 0; } 43%, 76% { opacity: 1; } 78%, 100% { opacity: 0; } }
@keyframes rm-m-steam { 0% { opacity: 0; transform: translateY(6px); } 40% { opacity: .9; } 100% { opacity: 0; transform: translateY(-8px); } }
@keyframes rm-m-dip { 0%, 100% { transform: translateY(0) rotate(0deg); } 45% { transform: translateY(-7px) rotate(-5deg); } 60% { transform: translateY(-6px) rotate(-4deg); } }
@keyframes rm-m-mash { from { transform: translateY(0); } to { transform: translateY(1.8px) rotate(-1.5deg); } }
@keyframes rm-m-press { 0%, 100% { transform: scale(1); } 50% { transform: scale(.72); } }
@keyframes rm-m-bob { 0%, 100% { transform: translateY(0) rotate(0deg); } 50% { transform: translateY(-5px) rotate(6deg); } }
@keyframes rm-m-flip { 0%, 72%, 100% { transform: scaleX(1); } 81% { transform: scaleX(.08); } 90% { transform: scaleX(1); } }
@keyframes rm-m-sway { 0%, 100% { transform: rotate(-7deg); } 50% { transform: rotate(7deg); } }
@keyframes rm-m-tilt { 0%, 100% { transform: rotate(9deg); } 50% { transform: translateY(-3px) rotate(3deg); } }
@keyframes rm-m-bar { 0%, 100% { opacity: .22; } 22%, 62% { opacity: 1; } }
@keyframes rm-m-cheer-l { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(14deg); } }
@keyframes rm-m-cheer-r { 0%, 100% { transform: rotate(0deg); } 50% { transform: rotate(-14deg); } }
@keyframes rm-m-star { 0%, 100% { transform: translateY(0) rotate(0deg); } 50% { transform: translateY(-3px) rotate(9deg); } }
@keyframes rm-m-twinkle { 0%, 100% { opacity: .2; transform: scale(.55); } 50% { opacity: 1; transform: scale(1); } }
@keyframes rm-m-land { 0% { transform: none; } 28% { transform: translateY(3px) scale(1.09, .88); } 58% { transform: translateY(-3px) scale(.97, 1.04); } 80% { transform: translateY(1px) scale(1.015, .985); } 100% { transform: none; } }
@keyframes rm-m-land-ear-l { 0% { transform: none; } 30% { transform: rotate(-14deg); } 60% { transform: rotate(7deg); } 85% { transform: rotate(-2deg); } 100% { transform: none; } }
@keyframes rm-m-land-ear-r { 0% { transform: none; } 30% { transform: rotate(14deg); } 60% { transform: rotate(-7deg); } 85% { transform: rotate(2deg); } 100% { transform: none; } }
@keyframes rm-m-flop-in-l { 0% { transform: rotate(28deg); } 34% { transform: rotate(-20deg); } 56% { transform: rotate(11deg); } 74% { transform: rotate(-5deg); } 88% { transform: rotate(2deg); } 100% { transform: rotate(0deg); } }
@keyframes rm-m-flop-in-r { 0% { transform: rotate(-28deg); } 34% { transform: rotate(20deg); } 56% { transform: rotate(-11deg); } 74% { transform: rotate(5deg); } 88% { transform: rotate(-2deg); } 100% { transform: rotate(0deg); } }
@keyframes rm-mr-march { to { stroke-dashoffset: -18.2; } }
@keyframes rm-mr-ping { from { transform: scale(1); opacity: .6; } to { transform: scale(2.6); opacity: 0; } }
@keyframes rm-m-sh-arm {
  0% { transform: rotate(var(--a)); }
  12% { transform: rotate(12deg); }
  19% { transform: rotate(9deg); }
  26% { transform: rotate(-70deg); }
  34%, 39% { transform: rotate(-195deg); }
  47%, 57% { transform: rotate(-30deg); }
  64% { transform: rotate(-140deg); }
  70% { transform: rotate(-134deg); }
  76% { transform: rotate(-146deg); }
  82%, 88% { transform: rotate(-140deg); }
  100% { transform: rotate(var(--a)); }
}
@keyframes rm-m-sh-limb { 0%, 27%, 100% { transform: none; } 10%, 20% { transform: scale(.72, .74); } }
@keyframes rm-m-sh-put {
  0%, 21% { opacity: 0; transform: translate(70px, 50px) scale(.4) rotate(25deg); }
  24% { opacity: 1; transform: translate(70px, 50px) scale(.45) rotate(25deg); }
  34% { opacity: 1; transform: translate(28px, 14px) scale(.9) rotate(6deg); }
  39% { opacity: 1; transform: none; }
  41% { opacity: 1; transform: scale(1.06, .94); }
  44%, 100% { opacity: 1; transform: none; }
}
@keyframes rm-m-sh-glint { 0%, 42% { opacity: 0; transform: none; } 45%, 54% { opacity: .85; } 57%, 100% { opacity: 0; transform: translateX(150px); } }
@keyframes rm-m-sh-v {
  0%, 60% { opacity: 0; transform: scale(.2); }
  62% { opacity: 1; transform: scale(1.15); }
  64%, 88% { opacity: 1; transform: scale(1); }
  92%, 100% { opacity: 0; transform: scale(.2); }
}
@keyframes rm-m-sh-arm-pose {
  0%, 16% { transform: rotate(var(--a)); }
  29% { transform: rotate(-140deg); }
  46% { transform: rotate(-140deg); }
  56% { transform: rotate(-134deg); }
  66% { transform: rotate(-146deg); }
  76% { transform: rotate(-140deg); }
  100% { transform: rotate(var(--a)); }
}
@keyframes rm-m-sh-glint-pose { 0% { opacity: 0; transform: none; } 6%, 24% { opacity: .85; } 30%, 100% { opacity: 0; transform: translateX(150px); } }
@keyframes rm-m-sh-v-pose {
  0%, 25% { opacity: 0; transform: scale(.2); }
  36% { opacity: 1; transform: scale(1.15); }
  42%, 76% { opacity: 1; transform: scale(1); }
  89%, 100% { opacity: 0; transform: scale(.2); }
}

@media (prefers-reduced-motion: reduce) {
  .rm-m, .rm-m *, .rm-mr * { animation: none !important; transition: none !important; }
}
${YAK_CSS}`;
