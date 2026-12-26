'use client';

import Link from 'next/link';
import { useCallback, useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { glimpseOf, type GlimpseGo } from '@/lib/hotel/glimpse';
import { hotelClock } from '@/lib/hotel/hours';
import { HotelIcon } from './HotelIcon';
import { useHotel } from './HotelProvider';
import { useNow } from './useStay';
import s from './hotel.module.css';

/** How long each slide rests, and how long the slides keep still after a swipe, scroll or tap. */
const REST_MS = 4000;
const AFTER_TOUCH_MS = 6000;
const STILL = '(prefers-reduced-motion: reduce)';

function onStillChange(change: () => void) {
  const query = window.matchMedia(STILL);
  query.addEventListener('change', change);
  return () => query.removeEventListener('change', change);
}

/** Whether the device asks for less motion. The server says yes: nothing moves before the page runs. */
function useStill() {
  return useSyncExternalStore(onStillChange, () => window.matchMedia(STILL).matches, () => true);
}

/** A whole slide as one tap: a page of the guide, a part of the home screen, or a request's sheet. */
function SlideTap({ go, photo, children }: { go: GlimpseGo; photo: boolean; children: ReactNode }) {
  const { base, openRequest } = useHotel();
  const kind = photo ? 'photo' : 'art';
  if ('href' in go)
    return (
      <Link href={`${base}/${go.href}`} className={s.glimpseCard} data-kind={kind}>
        {children}
      </Link>
    );
  if ('anchor' in go)
    return (
      <a href={`#${go.anchor}`} className={s.glimpseCard} data-kind={kind}>
        {children}
      </a>
    );
  return (
    <button type="button" className={s.glimpseCard} data-kind={kind} onClick={() => openRequest(go.request)}>
      {children}
    </button>
  );
}

/**
 * Everything the guide offers, a slide at a time: what's on now, food to the room, settling
 * in, services, places around and asking the team. It moves on by itself and rests while
 * pointed at, focused from the keyboard, touched, off screen, under a sheet or in a hidden
 * tab; it has a pause button, and keeps still for anyone whose device asks for less motion.
 */
export function Glimpse() {
  const { hotel } = useHotel();
  const now = useNow(60_000);
  const slides = glimpseOf(hotel, now === null ? null : hotelClock(now, hotel.timeZone).minutes);
  const count = slides.length;
  const trackId = useId();
  const track = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const still = useStill();
  const hold = useRef({ hover: false, focus: false, seen: true, touchedAt: -Infinity });

  const goTo = useCallback(
    (index: number) => {
      const el = track.current;
      if (!el || count === 0) return;
      const to = ((index % count) + count) % count;
      el.scrollTo({ left: to * el.clientWidth, behavior: window.matchMedia(STILL).matches ? 'auto' : 'smooth' });
    },
    [count],
  );

  // The dots follow the slide in view, however it got there; and the slides know when they're seen.
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let frame = 0;
    const sync = () => {
      frame = 0;
      setActive(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(sync);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    const seen = new IntersectionObserver(
      (entries) => {
        hold.current.seen = entries[entries.length - 1].intersectionRatio >= 0.5;
      },
      { threshold: [0, 0.5, 1] },
    );
    seen.observe(el);
    return () => {
      el.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
      seen.disconnect();
    };
  }, []);

  useEffect(() => {
    const el = track.current;
    if (!el || paused || still || count < 2) return;
    let restFrom = performance.now();
    const timer = window.setInterval(() => {
      const t = performance.now();
      const { hover, focus, seen, touchedAt } = hold.current;
      const held =
        hover ||
        focus ||
        !seen ||
        document.hidden ||
        t - touchedAt < AFTER_TOUCH_MS ||
        document.querySelector('dialog[open]') !== null;
      if (held) restFrom = t;
      if (held || t - restFrom < REST_MS) return;
      restFrom = t;
      goTo(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)) + 1);
    }, 250);
    return () => window.clearInterval(timer);
  }, [paused, still, count, goTo]);

  const touched = () => {
    hold.current.touchedAt = performance.now();
  };
  const current = Math.min(active, count - 1);

  return (
    <section className={s.glimpse} aria-roledescription="carousel" aria-label="At a glance">
      <div
        ref={track}
        id={trackId}
        className={s.glimpseTrack}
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
        {slides.map((slide, i) => (
          <div
            key={slide.key}
            className={s.glimpseSlide}
            role="group"
            aria-roledescription="slide"
            aria-label={`${i + 1} of ${count}`}
          >
            <SlideTap go={slide.go} photo={Boolean(slide.photo)}>
              {slide.photo ? (
                <img
                  className={s.glimpseImg}
                  src={slide.photo.src}
                  alt=""
                  width={slide.photo.w}
                  height={slide.photo.h}
                  loading={i < 2 ? 'eager' : 'lazy'}
                  decoding="async"
                  draggable={false}
                />
              ) : (
                <span className={s.glimpseArt} aria-hidden="true">
                  <HotelIcon name={slide.icon} />
                </span>
              )}
              <span className={s.glimpseTag}>{slide.tag}</span>
              {slide.photo?.caption && <span className={s.glimpseCaption}>{slide.photo.caption}</span>}
              <span className={s.glimpseText}>
                <span className={s.glimpseTitle}>{slide.title}</span>
                <span className={s.glimpseDetail}>{slide.detail}</span>
              </span>
              <span className={s.glimpseGo}>
                {slide.action}
                <HotelIcon name="chevron" />
              </span>
            </SlideTap>
          </div>
        ))}
      </div>

      {count > 1 && (
        <div className={s.glimpseBar}>
          <button
            type="button"
            className={`${s.glimpseCtl} ${s.glimpseArrow}`}
            aria-label="Previous slide"
            aria-controls={trackId}
            onClick={() => {
              touched();
              goTo(current - 1);
            }}
          >
            <HotelIcon name="back" />
          </button>
          <div className={s.glimpseDots}>
            {slides.map((slide, i) => (
              <button
                key={slide.key}
                type="button"
                className={s.glimpseDot}
                aria-label={`Slide ${i + 1}: ${slide.tag}`}
                aria-current={i === current ? 'true' : undefined}
                aria-controls={trackId}
                onClick={() => {
                  touched();
                  goTo(i);
                }}
              />
            ))}
          </div>
          {!still && (
            <button
              type="button"
              className={s.glimpseCtl}
              aria-label={paused ? 'Play the slides' : 'Pause the slides'}
              onClick={() => setPaused((was) => !was)}
            >
              <HotelIcon name={paused ? 'play' : 'pause'} />
            </button>
          )}
          <button
            type="button"
            className={`${s.glimpseCtl} ${s.glimpseArrow}`}
            aria-label="Next slide"
            aria-controls={trackId}
            onClick={() => {
              touched();
              goTo(current + 1);
            }}
          >
            <HotelIcon name="chevron" />
          </button>
        </div>
      )}
    </section>
  );
}
