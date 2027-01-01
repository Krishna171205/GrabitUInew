'use client';
/**
 * The Hims Cafe Knowledge Park's own mascot, in the Grabbit bunny's place: a shaggy brown yak in a mustard scarf, modelled and
 * drawn in real 3D (yakModel.ts, yak3d.ts) by the engine the bunny runs on. It takes the bunny's props and answers the
 * bunny's handle, so a page asks for its mascot (GrabbitMascot) and gets the one its cafe has (MascotKindContext).
 *
 * First there's a picture of it, drawn by the 3D one itself in the same pose and frame (public/cafes/the-hims-cafe): it's in
 * the page's own HTML, so the yak is there from the first paint, and the live one takes its place once it's built. Where
 * that never comes (no WebGL, a guest saving data, a phone short of memory) the picture stays, and breathes, hops and lands.
 */
import { forwardRef, useEffect, useImperativeHandle, useLayoutEffect, useRef, useState } from 'react';
import type { MascotHandle, MascotProps } from './GrabbitMascot';
import type { MascotView } from './mascot3d';

const ART = '/cafes/the-hims-cafe/yak';
/** Its face, for a circle too small to be worth drawing it live in. */
export const YAK_FACE = `${ART}-face.webp`;
/** The picture and the canvas both reach this far past the box: 14% on every side (BLEED in mascot3d). */
const REACH = 1.28;

type Yak3d = typeof import('./yak3d');
let yak: Yak3d | null = null;
let loading: Promise<Yak3d | null> | null = null;
/** The live one's code, fetched once; null where there'll be none. */
function load() {
  const { connection, deviceMemory = 8 } = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  loading ??=
    connection?.saveData || deviceMemory <= 2
      ? Promise.resolve(null)
      : import('./yak3d').then(async (m) => ((await m.supported()) ? (yak = m) : null)).catch(() => null);
  return loading;
}

const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const after = (ms: number) => new Promise<void>((done) => window.setTimeout(done, ms));

/** The picture's jumps: how high, in % of its height, and how long they take. `joy` is the welcome's. */
const LEAPS = { small: [4.2, 500], big: [9, 680], joy: [10, 820] } as const;
/** How far through one it's back on the ground. */
const DOWN = 0.68;
/** Makes the picture jump, squashing down before it and after. Settles as it lands. */
function leap(pic: HTMLElement | null, size: keyof typeof LEAPS) {
  if (!pic?.animate || reduced()) return Promise.resolve();
  const [high, ms] = LEAPS[size];
  const at = (offset: number, up: number, wide: number, tall: number, easing = 'ease-in-out') => ({
    offset,
    transform: `translateY(${-up}%) scale(${wide}, ${tall})`,
    easing,
  });
  pic.animate(
    [
      at(0, 0, 1, 1),
      at(0.16, 0, 1.035, 0.94, 'cubic-bezier(.2, .7, .4, 1)'),
      at(0.42, high, 0.985, 1.025, 'cubic-bezier(.6, 0, .8, .35)'),
      at(DOWN, 0, 0.985, 1.025, 'ease-out'),
      at(0.8, 0, 1.03, 0.95),
      at(1, 0, 1, 1),
    ],
    ms,
  );
  return after(ms * DOWN);
}

/** How long before the wait for the live one's jump is up the picture jumps instead: what its own jump takes. */
const LEAP_IN_TIME = 560;
/** The longest the live one's jump for joy is waited for, should its frames stop. */
const JOY_CAP_MS = 2500;

