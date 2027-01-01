/**
 * Styles for the Ramyun House page (RamyunExperience and its views), rendered once in a <style> tag.
 *
 * Type and colour are Grabbit's throughout: Satoshi (--rm-text) for the text, Figtree (--rm-display) for the
 * menu's headings, a pale slate page with white cards, and Grabbit blue for accents.
 * Motion: entrances play once, on the first load; steps between views are view transitions, keyed on
 * html[data-rm-vt] (see runTransition in ramyunKit). Reduced motion turns all of it off.
 */
export const RAMYUN_CSS = `
.rm-root {
  /* Grabbit's palette (globals.css --gb-*). Red is kept for the heat alone. */
  --rm-ink: #0F172A;
  --rm-body: #1E293B;
  --rm-muted: #64748B;
  --rm-faint: #94A3B8;
  --rm-surface: #F8FAFC;
  --rm-card: #FFFFFF;
  --rm-chip: #F1F5F9;
  --rm-line: #E2E8F0;
  --rm-line-2: #CBD5E1;
  --rm-blue: #0055D4;
  --rm-blue-pale: #E6F0FF;
  --rm-veg: #2E7D32;
  --rm-chili: #E0452B;
  --rm-shadow: 0 6px 16px -12px rgba(15,23,42,.35);
  --rm-display: var(--font-display, sans-serif), var(--font-ui, sans-serif), system-ui, sans-serif;
  --rm-text: var(--font-ui, sans-serif), var(--font-deva, sans-serif), system-ui, -apple-system, 'Segoe UI', sans-serif;
  --rm-ease: cubic-bezier(.22, 1, .36, 1);
  --rm-drawer: cubic-bezier(.32, .72, 0, 1);
  font-family: var(--rm-text);
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}
:where(.rm-root) :where(button, input) { font: inherit; color: inherit; }
:where(.rm-root) :where(button, a) { -webkit-tap-highlight-color: transparent; }
.rm-root :is(button, a):focus-visible { outline: 2.5px solid var(--rm-blue); outline-offset: 2px; }
.rm-root :is(h1, h2[tabindex="-1"]):focus { outline: none; }

/* Photo frame, tinted by the photo's own colour until the photo fades in. First, so each use below can place it. */
.rm-ph { position: relative; display: block; overflow: hidden; background-color: #EEF2F6; background-color: color-mix(in srgb, var(--tone, #EEF2F6) 22%, #EEF2F6); isolation: isolate; }
.rm-ph > img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0; transition: opacity 420ms ease, transform 600ms var(--rm-ease); }
.rm-ph > img[data-ready] { opacity: 1; }
.rm-ph-art { position: absolute; inset: 0; display: grid; place-items: center; }

/* ── Landing: the Grabbit bunny ──────────────────────────── */
/* Grabbit's own type (Satoshi) and a quiet palette, not the menu's crimson and cream: white cards on a
   pale mist, the only colour the bunnies' matte blue and the small blue icons. A place's page (.rm-p,
   white) shares it. */
:is(.rm-c, .rm-p) {
  --c-ink: #0F172A;
  --c-text: #1E293B;
  --c-muted: #64748B;
  --c-faint: #94A3B8;
  --c-blue: #0055D4;
  --c-line: #E6EAF0;
  --c-chip: #F2F5F9;
  --c-mist: #F4F6FA;
  --c-spring: cubic-bezier(.34, 1.56, .64, 1);
  --c-glide: cubic-bezier(.3, 1.18, .5, 1);
  --c-exit: cubic-bezier(.4, 0, 1, 1);
  --c-shadow: 0 0 0 1px rgba(15,23,42,.045), 0 1px 2px rgba(15,23,42,.04), 0 14px 28px -22px rgba(15,23,42,.34);
  font-family: var(--font-ui, system-ui), var(--font-deva, sans-serif), system-ui, -apple-system, 'Segoe UI', sans-serif;
  color: var(--c-text);
}
:is(.rm-c, .rm-p) :is(button, a):focus-visible { outline-color: var(--c-blue-ink, var(--c-blue)); }
.rm-c {
  position: relative; isolation: isolate;
  min-height: 100dvh; display: flex; flex-direction: column;
  padding: calc(10px + env(safe-area-inset-top)) 16px 0;
  overflow-x: clip;
  /* The cover's band: from the top of the screen, --cover-top (the page's padding over its content) and
     then half as tall as the screen is wide (at most 260px), or less on a shorter screen, so the cards
     still fit under it: the rest of the page takes some 650px. Never under 100px. */
  --cover-top: calc(10px + env(safe-area-inset-top));
  --cover-h: min(50vw, 260px, max(100px, 100vh - 650px));
}
/* The screen as the page opens, with the browser's bars showing. */
@supports (height: 100svh) {
  .rm-c { --cover-h: min(50vw, 260px, max(100px, 100svh - 650px)); }
}
.rm-vt-logo { display: inline-flex; border-radius: 50%; }

/* Fixed, so it fills the whole window even where the page itself is a centred column. */
.rm-c-bg { position: fixed; inset: 0; z-index: -1; pointer-events: none; background: radial-gradient(90% 55% at 50% 32%, #fff, rgba(255,255,255,0) 72%), var(--c-mist); }
/* The cafe's cover as it is, in full colour, the width of the screen, from its top edge: nothing sits over
   it there (no header), so the cafe's sign these photos tend to have at the top shows. It fades into the
   mist at its foot, where the host peeks over the Menu card. */
.rm-c-cover { position: absolute; top: 0; left: 0; z-index: -1; width: 100%; height: calc(var(--cover-top) + var(--cover-h)); object-fit: cover; object-position: 50% 10%; pointer-events: none; -webkit-mask-image: linear-gradient(180deg, #000 70%, transparent); mask-image: linear-gradient(180deg, #000 70%, transparent); }

/* ── The welcome (first visit) ── */
/* The 3D bunny alone in the middle of the screen, nothing else (not even the cover): as soon as three.js is
   in it pops up out of the floor and jumps for joy, turning right round in the air (all drawn in 3D: joy() in
   mascot3d), and the bento opens out from it (RamyunHome). Its canvas shows at once: the bunny isn't on it
   till it pops up. */
.rm-g { flex: 1; display: grid; place-items: center; padding-bottom: calc(8vh + env(safe-area-inset-bottom)); }
.rm-c[data-phase="greet"] .rm-c-cover { visibility: hidden; }
.rm-c-mascot { --g-h: clamp(190px, 36vh, 330px); position: relative; width: calc(var(--g-h) * 240 / 260); height: var(--g-h); -webkit-user-select: none; user-select: none; }
.rm-c-mascot .rm-m3-gl { transition: none; }
/* Till the 3D bunny is ready, its shadow waits on the floor breathing; the 3D one's own takes over as it pops up. */
.rm-c-mascot::after { content: ''; position: absolute; left: 16%; right: 16%; top: 92%; height: 7%; border-radius: 50%; background: radial-gradient(closest-side, rgba(15,42,102,.2), rgba(15,42,102,0)); animation: rm-g-wait 1.6s ease-in-out infinite alternate; transition: opacity 240ms ease; pointer-events: none; }
.rm-c-mascot:has(.rm-m3[data-live])::after { opacity: 0; animation: none; }
@keyframes rm-g-wait { from { transform: scale(.82); opacity: .55; } to { transform: scale(1); opacity: 1; } }

/* The bunny's speech bubble, over its head (a place's page). */
.rm-c-bubble { position: relative; margin: 0; max-width: min(300px, calc(100vw - 40px)); min-height: 46px; display: grid; place-items: center; padding: 11px 18px; border-radius: 18px; background: #fff; color: var(--c-ink); font-size: 15px; font-weight: 700; line-height: 1.35; letter-spacing: -.005em; text-align: center; box-shadow: 0 0 0 1px var(--c-line), 0 14px 28px -16px rgba(15,23,42,.32); }
.rm-c-bubble::after { content: ''; position: absolute; left: 50%; bottom: -6px; width: 15px; height: 15px; background: #fff; border-right: 1px solid var(--c-line); border-bottom: 1px solid var(--c-line); border-radius: 0 0 4px 0; transform: translateX(-50%) rotate(45deg); }
/* A line is typed out letter by letter (Said); a word never breaks across lines. */
.rm-c-word { display: inline-block; white-space: nowrap; }
.rm-c-ch { display: inline-block; animation: rm-c-ch 320ms var(--c-spring) both; animation-delay: calc(120ms + var(--c) * 26ms); }

/* Swap (ramyunTalk): the old content and the new share one grid cell while one plays out and the other
   in, so nothing around them moves. --d is the way it goes: 1 forward, -1 back. */
.rm-swap { display: grid; }
.rm-swap > * { grid-area: 1 / 1; min-width: 0; }
.rm-swap-out { pointer-events: none; }
.rm-swap-out * { animation: none !important; }
.rm-swap-slide > .rm-swap-in { animation: rm-swap-slide-in 560ms var(--c-glide) both; }
.rm-swap-slide > .rm-swap-in p { animation: rm-swap-lag 600ms var(--c-glide) 60ms both; }
.rm-swap-slide > .rm-swap-out { animation: rm-swap-slide-out 220ms var(--c-exit) both; }
.rm-swap-pop > * { transform-origin: 50% 100%; }
.rm-swap-pop > .rm-swap-in { animation: rm-swap-pop-in 540ms var(--c-spring) 90ms both; }
.rm-swap-pop > .rm-swap-out { animation: rm-swap-pop-out 180ms var(--c-exit) both; }
.rm-swap-up { justify-items: center; }
.rm-swap-up > .rm-swap-in { animation: rm-swap-up-in 480ms var(--c-glide) 60ms both; }
.rm-swap-up > .rm-swap-out { animation: rm-swap-up-out 200ms var(--c-exit) both; }

/* ── The bento ── */
/* Each card is its name and what there is to do there, in the order guests come for it: the Menu card first
   and biggest (a photo into each section, and the one filled button), then the rest two by two, each with a
   quieter button (Feedback, its stars). The cards place themselves: one left alone on the last row takes
   the whole row ([data-wide]). The one bunny is the host, over the Menu card. */
.rm-b { --hw: 84px; flex: 1; display: flex; flex-direction: column; padding: 12px 0 calc(14px + env(safe-area-inset-bottom)); }

/* The host peeks over the Menu card: its box crops it at the chest, the box's foot on the card's top edge.
   Like a place's page bunny (.rm-place-bunny) the box keeps room over its ears, the same share of its width,
   so the bunny can jump and the card's transition flies one straight into the other. */
/* Centred in the room the screen has to spare, between the top and the wordmark (whose auto margins share it). */
.rm-hs { position: relative; flex: none; height: calc(var(--hw) * 222 / 240); margin-top: auto; }
/* Under a cover, where that ends: the host's head over the photo's foot, the Menu card just below it. */
.rm-c[data-cover] .rm-hs { margin-top: max(0px, calc(var(--cover-h) - 4px - var(--hw) * 222 / 240)); }
.rm-hs-host { position: absolute; left: 16px; bottom: 0; width: var(--hw); aspect-ratio: 240 / 222; padding: 0; border: 0; background: none; cursor: pointer; overflow: hidden; -webkit-user-select: none; user-select: none; }
.rm-hs-host:focus-visible { outline-offset: 2px; }
:is(.rm-hs-host, .rm-place-bunny) { display: flow-root; }
:is(.rm-hs-host, .rm-place-bunny) > .rm-m3 { height: auto; aspect-ratio: 240 / 260; margin-top: 10%; }
/* What it says, beside it: a question once it has landed, now and then something else for a moment. */
.rm-hs-say { position: absolute; left: calc(16px + var(--hw) + 4px); right: 0; bottom: 12px; display: flex; pointer-events: none; }
/* The width there is to the screen's edge, so a longer line wraps rather than running off it. */
.rm-hs-say > .rm-swap { flex: 1; min-width: 0; align-items: end; justify-items: start; }
.rm-hs-say .rm-swap-pop > * { transform-origin: 0 80%; }
.rm-hs-bubble { position: relative; margin: 0; width: fit-content; max-width: 100%; padding: 8px 13px 9px; border-radius: 16px; background: #fff; color: var(--c-ink); font-size: 14.5px; font-weight: 700; line-height: 1.3; letter-spacing: -.005em; text-wrap: pretty; box-shadow: 0 0 0 1px var(--c-line), 0 12px 24px -16px rgba(15,23,42,.3); }
.rm-hs-bubble::before { content: ''; position: absolute; left: -5px; bottom: 12px; width: 10px; height: 10px; background: #fff; border-left: 1px solid var(--c-line); border-bottom: 1px solid var(--c-line); border-radius: 0 0 0 3px; transform: rotate(45deg); }
.rm-hs-hi { display: block; margin-bottom: 2px; font-size: 11.5px; font-weight: 700; letter-spacing: .01em; color: var(--c-blue-ink, var(--c-blue)); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rm-hs-when { color: var(--c-muted); font-weight: 600; letter-spacing: 0; animation: rm-fade 500ms ease both; }
.rm-hs-when::before { content: '·'; margin: 0 5px; color: var(--c-faint); }

.rm-b-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
/* A card opens its page wherever it is tapped: its main button (.rm-b-open) stretches over the whole card,
   and what else it holds (the section photos, Copy, the stars) sits above that. */
.rm-b-card { position: relative; isolation: isolate; display: flex; flex-direction: column; align-items: flex-start; gap: 8px; min-width: 0; padding: 12px 12px 13px; border-radius: 20px; background: #fff; box-shadow: var(--c-shadow); -webkit-user-select: none; user-select: none; transition: transform 220ms var(--rm-ease), box-shadow 220ms ease; }
.rm-b-card[data-hint] { transform: translateY(-3px); box-shadow: 0 0 0 1.5px rgba(0,85,212,.22), 0 2px 4px rgba(15,23,42,.04), 0 24px 36px -24px rgba(15,23,42,.4); transition: transform 520ms var(--c-spring), box-shadow 300ms ease; }
.rm-b-card:has(.rm-b-open:active) { transform: scale(.98); transition-duration: 120ms; }
.rm-b-head { align-self: stretch; display: flex; align-items: center; gap: 9px; min-width: 0; }
.rm-b-chip { position: relative; flex: none; width: 30px; height: 30px; border-radius: 10px; display: grid; place-items: center; background: var(--c-chip); color: var(--c-blue-ink, var(--c-blue)); transition: background-color 240ms ease, color 240ms ease, transform 480ms var(--c-spring); }
/* A brand's mark stands on its own, in its own colours, in place of the chip: Instagram's is a tile already. */
.rm-b-chip[data-brand] { background: none; }
.rm-b-chip > svg { width: 100%; height: 100%; }
.rm-b-card-google .rm-b-chip > svg { width: 80%; height: 80%; }
.rm-b-card[data-hint] .rm-b-chip { transform: rotate(-6deg) scale(1.06); }
.rm-b-card[data-hint] .rm-b-chip:not([data-brand]) { background: var(--c-blue); color: var(--c-on-blue, #fff); }
.rm-b-label { margin: 0; min-width: 0; font-size: 15.5px; font-weight: 700; line-height: 1.2; letter-spacing: -.015em; color: var(--c-ink); }
.rm-b-open { padding: 0; border: 0; background: none; font: inherit; color: inherit; letter-spacing: inherit; text-align: left; text-decoration: none; cursor: pointer; }
.rm-b-open::after { content: ''; position: absolute; inset: 0; z-index: 1; }
/* Keyboard focus on a card's name rings the whole card, which is what it opens. */
@supports selector(:has(*)) {
  .rm-b-card:not(.rm-b-card-menu):has(.rm-b-open:focus-visible) { outline: 2.5px solid var(--c-blue-ink, var(--c-blue)); outline-offset: 3px; }
  .rm-b-card:not(.rm-b-card-menu) .rm-b-open:focus-visible { outline: none; }
}

/* Menu: across the top, a photo into each section and the button to the whole menu. */
.rm-b-card-menu { grid-column: 1 / -1; gap: 12px; padding: 14px; border-radius: 24px; }
.rm-b-card-menu .rm-b-label { font-size: 18px; }
.rm-b-meta { margin-left: auto; font-size: 12.5px; font-weight: 600; color: var(--c-muted); white-space: nowrap; }
.rm-b-tiles { align-self: stretch; list-style: none; margin: 0; padding: 0; display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 8px; }
.rm-b-tiles > li { display: grid; min-width: 0; }
.rm-b-tile { position: relative; z-index: 2; display: grid; align-content: start; gap: 6px; min-width: 0; padding: 0; border: 0; background: none; color: inherit; text-align: center; cursor: pointer; }
.rm-b-tile-ph { aspect-ratio: 1; border-radius: 14px; transition: transform 200ms var(--rm-ease); }
.rm-b-tile:active .rm-b-tile-ph { transform: scale(.94); }
/* The ring goes round the photo, not the photo and its name. */
.rm-b-tiles .rm-b-tile:focus-visible { outline: none; }
.rm-b-tile:focus-visible .rm-b-tile-ph { outline: 2.5px solid var(--c-blue-ink, var(--c-blue)); outline-offset: 2px; }
.rm-b-tile-label { font-size: 12.5px; font-weight: 700; line-height: 1.2; color: var(--c-ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rm-b-cta { align-self: stretch; margin-top: auto; display: flex; align-items: center; justify-content: center; gap: 8px; height: 46px; padding: 0 18px; border-radius: 14px; background: var(--c-blue); color: var(--c-on-blue, #fff); font-size: 15px; font-weight: 700; letter-spacing: -.005em; text-align: center; box-shadow: 0 10px 18px -12px rgba(0,85,212,.75); transition: background-color 200ms ease, box-shadow 200ms ease; }
.rm-b-cta:active { background: #0047B3; }
.rm-b-card-menu[data-hint] .rm-b-cta { animation: rm-b-nudge 1.2s ease-out 2; }

/* The other cards: a quieter button. Only Wi-Fi's (copy the password) is one; elsewhere it's the look of
   one (.rm-b-go), the card's name being the button. */
.rm-b-act { align-self: stretch; margin-top: auto; display: flex; align-items: center; justify-content: center; gap: 6px; height: 36px; padding: 0 8px; border: 0; border-radius: 11px; background: var(--c-chip); color: var(--c-blue-ink, var(--c-blue)); font-size: 13px; font-weight: 700; white-space: nowrap; transition: background-color 200ms ease, color 200ms ease, transform 160ms var(--rm-ease); }
.rm-b-copy { position: relative; z-index: 2; cursor: pointer; }
.rm-b-copy:active { transform: scale(.96); }
.rm-b-copy[data-done] { background: var(--c-blue); color: var(--c-on-blue, #fff); }
.rm-b-copy[data-done] .rm-ic { animation: rm-p-tick 420ms var(--c-spring); }
.rm-b-card[data-hint] .rm-b-act { background: var(--c-blue); color: var(--c-on-blue, #fff); }
:is(.rm-b-cta, .rm-b-go) .rm-ic { transition: transform 220ms var(--rm-ease); }
.rm-b-card[data-hint] :is(.rm-b-cta, .rm-b-go) .rm-ic { animation: rm-b-nudge-ic 1.2s var(--rm-ease) 2; }

/* Feedback: the stars (a tap opens the form with them picked). */
.rm-b-stars { position: relative; z-index: 2; align-self: stretch; max-width: 180px; margin: auto 0 0 -4px; display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); }
.rm-b-star { height: 34px; display: grid; place-items: center; padding: 0; border: 0; border-radius: 10px; background: none; color: #CBD5E1; cursor: pointer; transition: color 160ms ease, transform 160ms var(--rm-ease); }
.rm-b-star[data-on] { color: var(--c-blue); }
.rm-b-star[data-on] .rm-ic { animation: rm-p-star 460ms var(--c-spring) backwards; animation-delay: calc(var(--n) * 40ms); }
.rm-b-star:active { transform: scale(.88); }
/* A card alone on the last row takes the whole row: its name on the left, its action on the right. */
.rm-b-card[data-wide] { grid-column: span 2; flex-direction: row; align-items: center; gap: 12px; }
.rm-b-card[data-wide] .rm-b-head { flex: 1; align-self: center; }
.rm-b-card[data-wide] .rm-b-act { flex: none; align-self: center; margin: 0; padding: 0 16px; }
.rm-b-card[data-wide] .rm-b-stars { flex: none; width: 180px; margin: 0 -4px 0 0; }

/* At the foot of the screen, however tall it is (its auto margin takes the room left over), with Grabbit's
   own blue wordmark. */
.rm-c-powered { display: flex; align-items: center; justify-content: center; gap: 6px; margin: auto 0 0; padding-top: 12px; font-size: 11.5px; font-weight: 500; color: var(--c-faint); }
.rm-c-powered img { display: block; flex: none; height: 18px; width: auto; }

/* The round buttons under the cards, the cafe's ways to be reached: each a white circle with its icon (a
   brand's own mark in its colours), its name under it. The map's and the booking's circles grow into their
   pages, like a card. */
.rm-x { display: flex; justify-content: center; gap: 2px; margin: 16px 0 0; padding: 0; list-style: none; }
.rm-x > li { flex: 0 1 74px; min-width: 0; display: flex; }
.rm-x-btn { flex: 1; min-width: 0; display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 2px 0 4px; border: 0; border-radius: 16px; background: none; color: var(--c-ink); font: inherit; text-decoration: none; cursor: pointer; -webkit-tap-highlight-color: transparent; -webkit-user-select: none; user-select: none; }
.rm-x-ic { flex: none; width: 50px; height: 50px; border-radius: 50%; display: grid; place-items: center; background: #fff; color: var(--c-blue-ink, var(--c-blue)); box-shadow: var(--c-shadow); transition: transform 220ms var(--rm-ease), background-color 200ms ease, color 200ms ease; }
.rm-x-btn[data-brand] .rm-x-ic > svg { width: 24px; height: 24px; }
.rm-x-label { max-width: 100%; font-size: 12px; font-weight: 600; line-height: 1.2; color: var(--c-muted); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rm-x-btn:active .rm-x-ic { transform: scale(.92); transition-duration: 120ms; }
.rm-x-btn:focus-visible { outline: none; }
.rm-x-btn:focus-visible .rm-x-ic { outline: 2.5px solid var(--c-blue-ink, var(--c-blue)); outline-offset: 3px; }

@media (max-width: 859px) {
  /* Four sections fit across a phone: the fifth is a scroll away, in the menu. */
  .rm-b-tiles > li:nth-child(n+5) { display: none; }
}
/* Short phones: tighter, so the whole bento still fits on one screen. */
@media (max-width: 859px) and (max-height: 700px) {
  .rm-c { --cover-h: min(40vw, 200px, max(88px, 100vh - 580px)); }
  .rm-b { --hw: 66px; padding-top: 6px; }
  .rm-hs-say { bottom: 8px; }
  .rm-hs-bubble { padding: 7px 11px 8px; font-size: 13.5px; }
  .rm-hs-hi { font-size: 11px; }
  .rm-b-grid { gap: 8px; }
  .rm-b-card { gap: 6px; padding: 10px 10px 11px; border-radius: 18px; }
  .rm-b-card-menu { gap: 10px; padding: 12px; border-radius: 22px; }
  .rm-b-chip { width: 28px; height: 28px; border-radius: 9px; }
  .rm-b-tile-ph { border-radius: 12px; }
  .rm-b-cta { height: 42px; border-radius: 13px; }
  .rm-b-act { height: 32px; border-radius: 10px; }
  .rm-b-star { height: 30px; }
  .rm-c-powered { padding-top: 10px; }
  .rm-x { margin-top: 10px; }
  .rm-x-btn { gap: 4px; }
  .rm-x-ic { width: 44px; height: 44px; }
  .rm-x-label { font-size: 11.5px; }
}
/* Tall phones: a bigger host, and more room around the cards. Not under a cover, whose photo takes that room. */
@media (max-width: 859px) and (min-height: 820px) {
  .rm-c:not([data-cover]) .rm-b { --hw: 94px; }
  .rm-c:not([data-cover]) .rm-hs-say { bottom: 16px; }
  .rm-c:not([data-cover]) .rm-hs-bubble { font-size: 15.5px; padding: 9px 15px 10px; }
  .rm-c:not([data-cover]) .rm-hs-hi { font-size: 12px; }
  .rm-c:not([data-cover]) .rm-b-grid { gap: 12px; }
  .rm-c:not([data-cover]) .rm-b-card { gap: 10px; padding: 14px 14px 15px; }
  .rm-c:not([data-cover]) .rm-b-card-menu { gap: 14px; padding: 16px; }
  .rm-c:not([data-cover]) .rm-b-cta { height: 50px; }
  .rm-c:not([data-cover]) .rm-b-act { height: 38px; }
}
@media (max-width: 374px) {
  .rm-b-act { font-size: 12.5px; gap: 5px; }
  .rm-b-meta { font-size: 12px; }
}

/* ── A place's page (RamyunPlace) ── */
.rm-p { position: relative; min-height: 100dvh; background: #fff; padding-bottom: calc(36px + env(safe-area-inset-bottom)); }
.rm-p-bar { position: sticky; top: 0; z-index: 5; display: flex; align-items: center; gap: 10px; height: calc(58px + env(safe-area-inset-top)); padding: env(safe-area-inset-top) 12px 0; background: rgba(255,255,255,.88); -webkit-backdrop-filter: saturate(1.4) blur(16px); backdrop-filter: saturate(1.4) blur(16px); }
.rm-p-back { flex: none; width: 42px; height: 42px; border: 0; border-radius: 50%; display: grid; place-items: center; background: var(--c-chip); color: var(--c-ink); cursor: pointer; transition: transform 160ms var(--rm-ease), background-color 160ms ease; }
.rm-p-back:active { transform: scale(.92); }
.rm-p-crumb { min-width: 0; font-size: 15px; font-weight: 700; letter-spacing: -.01em; color: var(--c-ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rm-p-hero { display: flex; flex-direction: column; align-items: center; padding: 0 16px; }
/* Room for a two-line bubble, so a longer line doesn't push the bunny down. */
.rm-p-say { position: relative; z-index: 2; height: 76px; display: flex; align-items: flex-end; justify-content: center; }
.rm-p-say > .rm-swap { align-items: end; justify-items: center; }
.rm-p-stage { --w: 150px; position: relative; width: var(--w); margin-top: 6px; }
.rm-p-mascot { width: 100%; aspect-ratio: 240 / 284; padding: 0; border: 0; border-radius: 42%; background: none; cursor: pointer; -webkit-user-select: none; user-select: none; }
.rm-p-mascot:focus-visible { outline-offset: -6px; }
.rm-p-route { position: absolute; right: 74%; bottom: 3%; width: 132px; height: auto; aspect-ratio: 200 / 60; pointer-events: none; }
.rm-p-main { padding: 14px 20px 0; }
.rm-p-title { margin: 0; font-size: 28px; font-weight: 700; line-height: 1.1; letter-spacing: -.03em; color: var(--c-ink); text-align: center; text-wrap: balance; }
.rm-p-lead { margin: 8px auto 0; max-width: 34ch; font-size: 15px; font-weight: 500; line-height: 1.5; color: var(--c-muted); text-align: center; text-wrap: pretty; }
.rm-ic { display: inline-grid; place-items: center; flex: none; }
.rm-p-card { margin-top: 20px; border-radius: 22px; background: #fff; box-shadow: var(--c-shadow); }

/* Wi-Fi: a ticket with a tap to copy on each line, and the three steps to join. */
.rm-p-row { display: flex; align-items: center; gap: 12px; padding: 16px 14px 16px 18px; }
.rm-p-row + .rm-p-row { border-top: 1.5px dashed var(--c-line); }
.rm-p-row-text { flex: 1; min-width: 0; display: grid; gap: 3px; }
.rm-p-row-text small { font-size: 11px; font-weight: 700; letter-spacing: .09em; text-transform: uppercase; color: var(--c-faint); }
.rm-p-row-text b { font-size: 17px; font-weight: 700; line-height: 1.3; color: var(--c-ink); overflow-wrap: anywhere; }
.rm-p-row-text .rm-p-mono { font-family: ui-monospace, 'SF Mono', Menlo, Consolas, monospace; font-size: 16px; letter-spacing: .02em; }
.rm-p-copy { flex: none; display: inline-flex; align-items: center; gap: 6px; height: 38px; padding: 0 14px 0 11px; border: 0; border-radius: 999px; background: var(--c-chip); color: var(--c-ink); font-size: 13.5px; font-weight: 700; cursor: pointer; transition: background-color 200ms ease, color 200ms ease, transform 160ms var(--rm-ease); }
.rm-p-copy .rm-ic { color: var(--c-blue-ink, var(--c-blue)); transition: color 200ms ease; }
.rm-p-copy:active { transform: scale(.95); }
.rm-p-copy[data-done] { background: var(--c-ink); color: #fff; }
.rm-p-copy[data-done] .rm-ic { color: #fff; animation: rm-p-tick 420ms var(--c-spring); }
.rm-p-steps { list-style: none; margin: 22px 0 0; padding: 0 4px; display: grid; gap: 12px; }
.rm-p-steps li { display: flex; align-items: center; gap: 12px; font-size: 14.5px; font-weight: 500; line-height: 1.4; color: var(--c-text); }
.rm-p-steps li > span:first-child { flex: none; width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; background: var(--c-chip); color: var(--c-blue-ink, var(--c-blue)); font-size: 12.5px; font-weight: 700; }
.rm-p-steps b { font-weight: 700; color: var(--c-ink); }

/* Feedback: stars, a note, and send. */
.rm-p-form { display: grid; }
.rm-p-form .rm-p-card { padding: 16px 16px 16px; }
.rm-p-stars { display: flex; justify-content: center; gap: 2px; }
.rm-p-star { width: 52px; height: 52px; display: grid; place-items: center; padding: 0; border: 0; border-radius: 14px; background: none; color: #DFE5EE; cursor: pointer; transition: color 220ms ease, transform 160ms var(--rm-ease); }
.rm-p-star[data-on] { color: var(--c-blue); }
.rm-p-star[data-on] .rm-ic { animation: rm-p-star 460ms var(--c-spring) backwards; animation-delay: calc(var(--n) * 40ms); }
.rm-p-star:active { transform: scale(.9); }
.rm-p-note { display: block; width: 100%; min-height: 104px; margin-top: 12px; padding: 12px 14px; border: 1px solid var(--c-line); border-radius: 16px; background: #fff; color: var(--c-ink); font-size: 16px; line-height: 1.45; resize: vertical; outline: none; transition: border-color 160ms ease, box-shadow 160ms ease; }
.rm-p-note::placeholder { color: var(--c-faint); }
.rm-p-note:focus { border-color: rgba(0,85,212,.5); box-shadow: 0 0 0 3px rgba(0,85,212,.12); }
.rm-p-btn { display: inline-flex; align-items: center; justify-content: center; gap: 8px; width: 100%; height: 52px; margin-top: 16px; padding: 0 20px; border: 0; border-radius: 16px; background: var(--c-ink); color: #fff; font-size: 15.5px; font-weight: 700; text-decoration: none; cursor: pointer; transition: transform 160ms var(--rm-ease), opacity 200ms ease, background-color 200ms ease; }
.rm-p-btn:active { transform: scale(.98); }
.rm-p-btn:disabled { opacity: .32; cursor: default; transform: none; }
.rm-p-btn-quiet { background: #fff; color: var(--c-ink); box-shadow: inset 0 0 0 1px var(--c-line); }
.rm-p-actions { display: grid; gap: 10px; margin-top: 16px; }
.rm-p-actions .rm-p-btn { margin-top: 0; }
.rm-p-error { margin: 10px 0 0; font-size: 13.5px; font-weight: 600; color: #B42318; text-align: center; }
.rm-p-fine { margin: 10px 0 0; font-size: 12.5px; font-weight: 500; color: var(--c-faint); text-align: center; }
.rm-p-thanks .rm-p-actions { margin-top: 22px; }

/* Directions: the address, the hours, and the way there. */
.rm-p-address { color: var(--c-ink); font-size: 16px; font-weight: 600; }
.rm-p-hours { display: flex; align-items: center; justify-content: center; gap: 7px; margin: 10px 0 0; font-size: 14px; font-weight: 500; color: var(--c-muted); }
.rm-p-hours .rm-ic { color: var(--c-blue-ink, var(--c-blue)); }
.rm-p-main > .rm-p-actions { margin-top: 22px; }

/* Games: the games themselves, under the bunny. */
.rm-p-games { margin-top: 20px; }
.rm-p-loading { height: 360px; border-radius: 22px; background: linear-gradient(100deg, var(--c-mist) 30%, #FBFCFE 50%, var(--c-mist) 70%) 0 0 / 300% 100%; animation: rm-p-shimmer 1.4s linear infinite; }

/* A heading inside a place's page, for its second part. */
.rm-p-sub { margin: 0; font-size: 20px; font-weight: 700; line-height: 1.2; letter-spacing: -.02em; color: var(--c-ink); text-align: center; }

/* Rewards: how coins are earned, and the stamp card, where the card has no milestones on it (below). */
.rm-p-facts { display: grid; gap: 9px; margin: 16px 0 0; padding: 14px 0 0; border-top: 1.5px dashed var(--c-line); list-style: none; text-align: left; }
.rm-p-facts li { display: flex; align-items: center; gap: 10px; font-size: 14px; font-weight: 500; line-height: 1.4; color: var(--c-text); }
.rm-p-facts .rm-ic { flex: none; color: var(--c-blue-ink, var(--c-blue)); }
.rm-p-stamps { margin-top: 16px; border-radius: 20px; box-shadow: var(--c-shadow); }
.rm-p-skel { height: 172px; box-shadow: none; background: linear-gradient(100deg, var(--c-mist) 30%, #FBFCFE 50%, var(--c-mist) 70%) 0 0 / 300% 100%; animation: rm-p-shimmer 1.4s linear infinite; }

/* Rewards as milestones: the guest's coins over a track of the card's milestones, "You are here" on the
   last one reached; then each milestone in a column, what it gives and how to reach it. */
.rm-ms-card { padding: 0; overflow: hidden; }
.rm-ms-coins { display: flex; align-items: center; justify-content: space-between; gap: 10px; padding: 14px 14px 13px 16px; }
.rm-ms-coins + .rm-ms-trackwrap { border-top: 1.5px dashed var(--c-line); }
.rm-ms-coins-n { margin: 0; display: flex; align-items: baseline; gap: 7px; font-size: 11px; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: var(--c-ink); }
.rm-ms-coins-n b { font-size: 30px; font-weight: 800; line-height: 1; letter-spacing: -.03em; text-transform: none; font-variant-numeric: tabular-nums; }
.rm-ms-coins-rate { margin: 3px 0 0; font-size: 12px; font-weight: 500; color: var(--c-muted); }
.rm-ms-guest-t { margin: 0; font-size: 15.5px; font-weight: 800; line-height: 1.25; letter-spacing: -.01em; color: var(--c-ink); }
.rm-ms-coins-rate:empty { display: none; }
.rm-ms-history { flex: none; display: inline-flex; align-items: center; gap: 1px; height: 34px; padding: 0 6px 0 12px; border-radius: 11px; box-shadow: inset 0 0 0 1.5px var(--c-blue-ink, var(--c-blue)); color: var(--c-blue-ink, var(--c-blue)); font-size: 12.5px; font-weight: 700; text-decoration: none; white-space: nowrap; transition: background-color 200ms ease, transform 160ms var(--rm-ease); }
.rm-ms-history:active { transform: scale(.97); }
@media (hover: hover) { .rm-ms-history:hover { background: color-mix(in srgb, var(--c-blue) 8%, #fff); } }
.rm-ms-go { gap: 5px; padding: 0 13px 0 10px; background: var(--c-blue); color: var(--c-on-blue, #fff); box-shadow: none; }
@media (hover: hover) { .rm-ms-go:hover { background: color-mix(in srgb, var(--c-blue) 86%, #000); } }
.rm-ms-facts { margin: 0; padding: 12px 16px 16px; }
.rm-ms-trackwrap { padding: 10px 0 14px; }
.rm-ms-track { display: flex; margin: 0; padding: 28px 6px 2px; list-style: none; overflow-x: auto; scrollbar-width: none; }
.rm-ms-track::-webkit-scrollbar { display: none; }
.rm-ms-stop { position: relative; flex: 1 0 70px; display: flex; flex-direction: column; align-items: center; text-align: center; }
/* The line on to the next stop, filled as far as the guest has come. */
.rm-ms-stop:not(:last-child)::before, .rm-ms-stop:not(:last-child)::after { content: ''; position: absolute; top: 17.5px; left: calc(50% + 25px); width: calc(100% - 50px); height: 5px; border-radius: 3px; background: var(--c-line); }
.rm-ms-stop:not(:last-child)::after { background: var(--c-blue); transform: scaleX(var(--ms-fill, 0)); transform-origin: left; }
.rm-ms-node { position: relative; z-index: 1; width: 40px; height: 40px; border-radius: 50%; display: grid; place-items: center; overflow: hidden; background: var(--c-chip); color: var(--c-blue-ink, var(--c-blue)); }
.rm-ms-prop { display: block; width: 82%; height: 82%; }
.rm-ms-node img, .rm-ms-badge img { width: 100%; height: 100%; object-fit: cover; }
.rm-ms-stop:not([data-reached]) .rm-ms-node { filter: grayscale(1); opacity: .5; }
.rm-ms-stop[data-here] .rm-ms-node { box-shadow: 0 0 0 2.5px #fff, 0 0 0 4.5px var(--c-blue); }
.rm-ms-pin { position: absolute; z-index: 2; top: -28px; left: 50%; transform: translateX(-50%); padding: 4px 8px; border-radius: 7px; background: var(--c-blue); color: var(--c-on-blue, #fff); font-size: 10.5px; font-weight: 700; line-height: 1.2; letter-spacing: .01em; white-space: nowrap; }
.rm-ms-pin::after { content: ''; position: absolute; left: 50%; bottom: -4px; width: 8px; height: 8px; background: inherit; border-radius: 2px; transform: translateX(-50%) rotate(45deg); z-index: -1; }
.rm-ms-name { margin-top: 7px; max-width: 80px; font-size: 12px; font-weight: 700; line-height: 1.25; color: var(--c-ink); text-wrap: balance; }
.rm-ms-stop:not([data-reached]) .rm-ms-name { color: var(--c-muted); font-weight: 600; }
.rm-ms-at { margin-top: 1px; font-size: 10.5px; font-weight: 500; color: var(--c-muted); }
.rm-ms-next { margin: 12px 16px 0; font-size: 13px; font-weight: 500; line-height: 1.45; color: var(--c-text); text-wrap: pretty; }
.rm-ms-next b { font-weight: 800; color: var(--c-ink); }
.rm-ms-h { display: flex; align-items: center; justify-content: center; gap: 12px; margin: 24px 0 0; font-family: var(--font-display), var(--font-ui), sans-serif; font-size: 14.5px; font-weight: 500; line-height: 1.15; letter-spacing: .05em; color: #212121; }
.rm-ms-h::before, .rm-ms-h::after { content: ''; flex: none; width: 24px; height: 1px; background: rgba(33,33,33,.5); }
.rm-ms-list { margin-top: 12px; padding: 16px 14px 2px 12px; list-style: none; }
.rm-ms-item { position: relative; display: grid; grid-template-columns: 44px 1fr; gap: 12px; padding-bottom: 16px; }
/* Down to the next milestone: solid once it's reached, dashed while it's still ahead. */
.rm-ms-item:not([data-last])::before { content: ''; position: absolute; left: 21px; top: 51px; bottom: 5px; width: 2px; border-radius: 2px; background: repeating-linear-gradient(to bottom, color-mix(in srgb, var(--c-blue) 55%, #fff) 0 6px, transparent 6px 11px); }
.rm-ms-item[data-state="done"]::before { background: var(--c-blue); }
.rm-ms-badge { width: 44px; height: 44px; border-radius: 50%; display: grid; place-items: center; overflow: hidden; background: var(--c-chip); color: var(--c-blue-ink, var(--c-blue)); }
.rm-ms-item[data-state="ahead"] .rm-ms-badge { filter: saturate(.55); }
.rm-ms-body { min-width: 0; padding-top: 2px; }
.rm-ms-head { display: flex; flex-wrap: wrap; align-items: center; gap: 5px 8px; }
.rm-ms-head h3 { margin: 0; font-size: 15px; font-weight: 700; line-height: 1.25; letter-spacing: -.01em; color: var(--c-ink); }
.rm-ms-chip { display: inline-flex; align-items: center; gap: 3px; height: 21px; padding: 0 8px; border-radius: 999px; font-size: 11px; font-weight: 600; white-space: nowrap; }
.rm-ms-chip[data-kind="done"] { background: color-mix(in srgb, var(--c-blue) 14%, #fff); color: color-mix(in srgb, var(--c-blue-ink, var(--c-blue)) 72%, #0F172A); }
.rm-ms-chip[data-kind="here"] { background: var(--c-blue); color: var(--c-on-blue, #fff); }
.rm-ms-chip[data-kind="ahead"] { background: #F3EAC8; color: #5A4A12; }
.rm-ms-gives { margin: 3px 0 0; font-size: 13px; font-weight: 500; line-height: 1.4; color: var(--c-text); }
.rm-ms-rules { margin-top: 9px; border-radius: 11px; background: var(--c-mist); }
.rm-ms-rules summary { display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 9px 8px 12px; font-size: 12.5px; font-weight: 600; color: var(--c-ink); list-style: none; cursor: pointer; }
.rm-ms-rules summary::-webkit-details-marker { display: none; }
.rm-ms-rules summary .ms, .rm-ms-rules summary > span:last-child { transition: transform 200ms var(--rm-ease); }
.rm-ms-rules[open] summary > :last-child { transform: rotate(180deg); }
.rm-ms-rules ul { margin: 0; padding: 0 12px 10px 27px; list-style: disc; font-size: 12px; font-weight: 500; line-height: 1.45; color: var(--c-muted); }
.rm-ms-rules li::marker { color: var(--c-blue-ink, var(--c-blue)); }
.rm-ms-rules li + li { margin-top: 4px; }
.rm-ms-wallet:not(:empty) { margin-top: 12px; }

/* Offers & refer a friend: the live offers, then the friend's part. */
.rm-p-offers { display: grid; gap: 10px; margin: 18px 0 0; padding: 0; list-style: none; }
.rm-p-offer { margin: 0; display: flex; align-items: center; gap: 12px; padding: 14px 16px; }
.rm-p-offer-ic { flex: none; width: 40px; height: 40px; border-radius: 12px; display: grid; place-items: center; background: var(--c-chip); color: var(--c-blue-ink, var(--c-blue)); }
.rm-p-offer-text { min-width: 0; display: grid; gap: 3px; }
.rm-p-offer-text b { font-size: 16px; font-weight: 700; line-height: 1.25; color: var(--c-ink); }
.rm-p-offer-text small { font-size: 13px; font-weight: 500; line-height: 1.4; color: var(--c-muted); }
.rm-p-refer { margin-top: 28px; padding-top: 24px; border-top: 1.5px dashed var(--c-line); }

/* Book a table: ahead or on the waitlist, then who, when and how many. */
.rm-p-seg { display: flex; gap: 4px; max-width: 380px; margin: 18px auto 0; padding: 4px; border-radius: 15px; background: var(--c-chip); }
.rm-p-seg button { flex: 1; min-width: 0; display: inline-flex; align-items: center; justify-content: center; gap: 6px; height: 40px; padding: 0 10px; border: 0; border-radius: 11px; background: none; color: var(--c-muted); font-size: 13.5px; font-weight: 700; white-space: nowrap; cursor: pointer; transition: background-color 200ms ease, color 200ms ease, box-shadow 200ms ease; }
.rm-p-seg button[aria-pressed="true"] { background: #fff; color: var(--c-ink); box-shadow: 0 1px 2px rgba(15,23,42,.08), 0 6px 12px -8px rgba(15,23,42,.3); }
.rm-p-seg button[aria-pressed="true"] .rm-ic { color: var(--c-blue-ink, var(--c-blue)); }
.rm-p-book .rm-p-fields { display: grid; gap: 20px; padding: 18px 16px 20px; }
.rm-p-field { display: block; min-width: 0; margin: 0; padding: 0; border: 0; }
.rm-p-field > legend, .rm-p-field > span { display: block; margin: 0 0 9px; padding: 0; font-size: 11px; font-weight: 700; letter-spacing: .09em; text-transform: uppercase; color: var(--c-faint); }
.rm-p-chips { display: flex; gap: 8px; margin: 0 -16px; padding: 2px 16px 4px; overflow-x: auto; }
.rm-p-times { display: grid; grid-template-columns: repeat(auto-fill, minmax(86px, 1fr)); gap: 8px; }
.rm-p-chip { flex: none; height: 40px; padding: 0 14px; border: 0; border-radius: 12px; background: var(--c-chip); color: var(--c-ink); font-size: 14px; font-weight: 700; white-space: nowrap; cursor: pointer; transition: background-color 180ms ease, color 180ms ease, transform 160ms var(--rm-ease); }
.rm-p-chip[aria-pressed="true"] { background: var(--c-blue); color: var(--c-on-blue, #fff); }
.rm-p-chip:active { transform: scale(.95); }
.rm-p-stepper { display: flex; align-items: center; gap: 14px; }
.rm-p-stepper button { width: 44px; height: 44px; border: 0; border-radius: 50%; display: grid; place-items: center; background: var(--c-chip); color: var(--c-ink); cursor: pointer; transition: transform 160ms var(--rm-ease), opacity 200ms ease; }
.rm-p-stepper button:disabled { opacity: .35; cursor: default; }
.rm-p-stepper button:not(:disabled):active { transform: scale(.9); }
.rm-p-stepper output { min-width: 28px; font-size: 22px; font-weight: 800; text-align: center; color: var(--c-ink); font-variant-numeric: tabular-nums; }
.rm-p-input { display: block; width: 100%; height: 48px; padding: 0 14px; border: 1px solid var(--c-line); border-radius: 14px; background: #fff; color: var(--c-ink); font: inherit; font-size: 16px; outline: none; transition: border-color 160ms ease, box-shadow 160ms ease; }
.rm-p-input::placeholder { color: var(--c-faint); }
.rm-p-input:focus { border-color: rgba(0,85,212,.5); box-shadow: 0 0 0 3px rgba(0,85,212,.12); }
.rm-p-book .rm-p-fine { margin: 0; text-align: left; }

/* Desktop: the welcome's bunny bigger; the bento puts the menu on the left half and the other cards two by
   two on the right; a place's page puts its bunny on the left. */
@media (min-width: 860px) {
  /* A deeper cover; the bento under it takes less of the height (some 580px). */
  .rm-c { padding: 22px clamp(24px, 5vw, 64px) 0; --cover-top: 22px; --cover-h: min(260px, max(140px, 100vh - 580px)); }
  .rm-g, .rm-b { width: 100%; max-width: 1120px; margin-left: auto; margin-right: auto; }

  .rm-c-mascot { --g-h: clamp(260px, 44vh, 440px); }
  .rm-c-bubble { font-size: 16.5px; padding: 13px 22px; border-radius: 20px; }

  .rm-b { --hw: 112px; justify-content: center; padding: 12px 0 28px; }
  .rm-hs-host { left: 24px; }
  .rm-hs-say { left: calc(24px + var(--hw) + 6px); bottom: 20px; }
  .rm-hs-bubble { padding: 11px 18px 12px; border-radius: 20px; font-size: 17px; }
  .rm-hs-bubble::before { left: -6px; bottom: 15px; width: 12px; height: 12px; }
  .rm-hs-hi { margin-bottom: 3px; font-size: 13px; }
  /* The menu takes the left half, as many rows tall as the other cards take two by two on the right
     (--rows, from RamyunHome); they place themselves. The rows share one height budget, however many,
     and are all as tall as the tallest. */
  .rm-b-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); grid-auto-rows: minmax(calc(clamp(300px, 34vh, 400px) / var(--rows, 2)), 1fr); gap: 16px; }
  .rm-b-card { gap: 10px; padding: 18px; border-radius: 24px; }
  .rm-b-card-menu { grid-column: 1 / span 2; grid-row: 1 / span var(--rows, 2); gap: 16px; padding: 20px; border-radius: 28px; }
  /* Without the menu, the cards two by two, centred. */
  .rm-b-grid:not(:has(> .rm-b-card-menu)) { grid-template-columns: repeat(2, minmax(0, 1fr)); width: 100%; max-width: 640px; margin-inline: auto; }
  .rm-b-chip { width: 36px; height: 36px; border-radius: 12px; }
  .rm-b-label { font-size: 18px; }
  .rm-b-card-menu .rm-b-label { font-size: 22px; }
  .rm-b-meta { font-size: 14px; }
  /* The section photos take the height the card has: tall frames, five across. */
  .rm-b-tiles { flex: 1; gap: 12px; }
  .rm-b-tile { grid-template-rows: minmax(0, 1fr) auto; gap: 8px; }
  .rm-b-tile-ph { aspect-ratio: auto; height: 100%; min-height: 96px; border-radius: 18px; }
  .rm-b-tile-label { font-size: 14px; }
  .rm-b-cta { height: 52px; border-radius: 16px; font-size: 16px; }
  .rm-b-act { height: 40px; border-radius: 12px; font-size: 14px; }
  .rm-b-stars { max-width: 220px; }
  .rm-b-star { height: 40px; }
  .rm-c-powered { padding-top: 18px; font-size: 12.5px; }
  .rm-c-powered img { height: 21px; }
  .rm-x { gap: 10px; margin-top: 22px; }
  .rm-x > li { flex-basis: 84px; }
  .rm-x-ic { width: 56px; height: 56px; }
  .rm-x-label { font-size: 13px; }

  .rm-p { display: grid; grid-template-columns: minmax(280px, 1fr) minmax(0, 1.3fr); grid-template-rows: auto 1fr; column-gap: clamp(32px, 5vw, 88px); align-items: start; padding: 0 max(clamp(24px, 5vw, 64px), (100% - 1120px) / 2) 64px; }
  .rm-p-bar { grid-column: 1 / -1; height: 80px; padding: 0; background: none; -webkit-backdrop-filter: none; backdrop-filter: none; position: relative; }
  .rm-p-hero { position: sticky; top: 24px; padding: 12px 0 0; }
  .rm-p-stage { --w: clamp(210px, 21vw, 290px); }
  .rm-p-say .rm-c-bubble { font-size: 16.5px; }
  .rm-p-main { max-width: 560px; padding: 64px 0 0; }
  .rm-p-title, .rm-p-lead { text-align: left; }
  .rm-p-title { font-size: clamp(36px, 3.4vw, 46px); }
  .rm-p-lead { margin-left: 0; font-size: 16.5px; }
  .rm-p-hours { justify-content: flex-start; }
  .rm-p-sub { text-align: left; }
  .rm-p-seg { margin-left: 0; }
  .rm-p-steps { padding: 0; }
  .rm-p-route { width: 180px; }
}
/* Between the phone and the wide layouts the menu is only half the width: four photos, in a steadier shape. */
@media (min-width: 860px) and (max-width: 1099px) {
  .rm-b-tiles { flex: none; margin-block: auto; }
  .rm-b-tiles > li:nth-child(n+5) { display: none; }
  .rm-b-tile-ph { height: auto; aspect-ratio: 2 / 3; }
}
/* Big screens: a wider bento, and everything in it a size up. */
@media (min-width: 1600px) and (min-height: 940px) {
  .rm-g, .rm-b { max-width: 1320px; }
  .rm-b { --hw: 132px; }
  .rm-hs-bubble { font-size: 18px; }
  .rm-hs-hi { font-size: 13.5px; }
  .rm-b-card { padding: 22px; gap: 12px; border-radius: 26px; }
  .rm-b-card-menu { padding: 22px; gap: 18px; border-radius: 30px; }
  .rm-b-chip { width: 40px; height: 40px; border-radius: 13px; }
  .rm-b-label { font-size: 19px; }
  .rm-b-card-menu .rm-b-label { font-size: 24px; }
  .rm-b-meta { font-size: 14.5px; }
  .rm-b-tile-label { font-size: 15px; }
  .rm-b-cta { height: 56px; font-size: 17px; }
  .rm-b-act { height: 44px; font-size: 15px; }
  .rm-b-star { height: 44px; }
}
/* Wide enough for the menu to take more than half: it leads, and its photos keep a better shape. */
@media (min-width: 1100px) {
  .rm-b-grid { grid-template-columns: minmax(0, 2.8fr) repeat(2, minmax(0, 1fr)); }
  .rm-b-card-menu { grid-column: 1; }
}
@media (hover: hover) and (pointer: fine) {
  .rm-b-card:hover { transform: translateY(-3px); box-shadow: 0 0 0 1px rgba(15,23,42,.06), 0 2px 4px rgba(15,23,42,.04), 0 24px 36px -24px rgba(15,23,42,.4); }
  .rm-b-card:hover:has(.rm-b-open:active) { transform: translateY(-1px) scale(.98); }
  .rm-b-card:hover .rm-b-chip { transform: rotate(-6deg) scale(1.06); }
  .rm-b-card:hover .rm-b-chip:not([data-brand]) { background: var(--c-blue); color: var(--c-on-blue, #fff); }
  .rm-b-card:hover .rm-b-go { background: var(--c-blue); color: var(--c-on-blue, #fff); }
  .rm-b-card:hover .rm-b-go .rm-ic { transform: translateX(3px); }
  .rm-x-btn:hover .rm-x-ic { transform: translateY(-2px); }
  .rm-x-btn:not([data-brand]):hover .rm-x-ic { background: var(--c-blue); color: var(--c-on-blue, #fff); }
  /* Over a section photo, the photo answers, not the button to the whole menu. */
  .rm-b-card-menu:hover:not(:has(.rm-b-tile:hover)) .rm-b-cta { background: #004BC0; box-shadow: 0 14px 22px -12px rgba(0,85,212,.85); }
  .rm-b-card-menu:hover:not(:has(.rm-b-tile:hover)) .rm-b-cta .rm-ic { transform: translateX(3px); }
  .rm-b-tile:hover .rm-b-tile-ph > img[data-ready] { transform: scale(1.06); }
  .rm-b-copy:not([data-done]):hover { background: #E8EDF4; }
  .rm-b-stars:hover .rm-b-star { color: var(--c-blue); }
  .rm-b-stars .rm-b-star:hover ~ .rm-b-star { color: #CBD5E1; }
  .rm-p-back:hover, .rm-p-copy:not([data-done]):hover { background: #E8EDF4; }
  .rm-p-btn:not(.rm-p-btn-quiet):not(:disabled):hover { background: #1E293B; }
  .rm-p-btn-quiet:hover { background: #F8FAFC; }
  .rm-p-star:hover { transform: scale(1.08); }
}

/* The welcome's backdrop fades up with the page (its bunny pops up by itself, .rm-c-mascot, once it's in). */
.rm-intro .rm-c-bg { animation: rm-fade 300ms ease backwards; }
/* Into the bento without view transitions: the cards rise in one after another. */
.rm-b-enter .rm-hs { animation: rm-c-rise 320ms var(--rm-ease) backwards; }
.rm-b-enter .rm-b-card { animation: rm-b-card-in 420ms var(--c-glide) backwards; animation-delay: calc(40ms + var(--i) * 50ms); }
.rm-b-enter .rm-x { animation: rm-c-rise 380ms var(--rm-ease) 300ms backwards; }

@keyframes rm-c-rise { from { opacity: 0; transform: translateY(16px); } }
@keyframes rm-c-ch { from { opacity: 0; transform: translateY(.35em) scale(.5); } }
@keyframes rm-b-card-in { from { opacity: 0; transform: translateY(22px) scale(.95); } }
@keyframes rm-b-nudge { from { box-shadow: 0 10px 18px -12px rgba(0,85,212,.75), 0 0 0 0 rgba(0,85,212,.4); } to { box-shadow: 0 10px 18px -12px rgba(0,85,212,.75), 0 0 0 10px rgba(0,85,212,0); } }
@keyframes rm-b-nudge-ic { 0%, 100% { transform: none; } 40% { transform: translateX(4px); } }
@keyframes rm-p-tick { 0% { transform: scale(.4) rotate(-30deg); } 100% { transform: none; } }
@keyframes rm-p-star { 0% { transform: scale(.6); } 55% { transform: scale(1.22); } 100% { transform: none; } }
@keyframes rm-p-shimmer { to { background-position: -150% 0; } }
@keyframes rm-swap-slide-in { from { opacity: 0; transform: translateX(calc(var(--d, 1) * 28px)); } }
@keyframes rm-swap-lag { from { opacity: 0; transform: translateX(calc(var(--d, 1) * 14px)); } }
@keyframes rm-swap-slide-out { to { opacity: 0; transform: translateX(calc(var(--d, 1) * -22px)); } }
@keyframes rm-swap-pop-in { from { opacity: 0; transform: translateY(10px) scale(.55); } }
@keyframes rm-swap-pop-out { to { opacity: 0; transform: translateY(-6px) scale(.85); } }
@keyframes rm-swap-up-in { from { opacity: 0; transform: translateY(calc(var(--d, 1) * 70%)); } }
@keyframes rm-swap-up-out { to { opacity: 0; transform: translateY(calc(var(--d, 1) * -70%)); } }

/* Menu banner's status pill (dark glass over the photo). */
.rm-status { display: inline-flex; align-items: center; gap: 8px; padding: 7px 12px 7px 10px; border-radius: 999px; background: rgba(15,23,42,.5); border: 1px solid rgba(255,255,255,.16); -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px); color: #fff; font-size: 12.5px; font-weight: 500; animation: rm-fade 500ms ease both; }
.rm-status i { width: 7px; height: 7px; border-radius: 50%; background: #F5A524; }
.rm-status i[data-open] { background: #3DDC84; animation: rm-beacon 2.4s ease-out infinite; }

/* ── Menu ────────────────────────────────────────────────── */
/* Grabbit's own menu: a pale slate page, white cards with a hairline border, each section headed the way
   Grabbit heads one (its name, its count, a rule under), and Grabbit blue for what's picked. The only red
   is the heat. */
.rm-menu { min-height: 100dvh; background: var(--rm-surface); color: var(--rm-ink); padding-bottom: calc(28px + env(safe-area-inset-bottom)); }
.rm-banner-wrap { padding: 0; }
.rm-banner { position: relative; min-height: 176px; overflow: hidden; background: var(--rm-ink); color: #fff; display: flex; flex-direction: column; justify-content: space-between; padding: calc(14px + env(safe-area-inset-top)) 16px 18px; }
.rm-banner-img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: 42% 45%; }
.rm-banner-shade { position: absolute; inset: 0; background: linear-gradient(180deg, rgba(15,23,42,.5) 0%, rgba(15,23,42,.18) 42%, rgba(15,23,42,.82) 100%); }
.rm-banner-top { position: relative; z-index: 2; display: flex; align-items: center; justify-content: space-between; gap: 10px; }
.rm-banner-back { width: 40px; height: 40px; border: 0; border-radius: 50%; display: grid; place-items: center; background: rgba(255,255,255,.94); color: var(--rm-ink); box-shadow: 0 6px 16px -8px rgba(15,23,42,.55); cursor: pointer; transition: transform 160ms var(--rm-ease), background-color 160ms ease; }
.rm-banner-back:active { transform: scale(.94); }
.rm-banner-foot { position: relative; z-index: 2; display: flex; align-items: center; gap: 12px; margin-top: 26px; }
.rm-banner-title { margin: 0; font-family: var(--rm-display); font-weight: 700; font-size: clamp(24px, 6.6vw, 30px); line-height: 1.05; letter-spacing: -.02em; color: #fff; }
.rm-banner-sub { margin: 4px 0 0; font-size: 13px; font-weight: 500; color: rgba(255,255,255,.85); }
/* The bunny, holding a bowl, stands in the banner's corner: the landing's host, flown in (.rm-place-bunny).
   Its own box crops its feet. */
.rm-banner-bunny { position: absolute; z-index: 1; right: 14px; bottom: 0; width: 100px; aspect-ratio: 240 / 266; overflow: hidden; pointer-events: none; }
.rm-banner-foot { padding-right: 96px; }

.rm-bar { position: sticky; top: 0; z-index: 40; background: rgba(248,250,252,.9); -webkit-backdrop-filter: saturate(1.6) blur(16px); backdrop-filter: saturate(1.6) blur(16px); transition: box-shadow 220ms ease; }
.rm-bar[data-stuck] { box-shadow: 0 1px 0 var(--rm-line), 0 12px 24px -22px rgba(15,23,42,.5); }
.rm-bar-row { display: flex; align-items: center; gap: 6px; height: 56px; padding: env(safe-area-inset-top) 12px 0; }
.rm-icon-btn { flex: none; width: 42px; height: 42px; border: 0; border-radius: 50%; display: grid; place-items: center; background: transparent; color: var(--rm-ink); cursor: pointer; transition: background-color 160ms ease; }
.rm-icon-btn:active { background: rgba(15,23,42,.07); }
.rm-bar-brand { flex: 1; min-width: 0; display: flex; align-items: center; gap: 10px; padding-left: 2px; }
.rm-bar-name { font-family: var(--rm-display); font-weight: 700; font-size: 17px; letter-spacing: -.01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

/* The heat guide: a white card like the rest, the picked heat in pale blue. */
.rm-heat-wrap { padding: 14px 16px 0; }
.rm-heat-box { background: var(--rm-card); border: 1px solid var(--rm-line); border-radius: 16px; padding: 14px; display: grid; gap: 10px; box-shadow: var(--rm-shadow); }
.rm-heat-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.rm-heat-title-row { display: flex; align-items: center; gap: 8px; min-width: 0; }
.rm-heat-icon { width: 28px; height: 28px; flex: none; border-radius: 9px; display: grid; place-items: center; background: var(--rm-blue-pale); color: var(--rm-blue); }
.rm-heat-title-row h2 { margin: 0; font-family: var(--rm-display); font-weight: 700; font-size: 17px; line-height: 1.15; color: var(--rm-ink); }
.rm-heat-filter-btn { flex: none; display: inline-flex; align-items: center; gap: 5px; height: 32px; padding: 0 11px; border-radius: 999px; border: 1px solid var(--rm-line-2); background: var(--rm-card); color: var(--rm-body); font-size: 12.5px; font-weight: 700; white-space: nowrap; cursor: pointer; transition: background-color 180ms ease, color 180ms ease, border-color 180ms ease; }
.rm-heat-filter-btn[aria-pressed="true"] { background: var(--rm-blue-pale); border-color: var(--rm-blue); color: var(--rm-blue); }
.rm-heat-pills { display: flex; gap: 6px; overflow-x: auto; padding-bottom: 2px; }
.rm-heat-pill { flex: none; height: 32px; padding: 0 12px; border-radius: 999px; border: 1px solid var(--rm-line-2); background: var(--rm-card); color: var(--rm-body); font-size: 13px; font-weight: 600; white-space: nowrap; cursor: pointer; transition: background-color 180ms ease, border-color 180ms ease, color 180ms ease, transform 160ms var(--rm-ease); }
.rm-heat-pill:active { transform: scale(.96); }
.rm-heat-pill[aria-selected="true"] { background: var(--rm-blue-pale); border-color: var(--rm-blue); color: var(--rm-blue); font-weight: 700; }
.rm-heat-sub { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
.rm-heat-badge { flex: none; font-size: 11px; font-weight: 700; padding: 3px 9px; border-radius: 999px; background: var(--rm-chip); color: var(--rm-body); }
.rm-heat-vibe { margin: 0; font-size: 13px; font-weight: 500; line-height: 1.4; color: var(--rm-muted); }
.rm-heat-combo { display: grid; grid-template-columns: 1fr; gap: 8px; }
.rm-heat-card { display: flex; align-items: center; gap: 10px; width: 100%; min-width: 0; padding: 7px 10px 7px 7px; border-radius: 12px; border: 1px solid var(--rm-line); background: var(--rm-surface); text-align: left; cursor: pointer; transition: border-color 180ms ease, transform 180ms var(--rm-ease), background-color 180ms ease; }
.rm-heat-card:active { transform: scale(.985); }
.rm-heat-thumb { width: 46px; height: 46px; flex: none; border-radius: 10px; }
.rm-heat-card-body { flex: 1; min-width: 0; display: grid; gap: 2px; }
.rm-heat-role { font-size: 10px; font-weight: 700; letter-spacing: .08em; text-transform: uppercase; color: var(--rm-blue); }
.rm-heat-name { font-size: 13.5px; font-weight: 700; color: var(--rm-body); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rm-heat-meta { display: flex; align-items: center; gap: 7px; }
.rm-heat-meta .rm-price { font-size: 13.5px; }
.rm-search { flex: 1; min-width: 0; display: flex; align-items: center; gap: 7px; height: 42px; padding: 0 14px 0 12px; border-radius: 999px; background: var(--rm-card); border: 1px solid var(--rm-line-2); color: var(--rm-faint); animation: rm-grow 260ms var(--rm-ease) both; }
.rm-search:focus-within { border-color: var(--rm-blue); box-shadow: 0 0 0 3px rgba(0,85,212,.14); }
.rm-search input { flex: 1; min-width: 0; border: 0; outline: 0; background: transparent; font-size: 16px; color: var(--rm-ink); -webkit-appearance: none; appearance: none; border-radius: 0; }
.rm-search input::-webkit-search-cancel-button { display: none; }
.rm-veg { flex: none; display: inline-flex; align-items: center; gap: 7px; height: 34px; padding: 0 12px 0 6px; border-radius: 999px; border: 1px solid var(--rm-line-2); background: var(--rm-card); color: var(--rm-body); font-size: 13px; font-weight: 700; cursor: pointer; transition: background-color 200ms ease, border-color 200ms ease, color 200ms ease; }
.rm-veg-switch { position: relative; width: 26px; height: 16px; border-radius: 999px; background: var(--rm-line-2); transition: background-color 220ms ease; }
.rm-veg-switch i { position: absolute; top: 2px; left: 2px; width: 12px; height: 12px; border-radius: 50%; background: #fff; box-shadow: 0 1px 2px rgba(15,23,42,.25); transition: transform 260ms var(--rm-ease); }
.rm-veg[aria-pressed="true"] { border-color: #A7D3AF; background: #EEF7EF; color: var(--rm-veg); }
.rm-veg[aria-pressed="true"] .rm-veg-switch { background: var(--rm-veg); }
.rm-veg[aria-pressed="true"] .rm-veg-switch i { transform: translateX(10px); }

/* The section tabs: the lit one on a Grabbit-blue pill that slides along. */
.rm-tabs { padding: 2px 0 10px; }
.rm-tabs-rail { position: relative; display: flex; gap: 2px; overflow-x: auto; padding: 0 12px; }
.rm-tabs-ink { position: absolute; top: 0; left: 0; height: 36px; width: var(--w, 0px); transform: translateX(var(--x, 0px)); border-radius: 999px; background: var(--rm-blue); pointer-events: none; }
.rm-tabs-ink[data-ready] { transition: transform 420ms var(--rm-ease), width 420ms var(--rm-ease), opacity 200ms ease; }
.rm-tab { position: relative; flex: none; height: 36px; padding: 0 15px; border: 0; border-radius: 999px; background: transparent; color: var(--rm-muted); font-size: 14px; font-weight: 600; white-space: nowrap; cursor: pointer; transition: color 280ms ease; }
.rm-tab[aria-current="true"] { color: #fff; }

/* Sections, headed as Grabbit's are. */
.rm-sections { display: grid; gap: 26px; padding: 22px 16px 0; }
.rm-sec-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin: 0 0 14px; padding: 0 4px 10px; border-bottom: 1px solid var(--rm-line); }
.rm-sec-head h2 { margin: 0; font-family: var(--rm-display); font-weight: 700; font-size: 21px; line-height: 1.15; letter-spacing: -.01em; color: var(--rm-body); }
.rm-sec-head span { font-size: 12.5px; font-weight: 700; color: var(--rm-muted); }

/* A dish: Grabbit's menu card. The photo on top, then the dish's name, a line about it, and its price. */
.rm-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px; }
.rm-card { display: flex; flex-direction: column; min-width: 0; padding: 0; border: 1px solid var(--rm-line); border-radius: 16px; background: var(--rm-card); box-shadow: var(--rm-shadow); overflow: hidden; text-align: left; cursor: pointer; transition: transform 160ms var(--rm-ease), box-shadow 200ms ease; }
.rm-card:active { transform: scale(.98); }
.rm-card-ph { aspect-ratio: 4 / 3; border-radius: 15px 15px 0 0; }
.rm-card-body { flex: 1; display: flex; flex-direction: column; min-width: 0; padding: 10px 12px 14px; }
.rm-card-name { display: flex; align-items: flex-start; gap: 6px; font-size: 14px; font-weight: 700; line-height: 1.3; color: var(--rm-body); }
.rm-card-name > [role="img"] { margin-top: 2px; }
.rm-card-name > span:last-child { display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.rm-card-note { margin-top: 3px; font-size: 12px; font-weight: 500; line-height: 1.35; color: var(--rm-muted); display: -webkit-box; -webkit-line-clamp: 1; -webkit-box-orient: vertical; overflow: hidden; }
.rm-card-foot { margin-top: auto; padding-top: 8px; display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.rm-price { font-weight: 800; font-size: 15px; letter-spacing: 0; color: var(--rm-ink); font-variant-numeric: tabular-nums; white-space: nowrap; }
.rm-flames { display: inline-flex; gap: 1px; color: var(--rm-chili); }

/* Drinks and the like: Grabbit's list card, one to a row. */
.rm-list { display: grid; gap: 10px; }
.rm-row { display: flex; align-items: center; gap: 12px; width: 100%; min-width: 0; padding: 10px 14px 10px 10px; border: 1px solid var(--rm-line); border-radius: 16px; background: var(--rm-card); box-shadow: var(--rm-shadow); text-align: left; cursor: pointer; transition: transform 160ms var(--rm-ease); }
.rm-row:active { transform: scale(.985); }
.rm-row-ph { width: 64px; height: 64px; flex: none; border-radius: 12px; }
.rm-row-body { flex: 1; min-width: 0; display: grid; gap: 3px; }
.rm-row-name { display: flex; align-items: center; gap: 6px; font-size: 14px; font-weight: 700; line-height: 1.3; color: var(--rm-body); }
.rm-row-name > span:last-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rm-row-note { font-size: 12px; font-weight: 500; line-height: 1.35; color: var(--rm-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

.rm-empty { display: grid; justify-items: center; gap: 6px; padding: 56px 24px 24px; text-align: center; color: var(--rm-muted); }
.rm-empty b { margin-top: 4px; font-family: var(--rm-display); font-weight: 700; font-size: 20px; color: var(--rm-ink); }
.rm-empty p { margin: 0 0 12px; font-size: 14px; }
.rm-pill-btn { height: 44px; padding: 0 20px; border: 0; border-radius: 12px; background: var(--rm-blue); color: #fff; font-size: 14px; font-weight: 700; cursor: pointer; }
.rm-menu-foot { margin: 40px 20px 0; padding-top: 18px; border-top: 1px solid var(--rm-line); display: grid; gap: 8px; justify-items: center; text-align: center; }
.rm-menu-foot p { margin: 0; font-size: 12px; font-weight: 500; color: var(--rm-faint); }
.rm-menu-foot .rm-powered { display: flex; align-items: center; gap: 6px; }
.rm-menu-foot .rm-powered img { display: block; flex: none; height: 18px; width: auto; }

/* Cards rise into place as they scroll into view, where the browser can drive an animation by scroll. */
@supports (animation-timeline: view()) {
  @media (prefers-reduced-motion: no-preference) {
    .rm-reveal { animation: rm-rise linear both; animation-timeline: view(); animation-range: entry 0% entry 70%; }
  }
}

/* ── Dish sheet ──────────────────────────────────────────── */
.rm-layer { position: fixed; inset: 0; z-index: 95; display: flex; align-items: flex-end; justify-content: center; }
.rm-scrim { position: absolute; inset: 0; background: rgba(15,23,42,.5); -webkit-backdrop-filter: blur(4px); backdrop-filter: blur(4px); }
.rm-sheet { position: relative; width: 100%; max-width: 520px; max-height: 94dvh; display: flex; flex-direction: column; background: var(--rm-card); color: var(--rm-ink); border-radius: 22px 22px 0 0; overflow: hidden; box-shadow: 0 -24px 60px -12px rgba(15,23,42,.4); }
.rm-sheet-in { animation: rm-sheet-up 440ms var(--rm-drawer) backwards; }
.rm-sheet-scroll { overflow-y: auto; overscroll-behavior: contain; padding-bottom: calc(24px + env(safe-area-inset-bottom)); }
.rm-sheet-photo { aspect-ratio: 4 / 3; background-size: cover; background-position: center; border-radius: 22px 22px 0 0; }
.rm-photo-note { position: absolute; left: 14px; bottom: 14px; z-index: 1; padding: 5px 10px; border-radius: 999px; background: rgba(15,23,42,.5); -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); color: rgba(255,255,255,.92); font-size: 11px; font-weight: 500; letter-spacing: .02em; }
.rm-sheet-close { position: absolute; top: 14px; right: 14px; z-index: 2; width: 40px; height: 40px; border: 0; border-radius: 50%; display: grid; place-items: center; background: rgba(255,255,255,.94); color: var(--rm-ink); box-shadow: 0 6px 18px -6px rgba(15,23,42,.45); cursor: pointer; }
.rm-sheet-body { padding: 20px 22px 0; }
.rm-sheet-meta { margin: 0; display: flex; align-items: center; gap: 8px; font-size: 11.5px; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: var(--rm-muted); }
.rm-badge { margin-left: auto; padding: 4px 9px; border-radius: 999px; background: var(--rm-blue-pale); color: var(--rm-blue); font-size: 11px; letter-spacing: .02em; text-transform: none; }
.rm-sheet-title { margin: 8px 0 0; font-family: var(--rm-display); font-weight: 700; font-size: 28px; line-height: 1.08; letter-spacing: -.02em; }
.rm-sheet-note { margin: 10px 0 0; font-size: 15px; font-weight: 500; line-height: 1.55; color: var(--rm-body); text-wrap: pretty; }
.rm-sheet-facts { margin-top: 18px; display: flex; align-items: center; justify-content: space-between; gap: 12px; }
.rm-sheet-price { font-weight: 800; font-size: 26px; line-height: 1; letter-spacing: -.01em; font-variant-numeric: tabular-nums; }
.rm-heat { display: inline-flex; align-items: center; gap: 8px; min-height: 34px; padding: 0 13px; border-radius: 999px; background: var(--rm-chip); color: var(--rm-body); font-size: 13.5px; font-weight: 700; }
.rm-heat[data-none] { background: #F1F6EF; color: #38743F; }
.rm-counter { margin: 18px 0 0; display: flex; align-items: center; gap: 10px; padding: 13px 15px; border-radius: 12px; background: var(--rm-chip); font-size: 14px; font-weight: 500; color: var(--rm-body); }
.rm-counter .gb-ms { color: var(--rm-blue); }
.rm-pair { margin-top: 22px; }
.rm-overline { margin: 0 0 9px; font-size: 11.5px; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; color: var(--rm-muted); }
.rm-pair-row { width: 100%; display: flex; align-items: center; gap: 12px; padding: 8px 14px 8px 8px; border: 1px solid var(--rm-line); border-radius: 16px; background: var(--rm-card); text-align: left; cursor: pointer; transition: border-color 180ms ease, transform 180ms var(--rm-ease); }
.rm-pair-row:active { transform: scale(.98); }
.rm-pair-ph { width: 58px; height: 58px; flex: none; border-radius: 12px; }
.rm-pair-text { flex: 1; min-width: 0; display: grid; gap: 3px; }
.rm-pair-name { display: flex; align-items: center; gap: 7px; font-size: 14.5px; font-weight: 700; }
.rm-pair-name > span:last-child { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.rm-pair-note { font-size: 12.5px; font-weight: 500; line-height: 1.4; color: var(--rm-muted); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

/* ── Keyframes ───────────────────────────────────────────── */
@keyframes rm-fade { from { opacity: 0; } }
@keyframes rm-rise { from { opacity: 0; transform: translateY(20px); } }
@keyframes rm-grow { from { opacity: 0; transform: translateX(14px); } }
@keyframes rm-beacon { 0% { box-shadow: 0 0 0 0 rgba(31,157,85,.45); } 70%, 100% { box-shadow: 0 0 0 7px rgba(31,157,85,0); } }
@keyframes rm-sheet-up { from { transform: translateY(100%); } }
@keyframes rm-modal-in { from { opacity: 0; transform: translateY(24px) scale(.97); } }

/* ── View transitions ────────────────────────────────────── */
/* Names exist only for the transition that uses them: a name lifts its element above the page's
   snapshot, so a name left on for a sheet's transition would sit on top of the dimmed page. */
html:is([data-rm-vt^="sheet"], [data-rm-vt^="swap"]) .rm-sheet { view-transition-name: rm-sheet; }
html:is([data-rm-vt^="sheet"], [data-rm-vt="swap"]) .rm-sheet-photo[data-morph] { view-transition-name: rm-dish; }
html:is([data-rm-vt^="sheet"], [data-rm-vt^="swap"]) .rm-sheet-close { view-transition-name: rm-sheet-close; }
/* Only what shows inside the sheet's scroller is captured, so a scrolled sheet stays within its edges. */
html[data-rm-vt^="swap"] .rm-sheet-scroll { view-transition-name: rm-sheet-content; }

/* The greeting hands over to the bento through a circle that opens out from behind the bunny, the bento
   inside it, while the greeting sinks back under it; the bunny meanwhile shrinks into its seat over the Menu
   card. RamyunHome puts the circle's centre on the bunny (--rm-iris-x, --rm-iris-y) and its full size at
   the screen's farthest corner (--rm-iris-r) as it starts. */
html[data-rm-vt="greet"] :is(.rm-g .rm-c-mascot, .rm-hs-host) { view-transition-name: rm-host; }
html[data-rm-vt="greet"]::view-transition-group(root) { animation-duration: 640ms; }
html[data-rm-vt="greet"]::view-transition-old(root) { transform-origin: var(--rm-iris-x, 50%) var(--rm-iris-y, 50%); animation: 640ms cubic-bezier(.35,0,.15,1) both rm-vt-iris-under; mix-blend-mode: normal; }
html[data-rm-vt="greet"]::view-transition-new(root) { animation: 640ms cubic-bezier(.35,0,.15,1) both rm-vt-iris; mix-blend-mode: normal; }
/* The greeting's bunny is drawn whole, the host cropped at the chest and lower in its box (room over its
   ears). The whole bunny flies down, settling to the host's height in its box, its box closing in to the
   host's crop as it lands (so it sinks behind the Menu card rather than standing over it), and only then
   changes over to the host. No overshoot on the way: it would dip into the card. The bounce is its landing
   (landBunny), after. It sets off just after the circle, so the circle is seen to come from behind it. */
html[data-rm-vt="greet"]::view-transition-group(rm-host) { z-index: 4; overflow: clip; animation-duration: 600ms; animation-timing-function: cubic-bezier(.22,1,.36,1); animation-delay: 100ms; }
html[data-rm-vt="greet"]::view-transition-old(rm-host) { animation: 600ms cubic-bezier(.22,1,.36,1) 100ms both rm-vt-host-old; }
html[data-rm-vt="greet"]::view-transition-new(rm-host) { animation: 180ms ease 450ms both rm-vt-fade-in; }

/* A card grows into its place's page, its bunny flying up into the page's; back, the page shrinks into
   the card and the bunny flies home. RamyunExperience marks where the card is (--rm-card-*). */
html[data-rm-vt^="card"] .rm-place-bunny { view-transition-name: rm-card-bunny; }
html[data-rm-vt="card-open"]::view-transition-old(root) { animation: 580ms cubic-bezier(.22,1,.36,1) both rm-vt-recede; mix-blend-mode: normal; }
html[data-rm-vt="card-open"]::view-transition-new(root) { transform-origin: 0 0; animation: 580ms cubic-bezier(.22,1,.36,1) both rm-vt-grow; mix-blend-mode: normal; }
html[data-rm-vt="card-close"]::view-transition-old(root) { z-index: 1; transform-origin: 0 0; animation: 500ms cubic-bezier(.32,.72,0,1) both rm-vt-shrink; mix-blend-mode: normal; }
html[data-rm-vt="card-close"]::view-transition-new(root) { animation: 500ms cubic-bezier(.22,1,.36,1) both rm-vt-return; mix-blend-mode: normal; }
html[data-rm-vt="card-open"]::view-transition-group(rm-card-bunny) { z-index: 2; animation-duration: 620ms; animation-timing-function: cubic-bezier(.3,1.12,.42,1); }
html[data-rm-vt="card-close"]::view-transition-group(rm-card-bunny) { z-index: 2; animation-duration: 520ms; animation-timing-function: cubic-bezier(.3,1.06,.45,1); }

/* A dish: the sheet rises while the photo flies from its card into place; closing sends it back. */
html[data-rm-vt^="sheet"]::view-transition-group(root) { animation-duration: 400ms; }
html[data-rm-vt="sheet-open"]::view-transition-new(rm-sheet) { animation: 480ms cubic-bezier(.32,.72,0,1) both rm-vt-rise; }
html[data-rm-vt="sheet-open"]::view-transition-group(rm-dish) { animation-duration: 480ms; animation-timing-function: cubic-bezier(.32,.72,0,1); }
html[data-rm-vt="sheet-open"]::view-transition-new(rm-sheet-close) { animation: 220ms ease 320ms both rm-vt-fade-in; }
html[data-rm-vt="sheet-close"]::view-transition-old(rm-sheet) { animation: 300ms cubic-bezier(.4,0,1,1) both rm-vt-sink; }
html[data-rm-vt="sheet-close"]::view-transition-group(rm-dish) { animation-duration: 420ms; animation-timing-function: cubic-bezier(.22,1,.36,1); }
html[data-rm-vt="sheet-close"]::view-transition-old(rm-sheet-close) { animation: 120ms ease both rm-vt-fade-out; }
html[data-rm-vt]::view-transition-old(rm-dish), html[data-rm-vt]::view-transition-new(rm-dish) { height: 100%; object-fit: cover; }
/* As above: the card's photo would fly under the sheet, which only the new page has. Put the photo,
   then the close button, on top. */
html[data-rm-vt]::view-transition-group(rm-dish) { z-index: 2; }
html[data-rm-vt]::view-transition-group(rm-sheet-close) { z-index: 3; }
/* A pairing: the old dish leaves before the new one arrives, rather than printing over it. With the
   sheet at its top the two photos melt into each other; scrolled, the photo goes with the rest. */
html[data-rm-vt^="swap"]::view-transition-group(*) { animation-duration: 320ms; animation-timing-function: cubic-bezier(.22,1,.36,1); }
html[data-rm-vt^="swap"]::view-transition-old(rm-sheet-content) { animation: 100ms linear both rm-vt-fade-out; }
html[data-rm-vt^="swap"]::view-transition-new(rm-sheet-content) { animation: 300ms cubic-bezier(.22,1,.36,1) 90ms both rm-vt-swap-in; }

/* The page starts as the card: scaled down onto the card's box and cut to its shape (--rm-card-*, see
   markCard), fading in over the card's own face, then opens out to fill the window. Back, it closes
   down into the card again and fades into it. */
@keyframes rm-vt-grow {
  from {
    transform: translate(var(--rm-card-x, 0px), var(--rm-card-y, 0px)) scale(var(--rm-card-s, 1));
    clip-path: inset(var(--rm-card-ct, 0px) var(--rm-card-cr, 0px) var(--rm-card-cb, 0px) var(--rm-card-cl, 0px) round var(--rm-card-rad, 0px));
    opacity: 0;
  }
  24% { opacity: 1; }
  to { transform: none; clip-path: inset(0 0 0 0 round 0); }
}
@keyframes rm-vt-shrink {
  from { transform: none; clip-path: inset(0 0 0 0 round 0); }
  55% { opacity: 1; }
  to {
    transform: translate(var(--rm-card-x, 0px), var(--rm-card-y, 0px)) scale(var(--rm-card-s, 1));
    clip-path: inset(var(--rm-card-ct, 0px) var(--rm-card-cr, 0px) var(--rm-card-cb, 0px) var(--rm-card-cl, 0px) round var(--rm-card-rad, 0px));
    opacity: 0;
  }
}
@keyframes rm-vt-recede { to { transform: scale(.95); filter: brightness(.95); } }
@keyframes rm-vt-return { from { transform: scale(.95); filter: brightness(.95); } }
@keyframes rm-vt-host-old { 58% { opacity: 1; } 90%, 100% { translate: 0 9.2%; opacity: 0; } }
@keyframes rm-vt-iris { from { clip-path: circle(0px at var(--rm-iris-x, 50%) var(--rm-iris-y, 50%)); } to { clip-path: circle(var(--rm-iris-r, 150vmax) at var(--rm-iris-x, 50%) var(--rm-iris-y, 50%)); } }
@keyframes rm-vt-iris-under { to { transform: scale(.95); opacity: .5; } }
@keyframes rm-vt-rise { from { transform: translateY(100%); } }
@keyframes rm-vt-sink { to { transform: translateY(100%); } }
@keyframes rm-vt-fade-in { from { opacity: 0; } }
@keyframes rm-vt-fade-out { to { opacity: 0; } }
@keyframes rm-vt-swap-in { from { opacity: 0; transform: translateY(10px); } }
@keyframes rm-vt-modal-in { from { opacity: 0; transform: translateY(28px) scale(.96); } }
@keyframes rm-vt-modal-out { to { opacity: 0; transform: translateY(18px) scale(.97); } }
/* ── Wider screens ───────────────────────────────────────── */
@media (min-width: 640px) {
  .rm-grid { grid-template-columns: repeat(3, minmax(0, 1fr)); }
}
@media (min-width: 860px) {
  .rm-banner-wrap, .rm-bar-row, .rm-tabs-rail, .rm-heat-wrap, .rm-sections, .rm-menu-foot { max-width: 1120px; margin-left: auto; margin-right: auto; }
  .rm-banner-wrap { padding: 18px 24px 0; }
  .rm-banner { min-height: 204px; border-radius: 22px; padding: 20px 26px 24px; }
  .rm-banner-title { font-size: 34px; }
  .rm-banner-bunny { right: 30px; width: 124px; }
  .rm-banner-foot { padding-right: 130px; }
  .rm-heat-wrap { padding: 18px 24px 0; }
  .rm-heat-box { padding: 18px 20px; border-radius: 20px; }
  .rm-heat-combo { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; }
  .rm-bar-row { height: 64px; padding: 0 20px; }
  .rm-tabs-rail { padding: 0 20px; }
  .rm-sections { padding: 26px 24px 0; gap: 34px; }
  .rm-sec-head h2 { font-size: 23px; }
  .rm-grid { grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 20px; }
  .rm-list { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 14px 20px; }
  .rm-menu-foot { margin-top: 56px; }

  .rm-layer { align-items: center; padding: 24px; }
  .rm-sheet { max-width: 460px; max-height: calc(100dvh - 48px); border-radius: 22px; }
  .rm-sheet-in { animation-name: rm-modal-in; animation-duration: 320ms; }
  .rm-sheet-scroll { padding-bottom: 24px; }
  html[data-rm-vt="sheet-open"]::view-transition-new(rm-sheet) { animation: 360ms cubic-bezier(.22,1,.36,1) both rm-vt-modal-in; }
  html[data-rm-vt="sheet-close"]::view-transition-old(rm-sheet) { animation: 220ms ease-in both rm-vt-modal-out; }
}
@media (min-width: 1100px) {
  .rm-grid { grid-template-columns: repeat(5, minmax(0, 1fr)); }
}
@media (hover: hover) and (pointer: fine) {
  .rm-card:hover, .rm-row:hover { box-shadow: 0 14px 28px -18px rgba(15,23,42,.4); }
  .rm-card:hover .rm-card-ph > img[data-ready] { transform: scale(1.045); }
  .rm-row:hover .rm-row-ph > img[data-ready] { transform: scale(1.06); }
  .rm-tab:not([aria-current="true"]):hover { color: var(--rm-ink); }
  .rm-icon-btn:hover { background: rgba(15,23,42,.05); }
  .rm-banner-back:hover { background: #fff; }
  .rm-heat-card:hover { border-color: rgba(0,85,212,.35); background: #fff; }
  .rm-heat-pill:not([aria-selected="true"]):hover, .rm-heat-filter-btn:not([aria-pressed="true"]):hover, .rm-veg:not([aria-pressed="true"]):hover { border-color: var(--rm-faint); }
  .rm-pair-row:hover { border-color: rgba(0,85,212,.35); }
}
/* ── The studio look (RamyunHome look="studio": The Hims Cafe) ── */
/* After the DOPEY layout, in Grabbit's colours: warm paper with a faint dot grid; the menu a dark hero card
   the bunny peeks over; then sections under bold capital titles, two big tiles first (a 3D icon, a round
   arrow, the name in capitals and a grey line) and then rows (an icon on a paper square, the name and its
   grey line, a square arrow). Clash Display in capitals for names, Satoshi for the rest. No bar along the
   bottom. */
.rm-c[data-look="studio"] {
  --s-paper: #F3F1EC; --s-ink: #121418; --s-hero: #000; --s-grey: #8A8F98; --s-card: #fff;
  --s-shadow: 0 0 0 1px rgba(18,20,24,.04), 0 1px 2px rgba(18,20,24,.04), 0 12px 26px -20px rgba(18,20,24,.42);
  --s-display: var(--font-clash), var(--font-ui), system-ui, sans-serif;
  --cover-h: min(44vw, 178px);
}
.rm-c[data-look="studio"] .rm-b { --hw: 56px; padding-top: 2px; }
.rm-s-plain-head { padding: 4px 4px 6px; }
.rm-s-plain-name { margin: 0; font-family: var(--s-display); font-size: 22px; font-weight: 700; line-height: 1.05; letter-spacing: -.015em; color: var(--s-ink); }
.rm-s-plain-sub { margin: 3px 0 0; font-size: 12.5px; font-weight: 500; line-height: 1.3; color: var(--s-grey); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
/* A logo in place of the name, with the cafe's line beside it. */
.rm-s-plain-head[data-logo] { display: flex; align-items: center; gap: 12px; }
.rm-s-plain-logo { display: block; height: 54px; width: auto; }
.rm-s-plain-head[data-logo] .rm-s-plain-sub { margin: 0; white-space: normal; text-wrap: balance; }
.rm-c[data-look="studio"]:not([data-cover]) .rm-b { --hw: 66px; }
.rm-c[data-look="studio"]:not([data-cover]) .rm-hs { margin-top: 2px; height: calc(var(--hw) * 234 / 240); }
.rm-c[data-look="studio"]:not([data-cover]) .rm-hs-host { left: 8px; bottom: -1px; }
.rm-c[data-look="studio"]:not([data-cover]) .rm-hs-say { left: calc(8px + var(--hw) + 18px); right: 4px; bottom: 11px; z-index: 2; }
.rm-c[data-look="studio"]:not([data-cover]) .rm-hs-bubble { padding: 0 22px 2px 2px; border-radius: 0; background: none; box-shadow: none; font-family: var(--font-caveat), var(--font-ui), cursive; font-size: 22px; font-weight: 700; line-height: .96; letter-spacing: .005em; color: var(--c-blue-ink, var(--c-blue)); rotate: -1.8deg; transform-origin: 0% 70%; }
.rm-c[data-look="studio"]:not([data-cover]) .rm-hs-bubble::before { display: none; }
.rm-c[data-look="studio"]:not([data-cover]) .rm-hs-voice { position: absolute; left: -17px; bottom: 5px; width: 14px; height: 22px; color: rgba(0,85,212,.68); pointer-events: none; }
.rm-c[data-look="studio"]:not([data-cover]) .rm-hs-hi { margin-bottom: 1px; font-size: 14.5px; font-weight: 500; letter-spacing: .01em; color: rgba(15,42,102,.68); }
.rm-c[data-look="studio"]:not([data-cover]) .rm-hs-when { color: rgba(15,42,102,.58); font-weight: 500; }
.rm-c[data-look="studio"]:not([data-cover]) .rm-hs-when::before { margin: 0 4px; color: rgba(15,42,102,.36); }
.rm-c[data-look="studio"]:not([data-cover]) .rm-hs-arrow { position: absolute; right: 0; bottom: -9px; width: 19px; height: 19px; color: var(--c-blue-ink, var(--c-blue)); pointer-events: none; }
.rm-c[data-look="studio"] .rm-c-bg { background: var(--s-paper); }
/* The cover stays put at the top of the screen, and the page slides up over it: the cards ride on a sheet of
   the same warm paper, whose top edge fades in the way the photo's foot fades out. It runs from just above
   the menu to the foot of the page, which clips it. */
.rm-c[data-look="studio"][data-cover] .rm-c-cover { position: fixed; }
.rm-c[data-look="studio"][data-cover] .rm-s-grid { position: relative; }
.rm-c[data-look="studio"][data-cover] .rm-s-grid::before { content: ''; position: absolute; z-index: -1; top: -56px; bottom: 0; left: calc(50% - 50vw); right: calc(50% - 50vw); pointer-events: none; background: var(--s-paper); -webkit-mask-image: linear-gradient(180deg, transparent, #000 56px); mask-image: linear-gradient(180deg, transparent, #000 56px); }
@supports (overflow: clip) {
  .rm-c[data-look="studio"][data-cover] { overflow-y: clip; }
  .rm-c[data-look="studio"][data-cover] .rm-s-grid::before { bottom: -100vh; }
}
.rm-c[data-look="studio"] .rm-b-card { border-radius: 20px; background: var(--s-card); box-shadow: var(--s-shadow); }
.rm-c[data-look="studio"] .rm-b-card[data-hint] { box-shadow: 0 0 0 1.5px rgba(0,85,212,.32), 0 22px 34px -24px rgba(18,20,24,.45); }
.rm-s-grid { display: grid; gap: 4px; }
.rm-s-side { display: grid; gap: 2px; }
.rm-s-sec { display: grid; gap: 6px; }
.rm-s-title { display: flex; align-items: center; gap: 10px; margin: 9px 4px 0; font-family: var(--s-display); font-size: 11.5px; font-weight: 600; line-height: 1; letter-spacing: .09em; text-transform: uppercase; color: var(--s-ink); }
.rm-s-title::after { content: ''; flex: 1; height: 1px; background: rgba(18,20,24,.1); }

/* The studio showcase card: the entire card is a full-bleed auto-carousel photo frame (zero white bands),
   with frosted pills, bold lower headlines, overlaid progress dots, and an elevated Explore menu dock button
   carrying the dish/price pill right after the label. */
.rm-c[data-look="studio"] .rm-s-hero { position: relative; display: block; padding: 0; border-radius: 20px; background: #1B1E24; box-shadow: 0 14px 28px -20px rgba(18,20,24,.48), 0 0 0 1px rgba(18,20,24,.06); overflow: hidden; }
.rm-sc-arrows { position: absolute; top: 12px; right: 12px; z-index: 4; display: none; align-items: center; gap: 6px; }
.rm-sc-arrow { width: 34px; height: 34px; border-radius: 50%; border: 1px solid rgba(255,255,255,.35); background: rgba(255,255,255,.88); -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); color: var(--s-ink); display: grid; place-items: center; padding: 0; cursor: pointer; box-shadow: 0 4px 12px -4px rgba(12,14,18,.28); transition: background-color 160ms ease, transform 140ms var(--rm-ease); }
.rm-sc-arrow:active { transform: scale(.92); }

.rm-sc-track { display: grid; grid-auto-flow: column; grid-auto-columns: 100%; gap: 0; list-style: none; margin: 0; padding: 0; overflow-x: auto; overscroll-behavior-x: contain; scroll-snap-type: x mandatory; scroll-padding-inline: 0; scrollbar-width: none; }
.rm-sc-track::-webkit-scrollbar { display: none; }
.rm-sc-item { min-width: 0; scroll-snap-align: start; scroll-snap-stop: always; }
.rm-sc-slide { position: relative; z-index: 2; display: block; width: 100%; padding: 0; border: 0; border-radius: 0; background: #1B1E24; overflow: hidden; text-align: left; cursor: pointer; }
.rm-sc-slide:focus-visible { outline: 2.5px solid #fff; outline-offset: -3px; }
.rm-sc-media { position: relative; display: block; width: 100%; height: 184px; overflow: hidden; background: #1B1E24; }
.rm-sc-ph { position: absolute; inset: 0; width: 100%; height: 100%; }
.rm-sc-media > img { position: absolute; inset: 0; display: block; width: 100%; height: 100%; object-fit: cover; transition: transform 460ms var(--rm-ease); }
.rm-sc-ph > img[data-ready] { transition: opacity 320ms ease, transform 460ms var(--rm-ease); }
.rm-sc-shade { position: absolute; inset: 0; pointer-events: none; background: linear-gradient(180deg, rgba(10,12,16,.08) 0%, rgba(10,12,16,0) 30%, rgba(10,12,16,.36) 56%, rgba(10,12,16,.9) 100%); }
.rm-sc-tag { position: absolute; top: 10px; left: 10px; z-index: 1; padding: 4px 9px; border-radius: 999px; background: rgba(255,255,255,.92); -webkit-backdrop-filter: blur(8px); backdrop-filter: blur(8px); color: var(--s-ink); font-size: 9.5px; font-weight: 700; line-height: 1.1; letter-spacing: .05em; text-transform: uppercase; box-shadow: 0 4px 12px -4px rgba(12,14,18,.3); }
.rm-sc-tag-offer { background: var(--c-blue); color: var(--c-on-blue, #fff); }
.rm-sc-copy { position: absolute; left: 12px; right: 12px; bottom: 68px; z-index: 1; display: grid; gap: 2px; }
.rm-sc-headline { font-family: var(--s-display); font-size: 17px; font-weight: 700; line-height: 1.08; letter-spacing: -.01em; word-spacing: .1em; color: #fff; text-shadow: 0 2px 12px rgba(0,0,0,.5); text-wrap: balance; }
.rm-sc-sub { font-size: 11.5px; font-weight: 500; line-height: 1.25; color: rgba(255,255,255,.88); text-shadow: 0 1px 6px rgba(0,0,0,.4); }

.rm-sc-dock { position: absolute; left: 10px; right: 10px; bottom: 10px; z-index: 3; display: grid; justify-items: center; gap: 6px; pointer-events: none; }
.rm-sc-dots { display: flex; align-items: center; justify-content: center; gap: 5px; pointer-events: auto; }
.rm-sc-dot { width: 5px; height: 5px; padding: 0; border: 0; border-radius: 999px; background: rgba(255,255,255,.42); cursor: pointer; transition: width 240ms var(--rm-ease), background-color 200ms ease; }
.rm-sc-dot[data-on] { width: 18px; background: #fff; }
/* A cafe's own offer banner fills the card on a phone, whose card is near its 2:1 shape (only a sliver of a
   side, or of the bottom, under the dock, is cut). In a wider card it is whole, on a blurred copy of itself.
   A light shade at the foot keeps the dots and the button clear of the artwork. */
.rm-sc-media > .rm-sc-bn-art { object-position: 50% 0; }
.rm-sc-media > .rm-sc-bn-fill { inset: -72px; width: calc(100% + 144px); max-width: none; height: calc(100% + 144px); filter: blur(22px) brightness(.7) saturate(1.1); }
.rm-sc-bn-shade { position: absolute; inset: 0; pointer-events: none; background: linear-gradient(180deg, rgba(10,12,16,0) 58%, rgba(10,12,16,.42) 100%); }
@media (min-width: 420px) and (max-width: 859px) {
  .rm-sc-media > .rm-sc-bn-art { object-fit: contain; }
}

.rm-c[data-look="studio"] .rm-s-cta { position: relative; pointer-events: auto; display: inline-flex; align-items: center; justify-content: center; gap: 7px; width: auto; max-width: 100%; height: 40px; margin: 0; padding: 0 5px 0 12px; border: 1px solid rgba(255,255,255,.24); border-radius: 999px; background: linear-gradient(135deg, rgba(22,104,242,.95) 0%, rgba(0,72,186,.95) 100%); -webkit-backdrop-filter: blur(12px); backdrop-filter: blur(12px); color: #fff; box-shadow: 0 8px 18px -8px rgba(0,48,140,.65), inset 0 1px 0 rgba(255,255,255,.26); transition: transform 180ms var(--rm-ease), box-shadow 200ms ease, filter 200ms ease; }
.rm-c[data-look="studio"] .rm-s-cta:active { transform: scale(.97); }
.rm-s-cta-ic { flex: none; display: inline-flex; align-items: center; color: rgba(255,255,255,.9); }
.rm-s-cta-main { display: flex; align-items: center; gap: 6px; min-width: 0; }
.rm-s-cta-label { font-size: 13px; font-weight: 700; letter-spacing: -.01em; white-space: nowrap; }
.rm-s-cta-pill { padding: 2px 7px; border-radius: 999px; background: rgba(255,255,255,.16); color: rgba(255,255,255,.95); font-size: 10.5px; font-weight: 600; line-height: 1.15; letter-spacing: .01em; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rm-s-cta-go { flex: none; width: 30px; height: 30px; border-radius: 50%; display: grid; place-items: center; background: #fff; color: var(--c-blue-ink, var(--c-blue)); box-shadow: 0 3px 8px -3px rgba(0,0,0,.25); transition: transform 220ms var(--rm-ease); }
.rm-s-cta:active .rm-s-cta-go { transform: translateX(2px); }
@media (max-width: 379px) {
  .rm-c[data-look="studio"] .rm-s-cta { height: 38px; padding: 0 4px 0 11px; gap: 6px; }
  .rm-s-cta-label { font-size: 12.5px; }
  .rm-s-cta-pill { font-size: 10px; padding: 2px 6px; }
  .rm-s-cta-go { width: 28px; height: 28px; }
}

/* Two big tiles, side by side (one alone takes the row): its icon up in the corner, a round arrow opposite. */
.rm-s-tiles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.rm-s-tiles > :only-child { grid-column: 1 / -1; }
.rm-c[data-look="studio"] .rm-s-tile { justify-content: flex-end; gap: 2px; min-height: 92px; padding: 9px 11px 10px; }
.rm-s-tile .rm-s-ic { position: absolute; left: 6px; top: 4px; width: 40px; height: 40px; color: var(--s-ink); }
.rm-s-go { position: absolute; right: 9px; top: 9px; width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; background: var(--s-paper); color: var(--s-ink); transition: background-color 200ms ease, color 200ms ease, transform 220ms var(--rm-ease); }
.rm-b-card[data-hint] :is(.rm-s-go, .rm-s-sq) { background: var(--c-blue); color: var(--c-on-blue, #fff); }
.rm-s-name { margin: 0; min-width: 0; font-family: var(--s-display); font-size: 13px; font-weight: 600; line-height: 1.05; letter-spacing: .03em; text-transform: uppercase; color: var(--s-ink); }
/* (A button doesn't take its parent's capitals by itself.) */
.rm-s-name .rm-b-open { text-transform: inherit; }
.rm-s-tile .rm-s-name { font-size: 13.5px; letter-spacing: .02em; }
.rm-s-sub { margin: 0; min-width: 0; font-size: 11px; font-weight: 500; line-height: 1.25; color: var(--s-grey); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

/* Rows: an icon on a square of paper, the name and its grey line, a square arrow. */
.rm-s-rows { list-style: none; margin: 0; padding: 0; display: grid; gap: 6px; }
.rm-s-rows-pair { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
.rm-c[data-look="studio"] .rm-s-row { flex-direction: row; align-items: center; gap: 9px; min-height: 50px; padding: 7px 9px; border-radius: 16px; }
.rm-s-rows-pair .rm-s-row { gap: 8px; min-height: 46px; padding: 6px 8px; }
.rm-s-rows-pair .rm-s-row .rm-s-ic { width: 32px; height: 32px; border-radius: 10px; }
.rm-s-rows-pair .rm-s-row .rm-s-ic[data-brand] > svg { width: 18px; height: 18px; }
.rm-s-rows-pair .rm-s-name { font-size: 11.5px; }
.rm-s-rows-pair .rm-s-sub { font-size: 10.5px; }
.rm-s-rows-pair .rm-s-sq { width: 26px; height: 26px; border-radius: 8px; }
.rm-s-row .rm-s-ic { flex: none; width: 36px; height: 36px; border-radius: 11px; display: grid; place-items: center; background: var(--s-paper); color: var(--s-ink); }
.rm-s-row .rm-s-ic[data-brand] > svg { width: 20px; height: 20px; }
.rm-s-row .rm-s-ic > .rm-p3 { width: 80%; height: 80%; }
.rm-s-txt { flex: 1; min-width: 0; display: grid; gap: 1px; }
.rm-s-sq { flex: none; width: 32px; height: 32px; border-radius: 10px; display: grid; place-items: center; background: var(--s-ink); color: #fff; transition: background-color 200ms ease, transform 220ms var(--rm-ease); }
.rm-s-txt .rm-b-stars { width: 138px; max-width: none; margin: 0 0 -4px -4px; }
.rm-s-txt .rm-b-star { height: 24px; color: #D6D3CB; }
.rm-s-txt .rm-b-star[data-on] { color: var(--c-blue); }
.rm-c[data-look="studio"] .rm-s-copy { flex: none; align-self: center; margin: 0; height: 34px; padding: 0 11px; border-radius: 10px; }

.rm-c[data-look="studio"] .rm-x { margin-top: 10px; gap: 16px; }
.rm-c[data-look="studio"] .rm-x-ic { width: 40px; height: 40px; background: var(--s-card); color: var(--s-ink); box-shadow: var(--s-shadow); }
.rm-c[data-look="studio"] .rm-x-label { font-size: 11px; color: var(--s-grey); }

/* Naked Bowl–inspired full-bleed dark cafe footer flush to the edges and bottom of the screen. */
.rm-c:has(.rm-s-footer) .rm-b { padding-bottom: 12px; }
.rm-s-footer { margin: 24px -16px 0; width: calc(100% + 32px); background: var(--s-ink); color: #FAF7F2; }
.rm-s-footer-in { display: block; }
.rm-s-footer-media { position: relative; width: 100%; aspect-ratio: 16 / 10; background: #1B1E24; overflow: hidden; }
.rm-s-footer-media > img { display: block; width: 100%; height: 100%; object-fit: cover; object-position: center 22%; }
.rm-s-footer-content { display: flex; flex-direction: column; }
.rm-s-footer-body { padding: 24px 20px 8px; }
.rm-s-footer-title { margin: 0; font-family: var(--s-display); font-size: 26px; font-weight: 700; line-height: 1.06; letter-spacing: -.01em; color: #FAF7F2; }
.rm-s-footer-addr { margin: 10px 0 0; font-style: normal; font-size: 14px; line-height: 1.5; color: rgba(250,247,242,.78); }
.rm-s-footer-dl { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 1px; margin: 16px 0 0; border-radius: 12px; overflow: hidden; background: rgba(250,247,242,.12); }
.rm-s-footer-dl > div { background: var(--s-ink); padding: 12px 14px; }
.rm-s-footer-dl dt { font-size: 11px; font-weight: 500; color: rgba(250,247,242,.56); }
.rm-s-footer-dl dd { margin: 3px 0 0; font-size: 14px; font-weight: 700; color: #FAF7F2; }
.rm-s-footer-dl a { color: inherit; text-decoration: none; }
.rm-s-footer-chips { display: flex; flex-wrap: wrap; gap: 7px; list-style: none; padding: 0; margin: 16px 0 0; }
.rm-s-footer-chips > li { padding: 6px 12px; border-radius: 999px; border: 1px solid rgba(250,247,242,.22); font-size: 12.5px; font-weight: 500; color: rgba(250,247,242,.92); }
.rm-s-footer-meta { margin: 16px 0 0; font-size: 11.5px; color: rgba(250,247,242,.48); }
.rm-s-footer-credit { margin: 0; padding: 18px 20px calc(24px + env(safe-area-inset-bottom)); font-size: 12px; color: rgba(250,247,242,.52); }

@media (min-width: 860px) {
  /* Balanced cover offset so the neon banner shines while everything stays comfortably above the fold. */
  .rm-c[data-look="studio"] { --cover-h: min(264px, max(156px, 100vh - 630px)); }
  .rm-c[data-look="studio"] .rm-b { --hw: 84px; padding-top: 12px; }
  .rm-s-plain-head { padding: 18px 4px 22px; }
  .rm-s-plain-name { font-size: 34px; }
  .rm-s-plain-head[data-logo] { gap: 18px; }
  .rm-s-plain-logo { height: 80px; }
  .rm-s-plain-sub { font-size: 14.5px; }
  .rm-s-footer { margin: 36px calc(50% - 50vw) 0; width: 100vw; }
  .rm-s-footer-in { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); align-items: stretch; max-width: 1200px; margin: 0 auto; }
  .rm-s-footer-media { aspect-ratio: auto; min-height: 300px; }
  .rm-s-footer-content { justify-content: space-between; }
  .rm-s-footer-body { padding: 36px 40px 12px; }
  .rm-s-footer-title { font-size: 30px; }
  .rm-s-footer-credit { padding: 14px 40px 32px; }
  .rm-c[data-look="studio"] .rm-b-card { border-radius: 24px; }
  .rm-s-sec { gap: 10px; }
  .rm-s-grid { grid-template-columns: minmax(0, 1.08fr) minmax(0, 1fr); align-items: start; gap: 24px; }
  .rm-c[data-look="studio"] .rm-s-hero { grid-column: auto; grid-row: auto; position: sticky; top: 20px; padding: 0; border-radius: 30px; }
  .rm-sc-arrows { display: flex; top: 16px; right: 16px; }
  .rm-sc-media { height: 452px; }
  .rm-sc-tag { top: 16px; left: 16px; padding: 5px 11px; font-size: 11px; }
  .rm-sc-copy { left: 22px; right: 22px; bottom: 92px; gap: 4px; }
  .rm-sc-headline { font-size: 28px; }
  .rm-sc-sub { font-size: 14px; }
  .rm-sc-dock { left: 16px; right: 16px; bottom: 16px; gap: 8px; }
  .rm-sc-dot { width: 6px; height: 6px; }
  .rm-sc-dot[data-on] { width: 20px; }
  .rm-sc { --sc-dock: 76px; }
  /* The banner whole and centred, as much blur above it as below, where the dock sits. */
  .rm-sc-media > .rm-sc-bn-art { top: calc(var(--sc-dock) + 6px); height: calc(100% - 2 * var(--sc-dock) - 12px); object-fit: contain; object-position: 50% 50%; }
  .rm-sc-bn-shade { display: none; }
  .rm-c[data-look="studio"] .rm-s-cta { height: 46px; padding: 0 6px 0 16px; gap: 9px; }
  .rm-s-cta-main { gap: 8px; }
  .rm-s-cta-label { font-size: 14.5px; }
  .rm-s-cta-pill { font-size: 11px; padding: 3px 9px; }
  .rm-s-cta-go { width: 34px; height: 34px; }
  .rm-s-side > .rm-s-sec:first-child .rm-s-title { margin-top: 4px; }
  .rm-s-title { font-size: 16px; margin-top: 18px; }
  .rm-s-tiles { gap: 10px; }
  .rm-c[data-look="studio"] .rm-s-tile { min-height: 172px; padding: 16px 16px 17px; gap: 4px; }
  .rm-s-tile .rm-s-ic { width: 76px; height: 76px; }
  .rm-s-go { right: 12px; top: 12px; width: 34px; height: 34px; }
  .rm-s-tile .rm-s-name { font-size: 21px; }
  .rm-s-rows { gap: 8px; }
  .rm-s-rows-pair { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
  .rm-c[data-look="studio"] .rm-s-row { min-height: 74px; padding: 11px 12px; gap: 12px; border-radius: 22px; }
  .rm-s-rows-pair .rm-s-row { min-height: 68px; padding: 10px; gap: 10px; }
  .rm-s-rows-pair .rm-s-row .rm-s-ic { width: 42px; height: 42px; border-radius: 13px; }
  .rm-s-rows-pair .rm-s-row .rm-s-ic[data-brand] > svg { width: 22px; height: 22px; }
  .rm-s-rows-pair .rm-s-name { font-size: 14px; }
  .rm-s-rows-pair .rm-s-sub { font-size: 12px; }
  .rm-s-rows-pair .rm-s-sq { width: 34px; height: 34px; border-radius: 11px; }
  .rm-s-row .rm-s-ic { width: 50px; height: 50px; border-radius: 16px; }
  .rm-s-row .rm-s-ic[data-brand] > svg { width: 26px; height: 26px; }
  .rm-s-sq { width: 44px; height: 44px; border-radius: 14px; }
  .rm-s-name { font-size: 17px; }
  .rm-s-sub { font-size: 13.5px; }
  .rm-c[data-look="studio"] .rm-x { margin-top: 18px; }
  .rm-c[data-look="studio"] .rm-x-ic { width: 48px; height: 48px; }
  .rm-c[data-look="studio"] .rm-x-label { font-size: 12px; }
  .rm-c[data-look="studio"]:not([data-cover]) .rm-b { --hw: 96px; }
  .rm-c[data-look="studio"]:not([data-cover]) .rm-hs { height: calc(var(--hw) * 234 / 240); }
  .rm-c[data-look="studio"]:not([data-cover]) .rm-hs-host { left: 16px; bottom: -2px; }
  .rm-c[data-look="studio"]:not([data-cover]) .rm-hs-say { left: calc(16px + var(--hw) + 24px); bottom: 16px; }
  .rm-c[data-look="studio"]:not([data-cover]) .rm-hs-bubble { padding: 0 30px 4px 2px; font-size: 30px; rotate: -1.8deg; }
  .rm-c[data-look="studio"]:not([data-cover]) .rm-hs-voice { left: -21px; bottom: 7px; width: 18px; height: 26px; }
  .rm-c[data-look="studio"]:not([data-cover]) .rm-hs-hi { margin-bottom: 2px; font-size: 18px; }
  .rm-c[data-look="studio"]:not([data-cover]) .rm-hs-arrow { right: 0; bottom: -11px; width: 24px; height: 24px; }
}
/* The dish rows under the menu card (StudioDishRows), after the cafe's own site: "Explore more", photo tiles
   into the menu's sections (a white frame, the photo square, the name in small capitals), and "Top picks",
   cards that step along by themselves (photo, veg mark, name, price and a View button). On a phone each row
   runs to the screen's edges and scrolls sideways; on a wide screen they go across the page, under the menu
   card and the sections beside it. */
.rm-dr { display: grid; gap: 2px; min-width: 0; }
.rm-dr-sec { display: grid; gap: 8px; min-width: 0; }
.rm-dr-cats, .rm-dr-picks { list-style: none; display: grid; grid-auto-flow: column; margin: 0 -16px; padding: 4px 16px 10px; overflow-x: auto; overscroll-behavior-x: contain; scroll-snap-type: x mandatory; scroll-padding-inline: 16px; scrollbar-width: none; }
.rm-dr-cats::-webkit-scrollbar, .rm-dr-picks::-webkit-scrollbar { display: none; }
.rm-dr-cats > li, .rm-dr-picks > li { display: grid; min-width: 0; scroll-snap-align: start; }
.rm-dr-cats { grid-auto-columns: 98px; gap: 10px; }
.rm-dr-cat { display: grid; grid-template-rows: auto 1fr; gap: 0; width: 100%; padding: 6px; border: 0; border-radius: 14px; background: #fff; color: #212529; box-shadow: 0 2px 10px rgba(0,0,0,.08); cursor: pointer; text-align: center; transition: transform 200ms var(--rm-ease), box-shadow 200ms ease; }
.rm-dr-cat:active { transform: scale(.97); }
.rm-dr-cat:focus-visible, .rm-dr-view:focus-visible { outline: 2.5px solid var(--c-blue-ink, var(--c-blue)); outline-offset: 2px; }
.rm-dr-cat-ph { width: 100%; aspect-ratio: 1; border-radius: 10px; }
.rm-dr-cat-name { display: grid; place-items: center; min-height: calc(2 * 1.2em + 10px); padding: 6px 2px 2px; font-family: var(--font-display), var(--font-ui), sans-serif; font-size: 10.5px; font-weight: 600; line-height: 1.2; letter-spacing: .02em; text-transform: uppercase; text-wrap: balance; }
.rm-dr-picks { grid-auto-columns: min(42vw, 200px); gap: 12px; }
.rm-dr-pick { position: relative; display: grid; grid-template-rows: auto 1fr; border-radius: 15px; background: #fff; box-shadow: 0 0 0 1px rgba(0,0,0,.03), 0 2px 10px rgba(0,0,0,.1); overflow: hidden; transition: transform 200ms var(--rm-ease), box-shadow 200ms ease; }
.rm-dr-pick-ph { margin: 8px 8px 0; aspect-ratio: 1; border-radius: 10px; }
.rm-dr-pick-body { display: grid; grid-template-rows: auto 1fr auto; gap: 5px; padding: 9px 11px 11px; }
.rm-dr-mark { width: 13px; height: 13px; border: 1.5px solid var(--mk); border-radius: 3px; display: grid; place-items: center; }
.rm-dr-mark::after { content: ''; width: 5px; height: 5px; border-radius: 50%; background: var(--mk); }
.rm-dr-mark[data-kind="veg"] { --mk: #17A34A; }
.rm-dr-mark[data-kind="non"] { --mk: #D93025; }
.rm-dr-mark[data-kind="egg"] { --mk: #E8A400; }
.rm-dr-pick-name { margin: 0; font-family: var(--font-display), var(--font-ui), sans-serif; font-size: 14px; font-weight: 700; line-height: 1.22; color: #212121; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.rm-dr-pick-foot { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-top: 2px; }
.rm-dr-pick-price { font-family: var(--font-display), var(--font-ui), sans-serif; font-size: 14px; font-weight: 700; color: #212121; }
/* View is the card's one control; it reaches over the whole card, so a tap anywhere on the card works. */
.rm-dr-view { position: static; flex: none; padding: 6px 13px; border: 0; border-radius: 8px; background: var(--c-blue); color: var(--c-on-blue, #fff); font-family: var(--font-display), var(--font-ui), sans-serif; font-size: 12.5px; font-weight: 600; line-height: 1.2; cursor: pointer; transition: filter 160ms ease; }
.rm-dr-view::after { content: ''; position: absolute; inset: 0; z-index: 1; border-radius: inherit; }
.rm-dr-pick:active { transform: scale(.98); }
.rm-dr-dots { display: flex; justify-content: center; gap: 6px; margin-top: -2px; }
.rm-dr-dot { width: 7px; height: 7px; padding: 0; border: 0; border-radius: 50%; background: rgba(18,20,24,.16); cursor: pointer; transition: background-color 200ms ease, transform 200ms var(--rm-ease); }
.rm-dr-dot[data-on] { background: var(--c-blue-ink, var(--c-blue)); transform: scale(1.15); }
/* The top picks as the menu app's tiles (tiles 'app', a cafe with AppMenu): bigger, no card, the photo square
   on light grey with Add in its corner, then the name and price. Add stays in the flow so its overlay reaches
   over the whole tile; its pill sits in the photo's corner, placed by the tile's width (the photo is square). */
.rm-dr-picks[data-tiles="app"] { grid-auto-columns: 164px; gap: 12px; }
.rm-dr-app { position: relative; container-type: inline-size; display: flex; flex-direction: column; min-width: 0; transition: transform 200ms var(--rm-ease); }
.rm-dr-app:active { transform: scale(.98); }
.rm-dr-app-ph { margin-bottom: 10px; }
.rm-dr-app-img { width: 100%; aspect-ratio: 1; border-radius: 20px; background: #F6F5F1; }
/* A touch closer in, as the menu app's tiles are: some of a cafe's photos have a stray line along their edges. */
.rm-dr-app-img > img { transform: scale(1.03); transition: opacity 420ms ease, transform 500ms var(--rm-ease); }
.rm-dr-app-mark { position: absolute; left: 9px; top: 9px; z-index: 1; background: #fff; }
.rm-dr-add { position: static; display: block; width: 100%; height: 0; padding: 0; border: 0; background: none; font: inherit; color: inherit; cursor: pointer; }
.rm-dr-add::after { content: ''; position: absolute; inset: 0; z-index: 2; border-radius: 20px; }
.rm-dr-add:focus-visible { outline: none; }
.rm-dr-add:focus-visible::after { outline: 2.5px solid var(--pal-ink, #1B1A18); outline-offset: 3px; }
.rm-dr-add-pill {
  position: absolute; z-index: 3; right: 6px; top: 125px; top: calc(100cqw - 39px); display: grid; place-items: center; min-width: 72px; height: 33px; padding: 0 15px;
  border: 1.5px solid var(--pal-accent, #FFA53C); border-radius: 12px; background: #fff; color: var(--pal-ink, #1B1A18);
  font-family: var(--font-ui), sans-serif; font-size: 14.5px; font-weight: 500; line-height: 1;
  transition: transform 220ms cubic-bezier(.34,1.56,.64,1), background-color 160ms ease;
}
.rm-dr-app:active .rm-dr-add-pill { transform: scale(.9); background: var(--pal-accent, #FFA53C); color: var(--pal-on, #1B1A18); }
.rm-dr-app-name { margin: 0; padding: 0 2px; font-family: var(--font-ui), sans-serif; font-size: 14.5px; font-weight: 500; line-height: 1.28; letter-spacing: -.005em; color: var(--pal-ink, #1B1A18); display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
.rm-dr-app-price { margin-top: 4px; padding: 0 2px; font-family: var(--font-ui), sans-serif; font-size: 14.5px; font-weight: 700; color: var(--pal-ink, #1B1A18); }
@media (min-width: 860px) {
  .rm-dr { gap: 8px; }
  .rm-dr-sec { gap: 12px; }
  .rm-dr-cats, .rm-dr-picks { margin: 0; padding: 4px 2px 12px; scroll-padding-inline: 2px; }
  .rm-dr-cats { grid-auto-columns: calc((100% - 6 * 16px) / 7); gap: 16px; }
  .rm-dr-cat-name { font-size: 11.5px; padding-top: 8px; }
  .rm-dr-picks { grid-auto-columns: calc((100% - 4 * 18px) / 5); gap: 18px; }
  .rm-dr-pick-ph { margin: 10px 10px 0; }
  .rm-dr-pick-body { padding: 10px 14px 14px; gap: 6px; }
  .rm-dr-pick-name { font-size: 16px; }
  .rm-dr-pick-price { font-size: 15px; }
  .rm-dr-view { padding: 7px 16px; font-size: 13px; }
  .rm-dr-picks[data-tiles="app"] { grid-auto-columns: calc((100% - 4 * 18px) / 5); gap: 18px; }
  .rm-dr-app-name, .rm-dr-app-price { font-size: 16px; }
  /* The rows go across the page under the menu card and the sections; the menu card no longer stays put,
     or it would ride over them. */
  .rm-s-grid[data-rows] > .rm-dr { grid-column: 1 / -1; grid-row: 2; }
  .rm-c[data-look="studio"] .rm-s-grid[data-rows] > .rm-s-hero { grid-row: 1; position: relative; top: auto; }
  .rm-s-grid[data-rows] > .rm-s-side { grid-row: 1; grid-column: 2; }
}
@media (hover: hover) and (pointer: fine) {
  .rm-dr-cat:hover, .rm-dr-pick:hover { transform: translateY(-2px); box-shadow: 0 0 0 1px rgba(0,0,0,.03), 0 14px 26px -16px rgba(18,20,24,.4); }
  .rm-dr-pick:hover .rm-dr-view { filter: brightness(1.08); }
  .rm-dr-app:hover .rm-dr-app-img > img { transform: scale(1.07); }
  .rm-dr-app:hover .rm-dr-add-pill { background: var(--pal-accent, #FFA53C); color: var(--pal-on, #1B1A18); }
}

@media (hover: hover) and (pointer: fine) {
  .rm-sc-arrow:hover { background: #fff; transform: scale(1.06); }
  .rm-c[data-look="studio"] .rm-s-cta:hover { filter: brightness(1.06); box-shadow: 0 16px 30px -10px rgba(0,85,212,.8), 0 0 0 1px rgba(255,255,255,.26), inset 0 1px 0 rgba(255,255,255,.36); }
  .rm-c[data-look="studio"] .rm-s-cta:hover .rm-s-cta-go { transform: translateX(3px); }
  .rm-sc-slide:hover .rm-sc-media > img,
  .rm-sc-slide:hover .rm-sc-ph > img[data-ready] { transform: scale(1.04); }
  .rm-c[data-look="studio"] :is(.rm-s-tile, .rm-s-row):hover { transform: translateY(-2px); box-shadow: 0 0 0 1px rgba(18,20,24,.05), 0 18px 30px -22px rgba(18,20,24,.45); }
  .rm-c[data-look="studio"] :is(.rm-s-tile, .rm-s-row):hover :is(.rm-s-go, .rm-s-sq) { background: var(--c-blue); color: var(--c-on-blue, #fff); }
}
/* A cafe in its own colours (data-palette, from lib/cafeLanding.ts: The Hims Cafe's logo yellow and black).
   Its accent fills what Grabbit's blue filled (the menu button, chips, pins, stars, dots, lines), with its on
   colour for the text on them; its ink shade where the accent was text, an icon or a focus ring on white,
   since a light accent can't be read there; tints of its accent for the chips, its paper behind the cards, its
   deep shade for the footer and the places' main button; the section titles as its site has them (centred
   between two short rules, in Figtree). The 3D icons are drawn in its accent (Prop3D reads --pal-accent).
   The bunny stays Grabbit's blue. */
:is(.rm-c, .rm-p)[data-palette] {
  --c-blue: var(--pal-accent);
  --c-on-blue: var(--pal-on);
  --c-blue-ink: var(--pal-ink);
  --c-chip: color-mix(in srgb, var(--pal-accent) 20%, #fff);
  --c-mist: color-mix(in srgb, var(--pal-accent) 11%, #fff);
}
/* Its own menu and a dish's sheet (RamyunMenu, RamyunDishSheet) in its colours too: its ink shade where Grabbit's
   blue was (the tabs' pill, the labels, the focus rings; white reads on it), its paper for the page. */
.rm-root[data-palette] {
  --rm-blue: var(--pal-ink);
  --rm-blue-pale: color-mix(in srgb, var(--pal-accent) 12%, #fff);
  --rm-surface: var(--pal-paper);
  --rm-ink: var(--pal-deep);
}
.rm-menu[data-palette] .rm-bar { background: color-mix(in srgb, var(--pal-paper) 90%, transparent); }
.rm-menu[data-palette] .rm-search:focus-within { box-shadow: 0 0 0 3px color-mix(in srgb, var(--pal-accent) 16%, transparent); }
.rm-c[data-look="studio"][data-palette] { --s-paper: var(--pal-paper); }
.rm-c[data-palette] .rm-b-card[data-hint] { box-shadow: 0 0 0 1.5px color-mix(in srgb, var(--pal-ink) 55%, transparent), 0 22px 34px -24px rgba(18,20,24,.45); }
.rm-c[data-look="studio"][data-palette]:not([data-cover]) .rm-hs-voice { color: color-mix(in srgb, var(--pal-ink) 70%, transparent); }
.rm-c[data-look="studio"][data-palette]:not([data-cover]) .rm-hs-hi { color: color-mix(in srgb, var(--pal-deep) 80%, transparent); }
.rm-c[data-look="studio"][data-palette]:not([data-cover]) .rm-hs-when { color: color-mix(in srgb, var(--pal-deep) 66%, transparent); }
.rm-c[data-look="studio"][data-palette]:not([data-cover]) .rm-hs-when::before { color: color-mix(in srgb, var(--pal-deep) 40%, transparent); }
.rm-c[data-look="studio"][data-palette] .rm-s-cta { border-color: rgba(255,255,255,.22); background: var(--pal-accent); color: var(--pal-on); box-shadow: 0 8px 18px -8px color-mix(in srgb, var(--pal-deep) 50%, transparent), inset 0 1px 0 rgba(255,255,255,.22); }
.rm-c[data-look="studio"][data-palette] .rm-s-cta-ic { color: color-mix(in srgb, var(--pal-on) 88%, transparent); }
.rm-c[data-look="studio"][data-palette] .rm-s-cta-pill { background: color-mix(in srgb, var(--pal-on) 12%, transparent); color: var(--pal-on); }
/* The footer in the deep shade, its name in the accent, as the logo's lettering is. */
.rm-c[data-palette] .rm-s-footer, .rm-c[data-palette] .rm-s-footer-dl > div { background: var(--pal-deep); }
.rm-c[data-palette] .rm-s-footer-title { color: var(--pal-accent); }
/* Straight on the page, which may be the accent itself: its quiet lines in the deep shade, its row icons on a pale tint. */
.rm-c[data-palette] :is(.rm-s-plain-sub, .rm-x-label) { color: color-mix(in srgb, var(--pal-deep) 78%, transparent); }
.rm-c[data-look="studio"][data-palette] .rm-s-row .rm-s-ic { background: var(--c-chip); }
.rm-c[data-palette] .rm-s-title { justify-content: center; gap: 14px; margin: 16px 4px 2px; font-family: var(--font-display), var(--font-ui), sans-serif; font-size: 17px; font-weight: 500; line-height: 1.15; letter-spacing: .05em; text-transform: none; color: #212121; }
.rm-c[data-palette] .rm-s-title::before, .rm-c[data-palette] .rm-s-title::after { content: ''; flex: none; width: 30px; height: 1px; background: rgba(33,33,33,.5); }
@media (min-width: 860px) {
  .rm-c[data-palette] .rm-s-title { font-size: 21px; margin-top: 22px; gap: 18px; }
  .rm-c[data-palette] .rm-s-title::before, .rm-c[data-palette] .rm-s-title::after { width: 40px; }
}
/* A place's main button in the deep shade, not Grabbit's navy. */
.rm-p[data-palette] .rm-p-btn:not(.rm-p-btn-quiet) { background: var(--pal-deep); }
.rm-p[data-palette] :is(.rm-p-note, .rm-p-input):focus { border-color: color-mix(in srgb, var(--pal-ink) 60%, transparent); box-shadow: 0 0 0 3px color-mix(in srgb, var(--pal-accent) 16%, transparent); }
@media (hover: hover) and (pointer: fine) {
  .rm-p[data-palette] .rm-p-btn:not(.rm-p-btn-quiet):not(:disabled):hover { background: color-mix(in srgb, var(--pal-deep) 88%, #fff); }
  .rm-c[data-look="studio"][data-palette] .rm-s-cta:hover { box-shadow: 0 16px 30px -10px color-mix(in srgb, var(--pal-deep) 60%, transparent), 0 0 0 1px rgba(255,255,255,.24), inset 0 1px 0 rgba(255,255,255,.3); }
}
@media (prefers-reduced-motion: reduce) {
  .rm-root *, .rm-root *::before, .rm-root *::after { animation: none !important; transition: none !important; }
  .rm-swap-out { display: none; }
}
`;
