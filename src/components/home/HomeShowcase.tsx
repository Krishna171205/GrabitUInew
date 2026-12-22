'use client';

/**
 * Automatic editorial showcase carousel on /home right after the hero video.
 * Inspired by The Hims Cafe – Knowledge Park StudioShowcase: full-bleed photos,
 * category filters (All / Offers / Food / Cafés), scroll-snap with the next slide peeking, desktop arrows,
 * and dots. It moves on by itself only while on screen; hover or focus holds it, and a swipe, a filter, a dot or
 * an arrow stops it for good.
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import s from './HomeShowcase.module.css';

export type HomeSlideKind = 'offer' | 'food' | 'cafe';

export type HomeShowcaseSlide = {
  id: string;
  kind: HomeSlideKind;
  badge: string;
  headline: string;
  sub: string;
  imageUrl: string;
  href: string;
  cta: string;
  meta?: string;
};

type FilterKey = 'all' | HomeSlideKind;

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: 'all', label: 'All' },
  { key: 'offer', label: 'Offers' },
  { key: 'food', label: 'Food & drinks' },
  { key: 'cafe', label: 'Cafés' },
];

// Long enough to read a slide's few words and look at it (NN/g: about a second per three words, plus the picture).
const AUTO_MS = 5000;

const reducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Where the track must scroll to for a slide to sit at its snap point (its start, past the track's scroll padding). */
function slideLeft(track: HTMLElement, slide: HTMLElement) {
  const pad = parseFloat(getComputedStyle(track).scrollPaddingLeft) || 0;
  return track.scrollLeft + slide.getBoundingClientRect().left - track.getBoundingClientRect().left - pad;
}

