/**
 * The menu laid out like District's table menu (DistrictMenu): white page, a blue glow behind the cafe's name,
 * navy menu books, a book serif for names, a school-hand script for section titles, Be Vietnam Pro for the rest,
 * near-black ink with grey chips. Sizes and colours are District's own, read off its page at a 390px phone.
 * Classes are dm-*; the fonts come in as CSS variables on .dm-root (DistrictMenu).
 */
export const DISTRICT_CSS = `
.dm-root {
  --dm-ink: #131316; --dm-ink-2: #1E1E20; --dm-muted: #545459; --dm-muted-2: #77777E;
  --dm-chip: #F1F1F2; --dm-line: #EBEBEB; --dm-edge: rgba(0,0,0,.08);
  --dm-tint: #DCECFF; --dm-tint-line: #CAD9EB; --dm-on-tint: rgba(22,52,92,.07);
  --dm-book: #1B4575;
  --dm-text: var(--font-vietnam), var(--font-ui), system-ui, sans-serif;
  --dm-serif: var(--font-baskerville), Georgia, 'Times New Roman', serif;
  --dm-hand: var(--font-edu-hand), var(--font-caveat), cursive;
  font-family: var(--dm-text); color: var(--dm-ink); background: #fff;
  -webkit-font-smoothing: antialiased; -webkit-tap-highlight-color: transparent;
}
:where(.dm-root) button { font-family: inherit; color: inherit; }
.dm-root :focus-visible { outline: 2px solid var(--dm-ink); outline-offset: 2px; }
.dm-page { position: relative; max-width: 480px; margin: 0 auto; min-height: 100dvh; padding-bottom: 150px; overflow-x: clip; background: #fff; }

/* The cafe's name over a soft blue glow, District's look for a table's menu. */
.dm-hero { position: relative; display: flex; flex-direction: column; align-items: center; gap: 8px; padding: calc(60px + env(safe-area-inset-top)) 16px 0; text-align: center; isolation: isolate; }
.dm-hero::before {
  content: ''; position: absolute; z-index: -1; left: -10%; right: -10%; top: -40px; height: 360px; pointer-events: none;
  background:
    radial-gradient(34% 46% at 50% 8%, rgba(126,174,233,.95), rgba(126,174,233,0) 100%),
    radial-gradient(30% 42% at 24% 4%, rgba(180,214,254,.95), rgba(180,214,254,0) 100%),
    radial-gradient(30% 42% at 76% 4%, rgba(190,220,255,.95), rgba(190,220,255,0) 100%),
    radial-gradient(70% 60% at 50% 0%, rgba(205,226,250,.9), rgba(255,255,255,0) 100%);
  filter: blur(14px);
}
.dm-back { position: absolute; left: 12px; top: calc(12px + env(safe-area-inset-top)); width: 48px; height: 48px; display: grid; place-items: center; border: 0; background: none; cursor: pointer; border-radius: 50%; }
.dm-name { margin: 0; max-width: 90%; font-family: var(--dm-serif); font-weight: 400; font-size: 32px; line-height: 48px; letter-spacing: -.01em; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; outline: none; }
.dm-table { font-size: 11px; line-height: 14px; font-weight: 500; }
.dm-area { margin-top: -6px; font-size: 13px; line-height: 18px; font-weight: 500; color: var(--dm-muted); }

/* The offer strip under the name. */
.dm-offer { display: flex; align-items: center; gap: 12px; width: calc(100% - 48px); margin: 22px 24px 0; min-height: 64px; padding: 10px 14px 10px 13px; border-radius: 20px; border: 1px solid #DAD3F6; text-align: left; cursor: pointer;
  background: linear-gradient(90deg, #E6E0FF 0%, #F1EDFF 38%, #FAF9FF 70%, #FFFFFF 100%); box-shadow: 0 6px 18px -14px rgba(76,52,180,.5); }
.dm-offer-ic { flex: none; width: 28px; height: 28px; display: grid; place-items: center; font-size: 22px; line-height: 1; }
.dm-offer-txt { flex: 1; min-width: 0; }
.dm-offer-txt b { display: block; font-size: 14px; line-height: 18px; font-weight: 700; }
.dm-offer-txt b svg { display: inline-block; vertical-align: -3px; margin-left: 2px; }
.dm-offer-txt small { display: block; margin-top: 2px; font-size: 12px; line-height: 16px; font-weight: 500; color: var(--dm-muted-2); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.dm-offer-cta { flex: none; font-size: 12px; line-height: 18px; font-weight: 600; text-decoration: underline dashed; text-underline-offset: 4px; text-decoration-thickness: 1px; }

/* A section's title between two rules that fade out away from it. */
.dm-label { display: flex; align-items: center; gap: 24px; padding: 0 16px; }
.dm-label::before, .dm-label::after { content: ''; flex: 1; height: 1px; background: linear-gradient(90deg, rgba(0,0,0,0), rgba(0,0,0,.16)); }
.dm-label::after { transform: scaleX(-1); }
.dm-label > span, .dm-label > h2 { flex: none; margin: 0; font-family: var(--dm-hand); font-weight: 400; font-size: 21px; line-height: 26px; max-width: 70%; text-align: center; }
.dm-block { margin-top: 44px; }

/* Quick bites: a cover flow, the dish in front square on, its neighbours turned away on either side. */
.dm-flow { position: relative; margin-top: 24px; height: calc(min(55vw, 264px) * 4 / 3); perspective: 1100px; touch-action: pan-y; user-select: none; -webkit-user-select: none; outline: none; }
.dm-slide { position: absolute; top: 0; left: calc(50% - min(27.5%, 132px)); width: min(55%, 264px); aspect-ratio: 3 / 4; border: 0; padding: 0; background: #EEE; border-radius: 16px; overflow: hidden; cursor: pointer;
  box-shadow: 0 0 0 1px rgba(0,0,0,.16), 0 2.36px 18px rgba(0,0,0,.15); will-change: transform; transform-style: preserve-3d; }
.dm-flow[data-settle] .dm-slide { transition: transform .45s cubic-bezier(.25,.8,.25,1), opacity .45s; }
.dm-slide img { width: 100%; height: 100%; object-fit: cover; display: block; pointer-events: none; }
.dm-flow-meta { display: flex; flex-direction: column; align-items: center; gap: 4px; width: min(60%, 290px); margin: 20px auto 0; text-align: center; }
.dm-flow-meta[data-swap] { animation: dm-fade .35s ease both; }
.dm-flow-name { display: flex; align-items: flex-start; justify-content: center; gap: 8px; font-size: 16px; line-height: 20px; font-weight: 600; letter-spacing: -.01em; }
.dm-flow-name .dm-mark { margin-top: 2px; }
.dm-flow-name span:last-child { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.dm-flow-desc { margin: 0; font-size: 13px; line-height: 18px; color: var(--dm-muted-2); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.dm-flow-price { font-size: 14px; line-height: 18px; font-weight: 600; }
.dm-flow-meta .dm-add, .dm-flow-meta .dm-step { margin-top: 8px; width: 105px; height: 32px; font-size: 12px; }

/* Add buttons and the stepper they turn into. */
.dm-add { display: inline-flex; align-items: center; justify-content: center; gap: 2px; height: 32px; padding: 0 12px; border-radius: 8px; border: 1px solid var(--dm-ink-2); background: var(--dm-chip); font-size: 14px; line-height: 18px; font-weight: 600; cursor: pointer; white-space: nowrap; }
.dm-add:active { transform: scale(.97); }
.dm-step { display: inline-flex; align-items: center; justify-content: space-between; height: 32px; border-radius: 8px; background: var(--dm-ink); color: #fff; overflow: hidden; }
.dm-step button { width: 32px; height: 100%; border: 0; background: none; color: #fff; display: grid; place-items: center; cursor: pointer; padding: 0; }
.dm-step b { min-width: 16px; text-align: center; font-size: 14px; font-weight: 600; }

/* Veg / non-veg / egg marks. */
.dm-mark { flex: none; width: 16px; height: 16px; border-radius: 4px; border: 1.5px solid var(--c); background: #fff; display: inline-grid; place-items: center; }
.dm-mark i { width: 8px; height: 8px; border-radius: 50%; background: var(--c); }
.dm-mark svg { width: 9px; height: 9px; }

/* "What's on / The menu" and the books. */
.dm-menuhead { display: flex; align-items: center; gap: 24px; padding: 0 16px; margin-top: 48px; }
.dm-menuhead::before, .dm-menuhead::after { content: ''; flex: 1; height: 1px; background: linear-gradient(90deg, rgba(0,0,0,0), rgba(0,0,0,.16)); }
.dm-menuhead::after { transform: scaleX(-1); }
.dm-menuhead > div { flex: none; text-align: center; }
.dm-menuhead small { display: block; font-family: var(--dm-hand); font-size: 18px; line-height: 24px; }
.dm-menuhead h2 { margin: 0; font-family: var(--dm-serif); font-size: 28px; line-height: 42px; font-weight: 700; }
.dm-books { display: flex; flex-wrap: wrap; justify-content: center; gap: 18px 16px; margin: 26px 16px 0; padding: 4px 0; }
.dm-book { position: relative; width: 144px; height: 186px; border: 0; padding: 0; cursor: pointer; border-radius: 3px 7px 7px 3px; text-align: left;
  background:
    linear-gradient(90deg, rgba(255,255,255,.07) 0 6px, rgba(0,0,0,.16) 6px 8px, rgba(255,255,255,.05) 8px 11px, rgba(0,0,0,.08) 11px 12px, rgba(0,0,0,0) 12px),
    linear-gradient(180deg, rgba(255,255,255,.04), rgba(0,0,0,.06)),
    var(--dm-book);
  box-shadow: 0 4px 4px rgba(0,0,0,.15), inset -1px -1px 0 rgba(255,255,255,.12), inset 0 1px 0 rgba(255,255,255,.08);
  transition: transform .7s cubic-bezier(.2,.8,.2,1); }
.dm-book:nth-child(odd) { transform: rotate(-1.8deg); }
.dm-book:nth-child(even) { transform: rotate(1.8deg) translateY(-1px); }
.dm-books:not([data-in]) .dm-book:nth-child(odd) { transform: translateX(46px) rotate(-5deg); }
.dm-books:not([data-in]) .dm-book:nth-child(even) { transform: translateX(-46px) rotate(0deg); }
.dm-book:active { scale: .97; }
.dm-book span { position: absolute; left: 24px; right: 12px; bottom: 16px; font-family: var(--dm-serif); font-weight: 700; font-size: 19px; line-height: 28.5px; color: #F7F7F7; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }

/* A section as a row of dishes. */
.dm-rail { display: flex; gap: 16px; margin-top: 24px; padding: 0 16px 4px; overflow-x: auto; scroll-snap-type: x proximity; scroll-padding-inline: 16px; scrollbar-width: none; }
.dm-rail::-webkit-scrollbar { display: none; }
.dm-card { flex: none; width: 126px; scroll-snap-align: start; display: flex; flex-direction: column; gap: 16px; }
.dm-card-ph { position: relative; width: 126px; height: 126px; border-radius: 20px; overflow: hidden; background: #EEE; }
.dm-card-open { position: absolute; inset: 0; border: 0; padding: 0; background: none; cursor: pointer; }
.dm-card-ph img { width: 100%; height: 100%; object-fit: cover; display: block; }
.dm-card-ph .dm-mark { position: absolute; left: 8px; bottom: 9px; pointer-events: none; }
.dm-card-ph .dm-add, .dm-card-ph .dm-step { position: absolute; right: 8px; bottom: 8px; height: 28px; font-size: 12px; padding: 0 8px 0 12px; }
.dm-card-ph .dm-step { padding: 0; width: 76px; }
.dm-card-ph .dm-step button { width: 26px; }
.dm-card-txt { display: flex; flex-direction: column; gap: 12px; }
.dm-card-txt b { font-size: 14px; line-height: 18px; font-weight: 500; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.dm-card-txt span { font-size: 12px; line-height: 16px; font-weight: 500; }

.dm-disc { margin: 48px 16px 0; padding-top: 16px; border-top: 1px solid var(--dm-line); display: flex; justify-content: center; }
.dm-disc button { border: 0; background: none; cursor: pointer; font-size: 12px; line-height: 18px; color: var(--dm-muted); text-decoration: underline dotted; text-underline-offset: 4px; padding: 4px 8px; }

/* The dock: shortcuts in a pill, or once there's an order, the way to it. */
.dm-dock { position: fixed; z-index: 45; left: 0; right: 0; bottom: calc(26px + env(safe-area-inset-bottom)); display: flex; align-items: center; justify-content: center; gap: 16px; padding: 0 16px; pointer-events: none; }
.dm-dock > * { pointer-events: auto; }
.dm-pill { display: flex; align-items: center; height: 68px; padding: 4px; border-radius: 999px; background: var(--dm-chip); border: 1px solid var(--dm-edge); box-shadow: 0 8px 24px -14px rgba(0,0,0,.35); }
.dm-pill > i { flex: none; width: 1px; height: 26px; background: rgba(0,0,0,.14); }
.dm-dock-btn { display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 4px; min-width: 66px; height: 100%; padding: 0 10px; border: 0; background: none; cursor: pointer; font-size: 11px; line-height: 14px; font-weight: 500; border-radius: 999px; text-decoration: none; }
.dm-dock-more { width: 52px; min-width: 52px; padding: 0; }
.dm-dock-round { width: 56px; height: 56px; border-radius: 50%; background: var(--dm-chip); border: 1px solid var(--dm-edge); display: grid; place-items: center; cursor: pointer; box-shadow: 0 8px 24px -14px rgba(0,0,0,.35); }
.dm-order { display: flex; align-items: center; gap: 12px; height: 54px; padding: 0 22px 0 12px; border-radius: 999px; background: var(--dm-ink); color: #fff; text-decoration: none; font-size: 16px; line-height: 20px; font-weight: 600; box-shadow: 0 10px 24px -12px rgba(0,0,0,.6); animation: dm-pop .35s cubic-bezier(.2,.9,.3,1.2) both; }
.dm-order b { width: 30px; height: 30px; border-radius: 50%; background: rgba(255,255,255,.2); display: grid; place-items: center; font-size: 15px; font-weight: 600; }

/* A book open: the full menu for one of its covers. */
.dm-book-view { position: fixed; inset: 0; z-index: 40; overflow-y: auto; overscroll-behavior: contain; background: #fff; animation: dm-up .38s cubic-bezier(.2,.9,.2,1) both; }
.dm-book-view > .dm-col { max-width: 480px; margin: 0 auto; min-height: 100%; padding-bottom: 150px; }
.dm-bh-top { display: flex; align-items: center; gap: 4px; height: calc(72px + env(safe-area-inset-top)); padding: env(safe-area-inset-top) 12px 0; background: var(--dm-tint); border-bottom: 1px solid var(--dm-tint-line); }
.dm-bh-top b { font-family: var(--dm-serif); font-weight: 700; font-size: 20px; line-height: 26px; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.dm-bh-top .dm-back { position: static; }
.dm-bh { position: sticky; top: 0; z-index: 3; }
.dm-bh-tint { position: relative; z-index: 2; background: var(--dm-tint); border-radius: 0 0 24px 24px; }
.dm-bh-row { position: relative; display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 16px 16px 0; }
.dm-pick { display: inline-flex; align-items: center; gap: 10px; height: 40px; padding: 0 8px 0 12px; border: 0; border-radius: 999px; background: var(--dm-on-tint); font-size: 14px; line-height: 18px; font-weight: 500; cursor: pointer; }
.dm-pick i { width: 24px; height: 24px; border-radius: 50%; background: rgba(22,52,92,.09); display: grid; place-items: center; transition: transform .2s; }
.dm-pick[aria-expanded="true"] i { transform: rotate(180deg); }
.dm-search { display: inline-flex; align-items: center; gap: 6px; height: 40px; width: 128px; padding: 0 12px; border-radius: 999px; background: var(--dm-on-tint); color: var(--dm-muted); transition: width .25s cubic-bezier(.2,.8,.2,1); }
.dm-search[data-open] { width: min(220px, 56%); }
.dm-search input { min-width: 0; width: 100%; border: 0; outline: none; background: none; font: inherit; font-size: 14px; line-height: 18px; font-weight: 500; color: var(--dm-ink); }
.dm-search input::placeholder { color: var(--dm-muted); opacity: 1; }
.dm-drop { position: absolute; left: 16px; top: 62px; z-index: 5; margin: 0; padding: 6px; list-style: none; min-width: 180px; background: #fff; border-radius: 16px; box-shadow: 0 14px 32px -10px rgba(0,0,0,.35), 0 0 0 1px var(--dm-edge); animation: dm-fade .18s ease both; }
.dm-drop button { width: 100%; min-height: 44px; padding: 0 14px; border: 0; border-radius: 10px; background: none; text-align: left; font-size: 14px; font-weight: 500; cursor: pointer; display: flex; align-items: center; justify-content: space-between; }
.dm-drop [aria-selected="true"] button { background: var(--dm-chip); font-weight: 600; }
.dm-tabs { display: flex; margin-top: 8px; padding: 0 16px; overflow-x: auto; scrollbar-width: none; }
.dm-tabs::-webkit-scrollbar { display: none; }
.dm-tab { flex: none; height: 44px; padding: 0 12px; border: 0; border-bottom: 2px solid transparent; background: none; font-size: 14px; line-height: 18px; font-weight: 500; color: var(--dm-muted); white-space: nowrap; cursor: pointer; }
.dm-tab[aria-selected="true"] { color: var(--dm-ink); border-bottom-color: var(--dm-ink-2); }
.dm-filters { position: relative; z-index: 1; display: flex; align-items: center; gap: 12px; margin-top: -24px; padding: 40px 16px 16px; background: #fff; border-radius: 0 0 24px 24px; box-shadow: 0 10px 18px -14px rgba(0,0,0,.35); transition: transform .28s cubic-bezier(.2,.8,.2,1), opacity .2s; }
.dm-bh[data-slim] .dm-filters { transform: translateY(-100%); opacity: 0; pointer-events: none; }
.dm-bh[data-slim] .dm-bh-tint, .dm-bh:not(:has(.dm-filters)) .dm-bh-tint { box-shadow: 0 10px 18px -14px rgba(0,0,0,.35); }
.dm-filters small { flex: none; font-size: 11px; line-height: 14px; font-weight: 500; color: var(--dm-muted); padding-right: 12px; border-right: 1px solid rgba(0,0,0,.14); }
.dm-chipf { display: inline-flex; align-items: center; gap: 8px; height: 34px; padding: 0 12px 0 8px; border-radius: 8px; border: 1px solid var(--dm-line); background: #fff; font-size: 12px; line-height: 20px; font-weight: 500; cursor: pointer; }
.dm-chipf[aria-pressed="true"] { border-color: var(--dm-ink-2); background: var(--dm-chip); }
.dm-chipf .dm-mark { width: 18px; height: 18px; }
.dm-bookbody { padding: 30px 16px 0; }
.dm-bookbody > h2 { margin: 0; text-align: center; font-family: var(--dm-serif); font-weight: 400; font-size: 27px; line-height: 40px; }
.dm-bsec { scroll-margin-top: 112px; }
.dm-bsec > h3 { margin: 22px 0 4px; text-align: center; font-family: var(--dm-hand); font-weight: 400; font-size: 25px; line-height: 32px; outline: none; }
.dm-row { padding: 24px 0; border-bottom: 1px solid var(--dm-line); }
.dm-bsec .dm-row:last-child { border-bottom: 0; }
.dm-row-open { display: block; width: 100%; padding: 0; border: 0; background: none; text-align: left; cursor: pointer; }
.dm-row-ph { display: block; width: 100%; height: 180px; margin-bottom: 20px; border-radius: 16px; overflow: hidden; background: #EEE; }
.dm-row-ph img { width: 100%; height: 100%; object-fit: cover; display: block; }
.dm-row-name { display: flex; align-items: flex-start; gap: 8px; font-size: 16px; line-height: 20px; font-weight: 600; letter-spacing: -.01em; }
.dm-row-name .dm-mark { margin-top: 2px; }
.dm-row-desc { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; margin-top: 8px; font-size: 14px; line-height: 18px; color: var(--dm-muted-2); }
.dm-row-foot { display: flex; align-items: center; justify-content: space-between; margin-top: 16px; }
.dm-row-foot > span { font-size: 15px; line-height: 20px; font-weight: 500; }
.dm-row-foot .dm-add, .dm-row-foot .dm-step { width: 90px; }
.dm-empty { margin: 32px 0; text-align: center; font-size: 14px; color: var(--dm-muted); }

/* Sheets: the dish, the offers, the rest of the table's things, the small print. */
.dm-scrim { position: fixed; inset: 0; z-index: 60; background: rgba(19,19,22,.5); animation: dm-fade .25s ease both; }
.dm-sheet { position: fixed; z-index: 61; left: 0; right: 0; bottom: 0; max-width: 480px; margin: 0 auto; max-height: 92dvh; display: flex; flex-direction: column; background: #fff; border-radius: 24px 24px 0 0; overflow: hidden; animation: dm-up .38s cubic-bezier(.2,.9,.2,1) both; }
.dm-sheet-scroll { flex: 1; overflow-y: auto; overscroll-behavior: contain; padding-bottom: 24px; }
.dm-sheet-ph { position: relative; margin: 8px 8px 0; aspect-ratio: 3 / 2; border-radius: 16px; overflow: hidden; background: #EEE; }
.dm-sheet-ph img { width: 100%; height: 100%; object-fit: cover; display: block; }
.dm-x { width: 40px; height: 40px; border-radius: 50%; border: 0; display: grid; place-items: center; cursor: pointer; }
.dm-sheet-ph .dm-x { position: absolute; top: 8px; right: 8px; background: rgba(0,0,0,.4); color: #fff; backdrop-filter: blur(4px); }
.dm-sheet-top { display: flex; justify-content: flex-end; padding: 12px 12px 0; }
.dm-sheet-top .dm-x { background: var(--dm-chip); }
.dm-sheet-body { padding: 24px 16px 0; }
.dm-sheet-name { display: flex; align-items: flex-start; gap: 10px; margin: 0; font-size: 20px; line-height: 26px; font-weight: 600; letter-spacing: -.01em; }
.dm-sheet-name .dm-mark { margin-top: 4px; width: 18px; height: 18px; }
.dm-sheet-desc { margin: 12px 0 0; font-size: 15px; line-height: 22px; color: var(--dm-muted); }
.dm-sheet-price { margin-top: 12px; font-size: 16px; line-height: 20px; font-weight: 500; }
.dm-grp { margin-top: 28px; }
.dm-grp-h { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin: 0 0 12px; font-size: 13px; line-height: 16px; font-weight: 500; color: var(--dm-muted); }
.dm-grp-h small { font-size: 11px; font-weight: 600; color: var(--dm-muted-2); white-space: nowrap; }
.dm-grp[data-want] .dm-grp-h small { color: #C62828; }
.dm-grp[data-want] .dm-opts { border-color: #E57373; animation: dm-nudge .4s ease; }
.dm-opts { margin: 0; padding: 0 16px; list-style: none; background: var(--dm-chip); border: 1px solid #E3E3E6; border-radius: 16px; }
.dm-opts li + li { border-top: 1px solid #DCDCDF; }
.dm-opt { display: flex; align-items: center; gap: 12px; width: 100%; min-height: 54px; padding: 0; border: 0; background: none; cursor: pointer; text-align: left; font-size: 15px; line-height: 20px; }
.dm-opt > span:first-child { flex: 1; min-width: 0; }
.dm-opt em { font-style: normal; font-size: 15px; }
.dm-box { flex: none; width: 22px; height: 22px; border-radius: 6px; border: 1.5px solid var(--dm-ink-2); background: #fff; display: grid; place-items: center; color: #fff; }
.dm-box[data-round] { border-radius: 50%; }
.dm-opt[aria-checked="true"] .dm-box { background: var(--dm-ink); border-color: var(--dm-ink); }
.dm-box[data-round] i { width: 8px; height: 8px; border-radius: 50%; background: #fff; }
.dm-sheet-foot { display: flex; gap: 12px; padding: 16px 16px calc(16px + env(safe-area-inset-bottom)); background: #fff; border-radius: 24px 24px 0 0; box-shadow: 0 -10px 24px -16px rgba(0,0,0,.3); }
.dm-qty { flex: none; display: inline-flex; align-items: center; height: 48px; border-radius: 12px; border: 1px solid var(--dm-ink-2); background: var(--dm-chip); }
.dm-qty button { width: 38px; height: 100%; border: 0; background: none; cursor: pointer; display: grid; place-items: center; }
.dm-qty b { min-width: 20px; text-align: center; font-size: 16px; font-weight: 600; }
.dm-cta { flex: 1; height: 48px; border: 0; border-radius: 12px; background: var(--dm-ink); color: #fff; font-size: 17px; line-height: 20px; font-weight: 600; cursor: pointer; }
.dm-cta:active { transform: scale(.99); }

/* Floating sheets: a card over the page with a round close button (offers, the table's things). */
.dm-float { position: fixed; z-index: 61; left: 16px; right: 16px; bottom: calc(16px + env(safe-area-inset-bottom)); max-width: 448px; margin: 0 auto; display: flex; flex-direction: column; align-items: center; gap: 16px; animation: dm-up .38s cubic-bezier(.2,.9,.2,1) both; }
.dm-float-card { width: 100%; max-height: 78dvh; overflow-y: auto; background: #fff; border-radius: 32px; border: 1px solid var(--dm-line); padding: 32px 16px 24px; }
.dm-float > .dm-x { width: 44px; height: 44px; background: var(--dm-chip); border: 1px solid var(--dm-edge); }
.dm-float-card .dm-x { width: 44px; height: 44px; margin: 8px auto 0; background: var(--dm-chip); border: 1px solid var(--dm-edge); }
.dm-offers-h { position: relative; margin: -32px -16px 20px; padding: 26px 16px 18px; text-align: center; border-radius: 32px 32px 0 0; background: linear-gradient(180deg, #EFEBFF, #fff); }
.dm-offers-h h2 { margin: 0; font-size: 22px; line-height: 28px; font-weight: 600; color: #5B3FE0; }
.dm-offers-h::after { content: ''; position: absolute; left: 30%; right: 30%; bottom: 8px; height: 2px; border-radius: 2px; background: linear-gradient(90deg, rgba(91,63,224,0), rgba(91,63,224,.7), rgba(91,63,224,0)); }
.dm-offer-rows { display: flex; flex-direction: column; gap: 10px; }
.dm-offer-row { display: flex; align-items: center; gap: 12px; padding: 13px 16px; border-radius: 16px; background: var(--dm-chip); border: 1px solid #E3E3E6; }
.dm-offer-row b { display: block; font-size: 15px; line-height: 20px; font-weight: 600; }
.dm-offer-row small { display: block; font-size: 12px; line-height: 16px; color: var(--dm-muted-2); }
.dm-black { display: inline-flex; align-items: center; justify-content: center; height: 48px; padding: 0 30px; border: 0; border-radius: 14px; background: var(--dm-ink); color: #fff; font-size: 16px; font-weight: 600; cursor: pointer; text-decoration: none; }
.dm-grp-title { margin: 0 0 16px 2px; font-size: 13px; line-height: 16px; font-weight: 500; letter-spacing: .12em; text-transform: uppercase; color: var(--dm-muted); }
.dm-tiles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin-bottom: 24px; }
.dm-tile { display: flex; align-items: center; justify-content: flex-start; gap: 8px; min-height: 48px; padding: 0 12px; border-radius: 14px; background: #F4F4F6; border: 1px solid #E6E6EA; color: #18181B; font-size: 13px; line-height: 1.2; font-weight: 600; text-align: left; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; cursor: pointer; text-decoration: none; transition: background-color .15s ease, transform .12s ease; }
.dm-tile:active { background: #EAEAEF; transform: scale(.98); }
.dm-tile:last-child:nth-child(odd) { grid-column: 1 / -1; justify-content: center; }
.dm-tile svg { flex: none; width: 20px; height: 20px; }

@keyframes dm-up { from { transform: translateY(100%); } to { transform: none; } }
@keyframes dm-fade { from { opacity: 0; } to { opacity: 1; } }
@keyframes dm-pop { from { opacity: 0; transform: scale(.92); } to { opacity: 1; transform: none; } }
@keyframes dm-nudge { 0%, 100% { transform: none; } 30% { transform: translateX(-4px); } 60% { transform: translateX(4px); } }
@media (prefers-reduced-motion: reduce) {
  .dm-book-view, .dm-sheet, .dm-scrim, .dm-float, .dm-order, .dm-drop, .dm-flow-meta[data-swap] { animation: none; }
  .dm-book, .dm-flow[data-settle] .dm-slide, .dm-filters, .dm-search { transition: none; }
}
/* A cafe in its own colours (data-palette on .dm-root, from lib/cafeLanding.ts): its paper for District's pale
   blue, its deep shade for the books, its accent for the glow behind the name and the offers, its ink shade for
   the offers' title. */
.dm-root[data-palette] {
  --dm-tint: var(--pal-paper); --dm-tint-line: color-mix(in srgb, var(--pal-deep) 16%, var(--pal-paper));
  --dm-on-tint: color-mix(in srgb, var(--pal-deep) 9%, transparent);
  --dm-book: var(--pal-deep);
}
.dm-root[data-palette] .dm-hero::before {
  background:
    radial-gradient(34% 46% at 50% 8%, color-mix(in srgb, var(--pal-accent) 62%, #fff), rgba(255,255,255,0) 100%),
    radial-gradient(30% 42% at 24% 4%, var(--pal-paper), rgba(255,255,255,0) 100%),
    radial-gradient(30% 42% at 76% 4%, var(--pal-paper), rgba(255,255,255,0) 100%),
    radial-gradient(70% 60% at 50% 0%, color-mix(in srgb, var(--pal-paper) 80%, #fff), rgba(255,255,255,0) 100%);
}
.dm-root[data-palette] .dm-pick i { background: color-mix(in srgb, var(--pal-deep) 11%, transparent); }
.dm-root[data-palette] .dm-offer { border-color: color-mix(in srgb, var(--pal-accent) 30%, #fff); box-shadow: 0 6px 18px -14px color-mix(in srgb, var(--pal-deep) 60%, transparent);
  background: linear-gradient(90deg, var(--pal-paper) 0%, color-mix(in srgb, var(--pal-paper) 55%, #fff) 38%, color-mix(in srgb, var(--pal-paper) 18%, #fff) 70%, #fff 100%); }
.dm-root[data-palette] .dm-offers-h { background: linear-gradient(180deg, color-mix(in srgb, var(--pal-paper) 60%, #fff), #fff); }
.dm-root[data-palette] .dm-offers-h h2 { color: var(--pal-ink); }
.dm-root[data-palette] .dm-offers-h::after { background: linear-gradient(90deg, rgba(255,255,255,0), color-mix(in srgb, var(--pal-accent) 70%, transparent), rgba(255,255,255,0)); }
@media (min-width: 860px) {
  .dm-page, .dm-book-view > .dm-col { border-left: 1px solid var(--dm-line); border-right: 1px solid var(--dm-line); }
}
`;
