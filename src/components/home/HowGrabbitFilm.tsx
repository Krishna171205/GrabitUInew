'use client';

import { memo, useCallback, useEffect, useReducer, useRef, useState } from 'react';
import s from './HowGrabbitFilm.module.css';

/*
 * The home page's film of a Grabbit order, start to finish, in real footage: a guest orders ahead from an outdoor
 * table, a chai stall takes the order and makes it, and the drink is handed across the counter. The clips are stock
 * footage, free for commercial use with no credit needed: the order and the pickup from Pexels, the chai stall (in
 * Kerala; one stall throughout) from Coverr. They are cut to the film's 10:7 frame in public/videos/how-grabbit/,
 * the pickup with the barista's face kept out of frame and the café logo on the apron painted out. The app's screens are
 * drawn over them here, in HTML, so their words stay sharp at any size.
 *
 * It plays by itself, with no controls, and loops for as long as it is on screen, like a muted video. Where the
 * device asks for less motion or to save data, or won't start a clip by itself (iOS in Low Power Mode), it steps
 * through stills of each step's telling moment instead and loads no clips; with less motion, the screens over
 * them show as each step ends, still.
 */

const CLIPS = '/videos/how-grabbit';

const STEPS = [
  { title: 'Order from anywhere', clip: '1-order', ms: 5000 },
  { title: 'The café accepts it', clip: '2-accept', ms: 4500 },
  { title: 'Made fresh for you', clip: '3-prepare', ms: 4900 },
  { title: 'Walk in & grab it', clip: '4-pickup', ms: 6800 },
] as const;

type State = {
  /** The step playing, and the one it is fading in over until it has. */
  i: number;
  prev: number | null;
  /** Steps started so far: the step's clock and caption start again with each. */
  n: number;
  /** Steps built so far. Each stays built, hidden (display: none), so a cut to it is a swap and its clip is
      already loaded; shown again, its screens start again. */
  built: number[];
};
type Action = 'next' | 'settle' | { build: number } | { go: number };

function reduce(st: State, a: Action): State {
  if (a === 'settle') return st.prev === null ? st : { ...st, prev: null };
  if (a === 'next') {
    const k = (st.i + 1) % STEPS.length;
    return { i: k, prev: st.i, n: st.n + 1, built: st.built.includes(k) ? st.built : [...st.built, k] };
  }
  if ('go' in a) {
    const k = ((a.go % STEPS.length) + STEPS.length) % STEPS.length;
    if (k === st.i) return st;
    return { i: k, prev: st.i, n: st.n + 1, built: st.built.includes(k) ? st.built : [...st.built, k] };
  }
  return st.built.includes(a.build) ? st : { ...st, built: [...st.built, a.build] };
}

const START: State = { i: 0, prev: null, n: 0, built: [0] };

export const HOW_GRABBIT_STEPS = STEPS.map((x) => x.title);

type FilmProps = {
  className?: string;
  /** Edge to edge at the top of a card: the card's own corners above, square where the card goes on below. */
  bleed?: boolean;
  /** Jump request from an external step strip (increment `seq` to re-trigger). */
  targetStep?: { index: number; seq: number } | null;
  /** Notifies parent when the active step changes. */
  onStepChange?: (index: number) => void;
};

