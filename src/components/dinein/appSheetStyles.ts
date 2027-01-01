/**
 * The menu app's sheets, apart from its screens: what they stand on (the cafe's colours, the type), a sheet's frame, and the
 * add-on sheet. The menu wears them through appMenuStyles.ts; its cart, a page of its own, opens the add-on sheet with just
 * these, in .am-over (AddOnSheet.tsx).
 * This is a template literal: no backtick anywhere in it, comments included.
 */
export const APP_SHEET_CSS = `
:is(.am-root, .am-over) {
  --am-accent: var(--pal-accent, #FFA53C);
  --am-ink: var(--pal-ink, #1B1A18);
  --am-on: var(--pal-on, #1B1A18);
  --am-night: #161513;
  --am-tile: #F6F5F1;
  --am-line: #ECEAE4;
  --am-muted: #6B6A66;
  --am-side: color-mix(in srgb, var(--am-accent) 72%, #E03A00);
  --am-side-2: color-mix(in srgb, var(--am-accent) 50%, #E03A00);
  --am-text: var(--font-ui), system-ui, -apple-system, sans-serif;
  --am-art: var(--font-anton), Impact, 'Arial Narrow', sans-serif;
  --am-line-ink: 1.5px solid var(--am-ink);
  --am-lift: 3px 3px 0 var(--am-ink);
  --am-ease: cubic-bezier(.2,.9,.2,1);
  --am-spring: cubic-bezier(.34,1.56,.64,1);
  color: var(--am-ink); font-family: var(--am-text); letter-spacing: 0;
  -webkit-font-smoothing: antialiased; -webkit-tap-highlight-color: transparent;
}
:where(.am-root, .am-over) button { font: inherit; color: inherit; background: none; border: 0; padding: 0; margin: 0; cursor: pointer; }
:where(.am-root, .am-over) a { color: inherit; text-decoration: none; }
:where(.am-root, .am-over) h1, :where(.am-root, .am-over) h2, :where(.am-root, .am-over) h3, :where(.am-root, .am-over) p { margin: 0; }
:is(.am-root, .am-over) :focus-visible { outline: 2.5px solid var(--am-ink); outline-offset: 2px; }
/* A heading or a sheet the page itself moves focus to: nothing to press, so no ring (Safari draws one). */
:is(.am-root, .am-over) [tabindex="-1"]:focus-visible { outline: none; }
.am-rs { font-family: var(--am-text); font-size: .86em; font-weight: 900; }
@keyframes am-fade { from { opacity: 0; } }
@keyframes am-rise { from { opacity: 0; transform: translateY(16px); } }
@keyframes am-pop-in { from { opacity: 0; transform: scale(.6); } }

.am-scrim { position: fixed; inset: 0; z-index: 60; background: rgba(0,0,0,.34); animation: am-fade .25s ease backwards; }
.am-sheet {
  position: fixed; z-index: 61; left: 0; right: 0; bottom: 0; max-width: 480px; max-height: 92dvh; margin: 0 auto;
  display: flex; flex-direction: column; overflow: hidden; outline: none; background: #fff; border-radius: 26px 26px 0 0;
  animation: am-up .42s var(--am-ease) backwards; transition: transform .3s var(--am-ease);
}
@keyframes am-up { from { transform: translateY(100%); } }
.am-grab { position: absolute; z-index: 3; left: 50%; top: 8px; width: 40px; height: 4px; margin-left: -20px; border-radius: 4px; background: rgba(0,0,0,.2); }
/* The coffee chain's bold X in the accent, the same on every sheet, and easier to hit than it looks. */
.am-x { position: absolute; z-index: 3; right: 16px; top: 16px; display: grid; place-items: center; width: 28px; height: 28px; border-radius: 50%; background: var(--am-accent); color: var(--am-on); box-shadow: 0 2px 5px rgba(0,0,0,.2); }
.am-x::after { content: ''; position: absolute; inset: -9px; }
.am-sheet-scroll { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 0 16px calc(20px + env(safe-area-inset-bottom)); }
.am-cta { flex: 1; height: 50px; border-radius: 14px; background: var(--am-accent); color: var(--am-on); font-size: 16px; font-weight: 700; letter-spacing: -.005em; transition: transform .18s var(--am-spring); }
.am-cta:active { transform: scale(.97); }

/* A dish's sheet. */
.am-dish .am-sheet-scroll { padding: 0 0 20px; }
.am-dish-body { padding: 18px 16px 0; animation: am-rise .45s var(--am-ease) .08s backwards; }
.am-dish-foot { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 16px calc(12px + env(safe-area-inset-bottom)); background: #fff; }
.am-dish-foot .am-cta { flex: none; min-width: 52%; padding: 0 20px; border-radius: 6px; }
.am-cta i { margin: 0 1px; font-style: normal; font-weight: 500; }

/*
 * With something to choose it's the add-on sheet (.am-pick), the coffee chain's own to the measure, in this cafe's colours and
 * type: the user sent its screenshots twice ("match exactly like this", 2027-01-01), and every size here was read off them at
 * 360px wide. A bold X in the accent sits in the middle of its top, with what's under it scrolling away behind it; the name over
 * a heavy rule; the sizes two abreast, the one picked in black; each group's name in capitals with how many it takes at its
 * right; a white card for each choice, with a tick box; Add Item on its own in the corner. Nothing else is on it.
 */
/* Satoshi runs a shade lighter than the chain's face, so the sheet's type carries a hairline stroke and a deeper black. */
.am-pick { --am-ink: #0B0B0B; max-height: 71.6dvh; border-radius: 28px 28px 0 0; color: var(--am-ink); }
.am-pick .am-grab { display: none; }
.am-pick .am-x { right: auto; left: 50%; top: 14px; margin-left: -14px; }
.am-pick .am-sheet-scroll { margin-top: 55px; padding: 0 18px 20px; }
.am-pick .am-dish-body { padding: 0; }
.am-pick-name { padding: 6px 0 11px; border-bottom: 2px solid var(--am-ink); font-size: 17px; font-weight: 900; line-height: 1.25; letter-spacing: 0; -webkit-text-stroke: .3px; }
.am-grp { margin-top: 18px; }
.am-pick-name + .am-grp { margin-top: 16px; }
.am-grp:has(> .am-sizes) + .am-grp { margin-top: 23px; }
.am-grp[data-want] { animation: am-nudge .4s; }
@keyframes am-nudge { 0%, 100% { transform: none; } 30% { transform: translateX(-5px); } 60% { transform: translateX(5px); } }
.am-grp-h { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin-bottom: 9px; font-size: 13px; font-weight: 900; line-height: 1.1; letter-spacing: .02em; text-transform: uppercase; -webkit-text-stroke: .25px; }
.am-grp-h small { flex: none; font-size: 13px; font-weight: 400; letter-spacing: 0; text-transform: none; color: #767676; -webkit-text-stroke: 0; }
.am-grp[data-want] .am-grp-h small { font-weight: 500; color: #B3261E; }
.am-opt, .am-size { border: 1px solid #E8E8E6; border-radius: 13px; background: #fff; text-align: left; transition: border-color .18s, background-color .18s, color .18s; }
.am-opt { display: flex; align-items: center; gap: 11px; width: 100%; min-height: 44px; padding: 8.7px 13.5px; font-size: 14px; font-weight: 700; line-height: 1.25; -webkit-text-stroke: .15px; }
.am-opt + .am-opt { margin-top: 7.2px; }
.am-opt-t { flex: 1; min-width: 0; }
.am-opt b { flex: none; font-size: 13.5px; font-weight: 700; letter-spacing: -.01em; -webkit-text-stroke: .3px; }
.am-opt:active { background: var(--am-tile); }
/* Out of stock: the whole card fades to half, with the words in a thin red after its name. */
.am-opt:disabled { opacity: .55; background: #fff; cursor: default; }
.am-opt-t small { margin-left: 6.7px; font-size: 10.3px; font-weight: 400; letter-spacing: 0; white-space: nowrap; color: #D2121C; -webkit-text-stroke: 0; }
.am-opt[aria-checked="true"] { border-color: var(--am-ink); }
.am-grp[data-want] .am-opt { border-color: #D98C86; }
.am-box { flex: none; display: grid; place-items: center; width: 18.5px; height: 18.5px; border-radius: 5.5px; border: 1.5px solid #CBCBCB; background: #fff; transition: background-color .2s, border-color .2s; }
.am-opt[aria-checked="true"] .am-box { border-color: var(--am-accent); background: var(--am-accent); color: var(--am-on); }
.am-box svg { animation: am-pop-in .25s var(--am-spring) backwards; }
.am-sizes { display: grid; grid-template-columns: repeat(auto-fit, minmax(132px, 1fr)); gap: 8px; margin-top: 10px; }
.am-size { display: flex; align-items: center; gap: 7.5px; min-height: 54px; padding: 6px 10px; font-size: 12px; font-weight: 700; line-height: 1.35; letter-spacing: -.02em; }
.am-size > span { display: flex; flex-direction: column; min-width: 0; }
.am-size b { font-size: 10.8px; font-weight: 900; line-height: 1.5; letter-spacing: .005em; }
.am-size-cup { flex: none; width: 18px; color: var(--am-accent); }
.am-size[aria-checked="true"] { border-color: var(--am-ink); background: var(--am-ink); color: #fff; }
.am-pick .am-dish-foot { justify-content: flex-end; padding: 4.5px 9px calc(4.5px + env(safe-area-inset-bottom)); }
.am-dish .am-rs { font-size: 1em; font-weight: 500; -webkit-text-stroke: 0; }
.am-pick .am-cta i { margin: 0 -1px; }
.am-pick .am-dish-foot .am-cta { min-width: 144px; height: 46px; padding: 0 18px; font-size: 15px; letter-spacing: -.01em; -webkit-text-stroke: .25px; }

@media (prefers-reduced-motion: reduce) {
  :is(.am-root, .am-over) *, :is(.am-root, .am-over) *::before, :is(.am-root, .am-over) *::after {
    animation-duration: .001ms !important; animation-delay: 0s !important; animation-iteration-count: 1 !important;
    transition-duration: .001ms !important; scroll-behavior: auto !important;
  }
}
`;
