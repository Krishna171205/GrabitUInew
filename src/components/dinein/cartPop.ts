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
 *
 * A cafe with a menu app (menuApp in lib/cafeLanding, AppMenu) also gets that app's cart layout over the same
 * sections (CART_APP_CSS, data-layout="app"), after the coffee chain's app the user sent (2026-12-31): a centred
 * title over a black strip with where the order goes, the order in a white card, each dish with its photo and the
 * card's two buttons as rows, a black bar for coupons, the bill folded to one "Total bill" row with FAQs under it,
 * the small print under a "Cancellation policy" heading, and a pay bar with what's to pay on the left, a flat yellow
 * button, and along its top a yellow band only for what is true of this order (what it saves, or the coins the cafe
 * gives back). Nothing about paying changes.
 *
 * That layout is soft, as the menu app is (appMenuStyles.ts: "remove extra brutalism"): Satoshi in light weights,
 * white cards with a hairline, the picked thing plain yellow, no crooked stickers. As there, a little of the pop
 * dress's edge stays in two places: headings keep its Anton capitals, and the order's card, the biggest here, has a
 * thin ink line and a small hard shadow. Prices stay in Satoshi (Anton has no rupee sign).
 */
import type { CSSProperties } from 'react';
import { landingCafe } from '@/lib/cafeLanding';
import type { MascotKind } from './mascotKind';

/**
 * A cafe's dress for its cart, from its landing's config: the flair, the palette it needs, the menu app's layout, and
 * for that layout the logo a dish with no photo shows (as AppMenu's Photo does) and the mascot an empty cart does, and the
 * last day of its New Year touch.
 */
