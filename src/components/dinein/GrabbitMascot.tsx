'use client';
/**
 * The Grabbit bunny, host of a cafe's landing: a matte, Grabbit-blue figure with one pose per place
 * (waving hello, holding a ramen bowl, gaming, showing the Wi-Fi on a phone, cheering under rating stars,
 * holding up a map pin).
 *
 * Every pose's props are drawn all the time and shown by `data-pose`, so a change of pose is a set of CSS
 * transitions (arms swing on springs, props pop in, the eyes look over) rather than a redraw. It is drawn
 * as a soft, furry animal rather than a flat shape: tapered ears with veins, fur past its outline and
 * strands over it, whisker pads with whiskers, eyes with an iris and lids, padded paws and feet.
 * Life comes from small loops: breathing, ear twitches, glances, uneven blinks, a sniff now and then, eyes
 * that follow the pointer, a mouth that moves while it talks. `hop()` jumps with squash and stretch, and
 * the ears and the tuft on its head trail the jump; an ancestor with `data-land` (landBunny) makes it
 * squash down as if it had just landed.
 * A landing shows several at once, so each one's gradients and clips carry ids of its own.
 * MascotRoute is the prop too big to hold: a dotted way to the cafe, drawn beside it.
 * Styles live in MASCOT_CSS, rendered by the landing next to its own.
 */
import { forwardRef, useEffect, useId, useImperativeHandle, useRef, useState, type CSSProperties } from 'react';

export type MascotPose = 'hello' | 'menu' | 'games' | 'wifi' | 'feedback' | 'directions';

export interface MascotHandle {
  /** A jump: big on a change of pose, small when tapped. */
  hop: (size?: 'big' | 'small') => void;
  /** Moves the mouth as if speaking, for about `ms`. */
  talk: (ms: number) => void;
  /** A few hearts float up off its head. */
  hearts: () => void;
  /** Looks over at `target` for `ms`, then back. */
  look: (target: Element | null | undefined, ms?: number) => void;
}

const BODY =
  'M120 72 C158 72 186 100 191 142 C196 186 188 226 152 238 C138 242 102 242 88 238 C52 226 44 186 49 142 C54 100 82 72 120 72Z';
const BOWL = 'M75 191 H165 C163 216 146 230 120 230 C94 230 77 216 75 191Z';
const SPARKLE = 'M0 -8 C1 -2 2 -1 8 0 C2 1 1 2 0 8 C-1 2 -2 1 -8 0 C-2 -1 -1 -2 0 -8Z';
const STAR =
  'M0 -1 L.294 -.405 L.951 -.309 L.476 .155 L.588 .809 L0 .5 L-.588 .809 L-.476 .155 L-.951 -.309 L-.294 -.405Z';
const HEART = 'M0 3.2 C-3.4 .4 -6.4 -1.2 -6.4 -4.2 C-6.4 -6.6 -3.6 -7.8 0 -4.6 C3.6 -7.8 6.4 -6.6 6.4 -4.2 C6.4 -1.2 3.4 .4 0 3.2Z';
const ROUTE = 'M10 14 C52 14 60 50 110 47 S176 28 190 20';
/** An ear, standing up from its base at (0, 0): narrow where it leaves the head, widest past halfway, a
    rounded tip. The inner ear, its lit edge and a faint vein sit inside it. */
const EAR = 'M-11 3 C-18 -15 -20 -44 -14 -63 C-10 -76 10 -76 14 -63 C20 -44 18 -15 11 3Z';
const EAR_IN = 'M-6 -3 C-11 -18 -12 -42 -8 -57 C-5 -66 5 -66 8 -57 C12 -42 11 -18 6 -3Z';
const EAR_LIT = 'M-15.4 -16 C-18.8 -32 -18.8 -48 -14.8 -60';
const EAR_VEIN = 'M.5 -10 C-.8 -26 -.3 -42 1.2 -54';
/** Fur standing up past the outline: a tuft between the ears, and fluff down each cheek. Drawn behind
    the head, so only the tips show. */
