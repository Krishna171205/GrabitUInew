/**
 * The menu as an app (AppMenu), after the ordering app of a coffee chain the user sent (2026-12-31), in the cafe's
 * own colours: its accent where that app has lime, its near-black where it has bottle green, a white page and
 * light grey tiles. Satoshi for the words, Anton for headings, the lit-up name and the coins' words.
 *
 * It is kept as clean as that app (the user's ask, 2027-01-01: "why the ab coffee page looks so clean and ours not?"):
 * nothing on a photo but Add, a slim tab in its corner; one weight for a dish's name and price, the prices level
 * across a row; air between rows; and the accent in thin lines and one block to a screen, never as a ground for cards.
 *
 * It is soft, as that app is (the user's ask, 2026-12-31: "remove extra brutalism"): a hairline in the accent round
 * an Add, a photo that melts into the page, names and labels in medium. Satoshi comes in 400, 500, 700 and 900 only,
 * so a weight of 800 is drawn as 900: use 700 for bold.
 *
 * With a little brutalism kept (their next ask: "a bit ... in the font and larger cards too minimally"), in two
 * places only: headings in the landing's condensed capitals, and a thin ink line with a small hard shadow (--am-line-ink,
 * --am-lift) round each screen's biggest cards: the offer banners, the section's banner, an offer, a reward. A press
 * pushes such a card flat. Nothing small gets either. The capitals have no rupee sign, so prices stay in Satoshi, and
 * a heading with one sets it in Satoshi's black (.am-rs).
 *
 * Motion: screens slide in from the side they sit on, tiles rise in as they come into view, Add widens into the
 * stepper and its number ticks, the dish flies into the cart's tab and its badge bumps, the header's photo drifts
 * under its lit sign (or light turns slowly behind the drawn name), coins flip in and gleam, the sidebar's block
 * slides to the section picked, sheets come up from the bottom and a foil ring turns round the day's offers. Under
 * reduced motion it all holds still.
 *
 * Classes are am-*; colours come from the cafe's palette (--pal-*, paletteVars) with The Hims Cafe's as fallbacks.
 * This is a template literal: no backtick anywhere in it, comments included.
 */
