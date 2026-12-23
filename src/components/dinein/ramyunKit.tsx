'use client';
/** Shared pieces of the Ramyun House page: the dish type, clock helpers, view transitions, photos and heat marks. */
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { flushSync } from 'react-dom';
import { getImageProps } from 'next/image';
import type { GrabbitMenuItem } from '@gradient365/gradient-commons';
import type { RamyunItemMeta } from '@/lib/ramyunCatalog';
import { ramyunPhotoPath, type RamyunPhoto } from '@/lib/ramyunPhotos';
import { FLAME, RamyunDishArt, heatLabel } from './RamyunArtwork';
import type { CafeHours } from './DineInLanding';

export type Dish = GrabbitMenuItem & { meta: RamyunItemMeta; group: string; photo: RamyunPhoto | null };

/**
 * A cafe's own colours, worn in place of Grabbit's blue (lib/cafeLanding.ts): `paper` behind the cards, `accent`
 * for the buttons and marks, `deep` (a darker shade of it) for the footer and the menu's books.
 */
export type CafePalette = { paper: string; accent: string; deep: string };

/** Hue (degrees), saturation and lightness (0 to 1) of a #RRGGBB colour. */
function hsl(hex: string): [number, number, number] {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((x) => x / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const d = max - min;
  const l = (max + min) / 2;
  if (!d) return [0, 0, l];
  const h = max === r ? ((g - b) / d) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h * 60 + 360) % 360, d / (1 - Math.abs(2 * l - 1)), l];
}

/** The blue of Grabbit's 3D icons (mascot3d.ts). */
const ICON_BLUE = hsl('#0A5BDA');
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));

/** A CSS filter turning the 3D icons from Grabbit's blue to a colour's hue, about as light, never quite grey. */
const iconFilter = (hex: string) => {
  const [h, s, l] = hsl(hex);
  return `hue-rotate(${Math.round(h - ICON_BLUE[0])}deg) saturate(${clamp(s / ICON_BLUE[1], 0.45, 1).toFixed(2)}) brightness(${clamp(l / ICON_BLUE[2], 0.8, 1.1).toFixed(2)})`;
};

/** A page root's style handing a cafe's palette to the stylesheets, which read it under [data-palette]. */
export const paletteVars = (p: CafePalette | null | undefined): CSSProperties | undefined =>
  p
    ? ({ '--pal-paper': p.paper, '--pal-accent': p.accent, '--pal-deep': p.deep, '--pal-icons': iconFilter(p.accent) } as CSSProperties)
    : undefined;

export const GROUP_ORDER = ['Ramen & Rapokki', 'Instant Ramen', 'Snacks', 'Drinks', 'Desserts'];
/** Sections shown as rows with a small square photo instead of photo cards: cans and bottles read fine small. */
export const ROW_GROUPS = new Set(['Drinks']);

/** Drinks and desserts carry no heat, so they show no heat mark at all rather than all saying "No heat". */
export const hasHeat = (d: Dish) => d.meta.kind !== 'drink' && d.meta.kind !== 'dessert';

