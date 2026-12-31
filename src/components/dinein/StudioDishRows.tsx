'use client';
/**
 * The studio landing's dish rows, after the cafe's own site (The Hims Cafe's, thehims.cafe):
 * - "Explore more": a row of photo tiles, one per section of the menu, each opening the menu at its section;
 * - "Top picks": the cafe's own picks as cards (photo, veg mark, name, price and View), which step along by
 *   themselves, a dot for each stop. A pick opens its dish over the menu: View is its one control, and it
 *   stretches over the whole card, so a tap anywhere on the card works.
 * The picks step along only while the row is on screen and nobody is touching, pointing at or tabbing
 * through it, and not at all under reduced motion.
 * In the pop flair (popFlair.ts) Explore more's title carries a round button into the whole menu, and a pick's
 * View is a round "+" (it still opens the dish, whose sheet adds it).
 * With tiles 'app' (a cafe with a menu app, AppMenu) the picks are that app's tiles, bigger: the photo with Add
 * on its corner, then the name and price. Add opens the dish's sheet in the menu, where it goes in the cart, and
 * like View it reaches over the whole tile.
 */
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { MS } from '@/components/gb/kit';
import { inr } from '@/components/gb/format';
import { DishPhoto, reducedMotion, type Dish } from './ramyunKit';
import type { MenuSection, Place, PlaceStart } from './RamyunHome';
import type { CafeFlair } from './popFlair';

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

/** An icon kept out of its button's accessible name: its ligature text would be read out. */
const Ic = ({ name, size }: { name: string; size: number }) => (
  <span className="rm-ic" aria-hidden="true">
    <MS name={name} size={size} />
  </span>
);

/**
 * A row's heading, styled as the landing's other section titles are (between two rules in a cafe's own look),
 * with a round button beside it where it has one.
 */
function RowTitle({ id, children, more }: { id: string; children: string; more?: ReactNode }) {
  const title = (
    <h2 id={id} className="rm-s-title">
      {children}
    </h2>
  );
  return more ? (
    <div className="rm-dr-head">
      {title}
      {more}
    </div>
  ) : (
    title
  );
}

export function StudioDishRows({
  explore,
  picks,
  onOpen,
  flair,
  tiles,
}: {
  explore: MenuSection[];
  picks: Dish[];
  onOpen: (place: Place, el: HTMLElement, from?: PlaceStart) => void;
  /** The cafe's flair: in the pop flair, a round button into the menu by Explore more, and a "+" for View. */
  flair?: CafeFlair;
  /** 'app': the picks as the menu app's tiles. */
  tiles?: 'app';
}) {
  if (explore.length === 0 && picks.length === 0) return null;
  const pop = flair === 'pop';
  return (
    <div className="rm-dr">
      {explore.length > 0 && (
        <section className="rm-dr-sec" aria-labelledby="rm-dr-explore">
          <RowTitle
            id="rm-dr-explore"
            more={
              pop ? (
                <button type="button" className="rm-dr-more" aria-label="Open the whole menu" onClick={(e) => onOpen('menu', e.currentTarget)}>
                  <Ic name="chevron_right" size={24} />
                </button>
              ) : undefined
            }
          >
            Explore more
          </RowTitle>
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
      {picks.length > 0 && <TopPicks picks={picks} onOpen={onOpen} plus={pop} app={tiles === 'app'} />}
    </div>
  );
}

function TopPicks({
  picks,
  onOpen,
  plus,
  app,
}: {
  picks: Dish[];
  onOpen: (place: Place, el: HTMLElement, from?: PlaceStart) => void;
  /** View as a round "+" (the pop flair). */
  plus: boolean;
  /** The menu app's tiles: the photo with Add on its corner, then the name and price. */
  app: boolean;
}) {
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
      <ul ref={track} className="rm-dr-picks" data-tiles={app ? 'app' : undefined}>
        {picks.map((d, i) => {
          const kind = kindOf(d);
          if (app)
            return (
              <li key={d.id}>
                <article className="rm-dr-app" data-opens="">
                  <div className="rm-dr-app-ph">
                    <DishPhoto dish={d} variant="card" className="rm-dr-app-img" eager={i < 2} />
                    {kind && <span className="rm-dr-mark rm-dr-app-mark" data-kind={kind} role="img" aria-label={KIND_LABEL[kind]} />}
                    <button
                      type="button"
                      className="rm-dr-add"
                      aria-label={`Add ${d.name}`}
                      onClick={(e) => onOpen('menu', e.currentTarget, { dish: d.id })}
                    >
                      <span className="rm-dr-add-pill">Add</span>
                    </button>
                  </div>
                  <h3 className="rm-dr-app-name">{d.name}</h3>
                  <b className="rm-dr-app-price">{inr(d.price)}</b>
                </article>
              </li>
            );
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
                      {plus ? <Ic name="add" size={24} /> : 'View'}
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
