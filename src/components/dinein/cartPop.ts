/**
 * The cart in a cafe's "pop" flair (flair: 'pop' in lib/cafeLanding.ts: The Hims Cafe's), worn as its landing,
 * places and menu wear it (popFlair.ts). The cart keeps every cafe's sections, order and behaviour; only the
 * dress changes:
 * - the app's tokens re-pointed: ink for words, icons and outlines (the yellow is 2:1 on white, too light to read),
 *   the yellow for whatever is picked (a slot, a way to pay, a time), white paper;
 * - its cards as the landing's light grey tiles, with no borders or shadows, and its titles and prices in Anton
 *   capitals;
 * - round controls: a yellow stepper and "+" (the menu's yellow Add pill), grey pills, white time slots, the
 *   picked one a sticker; the pay button a sticker too (an ink edge and a hard shadow that presses flat), and the
 *   free platform fee a crooked yellow sticker.
 * The cafe's palette comes in as --pal-accent and --pal-deep on the cart's root (cartDress). The cart paints
 * with inline styles, so most of what's here has to be !important. Without data-flair on the root, none of it
 * applies, and every other cafe's cart is as it was.
 */
import type { CSSProperties } from 'react';
import { landingCafe } from '@/lib/cafeLanding';

/** A cafe's dress for its cart, from its landing's config: the flair, and the palette it needs. */
export function cartDress(slug: string): { flair?: 'pop'; style?: CSSProperties } {
  const c = landingCafe(slug);
  if (c?.flair !== 'pop') return {};
  return {
    flair: 'pop',
    style: c.palette ? ({ '--pal-accent': c.palette.accent, '--pal-deep': c.palette.deep } as CSSProperties) : undefined,
  };
}

/** The cart, and the empty cart. */
const C = '.gb-cart-root[data-flair="pop"]';
const E = '.gb-cart-empty[data-flair="pop"]';

