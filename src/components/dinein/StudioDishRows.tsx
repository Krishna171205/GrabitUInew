'use client';
/**
 * The studio landing's dish rows, after the cafe's own site (The Hims Cafe's, thehims.cafe):
 * - "Explore more": a row of photo tiles, one per section of the menu, each opening the menu at its section;
 * - "Top picks": the cafe's own picks as cards (photo, veg mark, name, price and View), which step along by
 *   themselves, a dot for each stop. A pick opens its dish over the menu: View is its one control, and it
 *   stretches over the whole card, so a tap anywhere on the card works.
 * The picks step along only while the row is on screen and nobody is touching, pointing at or tabbing
 * through it, and not at all under reduced motion.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { inr } from '@/components/gb/format';
import { DishPhoto, reducedMotion, type Dish } from './ramyunKit';
import type { MenuSection, Place, PlaceStart } from './RamyunHome';

const STEP_MS = 3600;

type Kind = 'veg' | 'non' | 'egg';
const kindOf = (d: Dish): Kind | null =>
  (d.dietary ?? []).includes('contains_egg') || (d.allergens ?? []).includes('eggs')
    ? 'egg'
    : d.is_veg === true
      ? 'veg'
      : d.is_veg === false
        ? 'non'
        : null;
const KIND_LABEL: Record<Kind, string> = { veg: 'Vegetarian', non: 'Non-vegetarian', egg: 'Contains egg' };

/** A row's heading, styled as the landing's other section titles are (between two rules in a cafe's own look). */
function RowTitle({ id, children }: { id: string; children: string }) {
  return (
    <h2 id={id} className="rm-s-title">
      {children}
    </h2>
  );
}

export function StudioDishRows({
  explore,
  picks,
  onOpen,
}: {
  explore: MenuSection[];
  picks: Dish[];
  onOpen: (place: Place, el: HTMLElement, from?: PlaceStart) => void;
}) {
  if (explore.length === 0 && picks.length === 0) return null;
  return (
    <div className="rm-dr">
      {explore.length > 0 && (
        <section className="rm-dr-sec" aria-labelledby="rm-dr-explore">
          <RowTitle id="rm-dr-explore">Explore more</RowTitle>
          <ul className="rm-dr-cats">
            {explore.map((s) => (
              <li key={s.group}>
                <button
                  type="button"
                  className="rm-dr-cat"
                  data-opens=""
                  onClick={(e) => onOpen('menu', e.currentTarget, { group: s.group })}
                >
                  <DishPhoto dish={s.dish} variant="card" className="rm-dr-cat-ph" />
                  <span className="rm-dr-cat-name">{s.label}</span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}
      {picks.length > 0 && <TopPicks picks={picks} onOpen={onOpen} />}
    </div>
  );
}

function TopPicks({ picks, onOpen }: { picks: Dish[]; onOpen: (place: Place, el: HTMLElement, from?: PlaceStart) => void }) {
  const track = useRef<HTMLUListElement>(null);
  // Where the row can come to rest: at each card, as far as the row scrolls (the last few share the end).
  const [stops, setStops] = useState<number[]>([0]);
  const [active, setActive] = useState(0);
  const live = useRef({ stops, active, held: false, seen: false });
  live.current.stops = stops;
  live.current.active = active;

  const measure = useCallback(() => {
    const el = track.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const pad = parseFloat(getComputedStyle(el).paddingLeft) || 0;
    const out: number[] = [];
    for (const li of el.children as HTMLCollectionOf<HTMLElement>) {
      const at = Math.min(Math.max(0, li.offsetLeft - el.offsetLeft - pad), max);
      if (!out.length || at - out[out.length - 1] > 4) out.push(at);
    }
    setStops(out.length ? out : [0]);
  }, []);

  useEffect(() => {
    measure();
    const el = track.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [measure, picks.length]);

  // The dot follows the row, however it was moved.
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let raf = 0;
    const sync = () => {
      raf = 0;
      const s = live.current.stops;
      let best = 0;
      for (let i = 1; i < s.length; i++) if (Math.abs(s[i] - el.scrollLeft) < Math.abs(s[best] - el.scrollLeft)) best = i;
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
  }, []);

  const goTo = useCallback((i: number) => {
    const el = track.current;
    const s = live.current.stops;
    if (!el || !s.length) return;
    const n = ((i % s.length) + s.length) % s.length;
    el.scrollTo({ left: s[n], behavior: reducedMotion() ? 'instant' : 'smooth' });
    setActive(n);
  }, []);

  // Steps along by itself while it's on screen and left alone.
  useEffect(() => {
    const el = track.current;
    if (!el || reducedMotion()) return;
    const io = new IntersectionObserver(([e]) => (live.current.seen = e.isIntersecting), { threshold: 0.6 });
    io.observe(el);
    const t = window.setInterval(() => {
      const { stops: s, active: a, held, seen } = live.current;
      if (held || !seen || document.hidden || s.length < 2) return;
      goTo(a + 1);
    }, STEP_MS);
    return () => {
      io.disconnect();
      window.clearInterval(t);
    };
  }, [goTo]);

  const hold = (v: boolean) => (live.current.held = v);
  // A finger lifted: the row waits a moment more before it moves on.
  const letGo = useRef(0);

  return (
    <section
      className="rm-dr-sec"
      aria-labelledby="rm-dr-picks"
      onMouseEnter={() => hold(true)}
      onMouseLeave={() => hold(false)}
      onPointerDown={() => {
        window.clearTimeout(letGo.current);
        hold(true);
      }}
      onPointerUp={() => (letGo.current = window.setTimeout(() => hold(false), 1600))}
      onFocus={() => hold(true)}
      onBlur={() => hold(false)}
    >
      <RowTitle id="rm-dr-picks">Top picks</RowTitle>
      <ul ref={track} className="rm-dr-picks">
        {picks.map((d, i) => {
          const kind = kindOf(d);
          return (
            <li key={d.id}>
              <article className="rm-dr-pick" data-opens="">
                <DishPhoto dish={d} variant="card" className="rm-dr-pick-ph" eager={i < 2} />
                <div className="rm-dr-pick-body">
                  {kind && <span className="rm-dr-mark" data-kind={kind} role="img" aria-label={KIND_LABEL[kind]} />}
                  <h3 className="rm-dr-pick-name">{d.name}</h3>
                  <div className="rm-dr-pick-foot">
                    <b className="rm-dr-pick-price">{inr(d.price)}</b>
                    <button
                      type="button"
                      className="rm-dr-view"
                      aria-label={`View ${d.name}`}
                      onClick={(e) => onOpen('menu', e.currentTarget, { dish: d.id })}
                    >
                      View
                    </button>
                  </div>
                </div>
              </article>
            </li>
          );
        })}
      </ul>
      {stops.length > 1 && (
        <div className="rm-dr-dots" role="group" aria-label="Top picks">
          {stops.map((_, i) => (
            <button
              key={i}
              type="button"
              className="rm-dr-dot"
              data-on={i === active ? '' : undefined}
              aria-label={`Show top picks from ${i + 1}`}
              aria-current={i === active ? 'true' : undefined}
              onClick={() => goTo(i)}
            />
          ))}
        </div>
      )}
    </section>
  );
}
