'use client';
/**
 * The New Year touch on a cafe's pages (the user's ask, 2027-01-01): soft snow over every screen, and a wish here and there
 * where the page already speaks (the mascot's hello, the menu's greeting, the top picks, an empty cart). A cafe has it
 * through `newYear` in lib/cafeLanding, the last day it shows: after that it's gone by itself.
 * The wishes sit beside the lines they stand in for: search for NewYearContext and useNewYear.
 *
 * The snow is CSS alone. A flake falls, sways and turns as animations the browser runs off the page's own thread, so it
 * stays smooth while the 3D starts, and a hidden tab costs nothing. Taps go through it, it's put away while a sheet is open,
 * and there's none of it for a guest who has asked for less motion.
 */
import { createContext, useEffect, useState, type CSSProperties } from 'react';
import { newYearOn } from '@/lib/cafeLanding';

/** The year being wished on this page, else null. */
export const NewYearContext = createContext<number | null>(null);

/** The year to wish (newYearOn), once the page is up: one kept from before the last day shouldn't wish it after. */
export function useNewYear(last: string | undefined) {
  const [year, setYear] = useState<number | null>(null);
  useEffect(() => setYear(newYearOn(last, Date.now())), [last]);
  return year;
}

const part = (n: number) => n - Math.floor(n);
/**
 * Small soft flakes, and every sixth a crystal, nearer. Spread evenly rather than at random (two steps of the plane's
 * golden ratio: across, and how far down it has come), so the first few cover a phone as well as all of them a desktop.
 */
const FLAKES = Array.from({ length: 46 }, (_, i) => {
  const crystal = i % 6 === 3;
  const near = crystal ? 1 : part(i * 0.618);
  const falls = crystal ? 13 + part(i * 0.53) * 4 : 22 - near * 8;
  const style = {
    '--x': `${(part(0.5 + i * 0.7549) * 100).toFixed(1)}%`,
    '--s': `${(crystal ? 11 + part(i * 0.37) * 5 : 3.5 + near * 4).toFixed(1)}px`,
    '--t': `${falls.toFixed(1)}s`,
    '--d': `${(-part(0.5 + i * 0.5698) * falls).toFixed(1)}s`,
    '--w': `${(3.2 + part(i * 0.41) * 2.4).toFixed(1)}s`,
  } as CSSProperties;
  return { crystal, style };
});

/** The snow, over the page. One per page. */
export function Snowfall() {
  return (
    <div className="ny-snow" aria-hidden="true">
      <style>{SNOW_CSS}</style>
      {FLAKES.map((f, i) => (
        <i key={i} data-crystal={f.crystal ? '' : undefined} style={f.style} />
      ))}
    </div>
  );
}

// A template literal: never put a backtick in these comments.
const SNOW_CSS = `
/* Over the page and its title bars, under the cart's pay bar (35) and the menu's tab bar and sheets (50 and up). Its blue-grey shows on the white page, and reads as white on the
   dark header and the photos. */
.ny-snow { position: fixed; inset: 0; z-index: 30; overflow: hidden; pointer-events: none; contain: strict; transition: opacity .3s ease; animation: ny-in 1.4s ease backwards; }
.ny-snow > i {
  position: absolute; left: var(--x); top: -20px; width: var(--s); height: var(--s);
  background: radial-gradient(closest-side, #D3E0EC 52%, rgba(211,224,236,0));
  animation: ny-fall var(--t) linear var(--d) infinite, ny-sway var(--w) ease-in-out var(--d) infinite alternate;
}
.ny-snow > i[data-crystal] {
  background: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23B4C9DD' stroke-width='1.7' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath id='a' d='M12 12V2M9.5 3.6 12 6l2.5-2.4'/%3E%3Cuse href='%23a' transform='rotate(60 12 12)'/%3E%3Cuse href='%23a' transform='rotate(120 12 12)'/%3E%3Cuse href='%23a' transform='rotate(180 12 12)'/%3E%3Cuse href='%23a' transform='rotate(240 12 12)'/%3E%3Cuse href='%23a' transform='rotate(300 12 12)'/%3E%3C/svg%3E") center / contain no-repeat;
  animation: ny-fall var(--t) linear var(--d) infinite, ny-sway var(--w) ease-in-out var(--d) infinite alternate, ny-turn 24s linear infinite;
}
.ny-snow > i[data-crystal]:nth-child(even) { animation-direction: normal, alternate, reverse; }
@keyframes ny-in { from { opacity: 0; } }
@keyframes ny-fall { to { translate: 0 calc(100vh + 40px); } }
@keyframes ny-sway { from { transform: translateX(-9px); } to { transform: translateX(9px); } }
@keyframes ny-turn { to { rotate: 1turn; } }
html:has([aria-modal="true"]) .ny-snow { opacity: 0; }
/* The wish on the landing's welcome: under the mascot, in the hand it speaks in once it's over the menu card. */
.rm-g:has(> .ny-wish) { --g-h: clamp(190px, 36vh, 330px); }
.rm-g:has(> .ny-wish) > * { grid-area: 1 / 1; }
.ny-wish { margin: calc(var(--g-h) + 62px) 0 0; font-family: var(--font-caveat), var(--font-ui), cursive; font-size: 38px; font-weight: 700; line-height: 1; white-space: nowrap; color: var(--pal-ink, #1B1A18); rotate: -2deg; animation: ny-wish .6s cubic-bezier(.34, 1.4, .64, 1) backwards; }
@keyframes ny-wish { from { opacity: 0; transform: translateY(12px) scale(.94); } }
@media (min-width: 860px) {
  .rm-g:has(> .ny-wish) { --g-h: clamp(260px, 44vh, 440px); }
  .ny-wish { font-size: 54px; margin-top: calc(var(--g-h) + 84px); }
}
@media (max-width: 699px) { .ny-snow > i:nth-of-type(n + 25) { display: none; } }
@media (prefers-reduced-motion: reduce) { .ny-snow { display: none; } .ny-wish { animation: none; } }
`;
