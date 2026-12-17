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
:is(.rm-c, .rm-p) :is(button, a):focus-visible { outline-color: var(--c-blue); }
.rm-c {
  position: relative; isolation: isolate;
  min-height: 100dvh; display: flex; flex-direction: column;
  padding: calc(10px + env(safe-area-inset-top)) 16px 0;
  overflow-x: clip;
}
.rm-vt-logo { display: inline-flex; border-radius: 50%; }

/* Fixed, so it fills the whole window even where the page itself is a centred column. */
.rm-c-bg { position: fixed; inset: 0; z-index: -1; pointer-events: none; background: radial-gradient(90% 55% at 50% 32%, #fff, rgba(255,255,255,0) 72%), var(--c-mist); }
/* The cafe's cover, washed out behind the top of the page and fading into the mist, the place felt
   rather than shown: softened, light enough for the header to read over it. */
.rm-c-cover { position: absolute; inset: 0 0 auto; width: 100%; height: min(52vh, 440px); object-fit: cover; object-position: 50% 42%; opacity: .34; filter: saturate(.8) blur(1.5px); transform: scale(1.04); -webkit-mask-image: linear-gradient(180deg, #000 0%, rgba(0,0,0,.6) 40%, transparent 100%); mask-image: linear-gradient(180deg, #000 0%, rgba(0,0,0,.6) 40%, transparent 100%); }

.rm-c-head { display: flex; align-items: center; gap: 11px; min-height: 48px; }
.rm-c-brand { flex: 1; min-width: 0; display: grid; gap: 2px; text-shadow: 0 0 2px rgba(255,255,255,.7), 0 0 14px rgba(255,255,255,.9); }
.rm-c-brand h1 { margin: 0; font-size: 17px; font-weight: 700; line-height: 1.15; letter-spacing: -.015em; color: var(--c-ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rm-c-status { display: inline-flex; align-items: center; gap: 6px; min-height: 17px; font-size: 12.5px; font-weight: 500; color: var(--c-muted); animation: rm-fade 400ms ease both; }
.rm-c-status i { flex: none; width: 7px; height: 7px; border-radius: 50%; background: var(--c-faint); }
.rm-c-status i[data-open] { background: var(--c-blue); animation: rm-c-beacon 2.4s ease-out infinite; }

/* ── The greeting (first visit) ── */
.rm-g { flex: 1; display: flex; flex-direction: column; justify-content: center; padding-bottom: calc(28px + env(safe-area-inset-bottom)); }
/* The stage takes the height left over, up to a cap, and the bunny's scene is sized from it (container
   units), with room kept above for the speech bubble: on a tall screen the bunny and its welcome stay
   together, centred. */
.rm-c-stage { --scene-h: clamp(150px, calc(100cqh - 76px), 300px); --scene-w: calc(var(--scene-h) * 240 / 260); position: relative; z-index: 2; flex: 1 1 0; min-height: 236px; max-height: 400px; container-type: size; display: flex; flex-direction: column; align-items: center; justify-content: flex-end; touch-action: pan-y; -webkit-user-select: none; user-select: none; }
.rm-c-scene { position: relative; flex: none; width: var(--scene-w); height: var(--scene-h); }
.rm-c-floor { position: absolute; left: -12%; right: -12%; bottom: -3%; height: 20%; border-radius: 50%; background: radial-gradient(closest-side, rgba(15,23,42,.07), transparent); }

/* The bunny, with its speech bubble over its head. */
.rm-c-move { position: absolute; inset: 0; z-index: 2; pointer-events: none; }
.rm-c-mascot { position: absolute; inset: 0; padding: 0; border: 0; border-radius: 42%; background: none; cursor: pointer; pointer-events: auto; transform-origin: 50% 96%; }
.rm-c-mascot:focus-visible { outline-offset: -6px; }
.rm-c-say { position: absolute; z-index: 1; left: -40%; right: -40%; bottom: calc(100% + 14px); display: flex; justify-content: center; transform-origin: 50% 100%; }
.rm-c-say > .rm-swap { align-items: end; justify-items: center; }
.rm-c-bubble { position: relative; margin: 0; max-width: min(300px, calc(100vw - 40px)); min-height: 46px; display: grid; place-items: center; padding: 11px 18px; border-radius: 18px; background: #fff; color: var(--c-ink); font-size: 15px; font-weight: 700; line-height: 1.35; letter-spacing: -.005em; text-align: center; box-shadow: 0 0 0 1px var(--c-line), 0 14px 28px -16px rgba(15,23,42,.32); }
.rm-c-bubble::after { content: ''; position: absolute; left: 50%; bottom: -6px; width: 15px; height: 15px; background: #fff; border-right: 1px solid var(--c-line); border-bottom: 1px solid var(--c-line); border-radius: 0 0 4px 0; transform: translateX(-50%) rotate(45deg); }
/* A line is typed out letter by letter (Said); a word never breaks across lines. */
.rm-c-word { display: inline-block; white-space: nowrap; }
.rm-c-ch { display: inline-block; animation: rm-c-ch 320ms var(--c-spring) both; animation-delay: calc(120ms + var(--c) * 26ms); }

.rm-g-copy { flex: none; margin-top: 14px; text-align: center; }
.rm-g-copy h2 { margin: 0; font-size: clamp(24px, 7vw, 29px); font-weight: 700; line-height: 1.12; letter-spacing: -.03em; color: var(--c-ink); text-wrap: balance; }
.rm-g-copy p { margin: 8px auto 0; max-width: 36ch; font-size: 15px; font-weight: 500; line-height: 1.45; color: var(--c-muted); text-wrap: pretty; display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden; }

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
/* Centred in the room the screen has to spare, between the header and the wordmark (whose auto margins share it). */
.rm-hs { position: relative; flex: none; height: calc(var(--hw) * 222 / 240); margin-top: auto; }
.rm-hs-host { position: absolute; left: 16px; bottom: 0; width: var(--hw); aspect-ratio: 240 / 222; padding: 0; border: 0; background: none; cursor: pointer; overflow: hidden; -webkit-user-select: none; user-select: none; }
.rm-hs-host:focus-visible { outline-offset: 2px; }
:is(.rm-hs-host, .rm-place-bunny) { display: flow-root; }
:is(.rm-hs-host, .rm-place-bunny) > .rm-m { height: auto; aspect-ratio: 240 / 260; margin-top: 10%; }
/* What it says, beside it: a question once it has landed, now and then something else for a moment. */
.rm-hs-say { position: absolute; left: calc(16px + var(--hw) + 4px); right: 0; bottom: 12px; display: flex; pointer-events: none; }
/* The width there is to the screen's edge, so a longer line wraps rather than running off it. */
.rm-hs-say > .rm-swap { flex: 1; min-width: 0; align-items: end; justify-items: start; }
.rm-hs-say .rm-swap-pop > * { transform-origin: 0 80%; }
.rm-hs-bubble { position: relative; margin: 0; width: fit-content; max-width: 100%; padding: 8px 13px 9px; border-radius: 16px; background: #fff; color: var(--c-ink); font-size: 14.5px; font-weight: 700; line-height: 1.3; letter-spacing: -.005em; text-wrap: pretty; box-shadow: 0 0 0 1px var(--c-line), 0 12px 24px -16px rgba(15,23,42,.3); }
.rm-hs-bubble::before { content: ''; position: absolute; left: -5px; bottom: 12px; width: 10px; height: 10px; background: #fff; border-left: 1px solid var(--c-line); border-bottom: 1px solid var(--c-line); border-radius: 0 0 0 3px; transform: rotate(45deg); }
.rm-hs-hi { display: block; margin-bottom: 2px; font-size: 11.5px; font-weight: 700; letter-spacing: .01em; color: var(--c-blue); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rm-hs-when { color: var(--c-muted); font-weight: 600; letter-spacing: 0; animation: rm-fade 500ms ease both; }
.rm-hs-when::before { content: '·'; margin: 0 5px; color: var(--c-faint); }

.rm-b-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; }
/* A card opens its page wherever it is tapped: its main button (.rm-b-open) stretches over the whole card,
   and what else it holds (the section photos, Copy, the stars) sits above that. */
.rm-b-card { position: relative; isolation: isolate; display: flex; flex-direction: column; align-items: flex-start; gap: 8px; min-width: 0; padding: 12px 12px 13px; border-radius: 20px; background: #fff; box-shadow: var(--c-shadow); -webkit-user-select: none; user-select: none; transition: transform 220ms var(--rm-ease), box-shadow 220ms ease; }
.rm-b-card[data-hint] { transform: translateY(-3px); box-shadow: 0 0 0 1.5px rgba(0,85,212,.22), 0 2px 4px rgba(15,23,42,.04), 0 24px 36px -24px rgba(15,23,42,.4); transition: transform 520ms var(--c-spring), box-shadow 300ms ease; }
.rm-b-card:has(.rm-b-open:active) { transform: scale(.98); transition-duration: 120ms; }
.rm-b-head { align-self: stretch; display: flex; align-items: center; gap: 9px; min-width: 0; }
.rm-b-chip { position: relative; flex: none; width: 30px; height: 30px; border-radius: 10px; display: grid; place-items: center; background: var(--c-chip); color: var(--c-blue); transition: background-color 240ms ease, color 240ms ease, transform 480ms var(--c-spring); }
/* A brand's mark stands on its own, in its own colours, in place of the chip: Instagram's is a tile already. */
.rm-b-chip[data-brand] { background: none; }
.rm-b-chip > svg { width: 100%; height: 100%; }
.rm-b-card-google .rm-b-chip > svg { width: 80%; height: 80%; }
.rm-b-card[data-hint] .rm-b-chip { transform: rotate(-6deg) scale(1.06); }
.rm-b-card[data-hint] .rm-b-chip:not([data-brand]) { background: var(--c-blue); color: #fff; }
.rm-b-label { margin: 0; min-width: 0; font-size: 15.5px; font-weight: 700; line-height: 1.2; letter-spacing: -.015em; color: var(--c-ink); }
.rm-b-open { padding: 0; border: 0; background: none; font: inherit; color: inherit; letter-spacing: inherit; text-align: left; text-decoration: none; cursor: pointer; }
.rm-b-open::after { content: ''; position: absolute; inset: 0; z-index: 1; }
/* Keyboard focus on a card's name rings the whole card, which is what it opens. */
@supports selector(:has(*)) {
  .rm-b-card:not(.rm-b-card-menu):has(.rm-b-open:focus-visible) { outline: 2.5px solid var(--c-blue); outline-offset: 3px; }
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
.rm-b-tile:focus-visible .rm-b-tile-ph { outline: 2.5px solid var(--c-blue); outline-offset: 2px; }
.rm-b-tile-label { font-size: 12.5px; font-weight: 700; line-height: 1.2; color: var(--c-ink); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.rm-b-cta { align-self: stretch; margin-top: auto; display: flex; align-items: center; justify-content: center; gap: 8px; height: 46px; padding: 0 18px; border-radius: 14px; background: var(--c-blue); color: #fff; font-size: 15px; font-weight: 700; letter-spacing: -.005em; text-align: center; box-shadow: 0 10px 18px -12px rgba(0,85,212,.75); transition: background-color 200ms ease, box-shadow 200ms ease; }
.rm-b-cta:active { background: #0047B3; }
.rm-b-card-menu[data-hint] .rm-b-cta { animation: rm-b-nudge 1.2s ease-out 2; }

/* The other cards: a quieter button. Only Wi-Fi's (copy the password) is one; elsewhere it's the look of
   one (.rm-b-go), the card's name being the button. */
.rm-b-act { align-self: stretch; margin-top: auto; display: flex; align-items: center; justify-content: center; gap: 6px; height: 36px; padding: 0 8px; border: 0; border-radius: 11px; background: var(--c-chip); color: var(--c-blue); font-size: 13px; font-weight: 700; white-space: nowrap; transition: background-color 200ms ease, color 200ms ease, transform 160ms var(--rm-ease); }
.rm-b-copy { position: relative; z-index: 2; cursor: pointer; }
.rm-b-copy:active { transform: scale(.96); }
.rm-b-copy[data-done] { background: var(--c-blue); color: #fff; }
.rm-b-copy[data-done] .rm-ic { animation: rm-p-tick 420ms var(--c-spring); }
.rm-b-card[data-hint] .rm-b-act { background: var(--c-blue); color: #fff; }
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

@media (max-width: 859px) {
  /* Four sections fit across a phone: the fifth is a scroll away, in the menu. */
  .rm-b-tiles > li:nth-child(n+5) { display: none; }
}
/* Short phones: tighter, so the whole bento still fits on one screen. */
@media (max-width: 859px) and (max-height: 700px) {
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
}
/* Tall phones: a bigger host, and more room around the cards. */
@media (max-width: 859px) and (min-height: 820px) {
  .rm-b { --hw: 94px; }
  .rm-hs-say { bottom: 16px; }
  .rm-hs-bubble { font-size: 15.5px; padding: 9px 15px 10px; }
  .rm-hs-hi { font-size: 12px; }
  .rm-b-grid { gap: 12px; }
  .rm-b-card { gap: 10px; padding: 14px 14px 15px; }
  .rm-b-card-menu { gap: 14px; padding: 16px; }
  .rm-b-cta { height: 50px; }
  .rm-b-act { height: 38px; }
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
.rm-p-copy .rm-ic { color: var(--c-blue); transition: color 200ms ease; }
.rm-p-copy:active { transform: scale(.95); }
.rm-p-copy[data-done] { background: var(--c-ink); color: #fff; }
.rm-p-copy[data-done] .rm-ic { color: #fff; animation: rm-p-tick 420ms var(--c-spring); }
.rm-p-steps { list-style: none; margin: 22px 0 0; padding: 0 4px; display: grid; gap: 12px; }
.rm-p-steps li { display: flex; align-items: center; gap: 12px; font-size: 14.5px; font-weight: 500; line-height: 1.4; color: var(--c-text); }
.rm-p-steps li > span:first-child { flex: none; width: 26px; height: 26px; border-radius: 50%; display: grid; place-items: center; background: var(--c-chip); color: var(--c-blue); font-size: 12.5px; font-weight: 700; }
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
.rm-p-hours .rm-ic { color: var(--c-blue); }
.rm-p-main > .rm-p-actions { margin-top: 22px; }

/* Games: the games themselves, under the bunny. */
.rm-p-games { margin-top: 20px; }
.rm-p-loading { height: 360px; border-radius: 22px; background: linear-gradient(100deg, var(--c-mist) 30%, #FBFCFE 50%, var(--c-mist) 70%) 0 0 / 300% 100%; animation: rm-p-shimmer 1.4s linear infinite; }

/* Desktop: the greeting puts the bunny on the left and its welcome on the right; the bento puts the menu
   on the left half and the other cards two by two on the right; a place's page puts its bunny on the left. */
@media (min-width: 860px) {
  .rm-c { padding: 22px clamp(24px, 5vw, 64px) 0; }
  .rm-c-head, .rm-g, .rm-b { width: 100%; max-width: 1120px; margin-left: auto; margin-right: auto; }
  .rm-c-head { min-height: 52px; }
  .rm-c-brand h1 { font-size: 19px; }

  .rm-g { flex-direction: row; align-items: center; gap: clamp(28px, 5vw, 80px); padding-bottom: 48px; }
  .rm-c-stage { --scene-h: clamp(240px, calc(100cqh - 96px), 480px); flex: 1.1 1 0; align-self: stretch; min-height: 420px; max-height: none; justify-content: center; padding-top: 64px; }
  .rm-c-bubble { font-size: 16.5px; padding: 13px 22px; border-radius: 20px; }
  .rm-g-copy { flex: 1 1 0; max-width: 470px; margin-top: 0; text-align: left; }
  .rm-g-copy h2 { font-size: clamp(38px, 3.7vw, 50px); line-height: 1.05; }
  .rm-g-copy p { margin: 14px 0 0; font-size: 17px; -webkit-line-clamp: 4; }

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
  .rm-c-head, .rm-g, .rm-b { max-width: 1320px; }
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
  .rm-b-card:hover .rm-b-chip:not([data-brand]) { background: var(--c-blue); color: #fff; }
  .rm-b-card:hover .rm-b-go { background: var(--c-blue); color: #fff; }
  .rm-b-card:hover .rm-b-go .rm-ic { transform: translateX(3px); }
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

/* The greeting, first moments only (GREET_MS in RamyunHome), quick: the bunny pops up and the page gathers
   round it and its hi comes up. */
.rm-intro .rm-c-bg { animation: rm-fade 300ms ease backwards; }
.rm-intro .rm-c-head { animation: rm-c-rise 360ms var(--rm-ease) 40ms backwards; }
.rm-intro .rm-c-mascot { animation: rm-c-enter 480ms cubic-bezier(.34,1.36,.5,1) backwards; }
.rm-intro .rm-c-floor { animation: rm-c-floor 420ms var(--rm-ease) 40ms backwards; }
.rm-intro .rm-c-say { animation: rm-c-pop 300ms var(--c-spring) 160ms backwards; }
.rm-intro .rm-g-copy { animation: rm-c-rise 380ms var(--rm-ease) 80ms backwards; }
/* Into the bento without view transitions: the cards rise in one after another. */
.rm-b-enter .rm-hs { animation: rm-c-rise 320ms var(--rm-ease) backwards; }
.rm-b-enter .rm-b-card { animation: rm-b-card-in 420ms var(--c-glide) backwards; animation-delay: calc(40ms + var(--i) * 50ms); }

@keyframes rm-c-rise { from { opacity: 0; transform: translateY(16px); } }
@keyframes rm-c-pop { from { opacity: 0; transform: translateY(8px) scale(.6); } }
@keyframes rm-c-enter { from { opacity: 0; transform: translateY(12%) scale(.72); } }
@keyframes rm-c-floor { from { opacity: 0; transform: scale(.4); } }
@keyframes rm-c-beacon { 0% { box-shadow: 0 0 0 0 rgba(0,85,212,.45); } 70%, 100% { box-shadow: 0 0 0 7px rgba(0,85,212,0); } }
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
html[data-rm-vt="greet"] .rm-c-head { view-transition-name: rm-head; }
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
@media (prefers-reduced-motion: reduce) {
  .rm-root *, .rm-root *::before, .rm-root *::after { animation: none !important; transition: none !important; }
  .rm-swap-out { display: none; }
}
`;