/** Memoised, as the steps below: the hero around it re-renders every few seconds (its search box's rotating hint). */
export default memo(function HowGrabbitFilm({ className = '', bleed = false, targetStep = null, onStepChange }: FilmProps) {
  const [st, dispatch] = useReducer(reduce, START);
  const [still, setStill] = useState(false); // less motion asked for
  const [lite, setLite] = useState(false); // saving data asked for
  const [blocked, setBlocked] = useState(false); // the browser won't start a clip by itself
  // Off screen (scrolled past, or the copy in the layout not shown) it waits where it is and loads nothing more.
  // It starts so until it is seen, so that the hidden layout's copy never fetches a clip.
  const [away, setAway] = useState(true);
  // The clip on screen hasn't started yet (loading) or has stalled: the step's clock and its screens wait for it.
  const [wait, setWait] = useState(true);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const on = () => setStill(mq.matches);
    on();
    mq.addEventListener('change', on);
    setLite((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData === true);
    return () => mq.removeEventListener('change', on);
  }, []);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (typeof IntersectionObserver === 'undefined') {
      setAway(false);
      return;
    }
    const io = new IntersectionObserver(([e]) => setAway(!e.isIntersecting), { threshold: 0.2 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // The next step built (and its clip or still loading) ahead, in a quiet moment of this one.
  useEffect(() => {
    const next = (st.i + 1) % STEPS.length;
    if (away || st.built.includes(next)) return;
    let idle = 0;
    const t = window.setTimeout(() => {
      const build = () => dispatch({ build: next });
      if ('requestIdleCallback' in window) idle = window.requestIdleCallback(build, { timeout: 1500 });
      else build();
    }, 1800);
    return () => {
      window.clearTimeout(t);
      if (idle) window.cancelIdleCallback(idle);
    };
  }, [st.i, st.built, away]);

  // Each step waits for its clip to start.
  useEffect(() => setWait(true), [st.n]);

  // Honor external step jumps (e.g. clicking a step pill on desktop).
  useEffect(() => {
    if (!targetStep) return;
    dispatch({ go: targetStep.index });
  }, [targetStep]);

  // Report current step index to parent if subscribed.
  useEffect(() => {
    onStepChange?.(st.i);
  }, [st.i, onStepChange]);

  const settle = useCallback(() => dispatch('settle'), []);
  const onWait = useCallback((w: boolean) => setWait(w), []);
  const onBlocked = useCallback(() => setBlocked(true), []);

  const stills = still || lite || blocked;
  const run = !away && !stills;
  const step = STEPS[st.i];

  return (
    <div
      ref={ref}
      className={`${s.film} ${className}`}
      data-bleed={bleed || undefined}
      data-stills={stills || undefined}
      data-away={away || undefined}
      data-wait={(run && wait) || undefined}
      role="group"
      aria-label="How Grabbit works"
    >
      <div className={s.stage}>
        {st.built.map((k) => (
          <Scene
            key={k}
            k={k}
            state={k === st.i ? 'on' : k === st.prev ? 'out' : 'off'}
            run={run}
            stills={stills}
            onShown={k === st.i ? settle : undefined}
            onWait={onWait}
            onBlocked={onBlocked}
          />
        ))}
        {/* Interactive 4-segment story progress indicator. */}
        <div className={s.bars} role="tablist" aria-label="Order journey steps">
          {STEPS.map((x, idx) => (
            <button
              key={x.title}
              type="button"
              role="tab"
              aria-selected={idx === st.i}
              aria-label={`Step ${idx + 1}: ${x.title}`}
              className={s.bar}
              data-state={idx < st.i ? 'done' : idx === st.i ? 'on' : 'idle'}
              onClick={() => dispatch({ go: idx })}
            >
              <i
                key={idx === st.i ? `fill-${st.n}` : `fill-${idx}`}
                style={idx === st.i ? { animationDuration: `${step.ms}ms` } : undefined}
              />
            </button>
          ))}
        </div>
        {/* The step's clock, unseen: when it runs out, the next step starts. */}
        <i
          key={`clock-${st.n}`}
          className={s.clock}
          style={{ animationDuration: `${step.ms}ms` }}
          onAnimationEnd={() => dispatch('next')}
          aria-hidden="true"
        />
        <p key={`caption-${st.n}`} className={s.caption} aria-hidden="true">
          <span className={s.num}>{st.i + 1}</span>
          {step.title}
        </p>
      </div>
      <ol className="sr-only">
        {STEPS.map((x) => (
          <li key={x.title}>{x.title}</li>
        ))}
      </ol>
    </div>
  );
});

type SceneProps = {
  k: number;
  state: 'on' | 'out' | 'off';
  run: boolean;
  stills: boolean;
  onShown?: () => void;
  onWait: (wait: boolean) => void;
  onBlocked: () => void;
};

/** One step: its clip (or its still), and the app's screen over it. */
const Scene = memo(function Scene({ k, state, run, stills, onShown, onWait, onBlocked }: SceneProps) {
  const v = useRef<HTMLVideoElement>(null);
  const { clip } = STEPS[k];
  const Screen = SCREENS[k];
  const shown = state !== 'off';
  const key = `${CLIPS}/${clip}-key.webp`;

  // A clip that won't load lets its step go on over its still, rather than hold the film. (Its sources' errors
  // don't bubble, so they are caught on the way down.)
  useEffect(() => {
    const el = v.current;
    if (!el || state !== 'on') return;
    const fail = () => onWait(false);
    el.addEventListener('error', fail, true);
    return () => el.removeEventListener('error', fail, true);
  }, [state, onWait]);

  // Each showing starts from the top: between showings it is hidden, wherever it stopped.
  useEffect(() => {
    const el = v.current;
    if (el && state === 'on' && el.currentTime > 0) el.currentTime = 0;
  }, [state]);

  useEffect(() => {
    const el = v.current;
    if (!el) return;
    if (shown && run) {
      el.muted = true;
      el.play().catch((e: unknown) => {
        if (e instanceof DOMException && e.name === 'NotAllowedError') onBlocked();
      });
    } else el.pause();
  }, [shown, run, onBlocked]);

  return (
    <div
      className={s.scene}
      data-state={state}
      onAnimationEnd={(e) => {
        if (e.target === e.currentTarget) onShown?.();
      }}
    >
      <video
        ref={v}
        className={s.video}
        muted
        playsInline
        preload={run ? 'auto' : 'none'}
        // Showing stills, the poster is the step's still, so that it loads as the step is built, ahead of it.
        poster={stills ? key : `${CLIPS}/${clip}.webp`}
        disablePictureInPicture
        tabIndex={-1}
        aria-hidden="true"
        onPlaying={() => state === 'on' && onWait(false)}
        onWaiting={() => state === 'on' && onWait(true)}
      >
        <source src={`${CLIPS}/${clip}.webm`} type="video/webm" />
        <source src={`${CLIPS}/${clip}.mp4`} type="video/mp4" />
      </video>
      <i className={s.key} style={{ backgroundImage: `url(${key})` }} aria-hidden="true" />
      {/* Edge shades keep the bars and the caption legible on bright footage: over the footage, under the screens. */}
      <i className={s.scrim} aria-hidden="true" />
      <div className={s.screens} aria-hidden="true">
        <Screen />
      </div>
    </div>
  );
});

/* ------------------------------------------------ the app's screens, over the footage */

/** 1 · On the guest's phone: the order, then "placed". (The guest sits on the right of the frame, clear of it.) */
function OrderScreen() {
  return (
    <div className={`${s.card} ${s.s1}`}>
      <div className={s.cafe}>
        <span className={s.logo}>
          <Cup />
        </span>
        <span className={s.cafeName}>
          <b>Campus Café</b>
          <small>
            <i className={s.open} />4 min away
          </small>
        </span>
      </div>
      <div className={s.label}>Your order</div>
      <div className={`${s.row} ${s.s1a}`}>
        <span>
          Masala chai <em>×2</em>
        </span>
        <b>₹60</b>
      </div>
      <div className={`${s.row} ${s.s1b}`}>
        <span>
          Cold coffee <em>×1</em>
        </span>
        <b>₹90</b>
      </div>
      <div className={`${s.when} ${s.s1c}`}>
        <Clock /> Pickup <b>4:30 PM</b>
      </div>
      <div className={`${s.btn} ${s.s1d}`}>
        Pay ₹150 · UPI
        <span className={s.s1ok}>
          <Tick /> Paid
        </span>
        <i className={`${s.tap} ${s.s1tap}`} />
      </div>
      <div className={s.s1done}>
        <span className={s.bigTick}>
          <Tick />
        </span>
        <b>Order placed!</b>
        <small>Paid by UPI · Pickup 4:30 PM</small>
      </div>
    </div>
  );
}

/** 2 · On the café's tablet: the new order, accepted as the brewing starts. */
function AcceptScreen() {
  return (
    <div className={`${s.card} ${s.s2}`}>
      <div className={s.head}>
        <Bell className={s.s2bell} /> New order <span>#1042</span>
      </div>
      <div className={s.body}>
        <div className={`${s.when} ${s.s2a}`}>
          <Clock /> Pickup <b>4:30 PM</b> · in 20 min
        </div>
        <div className={`${s.row} ${s.s2b}`}>
          <span>2 × Masala chai</span>
          <b>₹60</b>
        </div>
        <div className={`${s.row} ${s.s2c}`}>
          <span>1 × Cold coffee</span>
          <b>₹90</b>
        </div>
        <div className={`${s.paid} ${s.s2d}`}>
          <span>Paid · UPI</span>
          <b>₹150</b>
        </div>
        <div className={`${s.btns} ${s.s2e}`}>
          <span className={s.no}>Decline</span>
          <span className={s.yes}>
            Accept
            <i className={`${s.tap} ${s.s2tap}`} />
          </span>
          <span className={s.s2ok}>
            <Tick /> Accepted
          </span>
        </div>
        <div className={`${s.ready} ${s.s2f}`}>Ready by 4:30 PM</div>
      </div>
    </div>
  );
}

/** 3 · The order's status while it is made, then ready. */
function PrepareScreen() {
  return (
    <div className={`${s.chip} ${s.s3}`}>
      <span className={s.chipA}>
        <i className={s.spin} /> Preparing <small>#1042 · ~8 min</small>
      </span>
      <span className={`${s.chipB} ${s.s3ok}`}>
        <Tick /> Ready for pickup
      </span>
    </div>
  );
}

/** 4 · Waiting at the counter, then picked up, past the queue. */
function PickupScreen() {
  return (
    <div className={`${s.chip} ${s.s4}`}>
      <span className={s.chipA}>
        <i className={s.dot} /> At the counter <small>#1042</small>
      </span>
      <span className={`${s.chipB} ${s.s4ok}`}>
        <Tick /> Picked up · no queue
      </span>
    </div>
  );
}

const SCREENS = [OrderScreen, AcceptScreen, PrepareScreen, PickupScreen].map((screen) => memo(screen));

function Tick() {
  return (
    <svg className={s.icon} viewBox="0 0 12 12" aria-hidden="true">
      <path d="M2.6 6.3 5 8.6 9.6 3.6" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function Clock() {
  return (
    <svg className={s.icon} viewBox="0 0 12 12" aria-hidden="true">
      <circle cx="6" cy="6" r="4.6" fill="none" stroke="currentColor" strokeWidth="1.3" />
      <path d="M6 3.6V6l1.7 1.1" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

function Bell({ className }: { className?: string }) {
  return (
    <svg className={`${s.icon} ${className ?? ''}`} viewBox="0 0 12 12" aria-hidden="true">
      <path d="M6 1.6a3.3 3.3 0 0 0-3.3 3.3v2.2L1.8 8.6h8.4l-.9-1.5V4.9A3.3 3.3 0 0 0 6 1.6Z" fill="currentColor" />
      <path d="M4.8 9.6a1.3 1.3 0 0 0 2.4 0" fill="none" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
    </svg>
  );
}

function Cup() {
  return (
    <svg className={s.icon} viewBox="0 0 12 12" aria-hidden="true">
      <path d="M3 4.2h5.4l-.6 5.3a.9.9 0 0 1-.9.8H4.5a.9.9 0 0 1-.9-.8Z" fill="currentColor" />
      <path d="M2.6 3.1h6.2" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      <path d="M8.3 5.3h.7a1.1 1.1 0 0 1 0 2.2h-.9" fill="none" stroke="currentColor" strokeWidth="1.1" />
    </svg>
  );
}
