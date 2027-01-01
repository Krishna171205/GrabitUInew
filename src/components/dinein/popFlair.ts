/**
 * The "pop" flair (flair: 'pop' in lib/cafeLanding.ts; The Hims Cafe's): its landing, places and menu in a
 * bolder, younger dress. It follows a quick-commerce app reference the user sent (2026-12-24) and what 2026
 * trend reports say younger guests take to: type-first layouts with big heavy type, bright colour, sticker
 * touches, and controls that feel physical to press. The layouts stay as they are; only the dress changes:
 * - titles, prices and the footer's name in heavy condensed capitals (Anton), names and text in Satoshi;
 * - light warm-grey tiles on the white page, each photo or 3D icon tucked into its tile's corner;
 * - round buttons: the cafe's accent for a pick's "+" (it opens the dish, whose sheet adds it), grey elsewhere;
 * - the menu button, the carousel's tags and the footer's tags as stickers.
 * It sits over the studio look and the cafe's palette. Without data-flair on a root, none of it applies.
 * Ramyun House wears it too (lib/browseOnly.ts), in its sign's red, with its own menu and dish sheet.
 * ("Flair", not "skin": a skin here is a cafe's own address, lib/skinContext.)
 */
export type CafeFlair = 'pop';

/** The landing (its specificity matches the palette's rules, and this sheet comes after them). */
const P = '.rm-c[data-look="studio"][data-flair="pop"]';
/** A place: rewards, offers and the rest. */
const Q = '.rm-p[data-flair="pop"]';
/** The menu (DistrictMenu). */
const M = '.dm-root[data-flair="pop"]';
/** Ramyun House's own menu (RamyunMenu), and a dish's sheet over it (RamyunDishSheet). */
const R = '.rm-menu[data-flair="pop"]';
const S = '.rm-layer[data-flair="pop"]';

/** The landing and a place in the flair's soft form (POP_SOFT_CSS). */
const PS = `${P}[data-soft]`;
const QS = `${Q}[data-soft]`;