// A template literal: never put a backtick in these comments.
export const CART_POP_CSS = `
${C}, ${E} {
  --pop-tile: #F6F5F1;
  --pop-tile-2: #EFEDE7;
  --pop-ink: var(--pal-deep, #1B1A18);
  --pop-grey: #6B675F;
  --pop-accent: var(--pal-accent, #FFA53C);
  --pop-display: var(--font-anton), Impact, 'Arial Narrow', sans-serif;
  --pop-spring: cubic-bezier(.34, 1.56, .64, 1);
  --gb-surface: #fff;
  --gb-card: #fff;
  --gb-ink: var(--pop-ink);
  --gb-text: var(--pop-ink);
  --gb-text-strong: var(--pop-ink);
  --gb-primary: var(--pop-ink);
  --gb-on-primary: #fff;
  --gb-primary-pale: var(--pop-accent);
  --gb-primary-soft: var(--pop-accent);
  --gb-muted: var(--pop-grey);
  --gb-muted-2: #8C877D;
  --gb-line: var(--pop-tile-2);
  --gb-line-2: var(--pop-tile-2);
  --gb-line-3: #DCD8CE;
  --gb-line-4: #DCD8CE;
  --gb-serif: var(--pop-display);
  --gb-shadow-soft: none;
}

/* An icon is drawn from its name in lower case, letters unspaced: inside the capitals it would turn to text. */
${C} .gb-ms, ${E} .gb-ms { text-transform: none !important; letter-spacing: normal !important; }

/* Titles (the cafe's name, Pickup time, Complete your meal with, Pay using): the display capitals. */
${C} .gb-serif, ${E} .gb-serif { font-weight: 400 !important; font-synthesis: none; line-height: 1.04 !important; letter-spacing: .012em; text-transform: uppercase; }
${C} .gb-cart-head .gb-serif { font-size: 20px !important; }
${C} :is(.gb-cart-card, .gb-cart-pay, .gb-cart-dine) .gb-serif { font-size: 21px !important; }
${E} .gb-serif { font-size: 26px !important; }

/* The bar along the top: a grey round back button. */
${C} .gb-cart-bar { border-bottom-color: var(--pop-tile-2) !important; }
${C} .gb-cart-head > button, ${E} button[aria-label="Back"] { width: 38px !important; height: 38px !important; border: 0 !important; background: var(--pop-tile) !important; }

/* The order: names a shade bigger, line totals in the capitals, the yellow stepper. */
${C} .gb-cart-line { border-bottom-color: var(--pop-tile-2) !important; }
${C} .gb-cart-line-name { font-size: 14.5px !important; letter-spacing: -.01em; }
${C} .gb-cart-line-total { font-family: var(--pop-display); font-size: 19px !important; font-weight: 400 !important; font-synthesis: none; letter-spacing: .012em; }
${C} .gb-stepper { border: 0 !important; border-radius: 999px !important; background: var(--pop-accent) !important; }
${C} .gb-stepper button { transition: transform 220ms var(--pop-spring); }
${C} .gb-stepper button:active { transform: scale(.8); }
/* Add more items and Add a note: grey pills, the first with a yellow round "+". */
${C} .gb-cart-more { border: 0 !important; border-radius: 999px !important; background: var(--pop-tile) !important; color: var(--pop-ink) !important; padding: 11px 12px !important; font-size: 13px !important; transition: background-color 160ms ease; }
${C} a.gb-cart-more .gb-ms { width: 22px; height: 22px; margin: -3px 3px -3px -4px; border-radius: 50%; display: grid; place-items: center; background: var(--pop-accent); }
${C} .gb-cart-note { border: 0 !important; border-radius: 16px !important; background: var(--pop-tile) !important; }

/* Pickup, delivery, dine in: a grey track, the one picked in ink. */
${C} .gb-cart-modes { padding: 4px !important; border: 0 !important; border-radius: 999px !important; background: var(--pop-tile) !important; }
${C} .gb-cart-modes button { border-radius: 999px !important; color: var(--pop-grey) !important; }
${C} .gb-cart-modes button[aria-pressed="true"] { background: var(--pop-ink) !important; color: #fff !important; box-shadow: none !important; }

/* The cards: grey tiles. A card that shakes for attention (no slot picked yet) still shows its ink edge. */
${C} :is(.gb-cart-card, .gb-cart-bill, .gb-cart-pay, .gb-cart-dine) { border-radius: 22px !important; background: var(--pop-tile) !important; box-shadow: none !important; }
${C} :is(.gb-cart-card, .gb-cart-bill, .gb-cart-pay, .gb-cart-dine):not(.gb-shake) { border-color: transparent !important; }
${C} .gb-shake { border-width: 2px !important; border-color: var(--pop-ink) !important; }

/* Custom +, Change, Wrong table?: white pills on the tile; the time picked on the wheel in the yellow. */
${C} .gb-cart-pill { border: 0 !important; border-radius: 999px !important; background: #fff !important; color: var(--pop-ink) !important; padding: 7px 13px !important; font-size: 12px !important; }
${C} .gb-cart-pill[data-on] { background: var(--pop-accent) !important; box-shadow: inset 0 0 0 2px var(--pop-ink); }
/* The times: white pills, the one picked a yellow sticker, a full one struck through. */
${C} .gb-slots { margin: 9px -4px 0 !important; padding: 2px 4px 5px !important; }
${C} .gb-slot { border: 0 !important; border-radius: 999px !important; background: #fff !important; color: var(--pop-ink) !important; padding: 10px 15px !important; font-size: 12.5px !important; transition: transform 220ms var(--pop-spring), background-color 160ms ease; }
${C} .gb-slot[aria-pressed="true"] { background: var(--pop-accent) !important; box-shadow: inset 0 0 0 2px var(--pop-ink), 2px 2px 0 var(--pop-ink); }
${C} .gb-slot:active:not(:disabled) { transform: scale(.93); }
${C} .gb-slot:disabled { background: transparent !important; color: #A9A499 !important; text-decoration: line-through; }

/* Complete your meal with: a yellow round by the title, tabs as pills (the one picked in ink), white cards with
   the photo inset, the name plain, the price in the capitals and a yellow round "+". */
${C} .gb-rec > div:first-child > div:first-child { width: 30px !important; height: 30px !important; border-radius: 50% !important; }
${C} .gb-rec-tabs { gap: 6px !important; padding: 0 !important; background: transparent !important; }
${C} .gb-rec-tabs button { border-radius: 999px !important; padding: 7px 14px !important; background: #fff !important; color: var(--pop-ink) !important; box-shadow: none !important; font-size: 12px !important; }
${C} .gb-rec-tabs button[aria-pressed="true"] { background: var(--pop-ink) !important; color: #fff !important; }
${C} .gb-rec-item { border: 0 !important; border-radius: 18px !important; box-shadow: none !important; }
${C} .gb-rec-photo { margin: 6px 6px 0; border-radius: 13px; overflow: hidden; }
${C} .gb-rec-add { width: 30px !important; height: 30px !important; background: var(--pop-accent) !important; color: var(--pop-ink) !important; box-shadow: 0 2px 0 rgba(27,26,24,.45) !important; transition: transform 240ms var(--pop-spring); }
${C} .gb-rec-add:active { transform: scale(.85); }
${C} .gb-rec-name { font-weight: 600 !important; }
${C} .gb-rec-price { font-family: var(--pop-display); font-size: 17px !important; font-weight: 400 !important; font-synthesis: none; letter-spacing: .012em; }

/* The bill: grey words, FREE a crooked yellow sticker, To pay in the capitals. */
${C} .gb-cart-bill [style*="color: rgb(110, 97, 85)"] { color: var(--pop-grey) !important; }
/* The line above To pay: the desktop column pads each row of the bill (globals.css), the line too, into a band. */
${C} .gb-cart-bill > div:empty { padding: 0 !important; background: #DCD8CE !important; }
${C} .gb-free { display: inline-block; padding: 3px 8px 2px; border-radius: 7px; background: var(--pop-accent); color: var(--pop-ink) !important; font-size: 11px; font-weight: 800 !important; letter-spacing: .05em; rotate: -3deg; box-shadow: 0 2px 0 rgba(0,0,0,.3); }
${C} .gb-cart-topay { align-items: baseline; font-family: var(--pop-display); font-size: 23px !important; font-weight: 400 !important; font-synthesis: none; letter-spacing: .012em; text-transform: uppercase; }

/* Pay using: white rows on the tile, the one picked yellow with an ink edge. */
${C} .gb-pay-opt { border-radius: 16px !important; transition: transform 220ms var(--pop-spring); }
${C} .gb-pay-opt:not([aria-pressed="true"]) { border-color: transparent !important; }
${C} .gb-pay-opt[aria-pressed="true"] { border-width: 2px !important; box-shadow: 2px 2px 0 var(--pop-ink); }

/* The offer strip: a yellow sticker, its small print in ink. */
${C} .gb-cart-offer { border: 2px solid var(--pop-ink) !important; border-radius: 18px !important; background: var(--pop-accent) !important; box-shadow: 3px 3px 0 var(--pop-ink); }
${C} .gb-cart-offer [style*="color: var(--gb-muted)"] { color: color-mix(in srgb, var(--pop-ink) 78%, transparent) !important; }
${C} .gb-cart-offer [style*="color: var(--gb-muted-2)"] { color: var(--pop-ink) !important; }

/* The pay bar: the button a yellow sticker, what it does in the capitals. */
${C} .gb-paybar { border-top-color: var(--pop-tile-2) !important; }
${C} .gb-pay-cta, ${E} .gb-cart-go { border: 2px solid var(--pop-ink) !important; border-radius: 16px !important; background: var(--pop-accent) !important; color: var(--pop-ink) !important; box-shadow: 3px 3px 0 var(--pop-ink) !important; transition: transform 160ms ease, box-shadow 160ms ease; }
${C} .gb-pay-cta:active:not(:disabled), ${E} .gb-cart-go:active { transform: translate(2px, 2px); box-shadow: 1px 1px 0 var(--pop-ink) !important; }
${C} .gb-pay-cta-label, ${E} .gb-cart-go { font-family: var(--pop-display); font-size: 18px !important; font-weight: 400 !important; font-synthesis: none; letter-spacing: .04em; text-transform: uppercase; }
${C} .gb-pay-cta-total { font-weight: 800 !important; letter-spacing: .05em !important; }
${C} .gb-cart-link { color: var(--pop-ink) !important; text-decoration: underline; text-underline-offset: 3px; }

${C} :is(.gb-slot, .gb-pay-cta, .gb-rec-add, .gb-cart-more, .gb-cart-pill, .gb-pay-opt, .gb-stepper button):focus-visible { outline: 2.5px solid var(--pop-ink); outline-offset: 2px; }

@media (hover: hover) and (pointer: fine) {
  ${C} .gb-pay-cta:hover:not(:disabled), ${E} .gb-cart-go:hover { transform: translate(-1px, -1px); box-shadow: 4px 4px 0 var(--pop-ink) !important; }
  ${C} .gb-rec-add:hover { transform: scale(1.08) rotate(90deg); }
  ${C} .gb-slot:hover:not(:disabled):not([aria-pressed="true"]) { background: var(--pop-tile-2) !important; }
  ${C} .gb-cart-more:hover { background: var(--pop-tile-2) !important; }
  ${C} .gb-pay-opt:hover:not([aria-pressed="true"]):not(:disabled) { transform: translateY(-1px); }
}
@media (prefers-reduced-motion: reduce) {
  ${C} :is(.gb-slot, .gb-pay-cta, .gb-rec-add, .gb-cart-more, .gb-pay-opt, .gb-stepper button) { transition: none !important; }
}
`;