const clock = (t: string) => {
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'AM' : 'PM'}`;
};

/** "Open until 11 PM" / "Opens 12 PM" / "Closed today", in India time. Client-only: it reads the clock. */
export function openStatus(hours: CafeHours[] | undefined): { open: boolean; text: string } | null {
  if (!hours?.length) return null;
  const p = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', {
      timeZone: 'Asia/Kolkata',
      weekday: 'short',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(new Date())
      .map((x) => [x.type, x.value]),
  );
  const dow = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].indexOf(p.weekday) + 1;
  const now = `${p.hour}:${p.minute}`;
  const today = hours.find((h) => h.day_of_week === dow);
  if (!today) return { open: false, text: 'Closed today' };
  if (now >= today.opens.slice(0, 5) && now < today.closes.slice(0, 5)) {
    return { open: true, text: `Open until ${clock(today.closes)}` };
  }
  return now < today.opens.slice(0, 5)
    ? { open: false, text: `Opens ${clock(today.opens)}` }
    : { open: false, text: 'Closed for today' };
}

/** "Daily · 12 PM – 11 PM" when all seven days keep the same hours, else null (the status pill covers today). */
export function dailyHours(hours: CafeHours[] | undefined) {
  if (!hours || hours.length !== 7) return null;
  const [{ opens, closes }] = hours;
  return hours.every((h) => h.opens === opens && h.closes === closes)
    ? `Daily · ${clock(opens)} – ${clock(closes)}`
    : null;
}

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
/** 'instant', not 'auto': the root layout sets scroll-smooth on <html>, and 'auto' would defer to it. */
export const scrollBehavior = (): ScrollBehavior => (reducedMotion() ? 'instant' : 'smooth');

type VTDocument = Document & {
  startViewTransition?: (update: () => Promise<void>) => { finished: Promise<void> };
};

/** Whether steps animate as view transitions: the browser has them and the guest hasn't asked for less motion. */
export const canTransition = () =>
  typeof (document as VTDocument).startViewTransition === 'function' && !reducedMotion();

let transitionSeq = 0;

/**
 * Runs `update` (React state changes) as a view transition: the browser snapshots the page, the update is
 * flushed, `after` runs on the new DOM (scrolling, focus), and CSS keyed on html[data-rm-vt="<kind>"] animates
 * from the old snapshot to the new page. Without view transitions, or under reduced motion, it just applies
 * the change. Resolves once any animation has finished.
 */
export function runTransition(kind: string, update: () => void, after?: () => void): Promise<void> {
  if (!canTransition()) {
    flushSync(update);
    after?.();
    return Promise.resolve();
  }
  const root = document.documentElement;
  const seq = ++transitionSeq;
  root.dataset.rmVt = kind;
  const t = (document as VTDocument).startViewTransition!(async () => {
    flushSync(update);
    after?.();
  });
  return t.finished
    .catch(() => undefined)
    .finally(() => {
      if (seq === transitionSeq) delete root.dataset.rmVt;
    });
}

/** Sets or clears an element's view-transition-name (inline, so it beats the stylesheet). */
export const nameForTransition = (el: HTMLElement | null | undefined, name: string) => {
  if (name) el?.style.setProperty('view-transition-name', name);
  else el?.style.removeProperty('view-transition-name');
};

/** Copies to the clipboard, falling back to the old way where the clipboard API isn't allowed. */
export async function copyText(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const t = document.createElement('textarea');
    t.value = text;
    t.setAttribute('readonly', '');
    t.style.position = 'fixed';
    t.style.opacity = '0';
    document.body.appendChild(t);
    t.select();
    const ok = document.execCommand('copy');
    t.remove();
    return ok;
  }
}

/**
 * Shares a link through the phone's share sheet, else copies it (with the text, for pasting into a chat):
 * 'shared', 'copied', or null when the guest backed out or nothing worked.
 */
export async function shareLink(data: { title: string; text?: string; url: string }): Promise<'shared' | 'copied' | null> {
  if (typeof navigator.share === 'function') {
    try {
      await navigator.share(data);
      return 'shared';
    } catch (e) {
      if ((e as Error).name === 'AbortError') return null;
      // Not allowed here (an in-app browser, say): copy it instead.
    }
  }
  return (await copyText(data.text ? `${data.text} ${data.url}` : data.url)) ? 'copied' : null;
}

/** Which thing was just copied, for a moment after the copy ("Copied"). */
export function useFlash(ms = 2200) {
  const [on, setOn] = useState<string | null>(null);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const flash = (what: string) => {
    setOn(what);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setOn(null), ms);
  };
  return [on, flash] as const;
}

export type PhotoVariant = 'card' | 'thumb' | 'hero';

const SIZES: Record<PhotoVariant, string> = {
  card: '(min-width: 1100px) 200px, (min-width: 860px) 23vw, (min-width: 640px) 31vw, 46vw',
  // A Menu card's section tile, a menu row, a pairing: under 80px across on a phone; the studio Menu card's
  // tiles on a wide screen.
  thumb: '(min-width: 860px) 220px, 80px',
  hero: '(min-width: 860px) 460px, 100vw',
};
const ART_SIZE: Record<PhotoVariant, number> = { card: 88, thumb: 46, hero: 150 };

function sources(photo: RamyunPhoto, variant: PhotoVariant) {
  if (photo.kind === 'own') {
    // The cafe's own photos are the originals off its menu, often 1000px across and 150KB for a tile under
    // 80px: Next's optimiser cuts them to the width they're shown at, as the rest of the app's menus have it.
    const { props } = getImageProps({ src: photo.src, alt: '', fill: true, sizes: SIZES[variant] });
    return { src: props.src, srcSet: props.srcSet, sizes: props.sizes };
  }
  // The small cut is square and the others 4:3, so a square thumbnail only ever uses the small one.
  if (variant === 'thumb') return { src: ramyunPhotoPath(photo.key, 'sm') };
  const md = ramyunPhotoPath(photo.key, 'md');
  return { src: md, srcSet: `${md} 480w, ${ramyunPhotoPath(photo.key, 'lg')} 960w`, sizes: SIZES[variant] };
}

/** Starts loading a photo ahead of showing it, picking the same file from the srcset that the frame will. */
export function preloadPhoto(dish: Dish, variant: PhotoVariant) {
  if (!dish.photo) return;
  const s = sources(dish.photo, variant);
  const img = new Image();
  img.decoding = 'async';
  if (s.sizes) img.sizes = s.sizes;
  if (s.srcSet) img.srcset = s.srcSet;
  img.src = s.src;
}

/**
 * A dish's photo in a tinted frame that fades the photo in once it has loaded. A dish without a photo gets
 * its drawn tile instead. `backdrop` paints an already-loaded copy behind the photo (the dish sheet passes
 * the card's), so a sheet never opens on an empty frame while its larger photo loads.
 */
export function DishPhoto({
  dish,
  variant,
  className = '',
  eager = false,
  fade = true,
  backdrop,
  morph,
  photoId,
  children,
}: {
  dish: Dish;
  variant: PhotoVariant;
  className?: string;
  eager?: boolean;
  /** Off for photos in the server-rendered page, which shouldn't wait on hydration to appear. */
  fade?: boolean;
  backdrop?: string | null;
  morph?: boolean;
  photoId?: number;
  children?: ReactNode;
}) {
  const photo = dish.photo;
  const [ready, setReady] = useState(!fade);
  // A cached photo can finish loading before React is listening for it.
  const imgRef = useCallback((el: HTMLImageElement | null) => {
    if (el?.complete && el.naturalWidth > 0) setReady(true);
  }, []);
  const style = {
    '--tone': photo?.kind === 'stock' ? photo.tone : undefined,
    backgroundImage: backdrop ? `url("${backdrop}")` : undefined,
  } as CSSProperties;
  return (
    <span className={`rm-ph ${className}`} style={style} data-photo={photoId} data-morph={morph ? '' : undefined}>
      {photo ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={imgRef}
          {...sources(photo, variant)}
          alt=""
          loading={eager ? 'eager' : 'lazy'}
          decoding="async"
          draggable={false}
          onLoad={() => setReady(true)}
          data-ready={ready ? '' : undefined}
        />
      ) : (
        <span className="rm-ph-art">
          <RamyunDishArt art={dish.meta.art} kind={dish.meta.kind} spice={dish.meta.spice} size={ART_SIZE[variant]} />
        </span>
      )}
      {children}
    </span>
  );
}

/** One flame per heat step (1–5), nothing for no heat. `decorative` when the heat is spelled out beside it. */
export function Flames({ spice, size = 9, decorative = false }: { spice: number; size?: number; decorative?: boolean }) {
  if (spice <= 0) return null;
  const label = decorative
    ? { 'aria-hidden': true as const }
    : { role: 'img', 'aria-label': `${heatLabel(spice)}, heat ${spice} of 5` };
  return (
    <span className="rm-flames" {...label}>
      {Array.from({ length: spice }, (_, i) => (
        <svg key={i} width={size} height={Math.round(size * 1.17)} viewBox="0 0 12 14" aria-hidden="true">
          <path d={FLAME} fill="currentColor" />
        </svg>
      ))}
    </span>
  );
}
