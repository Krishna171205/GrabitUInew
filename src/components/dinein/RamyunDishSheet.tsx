'use client';
/** A dish opened from the menu: its photo large, what it is, price and heat, and what goes well with it. */
import { useEffect, useRef } from 'react';
import { MS } from '@/components/gb/kit';
import { inr } from '@/components/gb/format';
import { useBodyScrollLock } from '@/lib/useBodyScrollLock';
import { RamyunVegMark, heatLabel } from './RamyunArtwork';
import { DishPhoto, Flames, hasHeat, paletteVars, type CafePalette, type Dish } from './ramyunKit';
import type { CafeFlair } from './popFlair';
import type { OpenDish } from './RamyunMenu';

export default function RamyunDishSheet({
  dish,
  pairing,
  backdrop,
  morph,
  animate,
  onPick,
  onClose,
  palette,
  flair,
}: {
  dish: Dish;
  pairing: Dish | null;
  /** An already-loaded copy of the photo (the card's) to show while the large one loads. */
  backdrop: string | null;
  /** The photo takes part in the view transition: it grew out of a card and can shrink back into one. */
  morph: boolean;
  /** Slide up in CSS: for browsers where the opening isn't a view transition. */
  animate: boolean;
  onPick: OpenDish;
  onClose: () => void;
  /** The cafe's own colours and flair, as its menu wears them. */
  palette?: CafePalette | null;
  flair?: CafeFlair;
}) {
  useBodyScrollLock();
  const scroller = useRef<HTMLDivElement>(null);
  const closeBtn = useRef<HTMLButtonElement>(null);

  // Focus moves into the sheet, and back to the card that opened it on the way out.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    closeBtn.current?.focus({ preventScroll: true });
    return () => opener?.focus?.({ preventScroll: true });
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  // A pairing opens in the same sheet: start it from the top.
  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [dish.id]);

  return (
    <div className="rm-root rm-layer" data-palette={palette ? '' : undefined} data-flair={flair} style={paletteVars(palette)}>
      <div className={`rm-scrim${animate ? ' gb-tt-fade' : ''}`} onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="rm-dish-title"
        className={`rm-sheet${animate ? ' rm-sheet-in' : ''}`}
      >
        <div ref={scroller} className="rm-sheet-scroll">
          <DishPhoto key={dish.id} dish={dish} variant="hero" eager backdrop={backdrop} morph={morph} className="rm-sheet-photo">
            {dish.photo?.kind === 'stock' && <span className="rm-photo-note">Representative photo</span>}
          </DishPhoto>

          <div className="rm-sheet-body">
            <p className="rm-sheet-meta">
              <RamyunVegMark veg={dish.is_veg} />
              <span>{dish.group}</span>
              {dish.meta.badge && <span className="rm-badge">{dish.meta.badge}</span>}
            </p>
            <h2 id="rm-dish-title" className="rm-sheet-title">
              {dish.name}
            </h2>
            <p className="rm-sheet-note">{dish.description || dish.meta.note}</p>

            <div className="rm-sheet-facts">
              <span className="rm-sheet-price">{inr(dish.price)}</span>
              {hasHeat(dish) && (
                <span className="rm-heat" data-none={dish.meta.spice === 0 ? '' : undefined}>
                  <Flames spice={dish.meta.spice} size={11} decorative />
                  {heatLabel(dish.meta.spice)}
                </span>
              )}
            </div>
            <p className="rm-counter">
              <MS name="storefront" size={19} />
              Order &amp; pay at the counter
            </p>

            {pairing && (
              <div className="rm-pair">
                <p className="rm-overline">Goes well with</p>
                <button
                  type="button"
                  onClick={(e) => onPick(pairing, e.currentTarget.querySelector<HTMLElement>('[data-photo]'))}
                  className="rm-pair-row"
                >
                  <DishPhoto key={pairing.id} dish={pairing} variant="thumb" className="rm-pair-ph" photoId={pairing.id} />
                  <span className="rm-pair-text">
                    <span className="rm-pair-name">
                      <RamyunVegMark veg={pairing.is_veg} />
                      <span>{pairing.name}</span>
                    </span>
                    <span className="rm-pair-note">{pairing.description || pairing.meta.note}</span>
                  </span>
                  <span className="rm-price">{inr(pairing.price)}</span>
                </button>
              </div>
            )}
          </div>
        </div>
        <button ref={closeBtn} type="button" onClick={onClose} aria-label="Close" className="rm-sheet-close">
          <MS name="close" size={20} />
        </button>
      </div>
    </div>
  );
}