export function cartDress(slug: string): { flair?: 'pop'; style?: CSSProperties; layout?: 'app'; logo?: string; mascot?: MascotKind; newYear?: string } {
  const c = landingCafe(slug);
  if (c?.flair !== 'pop') return {};
  const logo = c.menuApp ? c.logoUrl : undefined;
  return {
    flair: 'pop',
    style: {
      ...(c.palette ? { '--pal-accent': c.palette.accent, '--pal-deep': c.palette.deep } : {}),
      ...(logo ? { '--app-logo': `url("${logo}")` } : {}),
    } as CSSProperties,
    layout: c.menuApp ? 'app' : undefined,
    logo,
    mascot: c.mascot,
    newYear: c.newYear,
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

/** The menu app's cart, and its empty cart (over the pop dress, so its rules come after it and beat its specificity). */
const A = ':is(.gb-cart-root, .gb-cart-empty)[data-flair="pop"][data-layout="app"]';

// A template literal: never put a backtick in these comments.
export const CART_APP_CSS = `
${A} {
  --app-night: #161513; --app-line: #E7E5DF; --app-ease: cubic-bezier(.2,.9,.2,1);
  color: var(--pop-ink); letter-spacing: 0;
}
/* The cart's own inline weights, a step lighter. Satoshi ships in 400, 500, 700 and 900 only, so 600 draws as bold
   and 800 as black. */
${A} [style*="font-weight: 800"] { font-weight: 700 !important; }
${A} [style*="font-weight: 600"] { font-weight: 400 !important; }
${A} :is(.gb-serif, .gb-cart-title) { font-family: var(--pop-display); font-weight: 400 !important; font-synthesis: none; line-height: 1.1 !important; letter-spacing: .015em; text-transform: uppercase; }

/* The bar: a plain chevron on the left, Cart in the middle. */
${A} .gb-cart-bar { border-bottom: 0 !important; }
${A} .gb-cart-head { position: relative; min-height: 38px; }
${A} .gb-cart-head > button { width: 44px !important; height: 44px !important; margin: -3px 0 -3px -12px; background: none !important; }
${A} .gb-cart-title { position: absolute; left: 50%; top: 50%; transform: translate(-50%, -50%); margin: 0; font-size: 21px; color: var(--pop-ink); }

/* Where the order goes: a black strip from edge to edge, the count in the yellow. */
${A} .gb-cart-where { display: flex; align-items: center; gap: 12px; padding: 12px 16px; background: var(--app-night); color: #fff; animation: gb-app-fade .45s ease backwards; }
${A} .gb-cart-where > .gb-ms { flex: none; }
${A} .gb-cart-where-t { flex: 1; min-width: 0; font-size: 15px; font-weight: 500; line-height: 1.3; }
${A} .gb-cart-where-t small { display: block; font-size: 13px; font-weight: 400; color: rgba(255,255,255,.74); }
${A} .gb-cart-where-t > span { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
${A} .gb-cart-where b { flex: none; color: var(--pop-accent); font-size: 14px; font-weight: 500; }

/* The order, in the page's one card with an ink line and a hard shadow: each dish's photo with its veg mark, a light name, the menu's stepper and
   the line's total. The price of one shows only where the total isn't that already. */
${A} .gb-cart-items { margin: 14px 16px 0; padding: 2px 12px 0 !important; border: 1.5px solid var(--pop-ink); border-radius: 18px; background: #fff; box-shadow: 3px 3px 0 var(--pop-ink); animation: gb-app-rise .45s var(--app-ease) .05s backwards; }
/* A line: the photo down its left; beside it the name, the stepper and the total; under them, across the rest of the card, what was
   chosen in small italics (the size first) and, as in the coffee chain's cart, Customize, which opens the add-on sheet on it. */
${A} .gb-cart-line { display: grid !important; grid-template-columns: auto minmax(0, 1fr) auto auto; grid-template-rows: auto auto auto 1fr; align-items: center !important; gap: 0 10px !important; border-bottom-color: var(--app-line) !important; }
${A} .gb-cart-line-t { display: contents; }
${A} .gb-cart-line-name { grid-area: 1 / 2; }
${A} .gb-cart-line > :is(.gb-stepper, button) { grid-area: 1 / 3; }
${A} .gb-cart-line-total { grid-area: 1 / 4; }
${A} :is(.gb-cart-line-extras, .gb-cart-line-price, .gb-cart-line-acts) { grid-column: 2 / -1; }
${A} .gb-cart-line-extras { margin-top: 1px !important; font-size: 12.5px !important; font-style: italic; line-height: 1.35; color: #45433F !important; }
${A} .gb-cart-line-acts { display: flex; flex-wrap: wrap; align-items: center; gap: 0 18px; min-height: 30px; }
${A} .gb-cart-line-pick { display: inline-flex; align-items: center; gap: 2px; min-height: 30px; padding: 0; border: 0; background: none; color: var(--pop-ink); font: inherit; font-size: 13px; font-weight: 700; font-style: italic; cursor: pointer; }
${A} .gb-cart-line:has(+ .gb-cart-more-row) { border-bottom: 0 !important; }
${A} .gb-cart-thumb { grid-area: 1 / 1 / span 4; align-self: start; display: block; position: relative; flex: none; width: 56px; height: 56px; border-radius: 14px; overflow: hidden; background: var(--pop-tile); }
/* Photos a shade closer than their frames: one of the menu's has a green line baked into its sides. */
${A} :is(.gb-cart-thumb, .gb-rec-photo):not([data-logo]) > img { transform: scale(1.05); }
${A} .gb-cart-thumb > span { position: absolute; z-index: 1; left: 4px; top: 4px; background: #fff; }
${A} .gb-cart-line-name { font-size: 14.5px !important; font-weight: 500 !important; line-height: 1.3; letter-spacing: -.005em; }
${A} .gb-cart-line-price { font-size: 13px !important; color: var(--pop-grey) !important; }
${A} .gb-cart-line-price[data-same] { display: none !important; }
${A} .gb-cart-line-acts > button:not([class]) { min-height: 30px; margin-top: 0 !important; font-size: 13px !important; font-weight: 400 !important; color: var(--pop-grey) !important; }
${A} .gb-cart-line-acts > span { background: var(--pop-tile) !important; font-size: 12.5px !important; font-weight: 500 !important; }
${A} .gb-cart-line-acts > span > .gb-ms:first-child { display: none; }
/* The note sheet (LineNote), which opens from a line: white rather than cream, its Save the menu app's yellow button. */
${A} .gb-cart-line-acts > div > div { background: #fff !important; -webkit-backdrop-filter: none !important; backdrop-filter: none !important; box-shadow: 0 -20px 50px -24px rgba(0,0,0,.45) !important; }
${A} .gb-cart-line-acts > div button { font-size: 14px !important; font-weight: 500 !important; }
${A} .gb-cart-line-acts > div input { font-size: 16px !important; font-weight: 400 !important; }
${A} .gb-cart-line-acts > div > div > div:last-child > button:last-child:not(:disabled) { background: var(--pop-accent) !important; color: var(--pop-ink) !important; font-weight: 700 !important; }
${A} :is(input, textarea)::placeholder { color: #7D786D; opacity: 1; }
${A} .gb-cart-line-total { min-width: 40px !important; font-family: inherit; font-size: 14.5px !important; font-weight: 700 !important; letter-spacing: 0; }
${A} .gb-stepper { border-radius: 12px !important; }
${A} .gb-stepper button { width: 27px !important; }
/* Add more items and the note: rows across the card's foot, each with a round button. */
${A} .gb-cart-more-row { flex-direction: column; gap: 0 !important; margin: 0 -12px !important; border-top: 1px solid var(--app-line); }
${A} .gb-cart-more-row > .gb-cart-more { flex-direction: row-reverse; justify-content: space-between !important; padding: 12px 14px 12px 16px !important; border-radius: 0 !important; background: transparent !important; color: var(--pop-ink) !important; font-size: 14.5px !important; font-weight: 500 !important; }
${A} .gb-cart-more-row > .gb-cart-more + .gb-cart-more { border-top: 1px solid var(--app-line) !important; border-radius: 0 0 17px 17px !important; }
${A} .gb-cart-more-row > .gb-cart-more .gb-ms { width: 27px; height: 27px; margin: 0; border-radius: 50%; display: grid; place-items: center; background: #fff; box-shadow: inset 0 0 0 1px #DAD6CC; }
${A} .gb-cart-note { margin: 0 0 12px !important; border-radius: 14px !important; font-size: 16px !important; font-weight: 400 !important; }

/* A dish with no photo: the cafe's logo (it's on white, which multiplying takes out) on the plain tile. */
${A} [data-logo] { isolation: isolate; background: radial-gradient(circle at 50% 40%, #fff, var(--pop-tile) 78%); }
${A} [data-logo] > img { display: none; }
${A} [data-logo]::after { content: ''; position: absolute; inset: 0; background: var(--app-logo) center / 62% auto no-repeat; mix-blend-mode: multiply; pointer-events: none; }

/* Coupons: a black bar that opens the offers. */
${A} .gb-cart-coupons { display: flex; align-items: center; gap: 11px; width: calc(100% - 32px); margin: 17px 16px 0; padding: 14px 12px 14px 16px; border: 0; border-radius: 14px; background: var(--app-night); color: var(--pop-accent); font: inherit; font-size: 14.5px; font-weight: 500; letter-spacing: 0; text-align: left; cursor: pointer; transition: transform 200ms var(--app-ease); animation: gb-app-rise .45s var(--app-ease) .1s backwards; }
${A} .gb-cart-coupons-t { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
${A} .gb-cart-coupons b { flex: none; display: inline-flex; align-items: center; font-weight: 500; }
${A} .gb-cart-coupons:disabled { cursor: default; color: rgba(255,255,255,.74); }
${A} .gb-cart-coupons:active:not(:disabled) { transform: scale(.98); }

/* Pickup, delivery, dine in: the menu app's segment, the one picked in black with yellow words. */
${A} .gb-cart-modes { border-radius: 14px !important; }
${A} .gb-cart-modes button { border-radius: 11px !important; font-weight: 500 !important; }
${A} .gb-cart-modes button[aria-pressed="true"] { color: var(--pop-accent) !important; }

/* Pickup time (or the address, or the table) and how to pay: white cards with a hairline. One that shakes for
   attention glows in the yellow. */
${A} :is(.gb-cart-card, .gb-cart-pay, .gb-cart-dine) { margin-top: 14px !important; padding: 16px !important; border: 1px solid var(--app-line) !important; border-radius: 18px !important; background: #fff !important; }
${A} .gb-shake { border-color: var(--pop-accent) !important; box-shadow: 0 0 0 3px color-mix(in srgb, var(--pop-accent) 45%, transparent) !important; }
${A} :is(.gb-cart-card, .gb-cart-pay, .gb-cart-dine) .gb-serif { font-size: 20px !important; }
${A} .gb-card-sub { margin: 3px 0 0 28px !important; font-size: 13px !important; font-weight: 400 !important; line-height: 1.4; color: var(--pop-grey) !important; }
${A} .gb-cart-pill { background: var(--pop-tile) !important; font-size: 13px !important; font-weight: 500 !important; }
${A} .gb-cart-pill[data-on] { background: var(--pop-accent) !important; box-shadow: none; }
${A} button[aria-label="Confirm time"] { background: var(--pop-accent) !important; color: var(--pop-ink) !important; }
/* The times run to the card's edges, the one picked plain yellow. */
${A} .gb-slots { gap: 8px !important; margin: 13px -16px 0 !important; padding: 0 16px !important; }
${A} .gb-slot { border-radius: 12px !important; background: var(--pop-tile) !important; padding: 12px 14px !important; font-size: 14px !important; font-weight: 500 !important; }
${A} .gb-slot[aria-pressed="true"] { background: var(--pop-accent) !important; box-shadow: none; }
${A} .gb-slot:disabled { background: transparent !important; }
${A} .gb-pay-opt { border: 1px solid var(--app-line) !important; border-radius: 14px !important; background: #fff !important; }
${A} .gb-pay-opt[aria-pressed="true"] { border: 1.5px solid var(--pop-accent) !important; box-shadow: none; }
${A} .gb-pay-opt:not([aria-pressed="true"]) > div:last-child { border-color: var(--gb-muted-2) !important; }

/* Complete your meal with: no box, but a heading over the menu app's own tiles. */
${A} .gb-rec { margin: 26px 0 0 !important; padding: 0 !important; border: 0 !important; border-radius: 0 !important; background: none !important; }
${A} .gb-rec > div:first-child { margin-bottom: 11px !important; padding: 0 16px !important; }
${A} .gb-rec > div:first-child > div:first-child { display: none !important; }
${A} .gb-rec .gb-rec-title { font-size: 25px !important; }
${A} .gb-rec-tabs { gap: 8px !important; margin: 0 0 13px !important; padding: 0 16px !important; border-radius: 0 !important; }
${A} .gb-rec-tabs button { padding: 8px 15px !important; background: var(--pop-tile) !important; font-size: 13.5px !important; font-weight: 500 !important; }
${A} .gb-rec-tabs button[aria-pressed="true"] { background: var(--pop-accent) !important; color: var(--pop-ink) !important; }
${A} .gb-rec > .gb-scroll:last-child { gap: 12px !important; padding: 0 16px !important; }
${A} .gb-rec-item { width: 132px !important; border-radius: 0 !important; overflow: visible !important; background: none !important; }
${A} .gb-rec-photo { height: auto !important; aspect-ratio: 1; margin: 0; border-radius: 18px; background: var(--pop-tile); }
${A} .gb-rec-item > div:last-child { padding: 8px 2px 0 !important; }
${A} .gb-rec-add { z-index: 1; right: 6px !important; bottom: 6px !important; width: 42px !important; height: 32px !important; border: 1.5px solid var(--pop-accent) !important; border-radius: 12px !important; background: #fff !important; box-shadow: none !important; }
${A} .gb-rec-add:active { transform: scale(.92); background: var(--pop-accent) !important; }
${A} .gb-rec-name { font-size: 14px !important; font-weight: 500 !important; }
${A} .gb-rec-price { margin-top: 3px !important; font-family: inherit; font-size: 14.5px !important; font-weight: 700 !important; letter-spacing: 0; }

/* The bill as rows with an icon: Total bill opens what it's made of; FAQs under it. The total is that row's, so To pay
   goes. */
${A} .gb-cart-bill { margin-top: 24px !important; padding: 0 16px !important; border: 1px solid var(--app-line) !important; border-radius: 18px !important; background: #fff !important; }
${A} .gb-cart-bill:not([data-open]) .gb-bill-row { display: none !important; }
${A} .gb-cart-bill .gb-cart-topay, ${A} .gb-cart-bill > div:empty { display: none !important; }
${A} .gb-cart-bill[data-open] .gb-bill-row { animation: gb-app-fade .3s ease backwards; }
${A} .gb-bill-row { padding: 0 0 10px 37px !important; font-size: 14px !important; font-weight: 400 !important; }
${A} .gb-cart-bill > :is(div, button):not([class]):not(:empty) { padding: 0 0 13px 37px !important; }
${A} :is(.gb-bill-total, .gb-bill-faq) { display: flex; align-items: center; gap: 13px; color: var(--pop-ink); text-align: left; }
${A} .gb-bill-total { width: 100%; padding: 13px 0; border: 0; background: none; font: inherit; letter-spacing: 0; cursor: pointer; }
${A} .gb-bill-faq { margin: 0 -16px; padding: 13px 16px; border-top: 1px solid var(--app-line); text-decoration: none; }
${A} .gb-bill-t { flex: 1; min-width: 0; }
${A} .gb-bill-t b { display: block; font-size: 15px; font-weight: 500; }
${A} .gb-bill-t b > span { margin-left: 4px; font-weight: 700; }
${A} .gb-bill-t small { display: block; margin-top: 1px; font-size: 13.5px; font-weight: 400; color: var(--pop-grey); }
${A} .gb-bill-arrow { transition: transform .3s var(--app-ease); }
${A} .gb-cart-bill[data-open] .gb-bill-arrow { transform: rotate(180deg); }
${A} .gb-free { padding: 2px 8px; border-radius: 6px; font-size: 12px; font-weight: 700 !important; letter-spacing: 0; rotate: none; box-shadow: none; }

/* The small print under its heading, from the left. */
${A} .gb-cart-policy-h { display: flex; align-items: center; gap: 8px; margin: 26px 16px 0; font-size: 14px; font-weight: 500; text-transform: uppercase; color: var(--pop-ink); }
${A} :is(.gb-cart-policy, .gb-cart-fine) { margin: 6px 16px 0 !important; text-align: left !important; font-weight: 400 !important; color: var(--pop-grey) !important; }
${A} .gb-cart-policy { font-size: 13.5px !important; }
${A} .gb-cart-fine { font-size: 12.5px !important; }

/* The pay bar: what's to pay on the left, a flat yellow button, and along its top the yellow band. */
${A} .gb-paybar { border-top-color: var(--app-line) !important; border-radius: 18px 18px 0 0; box-shadow: 0 -12px 28px -20px rgba(0,0,0,.34) !important; }
${A} .gb-paybar:has(.gb-cart-band) { border-top: 0 !important; }
${A} .gb-cart-band { display: flex; align-items: center; justify-content: center; gap: 7px; margin: -12px -14px 12px; padding: 9px 16px; border-radius: 18px 18px 0 0; background: var(--pop-accent); color: var(--pop-ink); font-size: 13.5px; font-weight: 500; line-height: 1.35; animation: gb-app-fade .5s ease .1s backwards; }
${A} .gb-cart-band b { font-weight: 700; }
${A} .gb-cart-band .gb-ms { flex: none; }
${A} .gb-paybar-k { font-size: 13.5px; font-weight: 400; line-height: 1.2; color: var(--pop-ink); }
${A} .gb-paybar-v { font-size: 20px; font-weight: 700; line-height: 1.15; letter-spacing: -.01em; color: var(--pop-ink); }
${A} .gb-paybar-m { display: inline-flex; align-items: center; gap: 1px; font-size: 12.5px; font-weight: 400; color: var(--pop-grey); }
${A} :is(.gb-pay-cta, .gb-cart-go) { border: 0 !important; border-radius: 14px !important; box-shadow: none !important; transition: transform 180ms var(--app-ease), filter 160ms ease; }
${A} .gb-pay-cta { min-height: 54px; }
${A} .gb-pay-cta:active:not(:disabled), ${A} .gb-cart-go:active { transform: scale(.98); box-shadow: none !important; }
${A} :is(.gb-pay-cta-total, .gb-pay-cta-label .gb-ms) { display: none !important; }
${A} :is(.gb-pay-cta-label, .gb-cart-go) { font-family: inherit; font-size: 16.5px !important; font-weight: 700 !important; letter-spacing: -.005em !important; text-transform: none !important; }
${A} :is(.gb-cart-coupons, .gb-bill-total, .gb-bill-faq, .gb-cart-more, .gb-cart-go, .gb-cart-line-pick):focus-visible { outline: 2.5px solid var(--pop-ink); outline-offset: 2px; }

/* Nothing in it yet: the bunny waves (EmptyCartBunny). */
${A} .gb-cart-bun { display: block; width: 172px; height: 187px; margin-bottom: 2px; }
${A}.gb-cart-empty .gb-serif { font-size: 27px !important; }
${A}.gb-cart-empty .gb-serif + div { font-size: 15px !important; font-weight: 400 !important; }
${A} .gb-cart-go { padding: 15px 28px !important; }

/* Two columns from 1180px (globals.css): the cards there drop their side margins, so these line up with them. */
@media (min-width: 1180px) {
  ${A} :is(.gb-cart-where, .gb-cart-items, .gb-cart-coupons, .gb-cart-pay, .gb-cart-dine) { margin-left: 0 !important; margin-right: 0 !important; }
  ${A} .gb-cart-where { border-radius: 16px; }
  ${A} .gb-cart-coupons { width: 100%; }
  ${A} .gb-cart-items { padding: 2px 20px 0 !important; }
  ${A} .gb-cart-thumb { width: 76px; height: 76px; }
  ${A} :is(.gb-cart-line-name, .gb-cart-line-total) { font-size: 16.5px !important; }
  ${A} .gb-cart-line-total { min-width: 64px !important; }
  ${A} .gb-stepper button { width: 32px !important; }
  ${A} .gb-cart-more-row { margin: 0 -20px !important; }
  ${A} .gb-cart-more-row > .gb-cart-more { padding: 15px 20px !important; }
  ${A} .gb-rec > div:first-child, ${A} .gb-rec-tabs, ${A} .gb-rec > .gb-scroll:last-child { padding-left: 0 !important; padding-right: 0 !important; }
  ${A} .gb-rec-item { width: 164px !important; }
  ${A} .gb-cart-bill { margin: 0 !important; }
  ${A} .gb-cart-policy-h, ${A} :is(.gb-cart-policy, .gb-cart-fine) { margin-left: 4px !important; margin-right: 4px !important; }
  ${A} .gb-paybar { border: 1px solid var(--app-line) !important; border-radius: 18px !important; box-shadow: none !important; }
  ${A} .gb-cart-band { margin: -17px -17px 15px; }
}

@keyframes gb-app-rise { from { opacity: 0; transform: translateY(12px); } }
@keyframes gb-app-fade { from { opacity: 0; } }
@media (hover: hover) and (pointer: fine) {
  ${A} .gb-pay-cta:hover:not(:disabled), ${A} .gb-cart-go:hover { transform: none; box-shadow: none !important; filter: brightness(1.04); }
  ${A} .gb-rec-add:hover { transform: scale(1.05); }
  ${A} .gb-cart-more-row > .gb-cart-more:hover, ${A} .gb-bill-faq:hover { background: var(--pop-tile) !important; }
  ${A} .gb-bill-faq:hover { border-radius: 0 0 17px 17px; }
}
@media (prefers-reduced-motion: reduce) {
  ${A} :is(.gb-cart-where, .gb-cart-items, .gb-cart-coupons, .gb-cart-band, .gb-bill-row) { animation: none !important; }
  ${A} :is(.gb-pay-cta, .gb-cart-go, .gb-cart-coupons, .gb-bill-arrow) { transition: none !important; }
}
`;