// A template literal: never put a backtick in these comments.
export const POP_CSS = `
${P}, ${Q}, ${R}, ${S} {
  --pop-tile: #F6F5F1;
  --pop-tile-hover: #EFEDE7;
  --pop-ink: var(--pal-deep, #1B1A18);
  /* What's written on the accent: black on a light one (The Hims Cafe's yellow), white on a deep one (a red). */
  --pop-on: var(--pal-on, #1B1A18);
  --pop-grey: #6B675F;
  --pop-accent: var(--pal-accent, #FFA53C);
  --pop-display: var(--font-anton), Impact, 'Arial Narrow', sans-serif;
  --pop-spring: cubic-bezier(.34, 1.56, .64, 1);
  /* The palette's tints of the accent (chips, folds, the back button) as the reference's neutral greys. */
  --c-chip: #EFEDE7;
  --c-mist: var(--pop-tile);
}

/* Titles: big condensed capitals, from the left, no rules beside them. */
${P} .rm-s-title { justify-content: flex-start; gap: 10px; margin: 24px 2px 2px; font-family: var(--pop-display); font-size: 25px; font-weight: 400; font-synthesis: none; line-height: 1.02; letter-spacing: .012em; text-transform: uppercase; color: var(--pop-ink); }
${P} .rm-s-title::before, ${P} .rm-s-title::after { content: none; }
/* A row's title with its round button (Explore more opens the whole menu). */
${P} .rm-dr-head { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 24px 2px 2px; }
${P} .rm-dr-head > .rm-s-title { margin: 0; }
${P} .rm-dr-more { flex: none; width: 38px; height: 38px; padding: 0; border: 0; border-radius: 50%; display: grid; place-items: center; background: var(--pop-tile); color: var(--pop-ink); cursor: pointer; transition: transform 220ms var(--pop-spring), background-color 160ms ease; }
${P} .rm-dr-more:active { transform: scale(.9); }
${P} :is(.rm-dr-more, .rm-dr-cat, .rm-dr-view):focus-visible { outline: 2.5px solid var(--pop-ink); outline-offset: 2px; }

/* The cafe's line beside its logo. */
${P} .rm-s-plain-sub { font-size: 13px; font-weight: 500; color: color-mix(in srgb, var(--pop-ink) 74%, transparent); }
/* No logo (Ramyun House has a photo of its sign, not a logo): the name as one, stacked capitals in the accent,
   its line beside it as a logo's is. */
${P} .rm-s-plain-head:not([data-logo]) { display: flex; align-items: center; gap: 14px; }
${P} .rm-s-plain-head:not([data-logo]) .rm-s-plain-name { flex: none; width: min-content; font-family: var(--pop-display); font-size: 29px; font-weight: 400; font-synthesis: none; line-height: .9; letter-spacing: .02em; text-transform: uppercase; color: var(--pop-accent); }
${P} .rm-s-plain-head:not([data-logo]) .rm-s-plain-sub { margin: 0; white-space: normal; text-wrap: balance; }

/* The menu card: rounder, its button a sticker (an ink edge and a hard shadow that presses flat). */
${P} .rm-s-hero { border-radius: 22px; }
${P} .rm-s-cta { border: 2px solid var(--pop-ink); box-shadow: 3px 3px 0 var(--pop-ink); transition: transform 160ms var(--rm-ease), box-shadow 160ms var(--rm-ease); }
${P} .rm-s-cta:active { transform: translate(2px, 2px); box-shadow: 1px 1px 0 var(--pop-ink); }
${P} .rm-s-cta-label { font-family: var(--pop-display); font-size: 16px; font-weight: 400; font-synthesis: none; letter-spacing: .04em; text-transform: uppercase; }
${P} .rm-s-cta-pill { font-weight: 700; }
${P} .rm-s-cta-go { background: var(--pop-ink); color: var(--pop-accent); box-shadow: none; }
/* The carousel's own slides: their headline in the display capitals, their tag a sticker. */
${P} .rm-sc-headline { font-family: var(--pop-display); font-size: 25px; font-weight: 400; font-synthesis: none; line-height: 1; letter-spacing: .012em; word-spacing: 0; text-transform: uppercase; }
${P} .rm-sc-tag { rotate: -3deg; background: var(--pop-accent); color: var(--pop-on); box-shadow: 0 2px 0 rgba(0,0,0,.3); }

/* Explore more: a grey tile per section, its name at the top and its photo, round, tucked into the corner. */
${P} .rm-dr-cats { grid-auto-columns: 108px; gap: 10px; padding: 2px 16px 6px; }
/* (A button centres what it holds; as a flex column its name sits at the top.) */
${P} .rm-dr-cat { position: relative; display: flex; flex-direction: column; justify-content: flex-start; align-items: flex-start; height: 132px; padding: 11px 11px 11px 12px; border-radius: 16px; background: var(--pop-tile); box-shadow: none; overflow: hidden; color: var(--pop-ink); text-align: left; transition: transform 220ms var(--rm-ease), background-color 200ms ease; }
${P} .rm-dr-cat-name { position: relative; z-index: 1; display: block; min-height: 0; padding: 0; font-family: var(--font-ui), sans-serif; font-size: 14px; font-weight: 700; line-height: 1.16; letter-spacing: -.005em; text-transform: none; text-wrap: balance; }
${P} .rm-dr-cat-ph { position: absolute; right: -14px; bottom: -14px; width: 92px; height: 92px; aspect-ratio: auto; border-radius: 50%; box-shadow: 0 0 0 3px #fff, 0 12px 20px -12px rgba(27,26,24,.55); transition: transform 360ms var(--pop-spring); }

/* Top picks: grey cards, the name plain, the price in the display capitals, a round "+" in the accent. */
${P} .rm-dr-picks { grid-auto-columns: 150px; gap: 10px; padding: 2px 16px 8px; }
/* The menu app's tiles (a cafe with AppMenu) keep their own, bigger width. */
${P} .rm-dr-picks[data-tiles="app"] { grid-auto-columns: 164px; gap: 12px; }
${P} .rm-dr-pick { border-radius: 18px; background: var(--pop-tile); box-shadow: none; }
${P} .rm-dr-pick-ph { margin: 7px 7px 0; aspect-ratio: 1 / .86; border-radius: 13px; }
${P} .rm-dr-pick-body { gap: 4px; padding: 8px 10px 10px 11px; }
${P} .rm-dr-pick-name { font-family: var(--font-ui), sans-serif; font-size: 13.5px; font-weight: 500; line-height: 1.24; color: var(--pop-ink); }
${P} .rm-dr-pick-foot { margin-top: 4px; }
${P} .rm-dr-pick-price { font-family: var(--pop-display); font-size: 21px; font-weight: 400; font-synthesis: none; line-height: 1; letter-spacing: .012em; color: var(--pop-ink); }
${P} .rm-dr-view { width: 38px; height: 38px; padding: 0; border-radius: 50%; display: grid; place-items: center; background: var(--pop-accent); color: var(--pop-on); transition: transform 240ms var(--pop-spring), filter 160ms ease; }
${P} .rm-dr-view .rm-ic { display: grid; place-items: center; }
${P} .rm-dr-pick:active .rm-dr-view { transform: scale(.88); }
${P} .rm-dr-dot { width: 6px; height: 6px; border-radius: 999px; transition: width 240ms var(--rm-ease), background-color 200ms ease; }
${P} .rm-dr-dot[data-on] { width: 18px; transform: none; background: var(--pop-ink); }

/* Earn & save: grey tiles, the name and its line at the top, the 3D icon big in the corner, a round arrow. */
${P} .rm-b-card:not([data-hint]) { box-shadow: none; }
${P} .rm-s-tiles { gap: 10px; }
${P} .rm-s-tile { justify-content: flex-start; gap: 3px; min-height: 126px; padding: 13px 14px 14px; border-radius: 18px; background: var(--pop-tile); overflow: hidden; }
${P} .rm-s-tile .rm-s-ic { left: auto; top: auto; right: 6px; bottom: 4px; width: 76px; height: 76px; }
${P} .rm-s-tile .rm-s-go { right: auto; top: auto; left: 12px; bottom: 12px; width: 32px; height: 32px; background: #fff; color: var(--pop-ink); }
${P} .rm-s-name { font-family: var(--font-ui), sans-serif; font-size: 15px; font-weight: 700; line-height: 1.15; letter-spacing: -.01em; text-transform: none; color: var(--pop-ink); }
${P} .rm-s-tile .rm-s-name { font-size: 16.5px; letter-spacing: -.012em; }
${P} .rm-s-sub { font-size: 12.5px; font-weight: 500; color: var(--pop-grey); }

/* The rows: grey, the icon on a white square, a round arrow on white. */
${P} .rm-s-rows { gap: 8px; }
${P} .rm-s-row { gap: 12px; min-height: 62px; padding: 10px 11px 10px 10px; border-radius: 18px; background: var(--pop-tile); }
${P} .rm-s-row .rm-s-ic { width: 42px; height: 42px; border-radius: 13px; background: #fff; }
${P} .rm-s-sq { width: 36px; height: 36px; border-radius: 50%; background: #fff; color: var(--pop-ink); }
${P} .rm-s-rows-pair .rm-s-row { gap: 9px; min-height: 56px; padding: 8px 9px; }
${P} .rm-s-rows-pair .rm-s-row .rm-s-ic { width: 36px; height: 36px; border-radius: 11px; }
${P} .rm-s-rows-pair .rm-s-name { font-size: 13.5px; }
${P} .rm-s-rows-pair .rm-s-sub { font-size: 11.5px; }
${P} .rm-s-rows-pair .rm-s-sq { width: 30px; height: 30px; border-radius: 50%; }
/* Two to a row on a small phone: the name needs the arrow's room. */
@media (max-width: 374px) { ${P} .rm-s-rows-pair .rm-s-sq { display: none; } }
${P} .rm-s-txt .rm-b-star { color: #DCD8CE; }
${P} .rm-s-txt .rm-b-star[data-on] { color: var(--pop-accent); }
${P} .rm-b-card[data-hint] :is(.rm-s-go, .rm-s-sq) { background: var(--pop-accent); color: var(--pop-on); }

/* Share and Book: grey rounds, their names in ink. */
${P} .rm-x { margin-top: 20px; gap: 18px; }
${P} .rm-x-ic { width: 52px; height: 52px; background: var(--pop-tile); color: var(--pop-ink); box-shadow: none; }
${P} .rm-x-label { font-size: 12px; font-weight: 700; color: var(--pop-ink); }

/* The footer: its name in the display capitals, its tags as stickers stuck on a little crooked. */
${P} .rm-s-footer-title { font-family: var(--pop-display); font-size: 40px; font-weight: 400; font-synthesis: none; line-height: .98; letter-spacing: .012em; text-transform: uppercase; }
${P} .rm-s-footer-chips { gap: 9px 7px; margin-top: 18px; }
${P} .rm-s-footer-chips > li { padding: 7px 13px; border: 0; background: #FAF7F2; color: var(--pop-ink); font-size: 12.5px; font-weight: 700; rotate: -2deg; box-shadow: 0 2px 0 rgba(0,0,0,.28); }
${P} .rm-s-footer-chips > li:nth-child(even) { rotate: 1.6deg; background: var(--pop-accent); color: var(--pop-on); }
${P} .rm-s-footer-chips > li:nth-child(3n) { rotate: -.8deg; }

/* A place's title in the display capitals too, and the rewards' list title as the landing's section titles. */
${Q} .rm-p-title { font-family: var(--pop-display); font-size: 34px; font-weight: 400; font-synthesis: none; line-height: 1; letter-spacing: .012em; text-transform: uppercase; }
${Q} .rm-ms-h { justify-content: flex-start; margin: 28px 2px 0; font-family: var(--pop-display); font-size: 25px; font-weight: 400; font-synthesis: none; line-height: 1.02; letter-spacing: .012em; text-transform: uppercase; color: var(--pop-ink); }
${Q} .rm-ms-h::before, ${Q} .rm-ms-h::after { content: none; }
${Q} .rm-ms-chip:is([data-kind="ahead"], [data-kind="done"]) { background: var(--c-chip); color: var(--pop-ink); }
/* Refer a friend (ReferSteps): its title in the display capitals too, from the left, over the same list. */
${Q} .rm-p-sub { font-family: var(--pop-display); font-size: 25px; font-weight: 400; font-synthesis: none; line-height: 1.02; letter-spacing: .012em; text-transform: uppercase; text-align: left; color: var(--pop-ink); }
${Q} .rm-p-refer .rm-p-lead { margin-left: 2px; text-align: left; }
/* Under Refer a friend, How it works is a step down, not a second title. */
${Q} .rm-p-refer .rm-ms-h { margin-top: 24px; font-size: 18px; letter-spacing: .03em; }

/* The games in the cafe's colours (TableGames reads the app's tokens): the yellow for what's picked and pressed,
   black written on it, grey tiles, and a black table and board frame, since darkening a yellow the way the games
   darken a cafe's primary turns it brown. */
${Q} .rm-p-games {
  --gb-primary: var(--pop-accent);
  --gb-on-primary: var(--pop-on);
  /* The how-to fold's round: black, its chevron (the primary) yellow. */
  --gb-primary-pale: var(--pop-ink);
  /* Tic-tac-toe's squares: grey, no outline. */
  --gb-primary-soft: transparent;
  --gb-text-strong: var(--pop-ink);
  --gb-card: var(--pop-tile);
  --gb-line-3: transparent;
  --gm-table: var(--pop-ink);
  --gm-wood: linear-gradient(145deg, #3B3832, #26241F 55%, #161512);
}
${Q} .rm-p-games [role="tablist"] { gap: 6px !important; }
/* Each tab as wide as its name, the room left shared out: in equal quarters, MINI SUDOKU ran edge to edge. */
${Q} .rm-p-games [role="tab"] { flex: 1 1 auto !important; padding: 0 9px !important; white-space: nowrap; border-radius: 999px !important; font-family: var(--pop-display) !important; font-size: 13.5px !important; font-weight: 400 !important; font-synthesis: none; letter-spacing: .03em; text-transform: uppercase; transition: transform 220ms var(--pop-spring); }
${Q} .rm-p-games [role="tab"][aria-selected="true"] { border-color: var(--pop-ink) !important; box-shadow: 2px 2px 0 var(--pop-ink); }
${Q} .rm-p-games [role="tab"]:active { transform: scale(.94); }
/* What's drawn in the yellow on the grey (an O, a number filled in) keeps an ink outline, like a sticker's. */
${Q} .rm-p-games :is([data-mark="O"], [data-entry]) { -webkit-text-stroke: 2px var(--pop-ink); paint-order: stroke fill; }
/* 2048's arrows: yellow keys on the black table. */
${Q} .rm-p-games button[aria-label^="Move "] { background: var(--pop-accent) !important; color: var(--pop-on) !important; box-shadow: 0 3px 0 rgba(0,0,0,.55) !important; }
${Q} .rm-p-games button[aria-label^="Move "]:active { transform: translateY(2px); box-shadow: 0 1px 0 rgba(0,0,0,.55) !important; }

/* The menu: its book serif and school hand become the display capitals, section titles from the left with no
   rules, its text Satoshi as the landing's, prices in the capitals, Add a pill in the accent. Its layout stays. */
${M} {
  --dm-serif: var(--font-anton), Impact, 'Arial Narrow', sans-serif;
  --dm-hand: var(--font-anton), Impact, 'Arial Narrow', sans-serif;
  --dm-text: var(--font-ui), var(--font-deva, sans-serif), system-ui, sans-serif;
}
${M} :is(.dm-name, .dm-label > span, .dm-label > h2, .dm-menuhead small, .dm-menuhead h2, .dm-book span, .dm-bh-top b, .dm-bookbody > h2, .dm-bsec > h3) { font-weight: 400; font-synthesis: none; letter-spacing: .012em; text-transform: uppercase; }
${M} .dm-name { font-size: 42px; line-height: 1.04; }
${M} .dm-label { gap: 0; }
${M} .dm-label::before, ${M} .dm-label::after { content: none; }
${M} :is(.dm-label > span, .dm-label > h2) { max-width: none; font-size: 25px; line-height: 1.04; text-align: left; }
${M} .dm-menuhead small { font-size: 15px; line-height: 1.2; letter-spacing: .08em; }
${M} .dm-menuhead h2 { font-size: 36px; line-height: 1.04; }
${M} .dm-book span { font-size: 26px; line-height: 1.02; }
${M} .dm-bh-top b { font-size: 22px; line-height: 1.1; }
${M} .dm-bookbody > h2 { font-size: 34px; line-height: 1.06; }
${M} .dm-bsec > h3 { font-size: 26px; line-height: 1.1; }
${M} :is(.dm-card-txt span, .dm-flow-price, .dm-row-foot > span) { font-family: var(--font-anton), Impact, sans-serif; font-weight: 400; font-synthesis: none; letter-spacing: .012em; }
${M} .dm-card-txt span { font-size: 17px; line-height: 1.05; }
${M} .dm-flow-price { font-size: 21px; line-height: 1.1; }
${M} .dm-row-foot > span { font-size: 21px; }
${M} .dm-add { border-color: transparent; background: var(--pal-accent, #FFA53C); color: var(--pal-on, var(--pal-deep, #1B1A18)); font-weight: 700; }

/* Ramyun House's own menu (RamyunMenu) and a dish's sheet: the white page, grey tiles with no lines or shadows,
   the display capitals for its titles, section heads and prices, the tabs' pill in the accent with its on colour,
   the picked heat in ink, its heat level a sticker. Its layout stays. */
${R}, ${S} {
  --rm-card: #fff;
  --rm-chip: #EFEDE7;
  --rm-line: #EFEDE7;
  --rm-line-2: #DCD8CE;
  --rm-body: var(--pop-ink);
  --rm-muted: var(--pop-grey);
  --rm-faint: #8C877D;
  --rm-shadow: none;
}
${R} .rm-banner-title { font-family: var(--pop-display); font-size: 34px; font-weight: 400; font-synthesis: none; line-height: .98; letter-spacing: .012em; text-transform: uppercase; }
${R} .rm-bar-name { font-family: var(--pop-display); font-size: 19px; font-weight: 400; font-synthesis: none; letter-spacing: .02em; text-transform: uppercase; }
${R} :is(.rm-veg, .rm-search) { border-color: transparent; background: var(--pop-tile); }
${R} .rm-tab { font-family: var(--pop-display); font-size: 15px; font-weight: 400; font-synthesis: none; letter-spacing: .03em; text-transform: uppercase; color: var(--pop-grey); }
${R} .rm-tabs-ink { background: var(--pop-accent); }
${R} .rm-tab[aria-current="true"] { color: var(--pop-on); }
${R} .rm-heat-box { border: 0; border-radius: 22px; background: var(--pop-tile); box-shadow: none; }
${R} .rm-heat-icon { border-radius: 50%; background: #fff; color: var(--pop-accent); }
${R} .rm-heat-title-row h2 { font-family: var(--pop-display); font-size: 21px; font-weight: 400; font-synthesis: none; letter-spacing: .012em; text-transform: uppercase; }
${R} :is(.rm-heat-filter-btn, .rm-heat-pill) { border-color: transparent; background: #fff; }
${R} :is(.rm-heat-filter-btn[aria-pressed="true"], .rm-heat-pill[aria-selected="true"]) { border-color: var(--pop-ink); background: var(--pop-ink); color: #fff; }
${R} .rm-heat-badge { rotate: -2deg; background: var(--pop-accent); color: var(--pop-on); box-shadow: 0 2px 0 rgba(0,0,0,.28); }
${R} .rm-heat-card { border-color: transparent; background: #fff; }
${R} .rm-sec-head { padding-bottom: 0; border-bottom: 0; }
${R} .rm-sec-head h2 { font-family: var(--pop-display); font-size: 25px; font-weight: 400; font-synthesis: none; line-height: 1.02; letter-spacing: .012em; text-transform: uppercase; color: var(--pop-ink); }
${R} :is(.rm-card, .rm-row) { border: 0; border-radius: 18px; background: var(--pop-tile); box-shadow: none; }
${R} .rm-card-ph { margin: 7px 7px 0; border-radius: 13px; }
${R} .rm-row-ph { border-radius: 13px; }
/* A dish with no photo: its drawing on white in a grey tile, on the grey where its tile is white. */
${R} .rm-ph:has(> .rm-ph-art) { background-color: #fff; }
${R} .rm-heat-card .rm-ph:has(> .rm-ph-art), ${S} .rm-ph:has(> .rm-ph-art) { background-color: var(--pop-tile); }
${R} :is(.rm-card-name, .rm-row-name) { font-weight: 600; }
${R} .rm-price, ${S} .rm-price { font-family: var(--pop-display); font-size: 19px; font-weight: 400; font-synthesis: none; letter-spacing: .012em; }
${R} .rm-heat-meta .rm-price { font-size: 16px; }
${R} .rm-empty b { font-family: var(--pop-display); font-size: 24px; font-weight: 400; font-synthesis: none; letter-spacing: .012em; text-transform: uppercase; }
${R} .rm-pill-btn { border: 2px solid var(--pop-ink); background: var(--pop-accent); color: var(--pop-on); box-shadow: 3px 3px 0 var(--pop-ink); font-family: var(--pop-display); font-size: 16px; font-weight: 400; font-synthesis: none; letter-spacing: .04em; text-transform: uppercase; }
${R} .rm-pill-btn:active { transform: translate(2px, 2px); box-shadow: 1px 1px 0 var(--pop-ink); }
${S} .rm-sheet-title { font-family: var(--pop-display); font-size: 32px; font-weight: 400; font-synthesis: none; line-height: 1; letter-spacing: .012em; text-transform: uppercase; }
${S} .rm-sheet-price { font-family: var(--pop-display); font-size: 32px; font-weight: 400; font-synthesis: none; letter-spacing: .012em; }
${S} .rm-badge { rotate: -2deg; background: var(--pop-accent); color: var(--pop-on); box-shadow: 0 2px 0 rgba(0,0,0,.28); }
${S} :is(.rm-heat:not([data-none]), .rm-counter) { background: var(--pop-tile); }
${S} .rm-counter { border-radius: 16px; }
${S} .rm-pair-row { border: 0; background: var(--pop-tile); }

@media (min-width: 860px) {
  ${P} .rm-s-title { font-size: 34px; margin-top: 28px; }
  ${P} .rm-s-side > .rm-s-sec:first-child .rm-s-title { margin-top: 2px; }
  ${P} .rm-dr-head { margin-top: 30px; }
  ${P} .rm-dr-more { width: 44px; height: 44px; }
  ${P} .rm-s-plain-sub { font-size: 15px; }
  ${P} .rm-s-hero { border-radius: 30px; }
  ${P} .rm-s-cta-label { font-size: 18px; }
  ${P} .rm-sc-headline { font-size: 44px; }
  ${P} .rm-dr-cats { grid-auto-columns: calc((100% - 6 * 14px) / 7); gap: 14px; padding: 2px 2px 8px; }
  ${P} .rm-dr-cat { height: 178px; padding: 15px 16px; border-radius: 20px; }
  ${P} .rm-dr-cat-name { font-size: 16.5px; }
  ${P} .rm-dr-cat-ph { right: -18px; bottom: -18px; width: 132px; height: 132px; }
  ${P} .rm-dr-picks { grid-auto-columns: calc((100% - 4 * 16px) / 5); gap: 16px; padding: 2px 2px 10px; }
  ${P} .rm-dr-picks[data-tiles="app"] { grid-auto-columns: calc((100% - 4 * 16px) / 5); gap: 16px; }
  ${P} .rm-dr-pick { border-radius: 22px; }
  ${P} .rm-dr-pick-ph { margin: 9px 9px 0; aspect-ratio: 1; border-radius: 15px; }
  ${P} .rm-dr-pick-body { padding: 11px 14px 14px; }
  ${P} .rm-dr-pick-name { font-size: 15.5px; }
  ${P} .rm-dr-pick-price { font-size: 26px; }
  ${P} .rm-dr-view { width: 44px; height: 44px; }
  ${P} .rm-s-tile { min-height: 176px; padding: 18px; border-radius: 24px; }
  ${P} .rm-s-tile .rm-s-ic { right: 12px; bottom: 8px; width: 112px; height: 112px; }
  ${P} .rm-s-tile .rm-s-go { left: 16px; bottom: 16px; width: 40px; height: 40px; }
  ${P} .rm-s-tile .rm-s-name { font-size: 21px; }
  ${P} .rm-s-row { min-height: 78px; padding: 12px 14px 12px 12px; border-radius: 22px; }
  ${P} .rm-s-row .rm-s-ic { width: 52px; height: 52px; border-radius: 16px; }
  ${P} .rm-s-sq { width: 44px; height: 44px; }
  ${P} .rm-s-name { font-size: 17.5px; }
  ${P} .rm-s-sub { font-size: 13.5px; }
  ${P} .rm-s-rows-pair .rm-s-row { min-height: 70px; padding: 10px 12px 10px 10px; }
  ${P} .rm-s-rows-pair .rm-s-row .rm-s-ic { width: 44px; height: 44px; border-radius: 13px; }
  ${P} .rm-s-rows-pair .rm-s-name { font-size: 15px; }
  ${P} .rm-s-rows-pair .rm-s-sub { font-size: 12.5px; }
  ${P} .rm-s-rows-pair .rm-s-sq { width: 36px; height: 36px; }
  ${P} .rm-x-ic { width: 54px; height: 54px; }
  ${P} .rm-s-footer-title { font-size: 52px; }
  ${Q} .rm-p-title { font-size: 42px; }
  ${Q} .rm-ms-h { font-size: 30px; }
  ${P} .rm-s-plain-head:not([data-logo]) { gap: 20px; }
  ${P} .rm-s-plain-head:not([data-logo]) .rm-s-plain-name { font-size: 44px; }
  ${R} .rm-banner-title { font-size: 46px; }
  ${R} .rm-sec-head h2 { font-size: 30px; }
}
@media (hover: hover) and (pointer: fine) {
  ${P} :is(.rm-s-tile, .rm-s-row):hover { transform: translateY(-2px); background: var(--pop-tile-hover); box-shadow: none; }
  ${P} :is(.rm-s-tile, .rm-s-row):hover :is(.rm-s-go, .rm-s-sq) { background: var(--pop-accent); color: var(--pop-on); }
  ${P} :is(.rm-dr-cat, .rm-dr-pick):hover { transform: translateY(-2px); background: var(--pop-tile-hover); box-shadow: none; }
  ${P} .rm-dr-cat:hover .rm-dr-cat-ph { transform: rotate(-8deg) scale(1.05); }
  ${P} .rm-dr-pick:hover .rm-dr-view { transform: scale(1.08) rotate(90deg); filter: none; }
  ${P} .rm-dr-more:hover { background: var(--pop-accent); color: var(--pop-on); }
  ${P} .rm-x-btn:hover .rm-x-ic { background: var(--pop-accent); color: var(--pop-on); }
  ${P} .rm-s-cta:hover { transform: translate(-1px, -1px); box-shadow: 4px 4px 0 var(--pop-ink); filter: none; }
  ${P} .rm-s-footer-chips > li:hover { animation: pop-wiggle 420ms ease; }
  ${R} :is(.rm-card, .rm-row):hover { background: var(--pop-tile-hover); box-shadow: none; }
}
@keyframes pop-wiggle { 0%, 100% { transform: rotate(0); } 30% { transform: rotate(-5deg); } 60% { transform: rotate(4deg); } }
`;

