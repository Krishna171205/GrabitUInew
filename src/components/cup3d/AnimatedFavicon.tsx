'use client';
import { useEffect, useRef } from 'react';
import GrabbitCup3D from './GrabbitCup3D';

// Sampling the WebGL canvas into the tab icon a few times a second reads as a
// spin without the cost (or tab-throttling risk) of doing it every frame.
const CAPTURE_MS = 130;

/**
 * Mounted once, site-wide: renders the cup into an off-screen canvas and
 * pushes its frames onto the real <link rel="icon">, so the browser tab shows
 * the same rotating cup as the on-page 3D spots.
 */
export default function AnimatedFavicon() {
  const hostRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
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
  }, []);

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      style={{ position: 'fixed', top: 0, left: 0, width: 48, height: 48, opacity: 0, pointerEvents: 'none', zIndex: -1 }}
    >
      <GrabbitCup3D variant="favicon" interactive={false} />
    </div>
  );
}
