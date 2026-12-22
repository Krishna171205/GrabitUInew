'use client';

import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { StayIcon } from './StayIcon';
import { ShowMore } from './StayDialog';
import s from './stay.module.css';

/** How long a moving row rests on each card, and how long it keeps still after a swipe, scroll or tap. */
const REST_MS = 3000;
const AFTER_TOUCH_MS = 4000;
const STILL = '(prefers-reduced-motion: reduce)';

/** The row's own cards, not the copy that lets a moving row loop. */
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
 * Moves a row by a card or by a view. A looping row first steps between its own cards and
 * their copy, at a point where the two look the same, so it never runs out either way.
 */
function slide(el: HTMLElement, direction: 1 | -1, by: 'card' | 'view', loop: boolean) {
  const behavior = window.matchMedia(STILL).matches ? 'auto' : 'smooth';
  const m = loop ? measure(el) : null;
  if (!m) {
    el.scrollBy({ left: direction * el.clientWidth, behavior });
    return;
  }
  const distance = (by === 'card' ? 1 : m.perView) * m.pitch;
  let x = el.scrollLeft;
  // Forward, it steps back once it is a card into the copy rather than at the copy's first
  // card: on a phone the row's edge shows a sliver of the card before, which the very first
  // card doesn't have, so only from the second card on do the two views match.
  if (direction > 0 && x >= m.set + m.pitch - 1) x -= m.set;
  else if (direction < 0 && x - distance < -1) x += m.set;
  if (x !== el.scrollLeft) el.scrollLeft = x;
  el.scrollTo({ left: x + direction * distance, behavior });
}

/**
 * A row of cards that scrolls sideways: swiped on phones, paged with the arrows on wider
 * screens. The arrows go when everything fits. A long row can also open as a list.
 */
export function StayCarousel({
  heading,
  lede,
  id,
  inColumn = false,
  wide = false,
  auto = false,
  all,
  children,
}: {
  heading: string;
  lede?: string;
  /** The section's id, for the page's menu to link to. */
  id?: string;
  /** Sits in the narrow column beside the card, so shows fewer cards at a time. */
  inColumn?: boolean;
  /** Its photos are wide (4:3), so a phone shows fewer at a time. */
  wide?: boolean;
  /**
   * Moves on its own, a card at a time from right to left, round and round. It rests while
   * pointed at, focused from the keyboard, touched, off screen or under a dialog, and has a
   * pause button. It keeps still for anyone whose device asks for reduced motion.
   */
  auto?: boolean;
  /** Everything in the row as a list, in a dialog behind "Show all". */
  all?: { label: string; content: ReactNode };
  children: ReactNode;
}) {
  const headingId = useId();
  const track = useRef<HTMLUListElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });
  /** Every card shows at once, so there is nothing to move. */
  const [fits, setFits] = useState(false);
  /** It moves and loops: asked to, with cards out of view, on a device happy with motion. */
  const [loop, setLoop] = useState(false);
  const [paused, setPaused] = useState(false);
  const hold = useRef({ hover: false, focus: false, seen: false, touchedAt: -Infinity });

  useEffect(() => {
    const el = track.current;
    if (!el) return;
    const update = () =>
      setEdges({ start: el.scrollLeft <= 2, end: el.scrollLeft + el.clientWidth >= el.scrollWidth - 2 });
    update();
    el.addEventListener('scroll', update, { passive: true });
    const resize = new ResizeObserver(update);
    resize.observe(el);
    return () => {
      el.removeEventListener('scroll', update);
      resize.disconnect();
    };
  }, []);

  useEffect(() => {
    const el = track.current;
    if (!auto || !el) return;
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
  }, [auto]);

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
    let restFrom = performance.now();
    const timer = window.setInterval(() => {
      const now = performance.now();
      const { hover, focus, seen, touchedAt } = hold.current;
      const held =
        hover || focus || !seen || document.hidden || now - touchedAt < AFTER_TOUCH_MS || !!document.querySelector('dialog[open]');
      if (held) restFrom = now;
      if (held || now - restFrom < REST_MS) return;
      restFrom = now;
      slide(el, 1, 'card', true);
    }, 250);
    return () => window.clearInterval(timer);
  }, [loop, paused]);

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
    <section id={id} className={s.sec} aria-labelledby={headingId}>
      <div className={s.carHead}>
        <div>
          <h2 id={headingId} className={s.h2}>
            {heading}
          </h2>
          {lede && <p className={s.lede}>{lede}</p>}
        </div>
        <div className={s.carTools}>
          {all && (
            <ShowMore look="small" label={all.label} title={heading}>
              {all.content}
            </ShowMore>
          )}
          {auto && !fits && (
            <button
              type="button"
              className={`${s.arrow} ${s.playBtn}`}
              aria-label={paused ? 'Play' : 'Pause'}
              title={paused ? 'Play' : 'Pause'}
              onClick={() => setPaused((was) => !was)}
            >
              <StayIcon name={paused ? 'play' : 'pause'} />
            </button>
          )}
          {(loop || !(edges.start && edges.end)) && (
            <div className={s.arrows}>
              <button
                type="button"
                className={s.arrow}
                aria-label="Previous"
                disabled={!loop && edges.start}
                onClick={() => page(-1)}
              >
                <StayIcon name="back" />
              </button>
              <button type="button" className={s.arrow} aria-label="Next" disabled={!loop && edges.end} onClick={() => page(1)}>
                <StayIcon name="chevron" />
              </button>
            </div>
          )}
        </div>
      </div>
      <ul
        ref={track}
        className={[s.track, inColumn && s.trackCol, wide && s.trackWide].filter(Boolean).join(' ')}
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
          <li data-copy="" className={s.copies} aria-hidden="true">
            <ul>{children}</ul>
          </li>
        )}
      </ul>
    </section>
  );
}
