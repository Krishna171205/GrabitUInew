/**
 * The menu as an app (AppMenu), after the ordering app of a coffee chain the user sent (2026-12-31), in the cafe's
 * own colours: its accent where that app has lime, its near-black where it has bottle green, a white page and
 * light grey tiles. Satoshi for the words, Anton for the lit-up name and the round stories' art, Caveat for the
 * stories that are a word in script.
 *
 * It is soft, as that app is (the user's ask, 2026-12-31: "remove extra brutalism"): no black outlines and no
 * offset shadows; a hairline in the accent round an Add, a photo that melts into the page, headings in bold
 * sentence case, names and labels in medium. Satoshi comes in 400, 500, 700 and 900 only, so a weight of 800 is
 * drawn as 900: use 700 for bold, and keep 900 out.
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
  --am-hand: var(--font-caveat), cursive;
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
  background: rgba(255,255,255,.94); -webkit-backdrop-filter: saturate(1.4) blur(10px); backdrop-filter: saturate(1.4) blur(10px);
}
.am-bar h1 { font-size: 18px; font-weight: 700; letter-spacing: -.01em; white-space: nowrap; outline: none; }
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
 * With the cafe's photo (data-cover): sharp from just under the search bar down, so the truck's own lit sign
 * sits where the drawn name would, and blurred into the dark above it, under the greeting. It drifts slowly
 * closer and back about the sign, whose light breathes. At its foot it glows in the accent and melts into the
 * white page, behind the coins, whose names sit on the white in black. The melt is measured from the bottom,
 * where the coins and their names are. The photo's top is night sky, so it fades in from the dark without a seam;
 * until it has loaded, the header is that dark, that glow and that white.
 * --ph is how tall the 4:3 photo is drawn (as wide as the header, or as tall as its place under the search bar);
 * the sign is 11% to 22% of the way down it, which is what sets the lamp, the drift's centre and the chip.
 * The header is kept short enough that Top picks shows on a phone's first screen.
 */