export const APP_MENU_CSS = `
@property --am-a { syntax: '<angle>'; inherits: false; initial-value: 0deg; }
@property --am-p { syntax: '<number>'; inherits: false; initial-value: 0; }

.am-root {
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
  position: relative; max-width: 480px; margin: 0 auto; min-height: 100dvh;
  padding-bottom: calc(104px + env(safe-area-inset-bottom));
  overflow-x: clip; background: #fff; color: var(--am-ink); font-family: var(--am-text); letter-spacing: 0;
  -webkit-font-smoothing: antialiased; -webkit-tap-highlight-color: transparent;
}
:where(.am-root) button { font: inherit; color: inherit; background: none; border: 0; padding: 0; margin: 0; cursor: pointer; }
:where(.am-root) a { color: inherit; text-decoration: none; }
:where(.am-root) h1, :where(.am-root) h2, :where(.am-root) h3, :where(.am-root) p { margin: 0; }
.am-root :focus-visible { outline: 2.5px solid var(--am-ink); outline-offset: 2px; }
.am-hero :focus-visible { outline-color: var(--am-accent); }
/* Headings: the landing's condensed capitals. */
:is(.am-bar h1, .am-sec-head h2, .am-feature-head h2, .am-h2, .am-sheet-title, .am-dish-name, .am-group-bar h2, .am-rcard-title, .am-rcard-big, .am-acard-h b) {
  font-family: var(--am-art); font-weight: 400; font-synthesis: none; letter-spacing: .015em; text-transform: uppercase;
}
.am-rs { font-family: var(--am-text); font-size: .86em; font-weight: 900; }
.am-ms { display: inline-flex; line-height: 1; }
.am-ms .gb-ms { line-height: 1; }

/* ---------- screens ---------- */
.am-view { animation: am-in-fwd .42s var(--am-ease) backwards; }
.am-view[data-dir="back"] { animation-name: am-in-back; }
.am-view[data-dir="none"] { animation-name: am-fade; animation-duration: .3s; }
@keyframes am-in-fwd { from { opacity: 0; transform: translate3d(34px, 0, 0); } }
@keyframes am-in-back { from { opacity: 0; transform: translate3d(-34px, 0, 0); } }
@keyframes am-fade { from { opacity: 0; } }
@keyframes am-rise { from { opacity: 0; transform: translateY(16px); } }
@keyframes am-pop-in { from { opacity: 0; transform: scale(.6); } }
@keyframes am-spin { to { transform: rotate(1turn); } }

/* A screen's bar: back, the title in the middle, what sits on its right. */
.am-bar {
  position: sticky; top: 0; z-index: 20; display: grid; grid-template-columns: 1fr auto 1fr; align-items: center;
  height: calc(58px + env(safe-area-inset-top)); padding: env(safe-area-inset-top) 6px 0;
  background: #fff;
}
.am-bar h1 { font-size: 21px; line-height: 1.1; white-space: nowrap; outline: none; }
.am-bar-back, .am-bar-btn { width: 44px; height: 44px; display: grid; place-items: center; border-radius: 50%; transition: background-color .15s; }
.am-bar-back:active, .am-bar-btn:active { background: var(--am-tile); }
.am-bar-right { display: flex; justify-content: flex-end; align-items: center; }
.am-pad { padding: 4px 16px 0; }

/* ---------- Home: the dark header ---------- */
.am-hero {
  position: relative; isolation: isolate; overflow: hidden;
  padding: calc(10px + env(safe-area-inset-top)) 0 18px; border-radius: 0 0 28px 28px;
  background: radial-gradient(130% 70% at 50% 0%, #26241F 0%, var(--am-night) 60%); color: #fff;
}
.am-hero-beams {
  position: absolute; z-index: -1; left: 50%; top: 47%; width: 820px; height: 820px; margin: -410px 0 0 -410px; pointer-events: none;
  background: repeating-conic-gradient(from 0deg, color-mix(in srgb, var(--am-accent) 26%, transparent) 0deg 5deg, transparent 5deg 20deg);
  -webkit-mask: radial-gradient(closest-side, #000 8%, transparent 70%); mask: radial-gradient(closest-side, #000 8%, transparent 70%);
  opacity: .7; animation: am-spin 70s linear infinite;
}
.am-hero-glow {
  position: absolute; z-index: -1; left: 50%; top: 47%; width: 320px; height: 190px; margin: -95px 0 0 -160px; border-radius: 50%; pointer-events: none;
  background: radial-gradient(closest-side, color-mix(in srgb, var(--am-accent) 48%, transparent), transparent); filter: blur(6px);
  animation: am-breathe 5s ease-in-out infinite;
}
@keyframes am-breathe { 50% { opacity: .55; transform: scale(1.14); } }
.am-sparks { position: absolute; inset: 0; z-index: -1; pointer-events: none; }
.am-sparks i { position: absolute; display: grid; color: var(--am-accent); opacity: 0; animation: am-twinkle 3.4s ease-in-out infinite; animation-delay: calc(var(--i) * .57s); }
.am-sparks i:nth-child(1) { left: 9%; top: 40%; }
.am-sparks i:nth-child(2) { right: 11%; top: 37%; color: #fff; }
.am-sparks i:nth-child(3) { left: 21%; top: 60%; color: #fff; }
.am-sparks i:nth-child(4) { right: 19%; top: 57%; }
.am-sparks i:nth-child(5) { left: 47%; top: 31%; }
.am-sparks i:nth-child(6) { right: 36%; top: 64%; color: #fff; }
@keyframes am-twinkle { 0%, 100% { opacity: 0; transform: scale(.4) rotate(0deg); } 45% { opacity: 1; transform: scale(1) rotate(45deg); } 70% { opacity: .2; } }

/*
 * With the cafe's photo (data-cover) the header is the night it was taken in. The greeting and the search bar are on
 * the plain dark; under them the truck's own lit sign stands where the drawn name would, with the cafe's hours on a
 * ruled line over it; then the scene sinks back into the dark, so the coins have a calm ground. The photo drifts
 * slowly closer and back about the sign, whose light breathes.
 * --pw and --ph are how large the 4:3 photo is drawn. Its sign is 27% to 68% of the way across and 11% to 22% of the
 * way down, which is what centres it and where the photo starts. The stage is short enough for Top picks to show on a
 * phone's first screen.
 */
.am-hero[data-cover] {
  --pw: calc(min(100vw, 480px) * 1.12); --ph: calc(var(--pw) * .75);
  padding: calc(8px + env(safe-area-inset-top)) 0 14px; border-radius: 0 0 26px 26px; background: var(--am-night);
}
.am-hero-photo {
  position: absolute; z-index: -1; left: 0; right: 0; top: calc(112px + env(safe-area-inset-top)); bottom: 78px; overflow: hidden; pointer-events: none;
  opacity: 0; transition: opacity .8s ease;
  -webkit-mask: linear-gradient(180deg, transparent, #000 30px, #000 calc(100% - 92px), transparent calc(100% - 14px)); mask: linear-gradient(180deg, transparent, #000 30px, #000 calc(100% - 92px), transparent calc(100% - 14px));
}
.am-hero-photo[data-ready] { opacity: 1; }
.am-hero-photo img { position: absolute; left: calc(50% - var(--pw) * .475); top: 0; width: var(--pw); max-width: none; height: var(--ph); object-fit: cover; transform-origin: 47.5% 16.7%; animation: am-drift 26s ease-in-out infinite alternate; }
@keyframes am-drift { from { transform: scale(1); } to { transform: scale(1.06); } }
.am-hero-lamp {
  position: absolute; left: 50%; top: calc(var(--ph) * .167); width: 64%; height: calc(var(--ph) * .22); transform: translate(-50%, -50%); border-radius: 50%;
  background: radial-gradient(closest-side, rgba(255,190,100,.5), transparent); mix-blend-mode: screen; animation: am-lamp 4.6s ease-in-out infinite;
}
@keyframes am-lamp { 0%, 100% { opacity: .15; } 50% { opacity: .6; } }
/* The scene's sides fall into the dark too, and the truck's small round sign, which would sit behind a coin. */
.am-hero-photo::after { content: ''; position: absolute; inset: 0; background: radial-gradient(96px 78px at calc(50% + var(--pw) * .375) calc(var(--ph) * .37), var(--am-night) 38%, transparent), radial-gradient(64% 150% at 50% 20%, transparent 58%, var(--am-night) 118%); }

/* Over the photo's sign: until when the cafe is open, on a ruled line with a dot. */
.am-stage { height: 130px; height: clamp(90px, 100svh - 606px, 166px); padding-top: 14px; }
.am-hours { display: flex; align-items: center; justify-content: center; gap: 10px; height: 14px; font-size: 10.5px; font-weight: 700; letter-spacing: .16em; text-transform: uppercase; white-space: nowrap; animation: am-fade .6s ease .3s backwards; }
.am-hours::before, .am-hours::after { content: ''; width: 24px; height: 1px; background: rgba(255,255,255,.5); }
.am-hours span { margin-right: -.16em; }
.am-hours i { width: 6px; height: 6px; margin-right: -2px; border-radius: 50%; background: #3DDC84; }
.am-hours[data-open="no"] i { background: #FF6B5E; }

.am-hello { display: flex; align-items: center; gap: 6px; padding: 0 16px 0 4px; animation: am-fade .5s ease backwards; }
.am-hello-back { flex: none; width: 36px; height: 44px; display: grid; place-items: center; border-radius: 12px; color: #fff; transition: background-color .15s; }
.am-hello-back:active { background: rgba(255,255,255,.12); }
.am-avatar {
  --s: 44px; position: relative; flex: none; display: block; width: var(--s); height: var(--s); margin-right: 4px; border-radius: 50%; overflow: hidden;
  background: radial-gradient(circle at 50% 30%, #fff 55%, #EDEBE6); box-shadow: 0 0 0 1.5px var(--am-accent);
  transition: transform .2s var(--am-spring);
}
.am-avatar:active { transform: scale(.9); }
/* The 3D bunny in the circle (--s across): its 240 by 260 frame placed so its head, ears and all, fills it. */
.am-bun { position: absolute; left: calc(var(--s) * -.14); top: calc(var(--s) * -.19); width: calc(var(--s) * 1.32); height: calc(var(--s) * 1.43); pointer-events: none; }
.am-bun .rm-m3 { pointer-events: none; }
/* The yak's portrait, which is framed for the circle already. */
.am-yak { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; pointer-events: none; }
.am-hello-t { flex: 1; min-width: 0; }
.am-hello-t h1 { font-size: 19px; font-weight: 700; line-height: 1.2; letter-spacing: -.01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; outline: none; }
.am-hello-t p { display: flex; align-items: center; gap: 4px; margin-top: 2px; font-size: 12.5px; font-weight: 500; letter-spacing: -.01em; color: rgba(255,255,255,.85); }
.am-hello-t p svg { flex: none; color: var(--am-accent); }
.am-hello-t p span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.am-hello-pill { flex: none; display: inline-flex; align-items: center; gap: 4px; height: 32px; padding: 0 12px; border-radius: 99px; background: var(--am-accent); color: var(--am-on); font-size: 13px; font-weight: 700; transition: transform .2s var(--am-spring); }
.am-hello-pill:active { transform: scale(.94); }

.am-find { display: flex; gap: 10px; padding: 12px 16px 0; animation: am-rise .5s var(--am-ease) .05s backwards; }
.am-search {
  flex: 1; min-width: 0; display: flex; align-items: center; gap: 8px; height: 46px; padding: 0 14px; border-radius: 14px;
  background: #fff; color: #6B6A66; text-align: left; font-size: 15px; font-weight: 400;
}
.am-search > svg { flex: none; color: var(--am-ink); }
.am-search-t { display: flex; align-items: center; min-width: 0; overflow: hidden; white-space: nowrap; }
.am-ticker { position: relative; display: inline-flex; overflow: hidden; height: 1.35em; align-items: center; }
.am-ticker span { display: inline-block; color: var(--am-ink); font-weight: 500; animation: am-tick-up .45s var(--am-ease) backwards; }
@keyframes am-tick-up { from { opacity: 0; transform: translateY(105%); } }
/* Order again: a white card with a takeaway cup standing in it, its lid over the card's edge. */
.am-again-btn { position: relative; flex: none; display: inline-flex; align-items: center; height: 46px; padding: 0 46px 0 14px; border-radius: 14px; background: #fff; color: var(--am-ink); font-size: 14px; font-weight: 500; transition: transform .2s var(--am-spring); }
.am-again-btn:active { transform: scale(.96); }
.am-cup { position: absolute; right: 9px; bottom: 5px; width: 31px; height: 47px; overflow: visible; transform-origin: 50% 100%; animation: am-cup-in .7s var(--am-spring) .35s backwards; }
@keyframes am-cup-in { from { opacity: 0; transform: translateY(12px) rotate(-14deg) scale(.7); } }
@media (hover: hover) { .am-again-btn:hover .am-cup { transform: rotate(-6deg); transition: transform .3s var(--am-spring); } }

/* The cafe's name lit up, over its hours. */
.am-sign { position: relative; padding: 22px 12px 4px; text-align: center; }
.am-sign-line { display: flex; align-items: center; justify-content: center; gap: 10px; font-size: 12px; font-weight: 700; letter-spacing: .2em; color: rgba(255,255,255,.92); animation: am-fade .6s ease .2s backwards; }
.am-sign-line i { width: 22px; height: 2px; border-radius: 2px; background: var(--am-accent); }
.am-sign-word {
  position: relative; display: inline-block; margin-top: 6px; padding: 0 4px;
  font-family: var(--am-art); font-size: clamp(66px, 25vw, 108px); line-height: .98; letter-spacing: .03em; color: var(--am-accent);
  text-shadow: 0 1px 0 var(--am-side), 0 2px 0 var(--am-side), 0 3px 0 var(--am-side), 0 4px 0 var(--am-side-2), 0 5px 0 var(--am-side-2),
    0 6px 0 var(--am-side-2), 0 7px 0 var(--am-side-2), 0 14px 22px rgba(0,0,0,.65);
  transform: perspective(520px) rotateX(12deg); transform-origin: 50% 100%;
  animation: am-sign-in .9s var(--am-spring) .12s backwards;
}
.am-sign-word::after {
  content: attr(data-text); position: absolute; inset: 0 4px; color: transparent; text-shadow: none; pointer-events: none;
  background: linear-gradient(110deg, transparent 38%, rgba(255,255,255,.9) 48%, transparent 58%) 0 0 / 260% 100% no-repeat;
  -webkit-background-clip: text; background-clip: text; animation: am-shine 4.6s ease-in-out 1.3s infinite;
}
@keyframes am-sign-in { from { opacity: 0; transform: perspective(520px) rotateX(75deg) translateY(18px); } }
@keyframes am-shine { 0% { background-position: 130% 0; } 42%, 100% { background-position: -30% 0; } }

/*
 * Round stories as coins, kept plain: a black face, its words in the cafe's accent and a thin silver edge. Four and a
 * half to a screen whatever its width, so there is always one to pull in.
 */
.am-circles { list-style: none; margin: 8px 0 0; padding: 4px 16px 4px; display: flex; gap: 12px; overflow-x: auto; scrollbar-width: none; scroll-snap-type: x proximity; scroll-padding-inline: 16px; overscroll-behavior-x: contain; }
.am-circles::-webkit-scrollbar { display: none; }
.am-circles li { flex: none; scroll-snap-align: start; animation: am-coin-in .5s var(--am-ease) backwards; animation-delay: calc(.2s + var(--i) * 50ms); }
@keyframes am-coin-in { from { opacity: 0; transform: translateY(10px) scale(.88); } }
.am-circle { display: flex; flex-direction: column; align-items: center; gap: 9px; width: calc((min(100vw, 480px) - 64px) / 4.55); }
.am-coin {
  position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center;
  width: min(66px, 100%); aspect-ratio: 1; border: 3px solid transparent; border-radius: 50%; transition: transform .2s var(--am-spring);
  background: radial-gradient(circle at 50% 42%, #2B2A28, #0F0E0D 74%) padding-box,
    conic-gradient(from 215deg, #8E8F93, #FBFBFC 9%, #A9AAAE 17%, #ECECEE 27%, #85868A 36%, #FFF 47%, #B7B8BC 56%, #F3F3F5 66%, #8B8C90 76%, #E3E3E6 88%, #8E8F93) border-box;
  box-shadow: 0 6px 14px -6px rgba(0,0,0,.6);
  color: var(--am-accent); font-family: var(--am-art); font-size: calc(var(--t) * 1px); line-height: 1.1; letter-spacing: .015em; text-align: center;
}
.am-circle:active .am-coin { transform: scale(.94); }
@media (hover: hover) { .am-circle:hover .am-coin { transform: translateY(-2px); } }
.am-circle-label { max-width: 84px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 12px; font-weight: 500; line-height: 1.2; color: #fff; }

/* ---------- Home: below the header ---------- */
.am-banners { margin-top: 30px; animation: am-rise .55s var(--am-ease) .2s backwards; }
.am-banner-track { display: flex; padding-bottom: 4px; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; overscroll-behavior-x: contain; }
.am-banner-track::-webkit-scrollbar { display: none; }
.am-banner { flex: 0 0 100%; scroll-snap-align: center; padding: 0 16px; }
.am-banner img { display: block; width: 100%; aspect-ratio: 2 / 1; object-fit: cover; border: var(--am-line-ink); border-radius: 20px; background: var(--am-tile); box-shadow: var(--am-lift); transition: transform .5s var(--am-ease), box-shadow .2s; user-select: none; }
.am-banner:not([data-on]) img { transform: scale(.93); }
.am-banner:active img { transform: translate(2px, 2px); box-shadow: 1px 1px 0 var(--am-ink); transition-duration: .15s; }
.am-dots { display: flex; justify-content: center; gap: 6px; margin-top: 10px; }
.am-dot { position: relative; width: 6px; height: 6px; border-radius: 99px; background: #D6D4CE; transition: width .35s var(--am-ease), background-color .35s; }
.am-dot::before { content: ''; position: absolute; inset: -10px -4px; }
.am-dot[data-on] { width: 18px; background: var(--am-ink); }

.am-sec { padding-top: 38px; }
.am-sec-head { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; column-gap: 12px; padding: 0 16px; margin-bottom: 14px; }
.am-sec-head h2 { font-size: 25px; line-height: 1.02; }
.am-sec-head p { grid-column: 1 / -1; margin-top: 3px; font-size: 14px; font-weight: 400; line-height: 1.3; color: #45433F; }
/* Every dish here is veg, said once. */
.am-allveg { display: inline-flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 500; white-space: nowrap; color: #45433F; }

/* A row of big tiles: the top picks, and the section's banner's dishes. */
.am-picks { display: grid; grid-auto-flow: column; grid-auto-columns: 156px; gap: 0 12px; padding: 4px 16px 6px; overflow-x: auto; scroll-snap-type: x proximity; scroll-padding: 0 16px; scrollbar-width: none; overscroll-behavior-x: contain; }
.am-picks::-webkit-scrollbar { display: none; }
.am-sec-picks { padding-top: 16px; }
.am-sec-picks .am-sec-head { margin-bottom: 8px; }
/* On the shortest phones the line under "Top picks!" gives its room up, so the first dish's price clears the tab bar. */
@media (max-height: 655px) { .am-sec-picks .am-sec-head > p { display: none; } }
.am-sec-picks .am-picks { grid-auto-columns: 156px; grid-auto-columns: clamp(128px, 100svh - 566px, 162px); }
.am-picks .am-tile { scroll-snap-align: start; }

/* A dish as a tile: its photo with Add in the corner, its name, its price. Names and prices are level across a row. */
.am-tile { position: relative; min-width: 0; }
@supports (grid-template-rows: subgrid) {
  .am-picks { grid-template-rows: repeat(3, auto); }
  .am-tile { display: grid; grid-template-rows: subgrid; grid-row: span 3; }
}
.am-tile-ph { position: relative; aspect-ratio: 1; margin-bottom: 9px; border-radius: 18px; background: var(--am-tile); }
.am-tile-open { display: block; width: 100%; height: 100%; border-radius: inherit; overflow: hidden; }
.am-tile-open .rm-ph { width: 100%; height: 100%; border-radius: inherit; background: var(--am-tile); }
/* Drawn a touch larger than its frame: some of the menu's photos carry a hairline border of their own. */
.am-tile-open .rm-ph > img { transform: scale(1.03); transition: opacity 420ms ease, transform .5s var(--am-ease); }
.am-tile-open:active .rm-ph > img { transform: scale(1.08); }
.am-tile-mark { position: absolute; left: 8px; top: 8px; z-index: 1; }
.am-tile .am-add, .am-tile .am-step { position: absolute; right: 1px; bottom: 1px; z-index: 2; }
.am-tile-name { padding: 0 2px; font-size: 14px; font-weight: 500; line-height: 1.3; letter-spacing: -.005em; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.am-tile-price { margin-top: 4px; padding: 0 2px; font-size: 14px; font-weight: 500; line-height: 1.3; }

/* While a photo loads: the plain tile. */
.am-root .rm-ph { background-color: var(--am-tile); }

/* A dish with no photo: the cafe's logo (it's on white, which multiplying takes out) on the plain tile. */
.am-root .am-ph-logo { display: block; background: radial-gradient(circle at 50% 40%, #fff, var(--am-tile) 78%); }
.am-ph-logo::after { content: ''; position: absolute; inset: 0; background: var(--logo) center / 62% auto no-repeat; mix-blend-mode: multiply; }

/* Add, a slim white tab with a hairline in the accent, easier to press than it looks, and the stepper it widens into. */
.am-add {
  position: relative; display: inline-flex; align-items: center; justify-content: center; height: 30px; min-width: 74px; padding: 0 14px; border-radius: 9px;
  background: #fff; color: var(--am-ink); border: 1px solid var(--am-accent); font-size: 14.5px; font-weight: 500;
  transition: transform .18s var(--am-spring), background-color .15s;
}
.am-add::after { content: ''; position: absolute; inset: -12px -6px -8px -12px; }
.am-add:active { transform: scale(.94); background: var(--am-accent); color: var(--am-on); }
.am-step {
  display: inline-flex; align-items: center; justify-content: space-between; height: 30px; min-width: 88px; border-radius: 9px; overflow: hidden;
  background: var(--am-accent); color: var(--am-on);
  animation: am-morph .34s var(--am-spring) backwards;
}
.am-step button { display: grid; place-items: center; width: 30px; height: 100%; transition: background-color .12s; }
.am-step button:active { background: rgba(0,0,0,.1); }
.am-step b { min-width: 20px; text-align: center; font-size: 14.5px; font-weight: 700; font-variant-numeric: tabular-nums; animation: am-tick .28s var(--am-ease) backwards; }
@keyframes am-morph { from { clip-path: inset(0 24% round 9px); opacity: .5; } to { clip-path: inset(0 0 round 9px); opacity: 1; } }
@keyframes am-tick { from { opacity: 0; transform: translateY(70%); } }

/* Veg, non-veg, egg. */
.am-mark { display: inline-grid; place-items: center; flex: none; width: 14px; height: 14px; border: 1.5px solid #1F8A3B; border-radius: 3px; background: #fff; }
.am-mark::after { content: ''; width: 6px; height: 6px; border-radius: 50%; background: #1F8A3B; }
.am-mark[data-kind="non"] { border-color: #B3261E; }
.am-mark[data-kind="non"]::after { width: 0; height: 0; border-radius: 0; background: none; border-left: 4px solid transparent; border-right: 4px solid transparent; border-bottom: 7px solid #B3261E; }
.am-mark[data-kind="egg"] { border-color: #C77C02; }
.am-mark[data-kind="egg"]::after { background: #C77C02; }

/*
 * One section's banner: its cover photo with its name and the way into it written over the photo's dark foot, then
 * its photographed dishes as the same tiles as everywhere else, on the page. The photo settles in from a little closer
 * as it comes into view, and the tiles rise one after another.
 */
.am-feature { padding-top: 32px; }
.am-feature-art {
  position: relative; isolation: isolate; overflow: hidden; display: flex; align-items: flex-end; height: 196px; margin: 0 16px 16px; padding: 14px 14px 13px 16px;
  border: var(--am-line-ink); border-radius: 22px; box-shadow: var(--am-lift); background: var(--am-night); color: #fff;
}
.am-feature-art .am-feature-bg { position: absolute; inset: 0; z-index: -1; background: var(--am-night); }
.am-feature-bg > img { transform: scale(1.12); transition: opacity 420ms ease, transform 1.8s var(--am-ease); }
.am-feature[data-in] .am-feature-bg > img { transform: scale(1.02); }
.am-feature-bg::after { content: ''; position: absolute; inset: 0; background: linear-gradient(0deg, rgba(14,13,11,.88), rgba(14,13,11,.58) 30%, transparent 64%); }
.am-feature-head { flex: 1; min-width: 0; display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: end; column-gap: 12px; }
.am-feature-head h2 { font-size: 28px; font-size: clamp(24px, 7.3vw, 30px); line-height: 1.04; }
.am-feature-head p { grid-column: 1; margin-top: 4px; font-size: 13.5px; font-weight: 400; line-height: 1.3; color: rgba(255,255,255,.88); }
.am-feature-all { grid-column: 2; grid-row: 1 / span 2; display: inline-flex; align-items: center; gap: 3px; height: 34px; padding: 0 9px 0 14px; border-radius: 99px; background: #fff; color: var(--am-ink); font-size: 13.5px; font-weight: 500; white-space: nowrap; transition: transform .2s var(--am-spring); }
.am-feature-all svg { transition: transform .25s var(--am-ease); }
.am-feature-all:active { transform: scale(.95); }
@media (hover: hover) { .am-feature-all:hover svg { transform: translateX(2px); } }
.am-feature-all:focus-visible { outline-color: var(--am-accent); }

/* A grid of dishes, three across, with air between its rows. */
.am-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0 12px; padding: 4px 16px 0; }
.am-grid .am-tile-ph { border-radius: 16px; }
.am-grid .am-add { height: 26px; min-width: 62px; padding: 0 10px; border-radius: 8px; font-size: 14px; }
.am-grid .am-step { height: 26px; min-width: 80px; border-radius: 8px; }
.am-grid .am-step button { width: 26px; }
.am-grid .am-tile-name { font-size: 13.5px; }
.am-grid .am-tile-price { padding-bottom: 32px; }

/* Tiles rise in once their row comes into view. */
.am-reveal .am-tile { opacity: 0; transform: translateY(16px); }
.am-reveal[data-in] .am-tile { opacity: 1; transform: none; animation: am-rise .5s var(--am-ease) backwards; animation-delay: calc(var(--i, 0) * 55ms); }

.am-foot { padding: 14px 16px 8px; text-align: center; }
.am-foot button { font-size: 12.5px; font-weight: 500; color: var(--am-muted); text-decoration: underline; text-underline-offset: 3px; }

/* ---------- Category ---------- */
.am-cats { list-style: none; margin: 0; padding: 8px 16px 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 24px 12px; }
.am-cats li { animation: am-rise .45s var(--am-ease) backwards; animation-delay: calc(var(--i) * 35ms); }
.am-cat { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; width: 100%; text-align: left; transition: transform .2s var(--am-spring); }
.am-cat:active { transform: scale(.94); }
.am-cat-ph { width: 100%; aspect-ratio: 1; border-radius: 18px; background: var(--am-tile); }
.am-cat-name { padding: 0 4px; font-size: 14px; font-weight: 500; line-height: 1.25; }

/* ---------- a section, in the sidebar ---------- */
.am-browse { display: grid; grid-template-columns: 88px minmax(0, 1fr); align-items: start; }
.am-side {
  position: sticky; top: calc(58px + env(safe-area-inset-top)); isolation: isolate; list-style: none; margin: 0; padding: 6px 0 120px;
  max-height: calc(100dvh - 58px - env(safe-area-inset-top)); overflow-y: auto; scrollbar-width: none; overscroll-behavior: contain;
  background: var(--am-tile); border-radius: 0 20px 0 0;
}
.am-side::-webkit-scrollbar { display: none; }
/* The section you're in: white, as the page it opens onto, with the accent down its edge. */
.am-side-mark { position: absolute; z-index: -1; left: 0; right: 0; top: 0; background: #fff; box-shadow: inset 4px 0 0 var(--am-accent); transition: transform .42s var(--am-ease), height .42s var(--am-ease); }
.am-side-btn { display: flex; flex-direction: column; align-items: center; gap: 6px; width: 100%; padding: 11px 6px; text-align: center; font-size: 11.5px; font-weight: 500; line-height: 1.2; }
.am-side-btn[aria-current] { font-weight: 700; }
.am-side-ph { width: 56px; height: 56px; border-radius: 16px; background: #fff; transition: transform .35s var(--am-spring); }
.am-side-btn[aria-current] .am-side-ph { transform: scale(1.06); }
.am-list-col { min-width: 0; padding: 0 14px 0 12px; }
.am-group-bar {
  position: sticky; top: calc(58px + env(safe-area-inset-top)); z-index: 5; display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 12px 0 8px;
  background: #fff; animation: am-bar-in .4s var(--am-ease) backwards;
}
.am-group-bar h2 { min-width: 0; font-size: 22px; line-height: 1.08; }
@keyframes am-bar-in { from { opacity: 0; transform: translateY(-8px); } }

/* A dish as a row: photo, name, price, ADD. */
.am-rows { display: flex; flex-direction: column; }
.am-row { display: flex; gap: 14px; padding: 12px 0; animation: am-rise .4s var(--am-ease) backwards; animation-delay: calc(var(--i, 0) * 40ms); }
.am-row-open { flex: none; width: 90px; height: 90px; border-radius: 16px; overflow: hidden; background: var(--am-tile); }
.am-row-ph { width: 100%; height: 100%; }
.am-row-body { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.am-row-name { display: flex; align-items: flex-start; gap: 6px; font-size: 15px; font-weight: 500; line-height: 1.3; }
.am-row-name .am-mark { margin-top: 2px; }
.am-row-desc { margin-top: 3px; font-size: 12.5px; line-height: 1.4; color: var(--am-muted); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.am-row-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: auto; padding-top: 8px; }
.am-row-foot b { font-size: 14.5px; font-weight: 500; }
.am-add-row { min-width: 72px; font-size: 13px; letter-spacing: .03em; }
.am-step-row { min-width: 88px; }

/* ---------- Offers ---------- */
.am-h2 { margin: 8px 0 12px; font-size: 23px; line-height: 1.05; }
.am-offer-sec { margin-bottom: 24px; }
.am-offer-card { display: block; width: 100%; margin-bottom: 18px; overflow: hidden; border: var(--am-line-ink); border-radius: 20px; background: #fff; text-align: left; box-shadow: var(--am-lift); animation: am-rise .5s var(--am-ease) backwards; animation-delay: calc(var(--i, 0) * 80ms); transition: transform .15s, box-shadow .15s; }
.am-offer-card:active { transform: translate(2px, 2px); box-shadow: 1px 1px 0 var(--am-ink); }
.am-offer-card img { display: block; width: 100%; aspect-ratio: 2 / 1; object-fit: cover; background: var(--am-tile); }
.am-offer-cap { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 12px 12px 14px; }
.am-offer-cap span { font-size: 14px; font-weight: 500; line-height: 1.35; }
.am-offer-cap b { flex: none; display: inline-flex; align-items: center; gap: 2px; height: 32px; padding: 0 8px 0 12px; border-radius: 99px; background: var(--am-accent); color: var(--am-on); font-size: 13px; font-weight: 700; }
.am-coupon { display: flex; align-items: center; gap: 12px; margin-bottom: 10px; padding: 14px; border-radius: 16px; border: 1.5px dashed #CFCBC2; animation: am-rise .45s var(--am-ease) backwards; animation-delay: calc(var(--i, 0) * 60ms); }
.am-coupon-ic { flex: none; display: grid; place-items: center; width: 42px; height: 42px; border-radius: 12px; background: var(--am-accent); color: var(--am-on); font-family: var(--am-art); font-size: 22px; }
.am-coupon-t { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.am-coupon-t b { font-size: 15px; font-weight: 700; }
.am-coupon-t small { font-size: 12.5px; font-weight: 500; color: var(--am-muted); }
.am-refer { display: flex; align-items: center; justify-content: space-between; gap: 12px; width: 100%; padding: 16px 16px 16px 18px; border-radius: 18px; background: var(--am-night); color: #fff; text-align: left; transition: transform .2s var(--am-spring); }
.am-refer:active { transform: scale(.98); }
.am-refer span { display: flex; flex-direction: column; gap: 2px; }
.am-refer b { font-size: 16px; font-weight: 700; color: var(--am-accent); }
.am-refer small { font-size: 12.5px; font-weight: 500; color: rgba(255,255,255,.8); }
.am-note { margin: 12px 2px 0; font-size: 12.5px; line-height: 1.5; color: var(--am-muted); }
.am-note-c { margin-top: 18px; text-align: center; }
.am-note-box { margin: 0; padding: 14px; border-radius: 14px; background: var(--am-tile); }

/* ---------- Rewards ---------- */
.am-pct { display: inline-flex; align-items: center; gap: 4px; height: 30px; margin-right: 6px; padding: 0 10px; border-radius: 99px; background: var(--am-accent); color: var(--am-on); font-size: 12.5px; font-weight: 700; white-space: nowrap; animation: am-pop-in .5s var(--am-spring) .2s backwards; }
.am-pct i { display: grid; animation: am-spin 6s linear infinite; }
.am-seg { position: relative; isolation: isolate; display: grid; grid-template-columns: 1fr 1fr; margin: 4px 0 18px; padding: 4px; border-radius: 16px; background: #fff; box-shadow: inset 0 0 0 1px #DAD8D1; }
.am-seg-pill { position: absolute; z-index: -1; top: 4px; bottom: 4px; left: 4px; width: calc(50% - 4px); border-radius: 12px; background: var(--am-ink); transition: transform .36s var(--am-ease); }
.am-seg-pill[data-on="active"] { transform: translateX(100%); }
.am-seg button { height: 40px; font-size: 15px; font-weight: 500; transition: color .25s; }
.am-seg button[aria-selected="true"] { color: var(--am-accent); }
.am-rcards { display: flex; flex-direction: column; gap: 14px; }
.am-rrow { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr); gap: 12px; align-items: stretch; animation: am-rise .5s var(--am-ease) backwards; animation-delay: calc(var(--i, 0) * 70ms); }
.am-rcard {
  position: relative; isolation: isolate; overflow: hidden; display: flex; flex-direction: column; min-height: 200px; padding: 14px; border-radius: 20px; color: #fff;
  background: radial-gradient(120% 90% at 100% 0%, #3B3934 0%, #1B1A18 55%, #0D0C0B 100%); box-shadow: 3px 3px 0 var(--am-accent);
}
.am-rcard[data-tone="1"] { background: radial-gradient(120% 90% at 0% 0%, #3B3934 0%, #1B1A18 55%, #0D0C0B 100%); }
.am-rcard[data-tone="2"] { background: radial-gradient(120% 100% at 50% 110%, #3B3934 0%, #1B1A18 55%, #0D0C0B 100%); }
.am-rcard[data-tone="coin"] { border: var(--am-line-ink); background: var(--am-accent); box-shadow: var(--am-lift); color: var(--am-on); }
.am-rcard::after {
  content: ''; position: absolute; inset: 0; z-index: 1; pointer-events: none;
  background: linear-gradient(115deg, transparent 35%, rgba(255,255,255,.16) 47%, transparent 59%) 0 0 / 260% 100% no-repeat;
  animation: am-shine 5.5s ease-in-out infinite; animation-delay: calc(1s + var(--i, 0) * .4s);
}
.am-rcard-kicker { font-size: 10.5px; font-weight: 700; letter-spacing: .14em; opacity: .75; }
.am-rcard-title { margin-top: 7px; font-size: 23px; line-height: 1.08; }
.am-rcard-big { display: flex; align-items: baseline; gap: 5px; margin-top: auto; padding-top: 10px; font-size: 50px; line-height: 1; color: var(--am-accent); }
.am-rcard-big small { font-family: var(--am-text); font-size: 13.5px; font-weight: 500; letter-spacing: 0; text-transform: none; color: #fff; }
.am-rcard[data-tone="coin"] .am-rcard-big, .am-rcard[data-tone="coin"] .am-rcard-big small { color: var(--am-on); }
.am-rcard-sub { margin-top: 2px; font-size: 12.5px; font-weight: 500; opacity: .84; }
.am-rcard-chip { align-self: flex-start; margin-top: 10px; padding: 5px 10px; border-radius: 99px; background: rgba(255,255,255,.13); font-size: 11.5px; font-weight: 500; }
.am-rcard[data-tone="coin"] .am-rcard-chip { background: rgba(0,0,0,.1); }
.am-rcard-wm { position: absolute; z-index: -1; right: -8px; top: -20px; font-family: var(--am-art); font-size: 124px; line-height: 1; color: rgba(255,255,255,.06); }
.am-rcard[data-tone="coin"] .am-rcard-wm { color: rgba(0,0,0,.08); }
.am-rside { display: flex; flex-direction: column; gap: 10px; padding: 14px 12px; border-radius: 20px; border: 1px solid var(--am-line); }
.am-rside-chip { align-self: flex-start; padding: 4px 10px; border-radius: 99px; background: var(--am-accent); color: var(--am-on); font-size: 12px; font-weight: 700; }
.am-rside ul { list-style: none; margin: 0; padding: 0; display: flex; flex-direction: column; gap: 9px; }
.am-rside li { display: flex; align-items: flex-start; gap: 6px; font-size: 12.5px; font-weight: 500; line-height: 1.35; }
.am-rside li .am-ms { flex: none; margin-top: 1px; color: #1F8A3B; }
.am-skel { min-height: 200px; border-radius: 20px; background: linear-gradient(90deg, var(--am-tile) 25%, #ECEAE4 50%, var(--am-tile) 75%) 0 0 / 200% 100%; animation: am-skel 1.2s linear infinite; }
.am-skel { box-shadow: none; }
.am-skel::after { content: none; }
@keyframes am-skel { to { background-position: -200% 0; } }
.am-active { display: flex; flex-direction: column; gap: 14px; }
.am-acard { padding: 16px; border-radius: 20px; background: var(--am-night); box-shadow: 3px 3px 0 var(--am-accent); color: #fff; animation: am-rise .5s var(--am-ease) backwards; }
.am-acard-h { display: flex; align-items: baseline; justify-content: space-between; font-size: 15px; font-weight: 500; }
.am-acard-h b { font-size: 28px; color: var(--am-accent); }
.am-stamps { list-style: none; margin: 14px 0 0; padding: 0; display: grid; grid-template-columns: repeat(5, 1fr); gap: 8px; }
.am-stamps li { display: grid; place-items: center; aspect-ratio: 1; border-radius: 50%; border: 1.5px dashed rgba(255,255,255,.28); font-size: 13px; font-weight: 700; color: rgba(255,255,255,.5); }
.am-stamps li[data-tier] { border-style: solid; border-color: var(--am-accent); color: var(--am-accent); }
.am-stamps li[data-on] { border: 0; background: var(--am-accent); color: var(--am-on); animation: am-stamp .5s var(--am-spring) backwards; animation-delay: calc(.2s + var(--i) * 70ms); }
@keyframes am-stamp { from { opacity: 0; transform: scale(1.6) rotate(-20deg); } }
.am-acard-next { margin-top: 12px; font-size: 13px; font-weight: 500; color: rgba(255,255,255,.84); }

/* ---------- Profile ---------- */
.am-profile { padding-top: 6px; }
.am-me { display: flex; align-items: center; gap: 16px; padding: 8px 0 20px; }
.am-me-ring {
  --am-p: var(--p, 0);
  position: relative; flex: none; display: grid; place-items: center; width: 88px; height: 88px; border-radius: 50%;
  background: conic-gradient(var(--am-accent) calc(var(--am-p) * 1turn), var(--am-tile) 0); animation: am-ring-fill 1.1s var(--am-ease) .2s backwards;
}
.am-me-ring::before { content: ''; position: absolute; inset: 5px; border-radius: 50%; background: #fff; }
.am-me-face { --s: 78px; position: absolute; inset: 5px; border-radius: 50%; overflow: hidden; background: radial-gradient(circle at 50% 30%, #fff 55%, #EDEBE6); }
@keyframes am-ring-fill { from { --am-p: 0; } }
.am-me-pct { position: absolute; left: 50%; bottom: -8px; transform: translateX(-50%); padding: 2px 8px; border-radius: 99px; background: var(--am-ink); color: #fff; font-size: 11px; font-weight: 700; white-space: nowrap; }
.am-me-t { min-width: 0; }
.am-me-name { display: flex; align-items: center; gap: 8px; font-size: 22px; font-weight: 700; letter-spacing: -.015em; }
.am-me-edit { display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: var(--am-tile); }
.am-me-sub { margin-top: 4px; font-size: 14px; font-weight: 500; color: var(--am-muted); }
.am-me-login { margin-top: 8px; height: 34px; padding: 0 14px; border-radius: 99px; background: var(--am-accent); color: var(--am-on); font-size: 13px; font-weight: 700; }
.am-promo {
  position: relative; isolation: isolate; overflow: hidden; display: flex; align-items: center; justify-content: space-between; gap: 12px; width: 100%;
  padding: 16px 14px 16px 18px; border-radius: 18px; background: var(--am-night); color: #fff; text-align: left; font-size: 15px; font-weight: 700;
}
.am-promo::after {
  content: ''; position: absolute; inset: 0; z-index: -1; pointer-events: none;
  background: linear-gradient(115deg, transparent 35%, color-mix(in srgb, var(--am-accent) 30%, transparent) 47%, transparent 59%) 0 0 / 260% 100% no-repeat;
  animation: am-shine 4.8s ease-in-out .8s infinite;
}
.am-promo > span:last-child { flex: none; display: grid; place-items: center; width: 34px; height: 34px; border-radius: 50%; background: var(--am-accent); color: var(--am-on); font-size: 18px; transition: transform .25s var(--am-spring); }
.am-promo:active > span:last-child { transform: translateX(4px); }

.am-list { display: flex; flex-direction: column; margin-top: 14px; }
.am-li { display: flex; align-items: center; gap: 14px; width: 100%; padding: 11px 4px; border-radius: 14px; text-align: left; transition: background-color .15s; animation: am-rise .4s var(--am-ease) backwards; animation-delay: calc(var(--i, 0) * 30ms); }
.am-li:active { background: var(--am-tile); }
.am-li-ic { flex: none; display: grid; place-items: center; width: 44px; height: 44px; border-radius: 50%; background: var(--am-tile); color: var(--am-ink); }
.am-li-t { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 1px; }
.am-li-t b { font-size: 15px; font-weight: 500; }
.am-li-t small { font-size: 12.5px; font-weight: 400; color: var(--am-muted); }
.am-li[data-danger] .am-li-t b { color: #B3261E; }
.am-li-go { display: grid; color: #A9A69E; }
.am-sold { margin: 8px -16px 0; }

/* ---------- the tab bar ---------- */
.am-tabs {
  position: fixed; z-index: 50; left: 0; right: 0; bottom: 0; max-width: 480px; margin: 0 auto;
  display: grid; grid-template-columns: repeat(5, 1fr); align-items: end; height: calc(66px + env(safe-area-inset-bottom)); padding: 0 6px env(safe-area-inset-bottom);
  background: #fff; border-top: 1px solid var(--am-line);
  animation: am-tabs-in .5s var(--am-ease) .12s backwards;
}
@keyframes am-tabs-in { from { transform: translateY(105%); } }
.am-tab { position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 3px; height: 66px; font-size: 12px; font-weight: 500; color: var(--am-ink); }
.am-tab[aria-current] { font-weight: 700; }
.am-tab-ic { position: relative; display: grid; place-items: center; transition: transform .3s var(--am-spring); }
/* The tab you're on: its icon filled in the accent. */
.am-tab-ic > svg { transition: fill .25s; }
.am-tab[aria-current] .am-tab-ic > svg { fill: var(--am-accent); }
.am-tab:active .am-tab-ic { transform: scale(.86); }
.am-tabs-bar { position: absolute; top: -1px; left: 6px; width: calc((100% - 12px) / 5); height: 3px; display: flex; justify-content: center; transition: transform .42s var(--am-ease), opacity .2s; }
.am-tabs-bar::before { content: ''; width: 30px; height: 3px; border-radius: 0 0 3px 3px; background: var(--am-ink); }
.am-tabs-bar[data-on="category"] { transform: translateX(100%); }
.am-tabs-bar[data-on="offers"] { transform: translateX(200%); opacity: 0; }
.am-tabs-bar[data-on="rewards"] { transform: translateX(300%); }
.am-tabs-bar[data-on="profile"] { opacity: 0; }
.am-tab-offer { overflow: visible; }
.am-offer-ring {
  position: absolute; left: 50%; top: -24px; width: 70px; height: 70px; margin-left: -35px; padding: 3px; border-radius: 50%;
  background: conic-gradient(from var(--am-a), #C9CCD1, #fff 11%, #A7ABB2 24%, #F4F5F6 37%, #B9BDC3 52%, #fff 66%, #9EA2A9 80%, #F1F2F3 91%, #C9CCD1);
  box-shadow: 0 6px 16px -8px rgba(0,0,0,.4); animation: am-ring 7s linear infinite;
}
@keyframes am-ring { to { --am-a: 360deg; } }
.am-offer-face {
  display: flex; flex-direction: column; align-items: center; justify-content: center; width: 100%; height: 100%; border-radius: 50%;
  background: radial-gradient(circle at 50% 34%, #3A3732, var(--am-night) 72%); color: var(--am-accent); line-height: 1;
}
.am-offer-face small { font-size: 8.5px; font-weight: 700; letter-spacing: .07em; }
.am-offer-face b { margin-top: 2px; font-family: var(--am-art); font-size: 15px; font-weight: 400; letter-spacing: .03em; }
.am-tab-offer[aria-current] .am-offer-face { background: radial-gradient(circle at 50% 34%, color-mix(in srgb, var(--am-accent) 72%, #fff), var(--am-accent) 72%); color: var(--am-on); }
.am-tab-offer:active .am-offer-ring { transform: scale(.92); }
.am-badge {
  position: absolute; top: -6px; right: -11px; min-width: 19px; height: 19px; padding: 0 5px; border-radius: 99px; border: 2px solid #fff;
  background: var(--am-accent); color: var(--am-on); font-size: 10.5px; font-weight: 700; line-height: 15px; text-align: center; font-style: normal;
}
.am-badge[data-bump] { animation: am-bump .5s var(--am-spring); }
@keyframes am-bump { 0% { transform: scale(.4); } 50% { transform: scale(1.35); } 100% { transform: scale(1); } }

/* "Added", with the way to the cart. */
.am-toast {
  position: fixed; z-index: 55; left: 16px; right: 16px; bottom: calc(84px + env(safe-area-inset-bottom)); max-width: 448px; margin: 0 auto;
  display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 12px 14px 12px 16px; border-radius: 14px;
  background: var(--am-night); color: #fff; font-size: 14px; font-weight: 500; box-shadow: 0 14px 30px -16px rgba(0,0,0,.5);
  animation: am-toast 2.6s var(--am-ease) both;
}
.am-toast span { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.am-toast a { flex: none; color: var(--am-accent); font-weight: 700; }
@keyframes am-toast { 0% { opacity: 0; transform: translateY(16px) scale(.96); } 10%, 88% { opacity: 1; transform: none; } 100% { opacity: 0; transform: translateY(8px); } }

/* The dish on its way to the cart (on the page's body, so outside .am-root). */
.am-fly {
  position: fixed; z-index: 9999; left: 0; top: 0; width: 44px; height: 44px; border-radius: 50%; pointer-events: none;
  background: #FFA53C center / cover no-repeat; border: 2px solid #fff; box-shadow: 0 6px 16px -4px rgba(0,0,0,.45); will-change: transform, opacity;
}

/* ---------- sheets ---------- */
.am-scrim { position: fixed; inset: 0; z-index: 60; background: rgba(0,0,0,.34); animation: am-fade .25s ease backwards; }
.am-sheet {
  position: fixed; z-index: 61; left: 0; right: 0; bottom: 0; max-width: 480px; max-height: 92dvh; margin: 0 auto;
  display: flex; flex-direction: column; overflow: hidden; outline: none; background: #fff; border-radius: 26px 26px 0 0;
  animation: am-up .42s var(--am-ease) backwards; transition: transform .3s var(--am-ease);
}
.am-sheet[data-full] { top: 0; max-height: none; border-radius: 0; animation-name: am-fade-up; animation-duration: .32s; }
@keyframes am-up { from { transform: translateY(100%); } }
@keyframes am-fade-up { from { opacity: 0; transform: translateY(26px); } }
.am-grab { position: absolute; z-index: 3; left: 50%; top: 8px; width: 40px; height: 4px; margin-left: -20px; border-radius: 4px; background: rgba(0,0,0,.2); }
.am-x { position: absolute; z-index: 3; right: 12px; top: 12px; display: grid; place-items: center; width: 38px; height: 38px; border-radius: 50%; background: rgba(255,255,255,.94); box-shadow: 0 2px 10px -2px rgba(0,0,0,.25); }
.am-sheet[data-full] .am-x { top: calc(17px + env(safe-area-inset-top)); background: var(--am-tile); box-shadow: none; }
.am-sheet-scroll { flex: 1; min-height: 0; overflow-y: auto; overscroll-behavior: contain; padding: 0 16px calc(20px + env(safe-area-inset-bottom)); }
.am-sheet-title { margin: 22px 50px 12px 0; font-size: 25px; line-height: 1.05; }
.am-empty { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 32px 12px; text-align: center; font-size: 14.5px; line-height: 1.5; color: var(--am-muted); }
.am-empty p { max-width: 300px; }
.am-empty-card { gap: 10px; padding: 28px 18px; border: var(--am-line-ink); border-radius: 20px; box-shadow: var(--am-lift); background: var(--am-tile); color: var(--am-ink); }
.am-empty-bun { display: block; width: 104px; height: 113px; margin: -6px 0 2px; }
.am-cta { flex: 1; height: 50px; border-radius: 14px; background: var(--am-accent); color: var(--am-on); font-size: 16px; font-weight: 700; letter-spacing: -.005em; transition: transform .18s var(--am-spring); }
.am-cta:active { transform: scale(.97); }
.am-cta-inline { flex: none; margin-top: 14px; padding: 0 28px; }

/*
 * A dish's sheet. With nothing to choose on it (.am-dish): its photo, its name and price, how many, and Add Item.
 */
.am-dish .am-sheet-scroll { padding: 0 0 20px; }
.am-dish-ph { width: 100%; aspect-ratio: 4 / 3; max-height: 40dvh; overflow: hidden; background: var(--am-tile); }
/* Drawn a touch larger than its frame, as in the tiles. */
.am-dish-ph .rm-ph { width: 100%; height: 100%; transform: scale(1.03); background-size: cover; background-position: center; }
.am-dish-body { padding: 18px 16px 0; animation: am-rise .45s var(--am-ease) .08s backwards; }
.am-dish-h { display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: end; column-gap: 14px; }
.am-dish-name { display: flex; align-items: flex-start; gap: 9px; font-size: 26px; line-height: 1.1; }
.am-dish-name .am-mark { margin-top: 7px; }
.am-dish-price { padding-bottom: 2px; font-size: 17px; font-weight: 700; }
.am-dish-desc { grid-column: 1 / -1; margin-top: 6px; font-size: 14px; line-height: 1.5; color: var(--am-muted); }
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
.am-pick .am-x { right: auto; left: 50%; top: 14px; width: 28px; height: 28px; margin-left: -14px; background: var(--am-accent); color: var(--am-on); box-shadow: 0 2px 5px rgba(0,0,0,.2); }
/* Easier to hit than it looks. */
.am-pick .am-x::after { content: ''; position: absolute; inset: -9px; }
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
.am-opt { display: flex; align-items: center; gap: 11px; width: 100%; min-height: 44px; padding: 7px 13.5px; font-size: 14px; font-weight: 700; line-height: 1.25; -webkit-text-stroke: .15px; }
.am-opt + .am-opt { margin-top: 7.2px; }
.am-opt-t { flex: 1; min-width: 0; }
.am-opt b { flex: none; font-size: 13.5px; font-weight: 700; letter-spacing: -.01em; -webkit-text-stroke: .3px; }
.am-opt:active { background: var(--am-tile); }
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
.am-step-big { height: 50px; min-width: 116px; border-radius: 14px; background: var(--am-tile); color: var(--am-ink); box-shadow: none; animation: none; }
.am-step-big button { width: 40px; }
.am-step-big button:disabled { opacity: .3; cursor: default; }
.am-step-big b { font-size: 17px; }

/* Search, over the whole screen. */
.am-search-top { padding: calc(12px + env(safe-area-inset-top)) 62px 10px 16px; }
.am-search-live { background: var(--am-tile); box-shadow: none; color: var(--am-ink); }
.am-search-live:focus-within { box-shadow: 0 0 0 1.5px var(--am-accent); }
.am-search-live input { flex: 1; min-width: 0; height: 100%; border: 0; outline: 0; background: transparent; font: inherit; font-size: 16px; font-weight: 500; color: var(--am-ink); }
.am-search-live input::placeholder { color: #6B6A66; font-weight: 400; }
.am-search-h { margin: 18px 0 10px; font-size: 15px; font-weight: 700; letter-spacing: -.005em; color: var(--am-ink); }
.am-chips { display: flex; flex-wrap: wrap; gap: 8px; }
.am-chip { display: inline-flex; align-items: center; gap: 6px; height: 36px; padding: 0 14px; border-radius: 99px; background: var(--am-tile); font-size: 14px; font-weight: 500; transition: transform .15s var(--am-spring); animation: am-pop-in .35s var(--am-spring) backwards; }
.am-chip:active { transform: scale(.94); }
.am-chip-ph { padding-left: 4px; }
.am-chip-img { flex: none; width: 28px; height: 28px; border-radius: 50%; }

@media (prefers-reduced-motion: reduce) {
  .am-root *, .am-root *::before, .am-root *::after {
    animation-duration: .001ms !important; animation-delay: 0s !important; animation-iteration-count: 1 !important;
    transition-duration: .001ms !important; scroll-behavior: auto !important;
  }
  .am-root .am-toast { animation: none !important; }
  .am-reveal .am-tile { opacity: 1; transform: none; }
}
`;