/**
 * The flair without its hard edges (data-soft on a root): for a cafe with a menu app (menuApp in lib/cafeLanding),
 * so its landing goes with that app's soft look (AppMenu; the user's ask, 2026-12-31: "remove extra brutalism").
 * No crooked stickers, buttons in the text face, and ink outlines and offset shadows on nothing small. A little of
 * the edge stays, as in the app (their next ask: "a bit brutalism in the font and larger cards too minimally"): the
 * titles keep their capitals, and each page's biggest card (the menu's, the rewards', how a referral works) has a thin
 * ink line and a small hard shadow.
 * Comes after POP_CSS. Ramyun House's flair keeps its own edges.
 */
// A template literal: never put a backtick in these comments.
export const POP_SOFT_CSS = `
/* The app's body is tracked out, which small text here would inherit. What's written is in the cafe's black and neutral
   greys, as in the menu: Grabbit's own navy and slate showed through in the places. */
${PS}, ${QS} { letter-spacing: 0; --c-ink: var(--pop-ink); --c-text: #33312D; --c-muted: #6F6B63; --c-faint: #7A766D; --c-line: #E8E6E1; }
${QS} .rm-p-star:not([data-on]) { color: #E4E2DC; }

/* The biggest card of the landing, the rewards and the offers: a thin ink line and a small hard shadow (drawn as
   shadows, so nothing in it moves). */
${PS} .rm-s-hero, ${QS} :is(.rm-ms-card, .rm-p-refer .rm-ms-list) { box-shadow: 0 0 0 1.5px var(--pop-ink), 3px 3px 0 1.5px var(--pop-ink); }

/* The menu button: a plain pill in the accent. */
${PS} .rm-s-cta { border: 0; box-shadow: 0 12px 24px -16px rgba(0,0,0,.6); transition: transform 220ms var(--pop-spring), box-shadow 200ms ease; }
${PS} .rm-s-cta:active { transform: scale(.97); box-shadow: 0 6px 14px -12px rgba(0,0,0,.6); }
${PS} .rm-s-cta-label { font-family: var(--font-ui), sans-serif; font-size: 14.5px; font-weight: 700; letter-spacing: -.01em; text-transform: none; }
${PS} .rm-s-cta-pill { font-weight: 500; }

/* The carousel's tags and the footer's: straight and flat. */
${PS} .rm-sc-tag { rotate: none; box-shadow: none; }
${PS} .rm-s-footer-chips { gap: 7px; }
${PS} .rm-s-footer-chips > li:nth-child(n) { rotate: none; box-shadow: none; background: rgba(250,247,242,.12); color: #FAF7F2; font-weight: 500; }

/* The games: the picked tab a plain yellow pill, 2048's arrows flat keys that give a little. */
${QS} .rm-p-games [role="tab"] { font-family: var(--font-ui), sans-serif !important; font-weight: 500 !important; letter-spacing: 0; text-transform: none; }
${QS} .rm-p-games [role="tab"][aria-selected="true"] { border-color: transparent !important; box-shadow: none; font-weight: 700 !important; }
${QS} .rm-p-games button[aria-label^="Move "] { box-shadow: none !important; transition: transform 200ms var(--pop-spring); }
${QS} .rm-p-games button[aria-label^="Move "]:active { transform: scale(.93); box-shadow: none !important; }

@media (min-width: 860px) {
  ${PS} .rm-s-cta-label { font-size: 16.5px; }
}
@media (hover: hover) and (pointer: fine) {
  ${PS} .rm-s-cta:hover { transform: translateY(-1px); box-shadow: 0 16px 28px -16px rgba(0,0,0,.6); }
  ${PS} .rm-s-footer-chips > li:hover { animation: none; }
}
`;
