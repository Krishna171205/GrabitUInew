'use client';
import { useEffect, useRef, useState } from 'react';
import { BRAND_FAVICON, brandSlugForHost } from '@/lib/cafeSkin';
import GrabbitCup3D from './GrabbitCup3D';

// Sampling the WebGL canvas into the tab icon a few times a second reads as a
// spin without the cost (or tab-throttling risk) of doing it every frame.
const CAPTURE_MS = 130;
// On a cafe's landing, how long after its welcome the cup waits (then for an idle moment).
const AFTER_WELCOME_MS = 2500;

/**
 * Mounted once, site-wide: renders the cup into an off-screen canvas and
 * pushes its frames onto the real <link rel="icon">, so the browser tab shows
 * the same rotating cup as the on-page 3D spots.
 */
export default function AnimatedFavicon() {
  const hostRef = useRef<HTMLDivElement>(null);
  // On a cafe's own address the tab shows that cafe's icon, not the Grabbit cup.
  const [brandIcon, setBrandIcon] = useState<{ svg: string; png: string } | null>(null);

  useEffect(() => {
    const slug = brandSlugForHost(window.location.host);
    const icon = slug ? BRAND_FAVICON[slug] : undefined;
    if (!icon) return;
    setBrandIcon(icon);
    // Next swaps in a fresh <link rel="icon"> on route changes, so keep re-applying ours.
    const apply = () => {
      document.querySelectorAll<HTMLLinkElement>('link[rel="icon"], link[rel="apple-touch-icon"]').forEach((l) => {
        const href = l.rel === 'icon' && l.type === 'image/svg+xml' ? icon.svg : icon.png;
        if (l.getAttribute('href') !== href) { l.type = href === icon.svg ? 'image/svg+xml' : 'image/png'; l.removeAttribute('sizes'); l.href = href; }
      });
    };
    apply();
    const mo = new MutationObserver(apply);
    mo.observe(document.head, { childList: true, subtree: true, attributes: true, attributeFilter: ['href'] });
    return () => mo.disconnect();
  }, []);

  // The cup is decoration, so it waits for the page to load. A cafe's landing (.rm-c) opens with a 3D welcome
  // of its own (its mascot pops up and jumps): there the cup waits till that's over and the browser is idle,
  // so the two don't fight over the main thread and the GPU while it plays.
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    let t = 0;
    let idle = 0;
    const go = () => setSettled(true);
    const start = () => {
      if (!document.querySelector('.rm-c')) return go();
      const wait = () => {
        if (document.querySelector('.rm-intro')) t = window.setTimeout(wait, 400);
        else
          t = window.setTimeout(() => {
            if ('requestIdleCallback' in window) idle = window.requestIdleCallback(go, { timeout: 4000 });
            else go();
          }, AFTER_WELCOME_MS);
      };
      wait();
    };
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, { once: true });
    return () => {
      window.removeEventListener('load', start);
      window.clearTimeout(t);
      if (idle) window.cancelIdleCallback(idle);
    };
  }, []);

  useEffect(() => {
    if (brandIcon || !settled) return; // cup is not rendered on a cafe's own address
    let cancelled = false;
    let findCanvasFrame: number;
    let timer: ReturnType<typeof setInterval> | undefined;

    // The scene mounts async (dynamic import + IntersectionObserver), so the
    // <canvas> isn't there on first paint - keep checking until it is.
    const waitForCanvas = () => {
      if (cancelled) return;
      const canvas = hostRef.current?.querySelector('canvas');
      if (!canvas) {
        findCanvasFrame = requestAnimationFrame(waitForCanvas);
        return;
      }
      timer = setInterval(() => {
        // Re-queried every tick rather than captured once: Next.js swaps in a
        // brand new <link rel="icon"> element on every client-side route change
        // (metadata resolves per segment), so a reference grabbed once at mount
        // goes stale after the first navigation - every write after that lands
        // on a detached node the tab never shows again, and the icon freezes.
        const link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
        if (!link) return;
        try {
          const frame = canvas.toDataURL('image/png');
          // useGLTF suspends the whole scene until the model downloads and parses,
          // so the canvas exists (and this loop starts) well before anything is
          // actually drawn into it - every tick until then encodes to a tiny,
          // near-empty transparent PNG. Pushing that as the tab icon is what shows
          // up as a browser's generic fallback glyph instead of the real logo.
          // Real cup frames run several KB; skip anything under this and keep the
          // static logo until the first real frame lands.
          if (frame.length > 2000) link.href = frame;
        } catch {
          // Not ready yet on this tick - next interval will catch it.
        }
      }, CAPTURE_MS);
    };
    findCanvasFrame = requestAnimationFrame(waitForCanvas);

    return () => {
      cancelled = true;
      cancelAnimationFrame(findCanvasFrame);
      if (timer) clearInterval(timer);
    };
  }, [brandIcon, settled]);

  if (brandIcon) return null;
  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      style={{ position: 'fixed', top: 0, left: 0, width: 48, height: 48, opacity: 0, pointerEvents: 'none', zIndex: -1 }}
    >
      {settled && <GrabbitCup3D variant="favicon" interactive={false} />}
    </div>
  );
}