const YakMascot = forwardRef<MascotHandle, MascotProps>(function YakMascot({ pose, still = false, className = '', only3d = false, onGrab }, ref) {
  const box = useRef<HTMLSpanElement>(null);
  const pic = useRef<HTMLImageElement>(null);
  const gl = useRef<HTMLCanvasElement>(null);
  const view = useRef<MascotView | null>(null);
  const latest = useRef({ pose, still });
  const grabbed = useRef(onGrab);
  grabbed.current = onGrab;
  /** What's showing: the picture till the live one is in, the live one, or the picture for good. */
  const [mode, setMode] = useState<'picture' | 'live' | 'flat'>('picture');
  /** Shows the live one: now, not at React's next commit, so that it's there before the next paint. */
  const show = () => {
    box.current?.setAttribute('data-live', '');
    setMode('live');
  };

  useImperativeHandle(ref, () => {
    const up = () => (box.current?.hasAttribute('data-live') ? view.current : null);
    return {
      hop: (size = 'big') => {
        const v = up();
        if (v) v.hop(size);
        else void leap(pic.current, size);
      },
      // The welcome's: the live one's if it's in on time, else the picture's. Either way it has jumped.
      joy: async (wait = 0) => {
        const until = performance.now() + Math.max(0, wait - LEAP_IN_TIME);
        const by = <T,>(p: Promise<T>) => Promise.race([p, after(Math.max(0, until - performance.now())).then(() => null)]);
        // It's put on in an earlier `then` of the same load, so it's there by the time this goes on.
        if (!view.current) await by(load());
        const v = view.current;
        if (v && (await by(v.ready.then(() => true, () => false))) && view.current === v) {
          show();
          await Promise.race([v.joy(), after(JOY_CAP_MS)]);
        } else await leap(pic.current, 'joy');
        return true;
      },
      talk: (ms) => up()?.talk(ms),
      hearts: () => up()?.hearts(),
      look: (target, ms) => up()?.look(target, ms),
      // It has no sunglasses: it winks.
      shades: () => up()?.shades(),
    };
  }, []);

  useLayoutEffect(() => {
    const el = box.current, cv = gl.current;
    if (!el || !cv) return;
    const bornAt = performance.now();
    let gone = false;
    // The file to fetch goes by how big it's shown, which only now is known.
    if (pic.current) pic.current.sizes = `${Math.ceil(el.clientWidth * REACH)}px`;
    const attach = (m: Yak3d | null) => {
      if (gone) return;
      const intro = !!el.closest('.rm-intro');
      const lost = () => {
        view.current?.dispose();
        view.current = null;
        el.removeAttribute('data-live');
        setMode('flat');
      };
      const v = m?.mount(cv, el, {
        ...latest.current,
        bornAt,
        intro,
        // What it stands beside in some places is in the cafe's accent (data-palette), as the cards' icons are.
        tint: getComputedStyle(el).getPropertyValue('--pal-accent').trim() || undefined,
        onLost: lost,
        onGrab: (what) => grabbed.current?.(what),
      });
      if (!v) return setMode('flat');
      view.current = v;
      // In the welcome it waits for joy(), to jump as it's shown.
      v.ready.then(() => !gone && !intro && show(), () => !gone && lost());
    };
    if (yak) attach(yak);
    else void load().then(attach);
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
    <span ref={box} className={`rm-m3 rm-yak ${className}`} data-live={mode === 'live' ? '' : undefined} data-flat={mode === 'flat' ? '' : undefined}>
      {/* eslint-disable-next-line @next/next/no-img-element -- in the page's HTML, sized by its srcset */}
      <img
        ref={pic}
        className="rm-yak-pic"
        src={`${ART}-sm.webp`}
        srcSet={`${ART}-sm.webp 360w, ${ART}.webp 832w`}
        sizes={only3d ? '420px' : '110px'}
        alt=""
        draggable={false}
        decoding="async"
        fetchPriority={only3d ? 'high' : undefined}
      />
      <canvas ref={gl} className="rm-m3-gl" aria-hidden="true" />
    </span>
  );
});

export default YakMascot;

// A template literal: never put a backtick in these comments.
export const YAK_CSS = `
/* The yak (YakMascot): its picture lies just where its canvas does, which shows over it once it's live. */
.rm-yak-pic { position: absolute; left: -14%; top: -14%; width: 128%; height: 128%; max-width: none; object-fit: contain; pointer-events: none; -webkit-user-drag: none; transform-origin: 50% 87%; }
.rm-yak > .rm-m3-gl { transition: opacity 120ms ease; }
.rm-yak[data-live] > .rm-yak-pic { visibility: hidden; transition: visibility 0s linear 120ms; }
/* Over the menu card it's drawn a little bigger than the bunny: it's as wide as it's tall, so its face would be small there. */
.rm-hs-host:has(.rm-yak) { width: calc(var(--hw) * 1.18); margin-left: calc(var(--hw) * -.07); }
/* With no live one to come, the picture breathes by itself; and it lands as the live one does (landBunny). */
.rm-yak[data-flat] > .rm-yak-pic { animation: rm-yak-breathe 3.7s ease-in-out infinite; }
@keyframes rm-yak-breathe { 50% { transform: scale(1.009, 1.012); } }
[data-land] .rm-yak > .rm-yak-pic { animation: rm-yak-land 560ms ease-out; }
@keyframes rm-yak-land { 26% { transform: scale(1.04, .92); } 56% { transform: scale(.985, 1.03); } 80% { transform: scale(1.005, .99); } }
/* The welcome's: it comes up as the page opens, and as it jumps the live one is there at once. */
.rm-c-mascot .rm-yak > .rm-yak-pic { animation: rm-yak-in 520ms cubic-bezier(.34, 1.4, .64, 1) backwards; }
.rm-c-mascot .rm-yak[data-live] > * { transition: none; }
.rm-c-mascot:has(.rm-yak)::after { display: none; }
@keyframes rm-yak-in { from { opacity: 0; transform: translateY(3%) scale(.9); } }
@media (prefers-reduced-motion: reduce) { .rm-yak > .rm-yak-pic { animation: none !important; } }
`;
