'use client';
/**
 * Seamless colour behind Safari's status bar and bottom toolbar (technique: joshpuckett.me/seamless-mobile-safari).
 * Safari paints the colour of thin fixed strips on each edge behind its chrome, so two 12px strips (5px of each
 * showing) carry the page's real top and bottom colours, read off the page as it scrolls. The same two colours go
 * on <html> (top) and <body> (bottom) and the theme-color tag, and the viewport reaches under the chrome
 * (viewport-fit=cover). Phones only, and only mounted for the outlet addresses.
 */
import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { usePathname } from 'next/navigation';

const FALLBACK = '#ffffff';

/** The first opaque background under the point, front to back; our own strips don't take part (pointer-events: none). */
function colorAt(y: number): string {
  for (const el of document.elementsFromPoint(window.innerWidth / 2, y)) {
    const c = getComputedStyle(el).backgroundColor;
    const m = c.match(/[\d.]+/g);
    if (m && (m.length < 4 || Number(m[3]) === 1)) return c;
  }
  return FALLBACK;
}

export default function SafariEdges() {
  const path = usePathname();

  useEffect(() => {
    if (!window.matchMedia('(max-width: 820px)').matches) return;
    const root = document.documentElement;
    const meta = document.querySelector<HTMLMetaElement>('meta[name="viewport"]');
    const theme = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const was = { viewport: meta?.content, theme: theme?.content, html: root.style.background, body: document.body.style.background };
    if (meta && !meta.content.includes('viewport-fit')) meta.content += ', viewport-fit=cover';
    root.classList.add('gb-edges');

    let raf = 0;
    const paint = () => {
      raf = 0;
      const top = colorAt(8);
      const bottom = colorAt(window.innerHeight - 8);
      root.style.setProperty('--edge-top-background', top);
      root.style.setProperty('--edge-bottom-background', bottom);
      root.style.background = top;
      document.body.style.background = bottom;
      if (theme) theme.content = top;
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
      if (meta && was.viewport !== undefined) meta.content = was.viewport;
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
