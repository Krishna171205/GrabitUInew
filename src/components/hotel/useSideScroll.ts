'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

export type SideScroll = {
  /** Whether there's more than fits, so the arrows and the bar are worth showing. */
  more: boolean;
  atStart: boolean;
  atEnd: boolean;
  /** Where the visible part sits along the whole row, in percent, for a little progress bar. */
  thumb: { left: number; width: number };
};

const START: SideScroll = { more: false, atStart: true, atEnd: true, thumb: { left: 0, width: 100 } };

/**
 * A row that slides sideways only when the guest moves it: swiped, scrolled, or stepped with
 * the arrows, never by itself. Tells the arrows when they're at an end.
 */
export function useSideScroll<T extends HTMLElement>() {
  const ref = useRef<T>(null);
  const [state, setState] = useState<SideScroll>(START);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      const { scrollLeft, scrollWidth, clientWidth } = el;
      const room = scrollWidth - clientWidth;
      setState({
        more: room > 2,
        atStart: scrollLeft <= 2,
        atEnd: scrollLeft >= room - 2,
        thumb: { left: (scrollLeft / scrollWidth) * 100, width: (clientWidth / scrollWidth) * 100 },
      });
    };
    const soon = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    el.addEventListener('scroll', soon, { passive: true });
    const resized = new ResizeObserver(soon);
    resized.observe(el);
    return () => {
      el.removeEventListener('scroll', soon);
      resized.disconnect();
      cancelAnimationFrame(frame);
    };
  }, []);

  /** Moves most of a view's width along, so the last tile in view stays as the guide. */
  const step = useCallback((direction: 1 | -1) => {
    const el = ref.current;
    if (!el) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollBy({ left: direction * el.clientWidth * 0.8, behavior: still ? 'auto' : 'smooth' });
  }, []);

  return { ref, ...state, step };
}
