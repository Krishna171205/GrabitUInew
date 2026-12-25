'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import { HotelIcon } from './HotelIcon';
import s from './hotel.module.css';

/**
 * A row of place cards that scrolls sideways: swiped on phones, paged with the arrows on
 * wider screens, where an arrow fades out at its end of the row. `children` are the
 * row's <li> items.
 */
export function HotelRail({ heading, children }: { heading: string; children: ReactNode }) {
  const track = useRef<HTMLUListElement>(null);
  const [ends, setEnds] = useState({ start: true, end: false });

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let frame = 0;
    const measure = () => {
      frame = 0;
      setEnds({ start: el.scrollLeft < 4, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 4 });
    };
    const onChange = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    el.addEventListener('scroll', onChange, { passive: true });
    window.addEventListener('resize', onChange);
    return () => {
      cancelAnimationFrame(frame);
      el.removeEventListener('scroll', onChange);
      window.removeEventListener('resize', onChange);
    };
  }, []);

  function page(direction: 1 | -1) {
    const el = track.current;
    if (!el) return;
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    el.scrollBy({ left: direction * el.clientWidth * 0.9, behavior: still ? 'auto' : 'smooth' });
  }

  return (
    <div className={s.rail}>
      <div className={s.railHead}>
        <h3 className={s.railTitle}>{heading}</h3>
        <div className={s.railBtns}>
          <button
            type="button"
            className={s.railBtn}
            onClick={() => page(-1)}
            disabled={ends.start}
            aria-label={`Back through ${heading.toLowerCase()}`}
          >
            <HotelIcon name="back" />
          </button>
          <button
            type="button"
            className={s.railBtn}
            onClick={() => page(1)}
            disabled={ends.end}
            aria-label={`More ${heading.toLowerCase()}`}
          >
            <HotelIcon name="chevron" />
          </button>
        </div>
      </div>
      <ul ref={track} className={s.track}>
        {children}
      </ul>
    </div>
  );
}
