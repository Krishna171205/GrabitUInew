'use client';
/**
 * Ramyun House's menu: an atmospheric cover banner at the very top (where the Grabbit bunny from the
 * landing's Menu card lands, bowl in hand), a sticky bar (cafe brand, Veg switch, search, and section
 * tabs that follow the scroll), an interactive heat suggestion guide with tap-to-open combo pairings,
 * and sectioned photo cards / drink rows. It looks like Grabbit's own menu: its colours, its type, its
 * section headings and cards. Another cafe's menu on this page leaves the heat guide out (`heatGuide`) and
 * suggests its own dishes in the search box (`searchHint`).
 */
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { MS } from '@/components/gb/kit';
import { inr } from '@/components/gb/format';
import { RAMYUN_HEAT_PRESETS, type RamyunHeatPreset } from '@/lib/ramyunCatalog';
import { Logo } from './DineInParts';
import GrabbitMascot from './GrabbitMascot';
import { RamyunVegMark } from './RamyunArtwork';
import { DishPhoto, Flames, ROW_GROUPS, hasHeat, paletteVars, scrollBehavior, type CafePalette, type Dish } from './ramyunKit';
import type { CafeFlair } from './popFlair';

export type OpenDish = (dish: Dish, photo: HTMLElement | null) => void;

const photoIn = (button: HTMLElement) => button.querySelector<HTMLElement>('[data-photo]');

/** Grabbit's menu card: the photo, then the name, a line about the dish, and its price (with its heat). */
function DishCard({ dish, onOpen }: { dish: Dish; onOpen: OpenDish }) {
  const note = dish.description || dish.meta.note;
  return (
    <button type="button" className="rm-card rm-reveal" onClick={(e) => onOpen(dish, photoIn(e.currentTarget))}>
      <DishPhoto dish={dish} variant="card" className="rm-card-ph" photoId={dish.id} />
      <span className="rm-card-body">
        <span className="rm-card-name">
          <RamyunVegMark veg={dish.is_veg} />
          <span>{dish.name}</span>
        </span>
        {note && <span className="rm-card-note">{note}</span>}
        <span className="rm-card-foot">
          <span className="rm-price">{inr(dish.price)}</span>
          {hasHeat(dish) && <Flames spice={dish.meta.spice} />}
        </span>
      </span>
    </button>
  );
}

function DishRow({ dish, onOpen }: { dish: Dish; onOpen: OpenDish }) {
  return (
    <button type="button" className="rm-row rm-reveal" onClick={(e) => onOpen(dish, photoIn(e.currentTarget))}>
      <DishPhoto dish={dish} variant="thumb" className="rm-row-ph" photoId={dish.id} />
      <span className="rm-row-body">
        <span className="rm-row-name">
          <RamyunVegMark veg={dish.is_veg} />
          <span>{dish.name}</span>
        </span>
        <span className="rm-row-note">{dish.description || dish.meta.note}</span>
      </span>
      <span className="rm-price">{inr(dish.price)}</span>
    </button>
  );
}