const TUFT = 'M108 79 C109 72 112 67.5 115.5 66 C114.4 69.4 115 72.2 117 74.4 C117.6 69 120.4 64.6 124.6 63.2 C122.8 67 123.4 70.8 125.4 73.6 C127 70.2 129.8 68.2 133 67.8 C130.8 71 131.2 75 132.4 79Z';
const FLUFF_L = 'M61 117 L54.4 119.4 C50.6 120.6 48 122.6 47 125.6 C49.2 125.4 51 126 52 127.2 C48.2 129.4 45.6 132.8 44.8 136.6 C47.2 136 49.2 136.4 50.4 137.6 C47 140.4 45.6 144 45.8 147.8 C47.8 146.6 50 146.6 51.4 147.6 L61 148Z';
const FLUFF_R = 'M179 117 L185.6 119.4 C189.4 120.6 192 122.6 193 125.6 C190.8 125.4 189 126 188 127.2 C191.8 129.4 194.4 132.8 195.2 136.6 C192.8 136 190.8 136.4 189.6 137.6 C193 140.4 194.4 144 194.2 147.8 C192.2 146.6 190 146.6 188.6 147.6 L179 148Z';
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

/** Makes the bunny inside `host` squash down as if it had just landed (after flying in from a card). */
export function landBunny(host: Element | null | undefined) {
  if (!host || reduced()) return;
  host.removeAttribute('data-land');
  // Read layout in between, so the animation starts over rather than carrying on.
  void (host as HTMLElement).offsetWidth;
  host.setAttribute('data-land', '');
  window.setTimeout(() => host.removeAttribute('data-land'), 760);
}

/** Turns the eyes of the bunny drawn in `el` towards a point on the screen; nearer points, less far. */
function aim(el: SVGSVGElement, x: number, y: number) {
  const r = el.getBoundingClientRect();
  if (!r.width) return;
  const dx = x - (r.left + r.width / 2);
  const dy = y - (r.top + r.height * 0.54);
  const d = Math.hypot(dx, dy) || 1;
  const k = Math.min(1, d / (r.width * 0.9));
  el.style.setProperty('--px', `${((dx / d) * 2.6 * k).toFixed(2)}px`);
  el.style.setProperty('--py', `${((dy / d) * 2.2 * k).toFixed(2)}px`);
}
function unaim(el: SVGSVGElement) {
  el.style.setProperty('--px', '0px');
  el.style.setProperty('--py', '0px');
}

