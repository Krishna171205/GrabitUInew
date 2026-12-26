'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { HotelIcon } from './HotelIcon';
import s from './hotel.module.css';

/** How long the row rests on each card, and how long it keeps still after a swipe, scroll or tap. */
const REST_MS = 3000;
const AFTER_TOUCH_MS = 5000;
const STILL = '(prefers-reduced-motion: reduce)';

/** The row's own cards, not the copy that lets it loop. */
function cardsOf(el: HTMLElement) {
  return el.querySelectorAll<HTMLElement>(':scope > li:not([data-copy])');
}

/** The distance from one card to the next, the length of a full set, and how many cards a view holds. */
function measure(el: HTMLElement) {
  const cards = cardsOf(el);
  if (cards.length < 2) return null;
  const first = cards[0].getBoundingClientRect();
  const pitch = cards[1].getBoundingClientRect().left - first.left;
  if (pitch <= 0) return null;
  const style = getComputedStyle(el);
  const view = el.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
  const gap = pitch - first.width;
  return { pitch, set: pitch * cards.length, perView: Math.max(1, Math.floor((view + gap + 1) / pitch)) };
}

/**
 * Moves the row by a card or by a view. A looping row first steps between its own cards and
 * their copy, at a point where the two look the same, so it never runs out either way.
 */
function slide(el: HTMLElement, direction: 1 | -1, by: 'card' | 'view', loop: boolean) {
  const behavior = window.matchMedia(STILL).matches ? 'auto' : 'smooth';
  const m = loop ? measure(el) : null;
  if (!m) {
    el.scrollBy({ left: direction * el.clientWidth * 0.8, behavior });
    return;
  }
  const distance = (by === 'card' ? 1 : m.perView) * m.pitch;
  let x = el.scrollLeft;
  // Forward, it steps back once it's a card into the copy rather than at the copy's first card:
  // on a phone the row's edge shows a sliver of the card before, which the very first card
  // doesn't have, so only from the second card on do the two views match.
  if (direction > 0 && x >= m.set + m.pitch - 1) x -= m.set;
  else if (direction < 0 && x - distance < -1) x += m.set;
  if (x !== el.scrollLeft) el.scrollLeft = x;
  el.scrollTo({ left: x + direction * distance, behavior });
}

/**
 * A row of photo cards that moves on its own, a card at a time from right to left, round and
 * round, like the stay guide's. It rests while pointed at, focused from the keyboard, touched,
 * off screen, under a sheet or in a hidden tab; it has a pause button and arrows, and keeps
 * still for anyone whose device asks for less motion. `delay` staggers rows on one page so
 * they don't all step at once.
 */
export function MovingRow({ title, delay = 0, children }: { title: string; delay?: number; children: ReactNode }) {
  const trackId = useId();
  const track = useRef<HTMLUListElement>(null);
  /** Every card shows at once, so there's nothing to move. */
  const [fits, setFits] = useState(false);
  /** It moves and loops: cards out of view, on a device happy with motion. */
  const [loop, setLoop] = useState(false);
  const [paused, setPaused] = useState(false);
  const hold = useRef({ hover: false, focus: false, seen: false, touchedAt: -Infinity });

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const still = window.matchMedia(STILL);
    const check = () => {
      const perView = parseFloat(getComputedStyle(el).getPropertyValue('--per')) || 1;
      const fit = cardsOf(el).length <= perView;
      setFits(fit);
      setLoop(!fit && !still.matches);
    };
    check();
    still.addEventListener('change', check);
    const resize = new ResizeObserver(check);
    resize.observe(el);
    const seen = new IntersectionObserver(
      (entries) => {
        hold.current.seen = entries[entries.length - 1].intersectionRatio >= 0.5;
      },
      { threshold: [0, 0.5, 1] },
    );
    seen.observe(el);
    return () => {
      still.removeEventListener('change', check);
      resize.disconnect();
      seen.disconnect();
    };
  }, []);

  // The copy is for the eye only: the keyboard and screen readers have the real cards.
  useEffect(() => {
    if (!loop) return;
    track.current?.querySelectorAll<HTMLElement>('[data-copy] a, [data-copy] button').forEach((el) => {
      el.tabIndex = -1;
    });
  }, [loop]);

  useEffect(() => {
    const el = track.current;
    if (!loop || paused || !el) return;
    let restFrom = performance.now() + delay;
    const timer = window.setInterval(() => {
      const now = performance.now();
      const { hover, focus, seen, touchedAt } = hold.current;
      const held =
        hover ||
        focus ||
        !seen ||
        document.hidden ||
        now - touchedAt < AFTER_TOUCH_MS ||
        document.querySelector('dialog[open]') !== null;
      if (held) restFrom = Math.max(restFrom, now);
      if (held || now - restFrom < REST_MS) return;
      restFrom = now;
      slide(el, 1, 'card', true);
    }, 250);
    return () => window.clearInterval(timer);
  }, [loop, paused, delay]);

  const touched = () => {
    hold.current.touchedAt = performance.now();
  };

  function page(direction: 1 | -1) {
    const el = track.current;
    if (!el) return;
    touched();
    slide(el, direction, 'view', loop);
  }

  return (
    <div className={s.moving}>
      <div className={s.rowHead}>
        <h3 className={s.h3}>{title}</h3>
        <div className={s.rowArrows} hidden={fits}>
          {loop && (
            <button
              type="button"
              className={s.rowArrow}
              aria-label={paused ? `Play ${title}` : `Pause ${title}`}
              onClick={() => setPaused((was) => !was)}
            >
              <HotelIcon name={paused ? 'play' : 'pause'} />
            </button>
          )}
          <button type="button" className={s.rowArrow} aria-label="Previous" aria-controls={trackId} onClick={() => page(-1)}>
            <HotelIcon name="back" />
          </button>
          <button type="button" className={s.rowArrow} aria-label="Next" aria-controls={trackId} onClick={() => page(1)}>
            <HotelIcon name="chevron" />
          </button>
        </div>
      </div>
      <ul
        ref={track}
        id={trackId}
        className={s.movingTrack}
        aria-label={title}
        onPointerEnter={(event) => {
          if (event.pointerType === 'mouse') hold.current.hover = true;
        }}
        onPointerLeave={(event) => {
          if (event.pointerType === 'mouse') hold.current.hover = false;
        }}
        onPointerDown={touched}
        onWheel={touched}
        onKeyDown={touched}
        onFocus={(event) => {
          hold.current.focus = event.target.matches(':focus-visible');
        }}
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) hold.current.focus = false;
        }}
      >
        {children}
        {loop && (
          <li data-copy="" className={s.movingCopy} aria-hidden="true">
            <ul>{children}</ul>
          </li>
        )}
      </ul>
    </div>
  );
}