export default function HomeShowcase({
  slides,
  variant = 'section',
}: {
  slides: HomeShowcaseSlide[];
  /** 'section' is a section of its own (the phone's, under the hero card); 'desktop-embedded' docks inside the
      desktop hero canvas. */
  variant?: 'section' | 'desktop-embedded';
}) {
  const [filter, setFilter] = useState<FilterKey>('all');
  const [active, setActive] = useState(0);
  // It moves on by itself only while it is on screen, and never again once the guest has taken it over (a swipe,
  // a filter, a dot, an arrow): a slide moving away under someone reading it is the classic carousel complaint.
  const [seen, setSeen] = useState(false);
  const [taken, setTaken] = useState(false);
  const wrapRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLUListElement>(null);
  const pausedRef = useRef(false); // hovered or focused: held, not stopped
  const activeRef = useRef(0);
  activeRef.current = active;
  const titleId = useId();

  const visible = useMemo(
    () => (filter === 'all' ? slides : slides.filter((x) => x.kind === filter)),
    [slides, filter],
  );

  // Available filter pills (only show categories that have slides).
  const filters = useMemo(
    () => FILTERS.filter((f) => f.key === 'all' || slides.some((x) => x.kind === f.key)),
    [slides],
  );

  const goTo = useCallback(
    (idx: number, instant = false) => {
      const el = trackRef.current;
      if (!el || visible.length === 0) return;
      const clamped = ((idx % visible.length) + visible.length) % visible.length;
      const child = el.children[clamped] as HTMLElement | undefined;
      if (!child) return;
      el.scrollTo({ left: slideLeft(el, child), behavior: instant || reducedMotion() ? 'instant' : 'smooth' });
      setActive(clamped);
    },
    [visible.length],
  );
  const take = () => setTaken(true);

  // Reset to first slide on filter switch.
  useEffect(() => {
    goTo(0, true);
  }, [filter, goTo]);

  // Keep the dots in step with a swipe or a trackpad scroll.
  useEffect(() => {
    const el = trackRef.current;
    if (!el) return;
    let raf = 0;
    const sync = () => {
      raf = 0;
      const children = [...el.children] as HTMLElement[];
      let best = 0;
      let minDist = Infinity;
      children.forEach((child, i) => {
        const d = Math.abs(slideLeft(el, child) - el.scrollLeft);
        if (d < minDist) {
          minDist = d;
          best = i;
        }
      });
      setActive(best);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(sync);
    };
    el.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      el.removeEventListener('scroll', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [visible.length]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting), { threshold: 0.6 });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Automatic progression: on screen, not taken over, not held (hover, focus), tab shown, motion not reduced.
  useEffect(() => {
    if (visible.length < 2 || !seen || taken || reducedMotion()) return;
    const id = window.setInterval(() => {
      if (pausedRef.current || document.hidden) return;
      goTo(activeRef.current + 1);
    }, AUTO_MS);
    return () => window.clearInterval(id);
  }, [visible.length, seen, taken, goTo]);

  if (slides.length === 0) return null;

  const isDesktopEmbed = variant === 'desktop-embedded';
  const wrapClass = isDesktopEmbed ? `${s.wrap} ${s.wrapEmbeddedDesktop}` : `${s.wrap} ${s.wrapSection}`;

  const filterBar = filters.length > 2 && (
    <div className={s.filters} role="group" aria-label="Show">
      {filters.map((f) => (
        <button
          key={f.key}
          type="button"
          aria-pressed={filter === f.key}
          className={s.filter}
          data-on={filter === f.key ? '' : undefined}
          onClick={() => {
            take();
            setFilter(f.key);
          }}
        >
          {f.label}
        </button>
      ))}
    </div>
  );

  return (
    <section
      ref={wrapRef}
      className={wrapClass}
      aria-labelledby={titleId}
      onMouseEnter={() => (pausedRef.current = true)}
      onMouseLeave={() => (pausedRef.current = false)}
      onFocus={() => (pausedRef.current = true)}
      onBlur={() => (pausedRef.current = false)}
    >
      <div className={s.head}>
        <div className={s.headLeft}>
          <div className={s.titleRow}>
            {/* As the page's other sections head themselves (Browse by craving), on the phone. */}
            <h2 id={titleId} className={isDesktopEmbed ? s.title : `${s.title} gb-serif`}>
              {isDesktopEmbed ? 'Live offers, food & cafés' : 'Offers, food & cafés'}
            </h2>
            {isDesktopEmbed && <p className={s.sub}>Handpicked deals and favourites around campus</p>}
          </div>
          {isDesktopEmbed && filterBar}
        </div>

        <div className={s.controls}>
          <Link href="/explore" className={s.seeAll}>
            See all
          </Link>
          {visible.length > 1 && (
            <div className={s.arrows}>
              <button
                type="button"
                className={s.arrow}
                aria-label="Previous highlight"
                onClick={() => {
                  take();
                  goTo(active - 1);
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M15 18l-6-6 6-6" />
                </svg>
              </button>
              <button
                type="button"
                className={s.arrow}
                aria-label="Next highlight"
                onClick={() => {
                  take();
                  goTo(active + 1);
                }}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M9 18l6-6-6-6" />
                </svg>
              </button>
            </div>
          )}
        </div>
      </div>

      {!isDesktopEmbed && filterBar}

      <div className={s.shell}>
        {/* A finger or a trackpad on it is the guest taking it over. */}
        <ul ref={trackRef} className={s.track} onPointerDown={take} onWheel={(e) => e.deltaX !== 0 && take()}>
          {visible.map((sl, i) => (
            <li key={sl.id} className={s.item}>
              <Link href={sl.href} className={s.card}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={sl.imageUrl}
                  alt={sl.headline}
                  className={s.img}
                  loading={i < 4 ? 'eager' : 'lazy'}
                  decoding="async"
                  draggable={false}
                />
                <span className={s.shade} aria-hidden="true" />
                <span
                  className={`${s.tag} ${
                    sl.kind === 'offer' ? s.tagOffer : sl.kind === 'cafe' ? s.tagCafe : s.tagFood
                  }`}
                >
                  {sl.badge}
                </span>
                {sl.meta && <span className={s.metaPill}>{sl.meta}</span>}
                <div className={s.body}>
                  <div className={s.copy}>
                    <b className={s.headline}>{sl.headline}</b>
                    <small className={s.caption}>{sl.sub}</small>
                  </div>
                  <span className={s.cta} aria-hidden="true">
                    {sl.cta}
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 12h14M13 5l7 7-7 7" />
                    </svg>
                  </span>
                </div>
              </Link>
            </li>
          ))}
        </ul>

        {visible.length > 1 && (
          <div className={s.dots} role="group" aria-label="Slides">
            {visible.map((sl, i) => (
              <button
                key={sl.id}
                type="button"
                aria-current={i === active || undefined}
                aria-label={`Slide ${i + 1} of ${visible.length}: ${sl.headline}`}
                className={s.dot}
                data-on={i === active ? '' : undefined}
                onClick={() => {
                  take();
                  goTo(i);
                }}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