let grainUrl: string | null = null;
/** A tile of fine noise, made once, laid over the body so the blue reads as a soft matte finish. */
function grain() {
  if (grainUrl) return grainUrl;
  const n = 72;
  const c = document.createElement('canvas');
  c.width = c.height = n;
  const ctx = c.getContext('2d');
  if (!ctx) return null;
  const img = ctx.createImageData(n, n);
  for (let i = 0; i < img.data.length; i += 4) {
    const g = Math.round(Math.random() * 255);
    img.data[i] = img.data[i + 1] = img.data[i + 2] = g;
    img.data[i + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  grainUrl = c.toDataURL('image/png');
  return grainUrl;
}

const GrabbitMascot = forwardRef<
  MascotHandle,
  {
    pose: MascotPose;
    /** Waving hello, at rest between waves: the paw comes down and the wave stops. */
    still?: boolean;
    className?: string;
  }
>(function GrabbitMascot({ pose, still = false, className = '' }, ref) {
  const svg = useRef<SVGSVGElement>(null);
  const hopEl = useRef<SVGGElement>(null);
  const shadow = useRef<SVGEllipseElement>(null);
  const flopL = useRef<SVGGElement>(null);
  const flopR = useRef<SVGGElement>(null);
  const tuft = useRef<SVGPathElement>(null);
  const heartEls = useRef<(SVGGElement | null)[]>([]);
  const talkTimer = useRef<number | undefined>(undefined);
  const lookTimer = useRef<number | undefined>(undefined);
  const [noise, setNoise] = useState<string | null>(null);
  const uid = useUid('rmm');
  const id = (name: string) => `${uid}-${name}`;
  const url = (name: string) => `url(#${uid}-${name})`;

  useEffect(() => {
    setNoise(grain());
    return () => {
      window.clearTimeout(talkTimer.current);
      window.clearTimeout(lookTimer.current);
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
        // The tuft on its head lags the jump a little and settles after.
        tuft.current?.animate(
          [
            { transform: 'rotate(0deg)' },
            { transform: 'rotate(-7deg) scaleY(.9)', offset: 0.5 },
            { transform: 'rotate(6deg) scaleY(1.06)', offset: 0.82 },
            { transform: 'rotate(0deg)' },
          ],
          { duration: ms + 120, easing: 'ease-out' },
        );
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
    }),
    [],
  );

  // Life: blinks at uneven intervals (now and then twice), a sniff every few seconds (nose, whisker pads
  // and whiskers twitching together), and eyes that turn towards the pointer (a mouse as it moves, a
  // finger where it taps).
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
    const sniff = () =>
      later(() => {
        el.setAttribute('data-sniff', '');
        later(() => el.removeAttribute('data-sniff'), 900);
        sniff();
      }, 3800 + Math.random() * 6200);
    sniff();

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
      viewBox="0 0 240 260"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        {/* Matte: one soft, broad light from the upper left and no shine anywhere. In the drawing's own
            units, so the fur standing out past the outline takes the colour of the edge it grows from. */}
        <radialGradient
          id={id('skin')}
          gradientUnits="userSpaceOnUse"
          cx="108"
          cy="133"
          r="113"
          gradientTransform="translate(108 133) scale(1 1.12) translate(-108 -133)"
        >
          <stop offset="0" stopColor="#2B73DE" />
          <stop offset=".48" stopColor="#0A5AD6" />
          <stop offset=".8" stopColor="#0055D4" />
          <stop offset="1" stopColor="#0048B6" />
        </radialGradient>
        <linearGradient id={id('ear')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1D66D9" />
          <stop offset="1" stopColor="#004EC4" />
        </linearGradient>
        <linearGradient id={id('inner')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#BED5FF" />
          <stop offset="1" stopColor="#8DB3FB" />
        </linearGradient>
        <linearGradient id={id('arm')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#1562D8" />
          <stop offset="1" stopColor="#004CBF" />
        </linearGradient>
        <linearGradient id={id('foot')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#004FC6" />
          <stop offset="1" stopColor="#003A9C" />
        </linearGradient>
        <linearGradient id={id('ao')} x1="0" y1="0" x2="0" y2="1">
          <stop offset=".55" stopColor="#001C60" stopOpacity="0" />
          <stop offset="1" stopColor="#001C60" stopOpacity=".34" />
        </linearGradient>
        <radialGradient id={id('dark')}>
          <stop offset="0" stopColor="#001C60" stopOpacity=".3" />
          <stop offset="1" stopColor="#001C60" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('light')}>
          <stop offset="0" stopColor="#D6E6FF" stopOpacity=".26" />
          <stop offset="1" stopColor="#D6E6FF" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('cheek')}>
          <stop offset="0" stopColor="#A9C8FF" stopOpacity=".85" />
          <stop offset="1" stopColor="#A9C8FF" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id('eye')} x1="0" y1="0" x2="0" y2="1">
          <stop offset=".5" stopColor="#FFFFFF" />
          <stop offset="1" stopColor="#D9E6FB" />
        </linearGradient>
        {/* Iris: deep navy, lighter towards the light. */}
        <radialGradient id={id('iris')} cx=".42" cy=".36" r=".66">
          <stop offset="0" stopColor="#2A3F69" />
          <stop offset=".6" stopColor="#111D3A" />
          <stop offset="1" stopColor="#070D1D" />
        </radialGradient>
        {/* Whisker pads: lighter fur, puffed out either side of the nose. */}
        <radialGradient id={id('muzzle')} cx=".5" cy=".4" r=".62">
          <stop offset="0" stopColor="#6AA4F4" />
          <stop offset=".72" stopColor="#3F86EB" />
          <stop offset="1" stopColor="#3F86EB" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id('belly')} cx=".5" cy=".42" r=".6">
          <stop offset="0" stopColor="#5B9AF2" stopOpacity=".42" />
          <stop offset="1" stopColor="#5B9AF2" stopOpacity="0" />
        </radialGradient>
        {/* Light from behind, along the right edge. */}
        <linearGradient id={id('rim')} x1="0" y1="0" x2="1" y2="0">
          <stop offset=".7" stopColor="#9CC2FF" stopOpacity="0" />
          <stop offset="1" stopColor="#9CC2FF" stopOpacity=".6" />
        </linearGradient>
        <radialGradient id={id('ground')}>
          <stop offset="0" stopColor="#0F2A66" stopOpacity=".24" />
          <stop offset="1" stopColor="#0F2A66" stopOpacity="0" />
        </radialGradient>
        <linearGradient id={id('pad')} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#24314F" />
          <stop offset="1" stopColor="#0B1222" />
        </linearGradient>
        <clipPath id={id('clip')}>
          <path d={BODY} />
        </clipPath>
        {/* The pupils move inside the eyes, never past their edges. */}
        <clipPath id={id('eyes')}>
          <ellipse cx="100" cy="140" rx="14.5" ry="16.5" />
          <ellipse cx="140" cy="140" rx="14.5" ry="16.5" />
        </clipPath>
        {noise && (
          <pattern id={id('grain')} patternUnits="userSpaceOnUse" width="36" height="36">
            <image href={noise} width="36" height="36" preserveAspectRatio="none" />
          </pattern>
        )}
      </defs>

      <ellipse ref={shadow} className="rm-m-shadow" cx="120" cy="247" rx="62" ry="8.5" fill={url('ground')} />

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
        {/* Ears, behind the head. The outer group twitches; the inner one trails jumps. */}
        <g className="rm-m-ear-l">
          <g ref={flopL} className="rm-m-flop-l">
            <g transform="translate(99 88) rotate(-13)">
              <path d={EAR} fill={url('ear')} />
              <path d={EAR_IN} fill={url('inner')} />
              <path d={EAR_VEIN} fill="none" stroke="#7DA6F4" strokeWidth="1.3" strokeLinecap="round" opacity=".7" />
              <path d={EAR_LIT} fill="none" stroke="#4E90F1" strokeWidth="2" strokeLinecap="round" opacity=".7" />
            </g>
          </g>
        </g>
        <g className="rm-m-ear-r">
          <g ref={flopR} className="rm-m-flop-r">
            <g transform="translate(141 88) rotate(15)">
              <path d={EAR} fill={url('ear')} />
              <path d={EAR_IN} fill={url('inner')} />
              <path d={EAR_VEIN} fill="none" stroke="#7DA6F4" strokeWidth="1.3" strokeLinecap="round" opacity=".7" />
              <path d={EAR_LIT} fill="none" stroke="#4E90F1" strokeWidth="2" strokeLinecap="round" opacity=".5" />
            </g>
          </g>
        </g>
        <path ref={tuft} className="rm-m-tuft" d={TUFT} fill={url('skin')} />
        <path d={FLUFF_L} fill={url('skin')} />
        <path d={FLUFF_R} fill={url('skin')} />

        {/* Wi-Fi: the signal comes in between the ears, a bar at a time. */}
        <g className="rm-m-prop rm-m-signal" fill="none" stroke="#0055D4" strokeWidth="4.2" strokeLinecap="round">
          <circle className="rm-m-bar" cx="120" cy="58" r="3.6" fill="#0055D4" stroke="none" style={vars({ '--i': 0 })} />
          {SIGNAL.map((d, i) => (
            <path key={d} className="rm-m-bar" d={d} style={vars({ '--i': i + 1 })} />
          ))}
        </g>

        <ellipse cx="96" cy="237" rx="19" ry="11" fill={url('foot')} />
        <ellipse cx="144" cy="237" rx="19" ry="11" fill={url('foot')} />
        <path
          d="M91.5 239 V243.6 M100.5 239 V243.6 M139.5 239 V243.6 M148.5 239 V243.6"
          stroke="#002F86"
          strokeWidth="1.5"
          strokeLinecap="round"
          opacity=".5"
        />

        {/* Body: soft light on the upper left and the belly, shade down the right side and underneath. */}
        <path d={BODY} fill={url('skin')} />
        <g clipPath={url('clip')}>
          <ellipse cx="88" cy="106" rx="64" ry="50" fill={url('light')} />
          <ellipse cx="120" cy="204" rx="46" ry="34" fill={url('light')} />
          <ellipse cx="120" cy="208" rx="36" ry="28" fill={url('belly')} />
          <ellipse cx="200" cy="168" rx="46" ry="92" fill={url('dark')} />
          <ellipse cx="62" cy="172" rx="15" ry="26" fill={url('dark')} />
          <ellipse cx="178" cy="172" rx="15" ry="26" fill={url('dark')} />
          {/* The head's shadow on the chest, so the head reads as its own mass. */}
          <ellipse cx="120" cy="188" rx="52" ry="9" fill={url('dark')} opacity=".7" />
          <rect x="40" y="70" width="160" height="180" fill={url('ao')} />
          <path d={BODY} fill="none" stroke={url('rim')} strokeWidth="6" />
          {/* Fur: lit strands over the crown, shaded ones low on the sides, a few on the belly. */}
          <g fill="none" strokeLinecap="round">
            <path
              d="M100 88 Q102.4 84 106.6 82.6 M111 82.4 Q113.6 79.6 117.4 79 M134 88 Q136 84.4 140.2 83.6 M124 80.2 Q127.6 79.8 130.2 81.6 M78 102 Q80 97.8 83.8 95.6"
              stroke="#5E9CF3"
              strokeWidth="1.6"
              opacity=".45"
            />
            <path
              d="M60 200 Q61.6 205.4 60.4 210.4 M180 200 Q178.4 205.4 179.6 210.4 M70 215 Q72.4 219.4 72 224 M170 215 Q167.6 219.4 168 224"
              stroke="#00337F"
              strokeWidth="1.6"
              opacity=".3"
            />
            <path d="M110 196.6 Q112 199.6 111.6 202.6 M120 198.2 Q121.6 201.2 121 204.2 M130 196.6 Q131.6 199.6 131 202.6" stroke="#7FB0F6" strokeWidth="1.3" opacity=".4" />
          </g>
          {noise && <rect className="rm-m-grain" x="40" y="70" width="160" height="180" fill={url('grain')} />}
        </g>

        {/* Face: soft hollows round the eyes, then the blush. */}
        <ellipse cx="100" cy="141" rx="19" ry="21" fill={url('dark')} opacity=".55" />
        <ellipse cx="140" cy="141" rx="19" ry="21" fill={url('dark')} opacity=".55" />
        <ellipse className="rm-m-cheek" cx="79" cy="158" rx="11" ry="7" fill={url('cheek')} />
        <ellipse className="rm-m-cheek" cx="161" cy="158" rx="11" ry="7" fill={url('cheek')} />

        <g className="rm-m-brows" fill="none" stroke="#0F172A" strokeWidth="3.2" strokeLinecap="round">
          <path className="rm-m-brow-l" d="M90 118.5 Q99 114 108 117.5" />
          <path className="rm-m-brow-r" d="M132 117.5 Q141 114 150 118.5" />
        </g>

        <g className="rm-m-eyes">
          <g className="rm-m-blink">
            <ellipse cx="100" cy="140" rx="14.5" ry="16.5" fill={url('eye')} />
            <ellipse cx="140" cy="140" rx="14.5" ry="16.5" fill={url('eye')} />
            <g clipPath={url('eyes')}>
              <g className="rm-m-glance">
                <g className="rm-m-look">
                  <circle cx="101.5" cy="142.5" r="9.8" fill={url('iris')} />
                  <circle cx="141.5" cy="142.5" r="9.8" fill={url('iris')} />
                  <ellipse cx="101.5" cy="147.4" rx="5.4" ry="2.6" fill="#3D6FD9" opacity=".6" />
                  <ellipse cx="141.5" cy="147.4" rx="5.4" ry="2.6" fill="#3D6FD9" opacity=".6" />
                  <circle className="rm-m-pupil" cx="101.5" cy="142.5" r="4.7" fill="#03070F" />
                  <circle className="rm-m-pupil" cx="141.5" cy="142.5" r="4.7" fill="#03070F" />
                  <circle cx="105.2" cy="138.2" r="3.3" fill="#fff" />
                  <circle cx="145.2" cy="138.2" r="3.3" fill="#fff" />
                  <circle cx="98.6" cy="146.2" r="1.4" fill="#fff" opacity=".9" />
                  <circle cx="138.6" cy="146.2" r="1.4" fill="#fff" opacity=".9" />
                </g>
              </g>
              {/* The upper lids' shadow on the eyes */}
              <ellipse cx="100" cy="125.5" rx="15" ry="6.4" fill="#0F2A66" opacity=".14" />
              <ellipse cx="140" cy="125.5" rx="15" ry="6.4" fill="#0F2A66" opacity=".14" />
            </g>
            {/* Upper lids: a fine dark line over each eye, heavier at the outer corner. */}
            <g fill="none" stroke="#0F172A" strokeLinecap="round">
              <path d="M85.8 136.4 C86.6 127.6 92.6 123.4 100 123.4 C106.8 123.4 112.4 127 114 133.6" strokeWidth="2.3" />
              <path d="M154.2 136.4 C153.4 127.6 147.4 123.4 140 123.4 C133.2 123.4 127.6 127 126 133.6" strokeWidth="2.3" />
              <path d="M86.3 131.6 L83.6 130.2 M153.7 131.6 L156.4 130.2" strokeWidth="1.7" />
            </g>
          </g>
        </g>
        <g className="rm-m-happy" fill="none" stroke="#0F172A" strokeWidth="4.4" strokeLinecap="round">
          <path d="M87.5 143 Q100 129 112.5 143" />
          <path d="M127.5 143 Q140 129 152.5 143" />
        </g>

        {/* A bunny's muzzle: puffed whisker pads with their whiskers, the nose, an ω mouth and two
            front teeth. Nose, pads and whiskers twitch together now and then (sniffing). */}
        <g className="rm-m-snout">
          <ellipse cx="112" cy="163.6" rx="9.6" ry="7.2" fill={url('muzzle')} />
          <ellipse cx="128" cy="163.6" rx="9.6" ry="7.2" fill={url('muzzle')} />
          <g fill="#0B3E9E" opacity=".5">
            <circle cx="106.6" cy="161.6" r=".8" />
            <circle cx="109.4" cy="164.8" r=".8" />
            <circle cx="105.8" cy="165.4" r=".8" />
            <circle cx="133.4" cy="161.6" r=".8" />
            <circle cx="130.6" cy="164.8" r=".8" />
            <circle cx="134.2" cy="165.4" r=".8" />
          </g>
          <g fill="none" stroke="#E6EFFF" strokeWidth="1.15" strokeLinecap="round" opacity=".75">
            <g className="rm-m-whisk-l">
              <path d="M104 161.6 C95.4 158.6 86.6 157.6 76.4 158.4" />
              <path d="M103.6 164.6 C95 164.2 86.4 164.8 75.6 166.8" />
              <path d="M104.6 167.6 C96.8 169.2 88.8 171.8 80.2 175.8" />
            </g>
            <g className="rm-m-whisk-r">
              <path d="M136 161.6 C144.6 158.6 153.4 157.6 163.6 158.4" />
              <path d="M136.4 164.6 C145 164.2 153.6 164.8 164.4 166.8" />
              <path d="M135.4 167.6 C143.2 169.2 151.2 171.8 159.8 175.8" />
            </g>
          </g>
          <path d="M115 155.4 C115 153.2 125 153.2 125 155.4 C125 157.7 122.3 159.9 120 160.3 C117.7 159.9 115 157.7 115 155.4Z" fill="#141B30" />
          <ellipse cx="118" cy="155" rx="1.8" ry=".9" fill="#fff" opacity=".28" />
        </g>
        <g className="rm-m-smile">
          <path d="M117 163.4 H123 V167.4 Q123 169.2 121.2 169.2 H118.8 Q117 169.2 117 167.4Z" fill="#fff" />
          <path d="M120 163.8 V168.8" stroke="#C6D9F7" strokeWidth=".9" />
          <path
            d="M120 160 V162.6 M110.5 161.6 Q115.2 166.6 120 162.6 Q124.8 166.6 129.5 161.6"
            fill="none"
            stroke="#0F172A"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
        <g className="rm-m-open">
          <path d="M108.5 161 Q120 164.5 131.5 161 Q130.5 177.5 120 178 Q109.5 177.5 108.5 161Z" fill="#0F172A" />
          <path d="M116.2 162.4 H123.8 V166.6 Q123.8 168.4 122 168.4 H118 Q116.2 168.4 116.2 166.6Z" fill="#fff" />
          <path d="M120 162.8 V168" stroke="#C6D9F7" strokeWidth=".9" />
          <ellipse cx="120" cy="173.8" rx="6.6" ry="3.6" fill="#99BBFF" />
          <path d="M120 159.8 V161.4" stroke="#0F172A" strokeWidth="2.2" strokeLinecap="round" />
        </g>
        <g className="rm-m-talk">
          <ellipse cx="120" cy="167.4" rx="6.8" ry="5.8" fill="#0F172A" />
          <path d="M117.4 161.8 H122.6 V164.4 Q122.6 165.6 121.4 165.6 H118.6 Q117.4 165.6 117.4 164.4Z" fill="#fff" />
          <ellipse cx="120" cy="170.4" rx="3.6" ry="2" fill="#99BBFF" />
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

        {/* Arms. Each turns about its shoulder (the pose sets the angle); the inner group waves, cheers and mashes. */}
        <g className="rm-m-arm rm-m-arm-l">
          <g className="rm-m-limb rm-m-limb-l">
            <rect x="45" y="152" width="22" height="50" rx="11" fill={url('arm')} />
            <path d="M47.6 160 C46.6 170 46.6 182 47.6 192" fill="none" stroke="#3B83EA" strokeWidth="2" strokeLinecap="round" opacity=".55" />
            <ellipse cx="56" cy="196" rx="8.6" ry="5" fill="#2F78E2" opacity=".55" />
            <path d="M52.4 196.6 V200.6 M59.6 196.6 V200.6" stroke="#002F86" strokeWidth="1.3" strokeLinecap="round" opacity=".55" />
          </g>
        </g>
        <g className="rm-m-arm rm-m-arm-r">
          <g className="rm-m-limb rm-m-limb-r">
            <g className="rm-m-wave">
              <rect x="173" y="152" width="22" height="50" rx="11" fill={url('arm')} />
              <path d="M175.6 160 C174.6 170 174.6 182 175.6 192" fill="none" stroke="#3B83EA" strokeWidth="2" strokeLinecap="round" opacity=".45" />
              <ellipse cx="184" cy="196" rx="8.6" ry="5" fill="#2F78E2" opacity=".55" />
              <path d="M180.4 196.6 V200.6 M187.6 196.6 V200.6" stroke="#002F86" strokeWidth="1.3" strokeLinecap="round" opacity=".55" />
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

export default GrabbitMascot;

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
.rm-m { display: block; width: 100%; height: 100%; overflow: visible; transform-origin: 50% 96%; animation: rm-m-breathe 4.2s ease-in-out infinite; }
.rm-m * { transform-box: view-box; }
.rm-m-hop { transform-origin: 120px 248px; }
.rm-m-shadow { transform-origin: 120px 247px; }
.rm-m-grain { mix-blend-mode: overlay; opacity: .1; }

.rm-m-ear-l, .rm-m-flop-l { transform-origin: 95px 86px; }
.rm-m-ear-r, .rm-m-flop-r { transform-origin: 145px 86px; }
.rm-m-ear-l { animation: rm-m-twitch-l 7.4s ease-in-out 3.4s infinite; }
.rm-m-ear-r { animation: rm-m-twitch-r 9.6s ease-in-out 5.6s infinite; }
/* Talking, the ears perk up and out a little. */
.rm-m-flop-l, .rm-m-flop-r { transition: transform 360ms cubic-bezier(.34,1.56,.64,1); }
.rm-m[data-talk] .rm-m-flop-l { transform: rotate(-4deg); }
.rm-m[data-talk] .rm-m-flop-r { transform: rotate(4deg); }

.rm-m-tuft { transform-origin: 120px 80px; }

.rm-m-blink { transform-origin: 120px 141px; transition: transform 110ms ease-out; }
.rm-m[data-blink] .rm-m-blink { transform: scaleY(.08); transition: transform 55ms ease-in; }
.rm-m-glance { animation: rm-m-glance 10.5s ease-in-out 6s infinite; }
.rm-m-look { transform: translate(calc(var(--lx, 0px) + var(--px, 0px)), calc(var(--ly, 0px) + var(--py, 0px))); transition: transform 380ms cubic-bezier(.22,1,.36,1); }
/* Pupils widen when something catches its eye (the landing sets this on a card's hover). */
.rm-m-pupil { transform-box: fill-box; transform-origin: center; transition: transform 320ms cubic-bezier(.34,1.56,.64,1); }
.rm-m-cheek { transform-box: fill-box; transform-origin: center; transition: transform 420ms cubic-bezier(.34,1.56,.64,1), opacity 300ms ease; opacity: .85; }

/* Sniffing (data-sniff, every few seconds): the nose and whisker pads twitch up four times, and the
   whiskers flick with them. */
.rm-m-snout { transform-origin: 120px 160px; }
.rm-m-whisk-l { transform-origin: 104px 164px; }
.rm-m-whisk-r { transform-origin: 136px 164px; }
.rm-m[data-sniff] .rm-m-snout { animation: rm-m-sniff 200ms ease-in-out 4; }
.rm-m[data-sniff] .rm-m-whisk-l { animation: rm-m-whisk-l 200ms ease-in-out 4; }
.rm-m[data-sniff] .rm-m-whisk-r { animation: rm-m-whisk-r 200ms ease-in-out 4; }

.rm-m-brow-l { transform-origin: 99px 116px; }
.rm-m-brow-r { transform-origin: 141px 116px; }
.rm-m-brows path { transition: transform 320ms cubic-bezier(.34,1.56,.64,1); }
.rm-m-happy, .rm-m-open, .rm-m-talk, .rm-m-brows { opacity: 0; }
.rm-m-eyes, .rm-m-happy, .rm-m-smile, .rm-m-open, .rm-m-talk, .rm-m-brows { transition: opacity 150ms ease; }
.rm-m-talk { transform-origin: 120px 161.6px; }
.rm-m[data-talk] :is(.rm-m-smile, .rm-m-open) { opacity: 0 !important; }
.rm-m[data-talk] .rm-m-talk { opacity: 1 !important; animation: rm-m-talk 190ms ease-in-out infinite alternate; }

.rm-m-arm { transform: rotate(var(--a)); transition: transform 640ms cubic-bezier(.34,1.4,.64,1); }
.rm-m-arm-l, .rm-m-limb-l { transform-origin: 56px 163px; }
.rm-m-arm-r, .rm-m-limb-r { transform-origin: 184px 163px; }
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
.rm-m[data-pose="hello"] .rm-m-sparkles,
.rm-m[data-pose="menu"] .rm-m-bowl,
.rm-m[data-pose="games"] :is(.rm-m-pad, .rm-m-xo),
.rm-m[data-pose="wifi"] :is(.rm-m-phone, .rm-m-signal),
.rm-m[data-pose="feedback"] .rm-m-stars,
.rm-m[data-pose="directions"] .rm-m-pin { opacity: 1; transform: none; transition: opacity 220ms ease 170ms, transform 560ms cubic-bezier(.34,1.56,.64,1) 170ms; }

/* hello: right arm up and waving. The wave's size eases to nothing when it stops, rather than the arm
   snapping straight from wherever it was mid-wave. At rest between waves (data-still) the paw comes down. */
.rm-m-wave { transform-origin: 184px 163px; transform: rotate(calc(var(--rm-wave) * var(--rm-amp))); animation: rm-m-wave 1.15s ease-in-out 1.75s infinite; transition: --rm-amp 420ms ease; }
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
.rm-m[data-pose="feedback"] .rm-m-cheek { opacity: 1; transform: scale(1.18); }
.rm-m-star { transform-box: fill-box; transform-origin: center; animation: rm-m-star 2.8s ease-in-out infinite; }
.rm-m-star-fill { transform-box: fill-box; transform-origin: center; transform: scale(0); transition: transform 140ms ease-in; }
.rm-m[data-pose="feedback"] .rm-m-star-fill { transform: scale(1); transition: transform 520ms cubic-bezier(.34,1.56,.64,1) calc(380ms + var(--i) * 190ms); }

/* directions: holds up a map pin and looks at it */
.rm-m[data-pose="directions"] .rm-m-arm-r { --a: -128deg; }
.rm-m[data-pose="directions"] .rm-m-look { --lx: 3.4px; --ly: -2.6px; }
.rm-m-pin-bob { transform-origin: 212px 136px; }
.rm-m[data-pose="directions"] .rm-m-pin-bob { animation: rm-m-bob 2.2s ease-in-out .6s infinite; }

.rm-m-twinkle { transform-box: fill-box; transform-origin: center; animation: rm-m-twinkle 1.8s ease-in-out infinite; }
.rm-m-heart { opacity: 0; transform-box: fill-box; transform-origin: center; }

/* Just arrived (landBunny): squashes down on landing, ears flopping after. */
[data-land] .rm-m-hop { animation: rm-m-land 520ms cubic-bezier(.3,0,.3,1); }
[data-land] .rm-m-flop-l { animation: rm-m-land-ear-l 720ms ease-out; }
[data-land] .rm-m-flop-r { animation: rm-m-land-ear-r 720ms ease-out; }
[data-land] .rm-m-tuft { animation: rm-m-land-tuft 640ms ease-out; }

/* The greeting, on a first visit: the ears flop as it pops up; it raises a hand and waves, its eyes
   closing into a smile while it says hello, then looks back at you. */
.rm-intro .rm-m-flop-l { animation: rm-m-flop-in-l 1200ms ease-out 160ms backwards; }
.rm-intro .rm-m-flop-r { animation: rm-m-flop-in-r 1200ms ease-out 160ms backwards; }
.rm-intro .rm-m[data-pose="hello"] .rm-m-arm-r { animation: rm-m-raise 760ms cubic-bezier(.34,1.4,.64,1) 1000ms backwards; }
.rm-intro .rm-m[data-pose="hello"] .rm-m-sparkles { animation: rm-m-spark-in 2.2s cubic-bezier(.34,1.56,.64,1) both; }
.rm-intro .rm-m[data-pose="hello"] :is(.rm-m-eyes, .rm-m-smile) { animation: rm-m-greet-a 4s linear both; }
.rm-intro .rm-m[data-pose="hello"] :is(.rm-m-happy, .rm-m-open) { animation: rm-m-greet-b 4s linear both; }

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
@keyframes rm-m-sniff { 50% { transform: translateY(-.9px) scale(1.04, .96); } }
@keyframes rm-m-whisk-l { 50% { transform: rotate(5deg); } }
@keyframes rm-m-whisk-r { 50% { transform: rotate(-5deg); } }
@keyframes rm-m-land-tuft { 0% { transform: none; } 30% { transform: scaleY(.84); } 60% { transform: rotate(-5deg) scaleY(1.06); } 85% { transform: rotate(2deg); } 100% { transform: none; } }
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

@media (prefers-reduced-motion: reduce) {
  .rm-m, .rm-m *, .rm-mr * { animation: none !important; transition: none !important; }
}
`;
