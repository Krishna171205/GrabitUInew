'use client';
/**
 * Seamless colour behind Safari's status bar and bottom toolbar (technique: joshpuckett.me/seamless-mobile-safari).
 * Safari paints the colour of thin fixed strips on each edge behind its chrome, so two 12px strips (5px of each
 * showing) carry the page's real top and bottom colours, read off the page as it scrolls. The same two colours go
 * on <html> (top) and <body> (bottom) and the theme-color tag. The page does NOT run under the chrome
 * (no viewport-fit=cover): Safari's toolbar floats over whatever is there, so text and fixed bars would hide behind it. Phones only, and only mounted for the outlet addresses.
 */
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { usePathname } from 'next/navigation';

const FALLBACK = '#ffffff';

/** Same-origin copies of photos hosted elsewhere (their CDN sends no CORS headers, so the canvas could not be read),
 *  fetched small through next/image. Cached per photo; `ready` runs when one arrives. */
const copies = new Map<string, HTMLImageElement>();
function readable(img: HTMLImageElement, ready: () => void): HTMLImageElement | null {
  const src = img.currentSrc || img.src;
  if (!src || src.startsWith('data:') || new URL(src, location.href).origin === location.origin) return img;
  let c = copies.get(src);
  if (!c) {
    c = new Image();
    c.onload = ready;
    c.src = `/_next/image?url=${encodeURIComponent(src)}&w=64&q=40`;
    copies.set(src, c);
  }
  return c.complete && c.naturalWidth ? c : null;
}

/** A photo at the edge: its average colour along the row under the point. */
function photoColor(img: HTMLImageElement, y: number, ready: () => void): string | null {
  const from = readable(img, ready);
  if (!from || !from.naturalWidth) return null;
  try {
    const c = document.createElement('canvas');
    c.width = c.height = 16;
    const g = c.getContext('2d', { willReadFrequently: true });
    if (!g) return null;
    g.drawImage(from, 0, 0, 16, 16);
    const r = img.getBoundingClientRect();
    const row = Math.max(0, Math.min(15, Math.round(((y - r.top) / Math.max(r.height, 1)) * 15)));
    const d = g.getImageData(0, row, 16, 1).data;
    let R = 0, G = 0, B = 0;
    for (let i = 0; i < 64; i += 4) { R += d[i]; G += d[i + 1]; B += d[i + 2]; }
    return `rgb(${Math.round(R / 16)}, ${Math.round(G / 16)}, ${Math.round(B / 16)})`;
  } catch { return null; }
}

/** One colour for the whole edge, or null when it isn't one (two books on white, say): a flat strip would show as a line then. */
function colorAt(y: number, ready: () => void): string | null {
  const w = window.innerWidth;
  const cols = [0.06, 0.2, 0.35, 0.5, 0.65, 0.8, 0.94].map((f) => colorAtX(w * f, y, ready));
  return cols.every((c) => c === cols[0]) ? cols[0] : null;
}

const opaque = (el: Element) => {
  const m = getComputedStyle(el).backgroundColor.match(/[\d.]+/g);
  return !!m && (m.length < 4 || Number(m[3]) === 1);
};

/** What is painted at the edge: a photo covering the point (decorative photos ignore hits, so look them up by
 *  position), else the first opaque background under it, front to back. Our own strips don't take part. */
function colorAtX(x: number, y: number, ready: () => void): string {
  const hits = document.elementsFromPoint(x, y);
  const photo = Array.from(document.images).reverse().find((i) => {
    const r = i.getBoundingClientRect();
    return r.width > 0 && r.top <= y && r.bottom > y && r.left <= x && r.right > x && getComputedStyle(i).visibility !== 'hidden' && Number(getComputedStyle(i).opacity) > 0.5;
  });
  for (const el of hits) {
    // Hits come front to back but photos ignore hits, so an element listed before the photo in the page is behind it.
    if (photo && (el.contains(photo) || photo.compareDocumentPosition(el) & Node.DOCUMENT_POSITION_PRECEDING)) continue;
    if (opaque(el)) return getComputedStyle(el).backgroundColor;
  }
  if (photo) {
    const p = photoColor(photo, y, ready);
    if (p) return p;
  }
  for (const el of hits) if (opaque(el)) return getComputedStyle(el).backgroundColor;
  return FALLBACK;
}

export default function SafariEdges() {
  const path = usePathname();

  useEffect(() => {
    if (!window.matchMedia('(max-width: 820px)').matches) return;
    const root = document.documentElement;
    const theme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const was = { theme: theme?.content, html: root.style.background, body: document.body.style.background };
    root.classList.add('gb-edges');

    let raf = 0;
    const paint = () => {
      raf = 0;
      const top = colorAt(8, queue);
      const bottom = colorAt(window.innerHeight - 8, queue);
      root.style.setProperty('--edge-top-background', top ?? 'transparent');
      root.style.setProperty('--edge-bottom-background', bottom ?? 'transparent');
      root.style.background = top ?? FALLBACK;
      document.body.style.background = bottom ?? FALLBACK;
      if (theme) theme.content = top ?? FALLBACK;
    };
    const queue = () => { if (!raf) raf = requestAnimationFrame(paint); };
    paint();
    // A new screen takes a moment to lay out and fade in: read it again once it has.
    const later = [150, 600].map((ms) => window.setTimeout(queue, ms));
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    return () => {
      window.removeEventListener('scroll', queue);
      window.removeEventListener('resize', queue);
      later.forEach(clearTimeout);
      if (raf) cancelAnimationFrame(raf);
      root.classList.remove('gb-edges');
      root.style.removeProperty('--edge-top-background');
      root.style.removeProperty('--edge-bottom-background');
      root.style.background = was.html;
      document.body.style.background = was.body;
      if (theme && was.theme !== undefined) theme.content = was.theme;
    };
  }, [path]);

  return createPortal(
    <>
      <div className="edge-top" aria-hidden="true" />
      <div className="edge-bottom" aria-hidden="true" />
    </>,
    document.body,
  );
}
