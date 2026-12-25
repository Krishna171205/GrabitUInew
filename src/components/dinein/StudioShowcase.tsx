'use client';
/**
 * Light editorial showcase card for studio-look cafe landings: an automatic, swipeable carousel
 * blending best dishes, drinks, live/preview offers, and online aesthetic cafe vibe photos with
 * impactful headlines overlaid cleanly on each photo, followed by the primary "Explore menu" button.
 * The cafe's own offer banners go in whole, with nothing laid over them.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MS } from '@/components/gb/kit';
import { DishPhoto, reducedMotion, type Dish } from './ramyunKit';
import type { Place, PlaceStart } from './RamyunHome';

export type ShowcaseVibe = {
  src: string;
  tag: string;
  title: string;
  sub: string;
};

/** A cafe's own offer artwork (2:1, its text drawn in), shown whole: nothing is laid over it. */
export type ShowcaseBanner = {
  src: string;
  /** What the banner says, for screen readers. */
  alt: string;
  /** The menu section a tap opens at. */
  group?: string;
};

export type ShowcaseConfig = {
  title?: string;
  vibes?: ShowcaseVibe[];
  offer?: { badge: string; headline: string; sub: string } | null;
  /** Placed every third slide, from the second. */
  banners?: ShowcaseBanner[];
};

type SectionInput = { group: string; label: string; dish: Dish };

type Slide =
  | {
      key: string;
      kind: 'dish';
      tag: string;
      headline: string;
      sub: string;
      group: string;
      dish: Dish;
    }
  | {
      key: string;
      kind: 'vibe' | 'offer';
      tag: string;
      headline: string;
      sub: string;
      src: string;
    }
  | {
      key: string;
      kind: 'banner';
      alt: string;
      src: string;
      group?: string;
    };

const AUTO_MS = 3800;

function dishCopy(label: string, idx: number): { tag: string; headline: string; sub: string } {
  const low = label.toLowerCase();
  if (/momo|dumpling/.test(low)) {
    return { tag: idx === 0 ? 'Signature' : 'Bestseller', headline: 'Find the best momos here', sub: 'Steamed fresh & served hot' };
  }
  if (/burger/.test(low)) {
    return { tag: 'Must try', headline: 'Loaded mountain burgers', sub: 'Crispy, stacked & made to order' };
  }
  if (/wrap|roll/.test(low)) {
    return { tag: 'Food', headline: 'Crisp stuffed wraps', sub: 'Bold fillings toasted to crunch' };
  }
  if (/frappe|shake/.test(low)) {
    return { tag: 'Drinks', headline: 'Best frappes & shakes here', sub: 'Thick, chilled & blended fresh' };
  }
  if (/iced|coffee|cold/.test(low)) {
    return { tag: 'Coolers', headline: 'Find the best drinks here', sub: 'Iced brews & refreshing pours' };
  }
  if (/pizza/.test(low)) {
    return { tag: 'Must try', headline: 'Find the best pizzas here', sub: 'Cheesy crusts baked fresh' };
  }
  // A Korean ramyun spot's sections (Ramyun House's, by their short names), each line true of its menu.
  if (/instant/.test(low)) {
    return { tag: 'Korean instant', headline: 'Buldak, Shin & more', sub: 'Korea’s cult noodle packs' };
  }
  if (/ramen|ramyun|rapokki/.test(low)) {
    return { tag: idx === 0 ? 'Signature' : 'Bowls', headline: 'Steaming ramyun bowls', sub: 'Pick your heat, mild to Buldak' };
  }
  if (/snack/.test(low)) {
    return { tag: 'Snacks', headline: 'Korean street snacks', sub: 'Fried chicken, corn dogs & more' };
  }
  if (/drink/.test(low)) {
    return { tag: 'Drinks', headline: 'Korean drinks & coolers', sub: 'Binggrae, Demisoda & more' };
  }
  if (/dessert/.test(low)) {
    return { tag: 'Sweet finish', headline: 'Korean ice cream', sub: 'Cool down after the heat' };
  }
  return {
    tag: idx === 0 ? 'Signature' : 'Popular',
    headline: `Explore our ${low}`,
    sub: 'House favourites ready fresh',
  };
}