export default function RamyunMenu({
  cafeName,
  logoUrl,
  coverUrl,
  status,
  dishes,
  groups,
  onBack,
  onOpen,
  heatGuide = true,
  searchHint = 'Search Buldak, Ramen, Corn Dog...',
  palette,
  flair,
}: {
  cafeName: string;
  logoUrl?: string | null;
  coverUrl?: string | null;
  status: { open: boolean; text: string } | null;
  dishes: Dish[];
  groups: string[];
  onBack: () => void;
  onOpen: OpenDish;
  /** Ramyun House's heat guide and pairings, which name its own dishes. */
  heatGuide?: boolean;
  /** The search box's placeholder: a few of the cafe's own dishes. */
  searchHint?: string;
  /** The cafe's own colours and flair, as its landing wears them. */
  palette?: CafePalette | null;
  flair?: CafeFlair;
}) {
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [vegOnly, setVegOnly] = useState(false);
  const [presetId, setPresetId] = useState<RamyunHeatPreset['id']>('creamy');
  const [heatFilterOn, setHeatFilterOn] = useState(false);
  const [current, setCurrent] = useState<string | null>(null);
  const [stuck, setStuck] = useState(false);

  const bar = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const ink = useRef<HTMLSpanElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const sectionEls = useRef(new Map<string, HTMLElement>());
  const spyPausedUntil = useRef(0);

  const activePreset = useMemo(
    () => RAMYUN_HEAT_PRESETS.find((p) => p.id === presetId) ?? RAMYUN_HEAT_PRESETS[1],
    [presetId],
  );

  const byName = useMemo(() => {
    const m = new Map<string, Dish>();
    for (const d of dishes) if (!m.has(d.name)) m.set(d.name, d);
    return m;
  }, [dishes]);

  const comboSlots = useMemo(() => {
    const names = vegOnly ? activePreset.vegCombo : activePreset.combo;
    return [
      { role: '1. Main', name: names.noodle },
      { role: '2. Side', name: names.snack },
      { role: '3. Cooler', name: names.drink },
    ].map((slot) => ({ ...slot, dish: byName.get(slot.name) ?? null }));
  }, [activePreset, byName, vegOnly]);

  const q = query.trim().toLowerCase();
  const filtering = vegOnly || heatFilterOn || q.length > 0;
  const sections = useMemo(() => {
    const keep = (d: Dish) =>
      (!vegOnly || d.is_veg === true)
      && (!heatFilterOn || (d.meta.spice >= activePreset.minSpice && d.meta.spice <= activePreset.maxSpice))
      && (!q || `${d.name} ${d.group} ${d.meta.note}`.toLowerCase().includes(q));
    return groups
      .map((name) => ({ name, items: dishes.filter((d) => d.group === name && keep(d)) }))
      .filter((s) => s.items.length > 0);
  }, [groups, dishes, vegOnly, heatFilterOn, activePreset, q]);

  const shown = sections.reduce((n, s) => n + s.items.length, 0);
  const active = current && sections.some((s) => s.name === current) ? current : (sections[0]?.name ?? null);
  const anyStock = dishes.some((d) => d.photo?.kind === 'stock');

  // Scroll-spy (the section under the bar is the lit tab), and detect when the sticky bar docks to top.
  const sectionKey = sections.map((s) => s.name).join('|');
  useEffect(() => {
    let raf = 0;
    const measure = () => {
      raf = 0;
      const barTop = bar.current?.getBoundingClientRect().top ?? 99;
      setStuck(barTop <= 1);
      if (Date.now() < spyPausedUntil.current) return;
      const line = (bar.current?.getBoundingClientRect().bottom ?? 0) + 24;
      let cur: string | null = null;
      for (const name of sectionKey.split('|')) {
        const el = sectionEls.current.get(name);
        if (el && el.getBoundingClientRect().top <= line) cur = name;
      }
      setCurrent(cur);
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, [sectionKey]);

  // The dark pill behind the lit tab slides to it. Measured again whenever fonts arrive or tabs change.
  const placeInk = useCallback(() => {
    const r = rail.current;
    const i = ink.current;
    if (!r || !i) return;
    const tab = active ? r.querySelector<HTMLElement>(`[data-sec="${CSS.escape(active)}"]`) : null;
    i.style.opacity = tab ? '' : '0';
    if (!tab) return;
    i.style.setProperty('--x', `${tab.offsetLeft}px`);
    i.style.setProperty('--w', `${tab.offsetWidth}px`);
  }, [active]);
  useLayoutEffect(() => {
    placeInk();
    const i = ink.current;
    if (i && !i.hasAttribute('data-ready')) requestAnimationFrame(() => i.setAttribute('data-ready', ''));
  }, [placeInk, sectionKey]);
  useEffect(() => {
    const r = rail.current;
    if (!r || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => placeInk());
    r.querySelectorAll('.rm-tab').forEach((t) => ro.observe(t));
    return () => ro.disconnect();
  }, [placeInk, sectionKey]);

  // Keep the lit tab in view inside the sideways-scrolling rail.
  useEffect(() => {
    const r = rail.current;
    if (!r || !active) return;
    const tab = r.querySelector<HTMLElement>(`[data-sec="${CSS.escape(active)}"]`);
    if (tab) r.scrollTo({ left: tab.offsetLeft - (r.clientWidth - tab.offsetWidth) / 2, behavior: scrollBehavior() });
  }, [active]);

  // Typing takes the page past the banner right to results.
  const lastQuery = useRef(q);
  useEffect(() => {
    if (q === lastQuery.current) return;
    lastQuery.current = q;
    if (window.scrollY > 0) window.scrollTo({ top: 0, behavior: 'instant' });
  }, [q]);

  const jumpTo = (name: string) => {
    const el = sectionEls.current.get(name);
    if (!el) return;
    spyPausedUntil.current = Date.now() + 900;
    setCurrent(name);
    const top = el.getBoundingClientRect().top + window.scrollY - (bar.current?.offsetHeight ?? 0) - 10;
    window.scrollTo({ top, behavior: scrollBehavior() });
  };
  const openSearch = () => {
    flushSync(() => setSearching(true));
    input.current?.focus();
  };
  const closeSearch = () => {
    setQuery('');
    setSearching(false);
  };
  const showAll = () => {
    flushSync(() => {
      setQuery('');
      setVegOnly(false);
      setHeatFilterOn(false);
    });
    (input.current ?? document.getElementById('rm-menu-title'))?.focus();
  };

  return (
    <div className="gb-wide rm-root rm-menu" data-palette={palette ? '' : undefined} data-flair={flair} style={paletteVars(palette)}>
      {/* Topmost atmospheric cafe cover banner */}
      {!q && (
        <div className="rm-banner-wrap">
          <header className="rm-banner">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            {coverUrl && <img src={coverUrl} alt="" className="rm-banner-img" />}
            <span className="rm-banner-shade" aria-hidden="true" />
            <span className="rm-banner-bunny rm-place-bunny" aria-hidden="true">
              <GrabbitMascot pose="menu" />
            </span>
            <div className="rm-banner-top">
              <button type="button" onClick={onBack} className="rm-banner-back" aria-label={`Back to ${cafeName}`}>
                <MS name="arrow_back" size={20} />
              </button>
              {status && (
                <span className="rm-status">
                  <i data-open={status.open ? '' : undefined} />
                  {status.text}
                </span>
              )}
            </div>
            <div className="rm-banner-foot">
              <Logo cafeName={cafeName} logoUrl={logoUrl} size={42} ring="#FFFFFF" />
              <div>
                <h1 id="rm-menu-title" tabIndex={-1} className="rm-banner-title">
                  {cafeName} Menu
                </h1>
                <p aria-live="polite" className="rm-banner-sub">
                  {filtering ? `${shown} of ${dishes.length} dishes` : `${dishes.length} dishes`} · Order &amp; pay at the
                  counter
                </p>
              </div>
            </div>
          </header>
        </div>
      )}

      {/* Sticky navigation + search + section tabs */}
      <div ref={bar} className="rm-bar" data-stuck={stuck || q ? '' : undefined}>
        <div className="rm-bar-row">
          {(stuck || searching || q) && (
            <button type="button" onClick={onBack} className="rm-icon-btn" aria-label={`Back to ${cafeName}`}>
              <MS name="arrow_back" size={22} />
            </button>
          )}
          {searching ? (
            <label className="rm-search">
              <MS name="search" size={19} />
              <input
                ref={input}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    e.preventDefault();
                    closeSearch();
                  }
                }}
                placeholder={searchHint}
                aria-label="Search the menu"
                enterKeyHint="search"
                autoComplete="off"
              />
            </label>
          ) : (
            <div className="rm-bar-brand">
              <span className="rm-vt-logo">
                <Logo cafeName={cafeName} logoUrl={logoUrl} size={32} ring="#FFFFFF" />
              </span>
              <span className="rm-bar-name">{cafeName}</span>
            </div>
          )}
          <button type="button" aria-pressed={vegOnly} onClick={() => setVegOnly((x) => !x)} className="rm-veg">
            <span className="rm-veg-switch" aria-hidden="true">
              <i />
            </span>
            Veg
          </button>
          <button
            type="button"
            onClick={searching ? closeSearch : openSearch}
            className="rm-icon-btn"
            aria-label={searching ? 'Close search' : 'Search the menu'}
          >
            <MS name={searching ? 'close' : 'search'} size={22} />
          </button>
        </div>
        {sections.length > 1 && (
          <nav className="rm-tabs" aria-label="Menu sections">
            <div ref={rail} className="gb-scroll rm-tabs-rail">
              <span ref={ink} className="rm-tabs-ink" aria-hidden="true" />
              {sections.map((s) => (
                <button
                  key={s.name}
                  type="button"
                  data-sec={s.name}
                  aria-current={active === s.name ? 'true' : undefined}
                  onClick={() => jumpTo(s.name)}
                  className="rm-tab"
                >
                  {s.name}
                </button>
              ))}
            </div>
          </nav>
        )}
      </div>

      {/* Integrated Heat Suggestion & Pairing Guide */}
      {heatGuide && !q && (
        <section className="rm-heat-wrap" aria-label="Heat suggestion and pairing guide">
          <div className="rm-heat-box">
            <div className="rm-heat-head">
              <div className="rm-heat-title-row">
                <span className="rm-heat-icon" aria-hidden="true">
                  <MS name="local_fire_department" size={17} fill />
                </span>
                <h2>Pick your heat</h2>
              </div>
              <button
                type="button"
                aria-pressed={heatFilterOn}
                onClick={() => setHeatFilterOn((v) => !v)}
                className="rm-heat-filter-btn"
              >
                <MS name="tune" size={15} />
                <span>{heatFilterOn ? 'Filtering menu' : 'Filter menu'}</span>
              </button>
            </div>

            <div className="gb-scroll rm-heat-pills" role="tablist" aria-label="Heat levels">
              {RAMYUN_HEAT_PRESETS.map((p) => {
                const on = p.id === presetId;
                return (
                  <button
                    key={p.id}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    onClick={() => setPresetId(p.id)}
                    className="rm-heat-pill"
                  >
                    {p.label}
                  </button>
                );
              })}
            </div>

            <div className="rm-heat-sub">
              <span className="rm-heat-badge">{activePreset.heatLabel}</span>
              <p className="rm-heat-vibe">{activePreset.vibe}</p>
            </div>

            <div className="rm-heat-combo">
              {comboSlots.map((slot) =>
                slot.dish ? (
                  <button
                    key={slot.role}
                    type="button"
                    onClick={(e) => onOpen(slot.dish!, photoIn(e.currentTarget))}
                    className="rm-heat-card"
                  >
                    <DishPhoto dish={slot.dish} variant="thumb" className="rm-heat-thumb" />
                    <span className="rm-heat-card-body">
                      <span className="rm-heat-role">{slot.role}</span>
                      <span className="rm-heat-name">{slot.dish.name}</span>
                      <span className="rm-heat-meta">
                        <span className="rm-price">{inr(slot.dish.price)}</span>
                        {hasHeat(slot.dish) && <Flames spice={slot.dish.meta.spice} size={8} />}
                      </span>
                    </span>
                    <MS name="chevron_right" size={17} color="#94A3B8" />
                  </button>
                ) : null,
              )}
            </div>
          </div>
        </section>
      )}

      {sections.length === 0 ? (
        <div className="rm-empty">
          <MS name="search_off" size={30} />
          <b>{q ? `Nothing called “${query.trim()}”` : 'Nothing here'}</b>
          <p>
            {vegOnly || heatFilterOn
              ? `Try turning off ${heatGuide ? 'Veg or Heat filters' : 'Veg'}.`
              : 'Try another word.'}
          </p>
          <button type="button" onClick={showAll} className="rm-pill-btn">
            Show all dishes
          </button>
        </div>
      ) : (
        <div className="rm-sections">
          {sections.map((sec, i) => (
            <section
              key={sec.name}
              data-group={sec.name}
              aria-labelledby={`rm-sec-${i}`}
              ref={(el) => {
                if (el) sectionEls.current.set(sec.name, el);
                else sectionEls.current.delete(sec.name);
              }}
            >
              <div className="rm-sec-head">
                {/* Focusable: a section shortcut on the landing opens the menu here and puts focus on it. */}
                <h2 id={`rm-sec-${i}`} tabIndex={-1}>
                  {sec.name}
                </h2>
                <span>{sec.items.length}</span>
              </div>
              {ROW_GROUPS.has(sec.name) ? (
                <div className="rm-list">
                  {sec.items.map((d) => (
                    <DishRow key={d.id} dish={d} onOpen={onOpen} />
                  ))}
                </div>
              ) : (
                <div className="rm-grid">
                  {sec.items.map((d) => (
                    <DishCard key={d.id} dish={d} onOpen={onOpen} />
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>
      )}

      <footer className="rm-menu-foot">
        {anyStock && <p>Photos are for representation only.</p>}
        <p className="rm-powered">
          Powered by
          {/* eslint-disable-next-line @next/next/no-img-element -- an SVG wordmark: nothing for next/image to optimise */}
          <img src="/new-logo.svg" alt="Grabbit" width={1131} height={325} decoding="async" />
        </p>
      </footer>
    </div>
  );
}