.am-hero[data-cover] {
  --ph: max(274px, min(100vw, 480px) * .75); padding: calc(8px + env(safe-area-inset-top)) 0 0; border-radius: 0;
  background: linear-gradient(0deg, #fff 14px, var(--am-accent) 56px, #14110D 150px);
}
.am-hero-photo { position: absolute; inset: 0; z-index: -1; pointer-events: none; opacity: 0; transition: opacity .8s ease; }
.am-hero-photo[data-ready] { opacity: 1; }
.am-hero-haze { position: absolute; inset: 0; overflow: hidden; }
.am-hero-haze img { position: absolute; left: -40px; top: -40px; width: calc(100% + 80px); height: calc(100% + 80px); object-fit: cover; object-position: 50% 28%; filter: blur(24px) saturate(1.4) brightness(.46); }
.am-hero-bg {
  position: absolute; left: 0; right: 0; top: calc(92px + env(safe-area-inset-top)); bottom: 0; overflow: hidden;
  -webkit-mask: linear-gradient(180deg, transparent, #000 28px); mask: linear-gradient(180deg, transparent, #000 28px);
}
.am-hero-bg img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 50% 0%; transform-origin: 47% calc(var(--ph) * .167); animation: am-drift 26s ease-in-out infinite alternate; }
@keyframes am-drift { from { transform: scale(1.02); } to { transform: scale(1.1) translate3d(-1%, .6%, 0); } }
.am-hero-lamp {
  position: absolute; left: 47%; top: calc(var(--ph) * .167); width: 66%; height: calc(var(--ph) * .2); transform: translate(-50%, -50%); border-radius: 50%;
  background: radial-gradient(closest-side, rgba(255,190,100,.55), transparent); mix-blend-mode: screen; animation: am-lamp 4.6s ease-in-out infinite;
}
@keyframes am-lamp { 0%, 100% { opacity: .3; } 50% { opacity: .85; } }
.am-hero-shade {
  position: absolute; inset: -1px 0;
  background: linear-gradient(0deg, #fff 15px, rgba(255,255,255,.9) 26px, rgba(255,255,255,.42) 46px, transparent 74px),
    linear-gradient(0deg, var(--am-accent) 34px, color-mix(in srgb, var(--am-accent) 72%, transparent) 66px, color-mix(in srgb, var(--am-accent) 26%, transparent) 104px, transparent 148px),
    radial-gradient(150% 60% at 50% 40%, transparent 62%, rgba(14,13,11,.4));
}
.am-hero[data-cover] .am-hello-back { background: rgba(255,255,255,.1); -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); }

/* Under the photo's sign: whether the cafe is open, as a frosted chip with a live dot. */
.am-stage { display: flex; justify-content: center; align-items: flex-start; height: 138px; height: clamp(90px, 100svh - 576px, 138px); padding-top: calc(var(--ph) * .222 - 14px); }
.am-live {
  display: inline-flex; align-items: center; gap: 8px; height: 28px; padding: 0 13px 0 11px; border-radius: 99px;
  background: rgba(14,13,11,.5); -webkit-backdrop-filter: blur(10px) saturate(1.5); backdrop-filter: blur(10px) saturate(1.5);
  box-shadow: inset 0 0 0 1px rgba(255,255,255,.14);
  color: #fff; font-size: 12.5px; font-weight: 500; white-space: nowrap;
  animation: am-rise .6s var(--am-ease) .35s backwards;
}
.am-live i { position: relative; flex: none; width: 8px; height: 8px; border-radius: 50%; background: #3DDC84; }
.am-live[data-open="no"] i { background: #FF6B5E; }
.am-live[data-open="yes"] i::after { content: ''; position: absolute; inset: -4px; border-radius: 50%; border: 2px solid #3DDC84; animation: am-ping 2s ease-out infinite; }
@keyframes am-ping { from { opacity: .85; transform: scale(.5); } to { opacity: 0; transform: scale(1.7); } }

.am-hello { display: flex; align-items: center; gap: 8px; padding: 0 16px 0 6px; animation: am-fade .5s ease backwards; }
.am-hello-back { flex: none; width: 40px; height: 40px; display: grid; place-items: center; border-radius: 50%; color: #fff; transition: background-color .15s; }
.am-hello-back:active { background: rgba(255,255,255,.12); }
.am-avatar {
  --s: 48px; position: relative; flex: none; display: block; width: var(--s); height: var(--s); border-radius: 50%; overflow: hidden;
  background: radial-gradient(circle at 50% 30%, #fff 55%, #EDEBE6); box-shadow: 0 0 0 1.5px var(--am-accent);
  transition: transform .2s var(--am-spring);
}
.am-avatar:active { transform: scale(.9); }
/* The 3D bunny in the circle (--s across): its 240 by 260 frame placed so its head, ears and all, fills it. */
.am-bun { position: absolute; left: calc(var(--s) * -.14); top: calc(var(--s) * -.19); width: calc(var(--s) * 1.32); height: calc(var(--s) * 1.43); pointer-events: none; }
.am-bun .rm-m3 { pointer-events: none; }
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
/* Order again: a white card with a takeaway cup standing in it, its lid over the card's edge, a wisp off it. */
.am-again-btn { position: relative; flex: none; display: inline-flex; align-items: center; height: 46px; padding: 0 46px 0 14px; border-radius: 14px; background: #fff; color: var(--am-ink); font-size: 14px; font-weight: 500; transition: transform .2s var(--am-spring); }
.am-again-btn:active { transform: scale(.96); }
.am-cup { position: absolute; right: 9px; bottom: 5px; width: 31px; height: 47px; overflow: visible; transform-origin: 50% 100%; animation: am-cup-in .7s var(--am-spring) .35s backwards; }
@keyframes am-cup-in { from { opacity: 0; transform: translateY(12px) rotate(-14deg) scale(.7); } }
.am-cup-steam { fill: none; stroke: rgba(255,255,255,.8); stroke-width: 1.7; stroke-linecap: round; opacity: 0; animation: am-steam 3.4s ease-in-out infinite; }
.am-cup-steam + .am-cup-steam { animation-delay: 1.1s; }
@keyframes am-steam { 0% { opacity: 0; transform: translateY(4px); } 40% { opacity: .85; } 100% { opacity: 0; transform: translateY(-7px); } }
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
 * Round stories as coins: gold (the cafe's accent, struck) for an offer, silver for a section. Each has a milled
 * rim lit unevenly as metal is, a beaded ring round a domed face, its words struck into it in black, and its edge
 * showing beneath as it lies tilted towards you. They flip in one after another, and a gleam crosses each now
 * and then; a press pushes the coin down onto its edge.
 */
.am-circles { list-style: none; margin: 8px 0 0; padding: 4px 16px 4px; display: flex; gap: 12px; overflow-x: auto; scrollbar-width: none; scroll-snap-type: x proximity; scroll-padding-inline: 16px; overscroll-behavior-x: contain; }
.am-circles::-webkit-scrollbar { display: none; }
.am-circles li { flex: none; scroll-snap-align: start; animation: am-coin-in .75s var(--am-spring) backwards; animation-delay: calc(.3s + var(--i) * 70ms); }
@keyframes am-coin-in { from { opacity: 0; transform: perspective(500px) translateY(18px) rotateY(-100deg) scale(.7); } }
.am-circle { display: flex; flex-direction: column; align-items: center; gap: 9px; width: 72px; }
.am-circle[data-metal="gold"] {
  --c-hi: color-mix(in srgb, var(--am-accent) 32%, #FFF6DC); --c-mid: var(--am-accent);
  --c-lo: color-mix(in srgb, var(--am-accent) 62%, #6A3500); --c-deep: color-mix(in srgb, var(--am-accent) 38%, #2E1600);
}
.am-circle[data-metal="silver"] { --c-hi: #FFFFFF; --c-mid: #D5D8DD; --c-lo: #979CA5; --c-deep: #555A63; }
.am-coin { position: relative; display: block; width: 64px; height: 64px; border-radius: 50%; transition: transform .2s var(--am-spring); }
.am-coin::before {
  content: ''; position: absolute; inset: 0; border-radius: 50%; transform: translateY(4px); transition: transform .2s var(--am-spring);
  background: repeating-linear-gradient(90deg, var(--c-deep) 0 1.5px, var(--c-lo) 1.5px 3px);
  box-shadow: 0 9px 13px -6px rgba(0,0,0,.6);
}
.am-circle-ring {
  position: relative; display: grid; width: 100%; height: 100%; padding: 5px; border-radius: 50%; overflow: hidden;
  background: repeating-conic-gradient(rgba(0,0,0,.17) 0 2deg, rgba(255,255,255,.13) 2deg 4deg),
    conic-gradient(from 210deg, var(--c-lo), var(--c-hi) 12%, var(--c-mid) 26%, var(--c-lo) 40%, var(--c-hi) 58%, var(--c-mid) 72%, var(--c-lo) 88%);
  box-shadow: inset 0 0 0 1px rgba(0,0,0,.28), inset 0 1.5px 0 rgba(255,255,255,.6);
}
.am-circle-ring::after {
  content: ''; position: absolute; inset: 0; border-radius: 50%; pointer-events: none;
  background: linear-gradient(115deg, transparent 36%, rgba(255,255,255,.7) 47%, rgba(255,255,255,.12) 55%, transparent 63%) 130% 0 / 300% 100% no-repeat;
  animation: am-gleam 6s ease-in-out infinite; animation-delay: calc(1.6s + var(--i) * .4s);
}
@keyframes am-gleam { 0% { background-position: 130% 0; } 28%, 100% { background-position: -30% 0; } }
.am-circle-face {
  position: relative; display: flex; flex-direction: column; align-items: center; justify-content: center; border-radius: 50%;
  background: radial-gradient(circle at 34% 28%, var(--c-hi) 0%, var(--c-mid) 48%, var(--c-lo) 100%);
  box-shadow: inset 0 2px 3px rgba(0,0,0,.38), inset 0 -1.5px 2px rgba(255,255,255,.5), 0 0 0 1px rgba(0,0,0,.24);
  color: var(--am-ink); font-family: var(--am-art); font-size: 11px; line-height: 1.05; letter-spacing: .02em; text-align: center;
  text-shadow: 0 1px 0 rgba(255,255,255,.55);
}
.am-circle-face::before { content: ''; position: absolute; inset: 3px; border-radius: 50%; border: 1.6px dotted rgba(0,0,0,.36); pointer-events: none; }
.am-circle-face[data-type="script"] { font-family: var(--am-hand); font-size: 17px; font-weight: 700; letter-spacing: 0; line-height: 1; }
.am-circle:active .am-coin { transform: translateY(3px) scale(.95); }
.am-circle:active .am-coin::before { transform: translateY(1px); }
@media (hover: hover) { .am-circle:hover .am-coin { transform: translateY(-2px) rotate(-7deg); } }
.am-circle-label { max-width: 86px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 11.5px; font-weight: 500; line-height: 1.2; color: #fff; }
.am-hero[data-cover] .am-circle-label { color: var(--am-ink); }

/* ---------- Home: below the header ---------- */
.am-banners { margin-top: 18px; animation: am-rise .55s var(--am-ease) .2s backwards; }
.am-banner-track { display: flex; overflow-x: auto; scroll-snap-type: x mandatory; scrollbar-width: none; overscroll-behavior-x: contain; }
.am-banner-track::-webkit-scrollbar { display: none; }
.am-banner { flex: 0 0 100%; scroll-snap-align: center; padding: 0 16px; }
.am-banner img { display: block; width: 100%; aspect-ratio: 2 / 1; object-fit: cover; border-radius: 20px; background: var(--am-tile); transition: transform .5s var(--am-ease); user-select: none; }
.am-banner:not([data-on]) img { transform: scale(.93); }
.am-banner:active img { transform: scale(.97); }
.am-dots { display: flex; justify-content: center; gap: 6px; margin-top: 10px; }
.am-dot { position: relative; width: 6px; height: 6px; border-radius: 99px; background: #D6D4CE; transition: width .35s var(--am-ease), background-color .35s; }
.am-dot::before { content: ''; position: absolute; inset: -10px -4px; }
.am-dot[data-on] { width: 18px; background: var(--am-ink); }

.am-sec { padding-top: 26px; }
.am-sec-head { padding: 0 16px; margin-bottom: 12px; }
.am-sec-head h2 { font-size: 22px; font-weight: 700; line-height: 1.15; letter-spacing: -.015em; }
.am-sec-head p { margin-top: 3px; font-size: 14.5px; font-weight: 400; line-height: 1.3; color: #45433F; }

/* Top picks: a row of big tiles. */
.am-picks { display: grid; grid-auto-flow: column; grid-auto-columns: 156px; gap: 12px; padding: 4px 16px 6px; overflow-x: auto; scroll-snap-type: x proximity; scroll-padding: 0 16px; scrollbar-width: none; overscroll-behavior-x: contain; }
.am-picks::-webkit-scrollbar { display: none; }
.am-sec-picks { padding-top: 16px; }
.am-sec-picks .am-sec-head { margin-bottom: 8px; }
.am-sec-picks .am-picks { grid-auto-columns: 156px; grid-auto-columns: clamp(128px, 100svh - 566px, 162px); }
.am-picks .am-tile { scroll-snap-align: start; }

/* A dish as a tile: photo, Add in its corner, name, price. */
.am-tile { position: relative; min-width: 0; }
.am-tile-ph { position: relative; aspect-ratio: 1; margin-bottom: 9px; border-radius: 20px; background: var(--am-tile); }
.am-tile-open { display: block; width: 100%; height: 100%; border-radius: inherit; overflow: hidden; }
.am-tile-open .rm-ph { width: 100%; height: 100%; border-radius: inherit; background: var(--am-tile); }
/* Drawn a touch larger than its frame: some of the menu's photos carry a hairline border of their own. */
.am-tile-open .rm-ph > img { transform: scale(1.03); transition: opacity 420ms ease, transform .5s var(--am-ease); }
.am-tile-open:active .rm-ph > img { transform: scale(1.08); }
.am-tile-mark { position: absolute; left: 8px; top: 8px; z-index: 1; }
.am-tile .am-add, .am-tile .am-step { position: absolute; right: 6px; bottom: 6px; z-index: 2; }
.am-tile-name { padding: 0 2px; font-size: 14.5px; font-weight: 500; line-height: 1.28; letter-spacing: -.005em; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.am-tile-price { margin-top: 4px; padding: 0 2px; font-size: 14.5px; font-weight: 700; }

/* A dish with no photo: the cafe's logo (it's on white, which multiplying takes out) on the plain tile. */
.am-root .am-ph-logo { display: block; background: radial-gradient(circle at 50% 40%, #fff, var(--am-tile) 78%); }
.am-ph-logo::after { content: ''; position: absolute; inset: 0; background: var(--logo) center / 62% auto no-repeat; mix-blend-mode: multiply; }

/* Add, white with a hairline in the accent, and the stepper it widens into. */
.am-add {
  display: inline-flex; align-items: center; justify-content: center; gap: 1px; height: 32px; min-width: 70px; padding: 0 14px; border-radius: 12px;
  background: #fff; color: var(--am-ink); border: 1.5px solid var(--am-accent); font-size: 14.5px; font-weight: 500;
  transition: transform .18s var(--am-spring), background-color .15s;
}
.am-add:active { transform: scale(.9); background: var(--am-accent); color: var(--am-on); }
.am-add-plus { font-style: normal; font-size: 12px; font-weight: 700; line-height: 1; align-self: flex-start; margin-top: 5px; }
.am-step {
  display: inline-flex; align-items: center; justify-content: space-between; height: 32px; min-width: 88px; border-radius: 12px; overflow: hidden;
  background: var(--am-accent); color: var(--am-on);
  animation: am-morph .34s var(--am-spring) backwards;
}
.am-step button { display: grid; place-items: center; width: 30px; height: 100%; transition: background-color .12s; }
.am-step button:active { background: rgba(0,0,0,.1); }
.am-step b { min-width: 20px; text-align: center; font-size: 14.5px; font-weight: 700; font-variant-numeric: tabular-nums; animation: am-tick .28s var(--am-ease) backwards; }
@keyframes am-morph { from { clip-path: inset(0 24% round 12px); opacity: .5; } to { clip-path: inset(0 0 round 12px); opacity: 1; } }
@keyframes am-tick { from { opacity: 0; transform: translateY(70%); } }

/* Veg, non-veg, egg. */
.am-mark { display: inline-grid; place-items: center; flex: none; width: 14px; height: 14px; border: 1.5px solid #1F8A3B; border-radius: 3px; background: #fff; }
.am-mark::after { content: ''; width: 6px; height: 6px; border-radius: 50%; background: #1F8A3B; }
.am-mark[data-kind="non"] { border-color: #B3261E; }
.am-mark[data-kind="non"]::after { width: 0; height: 0; border-radius: 0; background: none; border-left: 4px solid transparent; border-right: 4px solid transparent; border-bottom: 7px solid #B3261E; }
.am-mark[data-kind="egg"] { border-color: #C77C02; }
.am-mark[data-kind="egg"]::after { background: #C77C02; }

/*
 * One section's banner: its cover photo up top melting into the cafe's accent, which is lit from its middle as a
 * studio backdrop is; how many dishes it has and from what price, its name with the way into the whole section
 * beside it, then each of its photographed dishes on a plain white card to add from. The photo settles in from a
 * little closer as it comes into view, and the cards rise one after another.
 */
.am-feature {
  position: relative; isolation: isolate; overflow: hidden; margin: 28px 16px 0; padding-bottom: 8px; border-radius: 26px; color: var(--am-on);
  background: radial-gradient(78% 42% at 50% 70%, color-mix(in srgb, var(--am-accent) 62%, #fff), transparent), var(--am-accent);
}
.am-feature-art { position: relative; display: block; height: 190px; overflow: hidden; background: var(--am-accent); }
.am-feature-art .am-feature-bg { position: absolute; inset: 0; background: var(--am-accent); }
.am-feature-bg > img { transform: scale(1.12); transition: opacity 420ms ease, transform 1.8s var(--am-ease); }
.am-feature[data-in] .am-feature-bg > img { transform: scale(1.02); }
.am-feature-art::after {
  content: ''; position: absolute; inset: 0 0 -1px; pointer-events: none;
  background: linear-gradient(0deg, var(--am-accent) 4%, color-mix(in srgb, var(--am-accent) 86%, transparent) 18%, color-mix(in srgb, var(--am-accent) 46%, transparent) 36%, color-mix(in srgb, var(--am-accent) 14%, transparent) 52%, transparent 66%);
}
.am-feature-chip {
  position: absolute; left: 14px; top: 14px; z-index: 1; display: inline-flex; align-items: center; height: 28px; padding: 0 12px; border-radius: 99px;
  background: rgba(255,255,255,.9); -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); color: var(--am-ink); font-size: 12.5px; font-weight: 500;
}
.am-feature-head { position: relative; display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: center; column-gap: 12px; margin-top: -26px; padding: 0 16px; }
.am-feature-head h2 { font-size: 25px; font-size: clamp(21px, 6.5vw, 26px); font-weight: 700; line-height: 1.12; letter-spacing: -.02em; }
.am-feature-head p { grid-column: 1 / -1; grid-row: 2; margin-top: 3px; font-size: 14.5px; font-weight: 500; line-height: 1.3; }
.am-feature-all { grid-column: 2; grid-row: 1; display: inline-flex; align-items: center; gap: 3px; height: 34px; padding: 0 9px 0 14px; border-radius: 99px; background: #fff; color: var(--am-ink); font-size: 13.5px; font-weight: 700; white-space: nowrap; transition: transform .2s var(--am-spring); }
.am-feature-all svg { transition: transform .25s var(--am-ease); }
.am-feature-all:active { transform: scale(.95); }
@media (hover: hover) { .am-feature-all:hover svg { transform: translateX(2px); } }
.am-feature-row { display: grid; grid-auto-flow: column; grid-auto-columns: 148px; gap: 10px; margin-top: 12px; padding: 2px 16px 10px; overflow-x: auto; scroll-snap-type: x proximity; scroll-padding: 0 16px; scrollbar-width: none; overscroll-behavior-x: contain; }
.am-feature-row::-webkit-scrollbar { display: none; }
.am-tile.am-fcard { display: flex; flex-direction: column; scroll-snap-align: start; padding: 6px 6px 11px; border-radius: 20px; background: #fff; color: var(--am-ink); }
.am-fcard .am-tile-ph { border-radius: 15px; }
.am-fcard .am-add, .am-fcard .am-step { right: 5px; bottom: 5px; border-radius: 11px; }
.am-fcard .am-tile-name, .am-fcard .am-tile-sub, .am-fcard .am-tile-price { padding-left: 5px; padding-right: 5px; }
.am-fcard .am-tile-name { font-size: 14px; }
.am-fcard .am-tile-price { margin-top: auto; padding-top: 6px; }
.am-tile-sub { margin-top: 2px; font-size: 12.5px; font-weight: 400; line-height: 1.3; color: var(--am-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.am-feature .am-tile-open:focus-visible, .am-feature-all:focus-visible { outline-color: var(--am-ink); }
.am-feature.am-reveal { opacity: 0; transform: translateY(22px) scale(.98); transition: opacity .6s ease, transform .7s var(--am-ease); }
.am-feature.am-reveal[data-in] { opacity: 1; transform: none; }
.am-feature.am-reveal[data-in] .am-tile { animation-delay: calc(.2s + var(--i, 0) * 70ms); }

/* A grid of dishes, three across. */
.am-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 16px 10px; padding: 4px 16px 0; }
.am-grid .am-tile-ph { border-radius: 18px; }
.am-grid .am-add, .am-grid .am-step { right: 5px; bottom: 5px; }
.am-grid .am-add { height: 29px; min-width: 60px; padding: 0 10px; font-size: 13.5px; }
.am-grid .am-step { height: 29px; min-width: 78px; }
.am-grid .am-step button { width: 25px; }
.am-grid .am-tile-name, .am-grid .am-tile-price { font-size: 13.5px; }

/* Tiles rise in once their row comes into view. */
.am-reveal .am-tile { opacity: 0; transform: translateY(16px); }
.am-reveal[data-in] .am-tile { opacity: 1; transform: none; animation: am-rise .5s var(--am-ease) backwards; animation-delay: calc(var(--i, 0) * 55ms); }

.am-foot { padding: 30px 16px 8px; text-align: center; }
.am-foot button { font-size: 12.5px; font-weight: 500; color: var(--am-muted); text-decoration: underline; text-underline-offset: 3px; }

/* ---------- Category ---------- */
.am-cats { list-style: none; margin: 0; padding: 8px 16px 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 18px 10px; }
.am-cats li { animation: am-rise .45s var(--am-ease) backwards; animation-delay: calc(var(--i) * 35ms); }
.am-cat { display: flex; flex-direction: column; align-items: flex-start; gap: 8px; width: 100%; text-align: left; transition: transform .2s var(--am-spring); }
.am-cat:active { transform: scale(.94); }
.am-cat-ph { width: 100%; aspect-ratio: 1; border-radius: 20px; background: var(--am-tile); }
.am-cat-name { padding: 0 4px; font-size: 14px; font-weight: 500; line-height: 1.25; }

/* ---------- a section, in the sidebar ---------- */
.am-browse { display: grid; grid-template-columns: 88px minmax(0, 1fr); align-items: start; }
.am-side {
  position: sticky; top: calc(58px + env(safe-area-inset-top)); isolation: isolate; list-style: none; margin: 0; padding: 6px 0 120px;
  max-height: calc(100dvh - 58px - env(safe-area-inset-top)); overflow-y: auto; scrollbar-width: none; overscroll-behavior: contain;
  background: var(--am-tile); border-radius: 0 20px 0 0;
}
.am-side::-webkit-scrollbar { display: none; }
.am-side-mark { position: absolute; z-index: -1; left: 0; right: 0; top: 0; border-radius: 0 16px 16px 0; background: var(--am-accent); transition: transform .42s var(--am-ease), height .42s var(--am-ease); }
.am-side-btn { display: flex; flex-direction: column; align-items: center; gap: 6px; width: 100%; padding: 11px 6px; text-align: center; font-size: 11.5px; font-weight: 500; line-height: 1.2; }
.am-side-btn[aria-current] { font-weight: 700; }
.am-side-ph { width: 56px; height: 56px; border-radius: 16px; background: #fff; transition: transform .35s var(--am-spring); }
.am-side-btn[aria-current] .am-side-ph { transform: scale(1.06); }
.am-list-col { min-width: 0; padding: 0 14px 0 12px; }
.am-group-bar {
  position: sticky; top: calc(58px + env(safe-area-inset-top)); z-index: 5; margin-bottom: 2px; padding: 11px 14px; border-radius: 12px;
  background: var(--am-accent); color: var(--am-on); font-size: 15.5px; font-weight: 500; letter-spacing: -.005em; text-align: center;
  animation: am-bar-in .4s var(--am-ease) backwards;
}
@keyframes am-bar-in { from { opacity: 0; transform: translateY(-8px); } }

/* A dish as a row: photo, name, price, ADD. */
.am-rows { display: flex; flex-direction: column; }
.am-row { display: flex; gap: 12px; padding: 11px 0; animation: am-rise .4s var(--am-ease) backwards; animation-delay: calc(var(--i, 0) * 40ms); }
.am-row-open { flex: none; width: 90px; height: 90px; border-radius: 16px; overflow: hidden; background: var(--am-tile); }
.am-row-ph { width: 100%; height: 100%; }
.am-row-body { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.am-row-name { display: flex; align-items: flex-start; gap: 6px; font-size: 15px; font-weight: 500; line-height: 1.3; }
.am-row-name .am-mark { margin-top: 2px; }
.am-row-desc { margin-top: 3px; font-size: 12.5px; line-height: 1.4; color: var(--am-muted); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.am-row-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: auto; padding-top: 8px; }
.am-row-foot b { font-size: 14.5px; font-weight: 700; }
.am-add-row { min-width: 76px; font-size: 13px; font-weight: 700; letter-spacing: .02em; }
.am-step-row { min-width: 88px; }

/* ---------- Offers ---------- */
.am-h2 { margin: 8px 0 12px; font-size: 18px; font-weight: 700; letter-spacing: -.01em; }
.am-offer-sec { margin-bottom: 24px; }
.am-offer-card { display: block; width: 100%; margin-bottom: 14px; overflow: hidden; border-radius: 20px; background: #fff; text-align: left; box-shadow: 0 0 0 1px var(--am-line); animation: am-rise .5s var(--am-ease) backwards; animation-delay: calc(var(--i, 0) * 80ms); transition: transform .2s var(--am-spring); }
.am-offer-card:active { transform: scale(.98); }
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
  background: radial-gradient(120% 90% at 100% 0%, #3B3934 0%, #1B1A18 55%, #0D0C0B 100%);
}
.am-rcard[data-tone="1"] { background: radial-gradient(120% 90% at 0% 0%, #3B3934 0%, #1B1A18 55%, #0D0C0B 100%); }
.am-rcard[data-tone="2"] { background: radial-gradient(120% 100% at 50% 110%, #3B3934 0%, #1B1A18 55%, #0D0C0B 100%); }
.am-rcard[data-tone="coin"] { background: var(--am-accent); color: var(--am-on); }
.am-rcard::after {
  content: ''; position: absolute; inset: 0; z-index: 1; pointer-events: none;
  background: linear-gradient(115deg, transparent 35%, rgba(255,255,255,.16) 47%, transparent 59%) 0 0 / 260% 100% no-repeat;
  animation: am-shine 5.5s ease-in-out infinite; animation-delay: calc(1s + var(--i, 0) * .4s);
}
.am-rcard-kicker { font-size: 10.5px; font-weight: 700; letter-spacing: .14em; opacity: .75; }
.am-rcard-title { margin-top: 6px; font-size: 20px; font-weight: 500; line-height: 1.12; letter-spacing: -.015em; }
.am-rcard-big { display: flex; align-items: baseline; gap: 5px; margin-top: auto; padding-top: 10px; font-size: 48px; font-weight: 500; letter-spacing: -.045em; line-height: 1; color: var(--am-accent); }
.am-rcard-big small { font-size: 13.5px; font-weight: 500; letter-spacing: 0; color: #fff; }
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
.am-skel::after { content: none; }
@keyframes am-skel { to { background-position: -200% 0; } }
.am-active { display: flex; flex-direction: column; gap: 14px; }
.am-acard { padding: 16px; border-radius: 20px; background: var(--am-night); color: #fff; animation: am-rise .5s var(--am-ease) backwards; }
.am-acard-h { display: flex; align-items: baseline; justify-content: space-between; font-size: 15px; font-weight: 500; }
.am-acard-h b { font-size: 28px; font-weight: 500; letter-spacing: -.03em; color: var(--am-accent); }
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
  background: rgba(255,255,255,.97); -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px);
  border-top: 1px solid var(--am-line);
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
  background: radial-gradient(circle at 50% 34%, color-mix(in srgb, var(--am-accent) 72%, #fff), var(--am-accent) 72%); color: var(--am-on); line-height: 1; transition: background-color .25s, color .25s; animation: am-bob 2.6s ease-in-out infinite;
}
.am-offer-face small { font-size: 8.5px; font-weight: 700; letter-spacing: .07em; }
.am-offer-face b { margin-top: 2px; font-family: var(--am-art); font-size: 15px; font-weight: 400; letter-spacing: .03em; }
.am-tab-offer[aria-current] .am-offer-face { background: radial-gradient(circle at 50% 34%, #3A3732, var(--am-night) 72%); color: var(--am-accent); }
.am-tab-offer:active .am-offer-ring { transform: scale(.92); }
@keyframes am-bob { 50% { transform: scale(1.05); } }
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
.am-scrim { position: fixed; inset: 0; z-index: 60; background: rgba(20,19,17,.55); animation: am-fade .25s ease backwards; }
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
.am-sheet-title { margin: 22px 50px 12px 0; font-size: 20px; font-weight: 700; letter-spacing: -.01em; }
.am-empty { display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 32px 12px; text-align: center; font-size: 14.5px; line-height: 1.5; color: var(--am-muted); }
.am-empty p { max-width: 300px; }
.am-empty-card { gap: 10px; padding: 28px 18px; border-radius: 20px; background: var(--am-tile); color: var(--am-ink); }
.am-empty-bun { display: block; width: 104px; height: 113px; margin: -6px 0 2px; }
.am-cta { flex: 1; height: 50px; border-radius: 14px; background: var(--am-accent); color: var(--am-on); font-size: 16px; font-weight: 700; letter-spacing: -.005em; transition: transform .18s var(--am-spring); }
.am-cta:active { transform: scale(.97); }
.am-cta-inline { flex: none; margin-top: 14px; padding: 0 28px; }

/* The dish's sheet. */
.am-dish .am-sheet-scroll { padding: 0 0 16px; }
.am-dish-ph { width: 100%; aspect-ratio: 4 / 3; max-height: 46dvh; background: var(--am-tile); }
.am-dish-ph .rm-ph { width: 100%; height: 100%; }
.am-dish-body { padding: 16px 16px 8px; animation: am-rise .45s var(--am-ease) .08s backwards; }
.am-dish-name { display: flex; align-items: flex-start; gap: 8px; font-size: 21px; font-weight: 700; line-height: 1.2; letter-spacing: -.015em; }
.am-dish-name .am-mark { margin-top: 5px; }
.am-dish-desc { margin-top: 6px; font-size: 14px; line-height: 1.5; color: var(--am-muted); }
.am-dish-price { margin-top: 10px; font-size: 18px; font-weight: 700; }
.am-grp { margin-top: 18px; padding: 14px; border-radius: 16px; background: var(--am-tile); transition: box-shadow .3s; }
.am-grp[data-want] { box-shadow: 0 0 0 1.5px var(--am-accent); animation: am-nudge .4s; }
@keyframes am-nudge { 0%, 100% { transform: none; } 30% { transform: translateX(-5px); } 60% { transform: translateX(5px); } }
.am-grp-h { display: flex; flex-direction: column; margin-bottom: 6px; font-size: 15px; font-weight: 700; }
.am-grp-h small { margin-top: 1px; font-size: 12.5px; font-weight: 500; color: var(--am-muted); }
.am-grp[data-want] .am-grp-h small { color: #B3261E; }
.am-opt { display: flex; align-items: center; gap: 10px; width: 100%; min-height: 46px; padding: 6px 0; border-top: 1px solid rgba(0,0,0,.06); text-align: left; font-size: 14.5px; font-weight: 500; }
.am-grp-h + .am-opt { border-top: 0; }
.am-opt > span:first-child { flex: 1; min-width: 0; }
.am-opt em { font-style: normal; font-size: 13.5px; font-weight: 500; color: var(--am-muted); }
.am-box { flex: none; display: grid; place-items: center; width: 22px; height: 22px; border-radius: 7px; border: 1.5px solid #BDBAB2; background: #fff; transition: background-color .2s, border-color .2s; }
.am-box[data-round] { border-radius: 50%; }
.am-opt[aria-checked="true"] .am-box { border-color: var(--am-accent); background: var(--am-accent); color: var(--am-on); }
.am-box i { width: 8px; height: 8px; border-radius: 50%; background: var(--am-ink); animation: am-pop-in .25s var(--am-spring) backwards; }
.am-box svg { animation: am-pop-in .25s var(--am-spring) backwards; }
.am-dish-foot { display: flex; align-items: center; gap: 10px; padding: 12px 16px calc(12px + env(safe-area-inset-bottom)); border-top: 1px solid var(--am-line); background: #fff; }
.am-step-big { height: 50px; min-width: 116px; border-radius: 14px; background: var(--am-tile); color: var(--am-ink); box-shadow: none; animation: none; }
.am-step-big button { width: 40px; }
.am-step-big button:disabled { opacity: .3; cursor: default; }
.am-step-big b { font-size: 17px; }

/* Search, over the whole screen. */
.am-search-top { padding: calc(12px + env(safe-area-inset-top)) 62px 10px 16px; }
.am-search-live { background: var(--am-tile); box-shadow: none; color: var(--am-ink); }
.am-search-live:focus-within { box-shadow: 0 0 0 1.5px color-mix(in srgb, var(--am-ink) 50%, transparent); }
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
  .am-reveal .am-tile, .am-feature.am-reveal { opacity: 1; transform: none; }
}
`;