export function StudioShowcase({
  menu,
  showcase,
  onOpen,
}: {
  menu: { count: number; from: string | null; sections: SectionInput[] };
  showcase?: ShowcaseConfig;
  onOpen: (place: Place, el: HTMLElement, from?: PlaceStart) => void;
}) {
  const track = useRef<HTMLUListElement>(null);
  const pausedRef = useRef(false);
  const activeRef = useRef(0);
  const [active, setActive] = useState(0);
  activeRef.current = active;

  const slides = useMemo<Slide[]>(() => {
    const out: Slide[] = [];
    const dishSlides: Slide[] = menu.sections.slice(0, 5).map((s, i) => ({
      key: `dish-${s.group}`,
      kind: 'dish',
      group: s.group,
      dish: s.dish,
      ...dishCopy(s.label, i),
    }));
    const vibes = showcase?.vibes ?? [];
    const offer = showcase?.offer;

    if (dishSlides[0]) out.push(dishSlides[0]);
    if (vibes[0]) out.push({ key: 'vibe-0', kind: 'vibe', tag: vibes[0].tag, headline: vibes[0].title, sub: vibes[0].sub, src: vibes[0].src });
    if (offer && vibes[2]) {
      out.push({ key: 'offer-0', kind: 'offer', tag: offer.badge, headline: offer.headline, sub: offer.sub, src: vibes[2].src });
    } else if (offer && vibes[0]) {
      out.push({ key: 'offer-0', kind: 'offer', tag: offer.badge, headline: offer.headline, sub: offer.sub, src: vibes[0].src });
    }
    if (dishSlides[1]) out.push(dishSlides[1]);
    if (dishSlides[3]) out.push(dishSlides[3]);
    if (vibes[1]) out.push({ key: 'vibe-1', kind: 'vibe', tag: vibes[1].tag, headline: vibes[1].title, sub: vibes[1].sub, src: vibes[1].src });
    if (dishSlides[2]) out.push(dishSlides[2]);
    if (dishSlides[4]) out.push(dishSlides[4]);
    (showcase?.banners ?? []).forEach((b, i) => {
      out.splice(Math.min(1 + i * 3, out.length), 0, { key: `banner-${i}`, kind: 'banner', ...b });
    });
    return out;
  }, [menu.sections, showcase]);

  const goTo = useCallback((idx: number, instant = false) => {
    const el = track.current;
    if (!el || slides.length === 0) return;
    const clamped = ((idx % slides.length) + slides.length) % slides.length;
    const child = el.children[clamped] as HTMLElement | undefined;
    if (!child) return;
    const pad = parseFloat(getComputedStyle(el).paddingLeft) || 0;
    const left = Math.max(0, child.offsetLeft - el.offsetLeft - pad);
    el.scrollTo({ left, behavior: instant || reducedMotion() ? 'instant' : 'smooth' });
    setActive(clamped);
  }, [slides.length]);

  // Keep active dot synced with manual touch/trackpad swipes.
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let raf = 0;
    const sync = () => {
      raf = 0;
      const children = [...el.children] as HTMLElement[];
      if (!children.length) return;
      const pad = parseFloat(getComputedStyle(el).paddingLeft) || 0;
      let best = 0;
      let minDist = Infinity;
      const base = el.scrollLeft;
      children.forEach((child, i) => {
        const d = Math.abs((child.offsetLeft - el.offsetLeft - pad) - base);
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
  }, [slides.length]);

  // Automatic carousel progression (pauses on hover, touch, focus, hidden tab, or reduced motion).
  useEffect(() => {
    if (slides.length < 2 || reducedMotion()) return;
    const id = window.setInterval(() => {
      if (pausedRef.current || document.hidden) return;
      goTo((activeRef.current + 1) % slides.length);
    }, AUTO_MS);
    return () => window.clearInterval(id);
  }, [slides.length, goTo]);

  const setPaused = (v: boolean) => {
    pausedRef.current = v;
  };

  return (
    <div
      className="rm-b-card rm-b-card-menu rm-s-hero rm-sc"
      data-place="menu"
      aria-label="Cafe food, drinks and vibe"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onPointerDown={() => setPaused(true)}
      onPointerUp={() => window.setTimeout(() => setPaused(false), 1200)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      {slides.length > 0 && (
        <ul ref={track} className="rm-sc-track" aria-label="Cafe food, drinks and vibe highlights">
          {slides.map((sl, i) => (
            <li key={sl.key} className="rm-sc-item">
              <button
                type="button"
                className="rm-sc-slide"
                onClick={(e) => {
                  if (sl.kind === 'dish' || (sl.kind === 'banner' && sl.group)) {
                    onOpen('menu', e.currentTarget, { group: sl.group });
                  } else if (sl.kind === 'offer') onOpen('offers', e.currentTarget);
                  else onOpen('menu', e.currentTarget);
                }}
              >
                {sl.kind === 'banner' ? (
                  // The artwork filling the card, or whole on a blurred copy of itself where the card is wider.
                  <span className="rm-sc-media">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img className="rm-sc-bn-fill" src={sl.src} alt="" loading={i < 3 ? 'eager' : 'lazy'} decoding="async" draggable={false} />
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img className="rm-sc-bn-art" src={sl.src} alt={sl.alt} loading={i < 3 ? 'eager' : 'lazy'} decoding="async" draggable={false} />
                    <span className="rm-sc-bn-shade" aria-hidden="true" />
                  </span>
                ) : (
                  <span className="rm-sc-media">
                    {sl.kind === 'dish' ? (
                      <DishPhoto dish={sl.dish} variant="hero" className="rm-sc-ph" eager={i < 2} fade={false} />
                    ) : (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={sl.src} alt="" loading={i < 3 ? 'eager' : 'lazy'} decoding="async" draggable={false} />
                    )}
                    <span className="rm-sc-shade" aria-hidden="true" />
                    <span className={`rm-sc-tag${sl.kind === 'offer' ? ' rm-sc-tag-offer' : ''}`}>{sl.tag}</span>
                    <span className="rm-sc-copy">
                      <b className="rm-sc-headline">{sl.headline}</b>
                      <small className="rm-sc-sub">{sl.sub}</small>
                    </span>
                  </span>
                )}
              </button>
            </li>
          ))}
        </ul>
      )}

      {slides.length > 1 && (
        <div className="rm-sc-arrows">
          <button
            type="button"
            className="rm-sc-arrow"
            aria-label="Previous highlight"
            onClick={() => goTo(active - 1)}
          >
            <span className="rm-ic" aria-hidden="true">
              <MS name="chevron_left" size={18} />
            </span>
          </button>
          <button
            type="button"
            className="rm-sc-arrow"
            aria-label="Next highlight"
            onClick={() => goTo(active + 1)}
          >
            <span className="rm-ic" aria-hidden="true">
              <MS name="chevron_right" size={18} />
            </span>
          </button>
        </div>
      )}

      <div className="rm-sc-dock">
        {slides.length > 1 && (
          <div className="rm-sc-dots" role="tablist" aria-label="Highlight slides">
            {slides.map((sl, i) => (
              <button
                key={sl.key}
                type="button"
                role="tab"
                aria-selected={i === active}
                aria-label={`Show slide ${i + 1}: ${sl.kind === 'banner' ? sl.alt : sl.headline}`}
                className="rm-sc-dot"
                data-on={i === active ? '' : undefined}
                onClick={() => goTo(i)}
              />
            ))}
          </div>
        )}

        <button type="button" className="rm-b-open rm-b-cta rm-s-cta" onClick={(e) => onOpen('menu', e.currentTarget)}>
          <span className="rm-s-cta-ic" aria-hidden="true">
            <MS name="restaurant_menu" size={15} />
          </span>
          <span className="rm-s-cta-main">
            <span className="rm-s-cta-label">Explore menu</span>
            {menu.count > 0 && (
              <span className="rm-s-cta-pill">
                {menu.count} dishes{menu.from && ` · ${menu.from}+`}
              </span>
            )}
          </span>
          <span className="rm-s-cta-go" aria-hidden="true">
            <span className="rm-ic" aria-hidden="true">
              <MS name="arrow_forward" size={15} />
            </span>
          </span>
        </button>
      </div>
    </div>
  );
}
