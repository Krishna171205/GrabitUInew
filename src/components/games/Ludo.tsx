'use client';
import { useEffect, useState, type CSSProperties } from 'react';
import { ludoAiPick, ludoApply, ludoMoves, ludoWon, LUDO_HOME, LUDO_SAFE } from './logic';
import { btn, btnQuiet, INK, LINE, table } from './theme';

// Ludo's own jewel tones, not the cafe skin: the board needs four seats you can tell apart.
const COLOURS = ['#C8372D', '#1F8A4C', '#E9A100', '#2D5BD0'];
const DEEP = ['#8E2219', '#135C32', '#A87200', '#1C3C93'];
const NAMES = ['You', 'Green', 'Yellow', 'Blue'];
const IVORY = '#FFFCF4';
const SEAM = '#E3DACB';
const WALNUT = '#4A2F20';
const ARROWS = ['→', '↓', '←', '↑'];

// Geometry on a 15x15 grid as [row, col]. Track square 0 is red's start; play runs clockwise.
type RC = [number, number];
const TRACK: RC[] = ([
  [6, 1, 0, 1, 5], [5, 6, -1, 0, 6], [0, 7, 0, 1, 2], [1, 8, 1, 0, 5], [6, 9, 0, 1, 6], [7, 14, 1, 0, 2],
  [8, 13, 0, -1, 5], [9, 8, 1, 0, 6], [14, 7, 0, -1, 2], [13, 6, -1, 0, 5], [8, 5, 0, -1, 6], [7, 0, -1, 0, 2],
] as const).flatMap(([r, c, dr, dc, n]) => Array.from({ length: n }, (_, k): RC => [r + dr * k, c + dc * k]));
/** Turns red's geometry into another seat's: a quarter turn clockwise per seat. */
const rot = ([r, c]: RC, seat: number): RC => (seat ? rot([c, 14 - r], seat - 1) : [r, c]);
const BASE_SLOTS: RC[] = [[1.5, 1.5], [1.5, 3.5], [3.5, 1.5], [3.5, 3.5]];
const BASE_CORNER: RC[] = [[0, 0], [0, 9], [9, 9], [9, 0]];

function tokenCell(seat: number, p: number, i: number): RC {
  if (p < 0) return rot(BASE_SLOTS[i], seat);
  if (p <= 50) return TRACK[(seat * 13 + p) % 52];
  return rot([7, p === LUDO_HOME ? 6 : p - 50], seat);
}

const pct = (n: number) => `${(n / 15) * 100}%`;
const box = (r: number, c: number, h = 1, w = 1): CSSProperties => ({ position: 'absolute', top: pct(r), left: pct(c), width: pct(w), height: pct(h), boxSizing: 'border-box' });

const freshTokens = () => [0, 1, 2, 3].map(() => [-1, -1, -1, -1]);
const PIPS: Record<number, number[]> = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const HOP_MS = 130;
const CSS = `
@keyframes ludo-tumble { 0% { transform: translateY(0) rotate(0) } 25% { transform: translateY(-18%) rotate(100deg) scale(.9) } 50% { transform: translateY(0) rotate(190deg) } 75% { transform: translateY(-9%) rotate(290deg) scale(.95) } 100% { transform: translateY(0) rotate(360deg) } }
@keyframes ludo-land { 0% { transform: scale(1.18) } 60% { transform: scale(.94) } 100% { transform: scale(1) } }
@keyframes ludo-ready { 0%, 100% { box-shadow: 0 0 0 0 rgba(255,255,255,.55) } 50% { box-shadow: 0 0 0 7px rgba(255,255,255,0) } }
@keyframes ludo-bob { 50% { transform: translateY(-16%) } }
@keyframes ludo-ring { 50% { box-shadow: 0 0 0 4px var(--ring) } }
@media (prefers-reduced-motion: reduce) { .ludo-anim, .ludo-anim * { animation: none !important } }`;

/** Upright pawn, drawn so its foot sits at the bottom of the box. */
function Pawn({ seat }: { seat: number }) {
  return (
    <svg viewBox="0 0 24 30" width="100%" height="100%" aria-hidden style={{ display: 'block', overflow: 'visible' }}>
      <ellipse cx="12" cy="27.2" rx="8.5" ry="2.4" fill="rgba(0,0,0,.3)" />
      <path d="M4.2 26.5Q4.2 19.5 9.6 15.2h4.8q5.4 4.3 5.4 11.3z" fill={COLOURS[seat]} stroke="#fff" strokeWidth="1.6" strokeLinejoin="round" />
      <path d="M4.2 26.5h15.6" stroke={DEEP[seat]} strokeWidth="2.2" />
      <circle cx="12" cy="9.6" r="6.2" fill={COLOURS[seat]} stroke="#fff" strokeWidth="1.6" />
      <ellipse cx="9.8" cy="7.6" rx="2.3" ry="1.6" fill="#fff" opacity=".65" />
    </svg>
  );
}

/** You are red against the cafe's players. Tap the die in the middle, then a bobbing pawn. */
export default function Ludo() {
  const [seats, setSeats] = useState<number[]>([0, 2]);
  const [g, setG] = useState({ tokens: freshTokens(), turn: 0, roll: null as number | null });
  const [face, setFace] = useState(6);
  const [rolling, setRolling] = useState(false);
  const [hop, setHop] = useState<{ seat: number; i: number; p: number } | null>(null);
  const busy = rolling || hop != null;
  const winner = seats.find((s) => ludoWon(g.tokens[s]));
  const moves = g.roll && !busy ? ludoMoves(g.tokens, g.turn, g.roll) : [];
  const mine = g.turn === 0;
  const nextSeat = (s: number) => seats[(seats.indexOf(s) + 1) % seats.length];

  const start = (s: number[]) => { setSeats(s); setG({ tokens: freshTokens(), turn: 0, roll: null }); };
  const roll = () => {
    setRolling(true);
    const spin = setInterval(() => setFace(1 + Math.floor(Math.random() * 6)), 75);
    setTimeout(() => {
      clearInterval(spin);
      const v = 1 + Math.floor(Math.random() * 6);
      setFace(v);
      setRolling(false);
      setG((cur) => ({ ...cur, roll: v }));
    }, 700);
  };
  /** Walks the pawn one square at a time, then applies the move (captures land at the end). */
  const move = (seat: number, i: number) => {
    const r = g.roll!, from = g.tokens[seat][i];
    const steps = from < 0 ? [0] : Array.from({ length: r }, (_, k) => from + k + 1);
    steps.forEach((p, k) => setTimeout(() => setHop({ seat, i, p }), k * HOP_MS));
    setTimeout(() => {
      setHop(null);
      setG((cur) => {
        const res = ludoApply(cur.tokens, seat, i, r);
        return { tokens: res.tokens, turn: res.again ? seat : nextSeat(seat), roll: null };
      });
    }, steps.length * HOP_MS);
  };

  useEffect(() => {
    if (winner !== undefined || busy) return;
    const after = (fn: () => void, ms: number) => { const t = setTimeout(fn, ms); return () => clearTimeout(t); };
    if (g.roll == null) return mine ? undefined : after(roll, 550);
    if (!ludoMoves(g.tokens, g.turn, g.roll).length) return after(() => setG((cur) => ({ ...cur, turn: nextSeat(cur.turn), roll: null })), 1000);
    if (!mine) return after(() => move(g.turn, ludoAiPick(g.tokens, g.turn, g.roll!)), 450);
  }); // ponytail: runs every render on purpose, each branch is guarded and cleans its own timer

  const status = winner !== undefined ? ''
    : rolling ? (mine ? 'Rolling...' : `${NAMES[g.turn]} is rolling`)
    : g.roll && !busy && !moves.length ? `${mine ? 'You' : NAMES[g.turn]} rolled ${g.roll}, no move`
    : mine ? (g.roll ? (hop ? 'Moving...' : g.roll === 6 ? 'A six! Pick a pawn' : 'Pick a pawn to move') : 'Your turn, tap the die')
    : `${NAMES[g.turn]} is thinking`;

  // Pawns sharing a cell shrink and fan out so each stays tappable.
  const groups = new Map<string, number>();
  seats.forEach((seat) => g.tokens[seat].forEach((q, i) => { const k = tokenCell(seat, q, i).join(); groups.set(k, (groups.get(k) ?? 0) + 1); }));
  const placed = new Map<string, number>();
  const pawns = seats.flatMap((seat) => g.tokens[seat].map((q, i) => {
    const moving = hop?.seat === seat && hop.i === i;
    const p = moving ? hop.p : q;
    const [r, c] = tokenCell(seat, p, i);
    const k = `${r},${c}`;
    const n = moving ? 0 : placed.get(k) ?? 0;
    if (!moving) placed.set(k, n + 1);
    const crowd = moving ? 1 : groups.get(tokenCell(seat, q, i).join()) ?? 1;
    return { seat, i, p, r, c, n, crowd, moving };
  })).sort((a, b) => a.r - b.r);
  const canRoll = mine && g.roll == null && !busy && winner === undefined;

  const chip = (seat: number) => {
    const home = g.tokens[seat].filter((p) => p === LUDO_HOME).length;
    const active = seat === g.turn && winner === undefined;
    return (
      <div key={seat} className="ludo-anim" style={{
        display: 'flex', alignItems: 'center', gap: 8, padding: '5px 10px 5px 5px', borderRadius: 999, minWidth: 0,
        background: active ? 'rgba(255,255,255,.16)' : 'rgba(255,255,255,.06)', color: '#fff', opacity: seats.includes(seat) ? 1 : 0,
        flexDirection: seat === 1 || seat === 2 ? 'row-reverse' : 'row', ['--ring' as string]: COLOURS[seat],
        boxShadow: active ? `0 0 0 2px ${COLOURS[seat]}` : 'none', animation: active ? 'ludo-ring 1.1s ease-in-out infinite' : undefined,
      }}>
        <span style={{ width: 26, height: 32, flex: 'none', padding: '2px 3px' }}><Pawn seat={seat} /></span>
        <span style={{ display: 'grid', lineHeight: 1.15, textAlign: seat === 1 || seat === 2 ? 'right' : 'left' }}>
          <b style={{ fontSize: 13 }}>{NAMES[seat]}</b>
          <span style={{ fontSize: 11, opacity: 0.75 }}>{home}/4 home</span>
        </span>
      </div>
    );
  };

  return (
    <div style={{ textAlign: 'center' }}>
      <style>{CSS}</style>
      <div style={table}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginBottom: 10 }}>{chip(0)}{chip(1)}</div>

        <div style={{ position: 'relative', width: 'min(100%, 360px)', aspectRatio: '1', margin: '0 auto', padding: 7, boxSizing: 'border-box', borderRadius: 16, background: `var(--gm-wood, linear-gradient(145deg, #6B4630, ${WALNUT} 55%, #2E1D14))`, boxShadow: '0 14px 26px rgba(0,0,0,.45), inset 0 1px 0 rgba(255,255,255,.18)' }}>
          <div style={{ position: 'relative', width: '100%', height: '100%', background: IVORY, borderRadius: 9, overflow: 'hidden' }}>
            {BASE_CORNER.map(([r, c], s) => (
              <div key={`b${s}`} style={{ ...box(r, c, 6, 6), background: `linear-gradient(145deg, ${COLOURS[s]}, ${DEEP[s]})`, padding: pct(0.75), filter: seats.includes(s) ? undefined : 'grayscale(.85) opacity(.55)' }}>
                <div style={{ position: 'relative', width: '100%', height: '100%', background: IVORY, borderRadius: '16%', boxShadow: 'inset 0 2px 5px rgba(0,0,0,.18)' }}>
                  {BASE_SLOTS.map(([sr, sc], k) => (
                    <span key={k} style={{ position: 'absolute', width: '30%', height: '30%', top: `${((sr - 0.925) / 4.5) * 100}%`, left: `${((sc - 0.925) / 4.5) * 100}%`, borderRadius: '50%', background: COLOURS[s], opacity: 0.2, boxShadow: `inset 0 2px 3px ${DEEP[s]}` }} />
                  ))}
                </div>
              </div>
            ))}
            {TRACK.map(([r, c], sq) => {
              const startOf = sq % 13 === 0 ? sq / 13 : -1;
              const star = LUDO_SAFE.includes(sq) && startOf < 0;
              return (
                <div key={`t${sq}`} style={{ ...box(r, c), border: `0.5px solid ${SEAM}`, background: startOf >= 0 ? COLOURS[startOf] : IVORY, display: 'grid', placeItems: 'center', fontSize: 11, fontWeight: 900, color: startOf >= 0 ? '#fff' : COLOURS[Math.floor(sq / 13)] }}>
                  {startOf >= 0 ? ARROWS[startOf] : star ? '★' : ''}
                </div>
              );
            })}
            {[0, 1, 2, 3].flatMap((s) => [1, 2, 3, 4, 5].map((k) => {
              const [r, c] = rot([7, k], s);
              return <div key={`h${s}${k}`} style={{ ...box(r, c), border: `0.5px solid ${DEEP[s]}`, background: COLOURS[s] }} />;
            }))}
            <div style={{ ...box(6, 6, 3, 3), background: `conic-gradient(from -45deg, ${COLOURS[1]} 0 90deg, ${COLOURS[2]} 0 180deg, ${COLOURS[3]} 0 270deg, ${COLOURS[0]} 0)` }} />
            <div style={{ ...box(6, 6, 3, 3), background: 'radial-gradient(circle, rgba(255,255,255,.28), transparent 70%)' }} />

            {pawns.map(({ seat, i, p, r, c, n, crowd, moving }) => {
              const can = mine && seat === 0 && winner === undefined && moves.includes(i);
              const scale = crowd > 1 ? 0.72 : 1;
              const dx = crowd > 1 ? (n % 2 ? 0.22 : -0.22) : 0, dy = crowd > 2 ? (n > 1 ? 0.2 : -0.2) : 0;
              return (
                <button
                  key={`k${seat}${i}`}
                  className="ludo-anim"
                  aria-label={`${seat ? NAMES[seat] : 'Your'} pawn ${i + 1}, ${p < 0 ? 'in base' : p === LUDO_HOME ? 'home' : `${p} steps out`}`}
                  disabled={!can}
                  onClick={() => move(0, i)}
                  style={{
                    position: 'absolute', top: pct(r + 0.5 + dy), left: pct(c + 0.5 + dx), width: pct(0.9 * scale), height: pct(1.12 * scale),
                    marginLeft: `-${pct(0.45 * scale)}`, marginTop: `-${pct(0.86 * scale)}`, padding: 0, border: 'none', background: 'none',
                    cursor: can ? 'pointer' : 'default', touchAction: 'manipulation', zIndex: moving ? 30 : can ? 20 : 10 + Math.round(r),
                    transition: `top ${HOP_MS}ms cubic-bezier(.3,.7,.4,1), left ${HOP_MS}ms cubic-bezier(.3,.7,.4,1)`,
                  }}
                >
                  <span style={{ display: 'block', width: '100%', height: '100%', animation: can ? 'ludo-bob .75s ease-in-out infinite' : undefined, filter: can ? 'drop-shadow(0 0 3px #fff) drop-shadow(0 0 2px #fff)' : undefined }}>
                    <Pawn seat={seat} />
                  </span>
                </button>
              );
            })}

            <button
              key={rolling ? 'spin' : `land${face}${g.turn}`}
              className="ludo-anim"
              aria-label={rolling ? 'Rolling' : g.roll ? `Rolled ${g.roll}` : canRoll ? 'Roll the die' : 'Die'}
              disabled={!canRoll}
              onClick={roll}
              style={{
                ...box(6.5, 6.5, 2, 2), zIndex: 40, padding: 5, borderRadius: '24%', cursor: canRoll ? 'pointer' : 'default', touchAction: 'manipulation',
                background: 'linear-gradient(150deg, #FFFFFF 30%, #ECE6DA)', border: 'none',
                boxShadow: `inset -2px -3px 0 rgba(0,0,0,.07), 0 4px 0 #CFC6B5, 0 8px 12px rgba(0,0,0,.35), 0 0 0 3px ${COLOURS[g.turn]}`,
                display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gridTemplateRows: 'repeat(3, 1fr)', placeItems: 'center',
                animation: rolling ? 'ludo-tumble .35s linear infinite' : canRoll ? 'ludo-ready 1.2s ease-out infinite' : 'ludo-land .3s ease-out',
              }}
            >
              {Array.from({ length: 9 }, (_, k) => (
                <span key={k} style={{ display: 'block', width: face === 1 ? '95%' : '66%', height: face === 1 ? '95%' : '66%', borderRadius: '50%', background: !PIPS[face].includes(k) ? 'transparent' : face === 1 ? 'radial-gradient(circle at 35% 35%, #E5584C, #9E2018)' : 'radial-gradient(circle at 35% 35%, #4A4A4A, #111)' }} />
              ))}
            </button>

            {winner !== undefined && (
              <div style={{ position: 'absolute', inset: 0, zIndex: 50, display: 'grid', placeContent: 'center', gap: 12, background: 'rgba(0,0,0,.6)', color: '#fff', backdropFilter: 'blur(2px)' }}>
                <span style={{ width: 54, height: 66, margin: '0 auto' }}><Pawn seat={winner} /></span>
                <b style={{ fontSize: 26 }}>{winner === 0 ? 'You win!' : `${NAMES[winner]} wins`}</b>
                <button style={btn} onClick={() => start(seats)}>Play again</button>
              </div>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8, marginTop: 10 }}>{chip(3)}{chip(2)}</div>
        <p aria-live="polite" style={{ margin: '12px 0 0', minHeight: 20, fontWeight: 800, color: '#fff' }}>{status}</p>
      </div>

      <div style={{ display: 'flex', gap: 8, justifyContent: 'center', alignItems: 'center', marginTop: 14 }}>
        <div role="radiogroup" aria-label="Players" style={{ display: 'flex', padding: 3, borderRadius: 14, border: `1px solid ${LINE}` }}>
          {[[0, 2], [0, 1, 2, 3]].map((s) => (
            <button key={s.length} role="radio" aria-checked={seats.length === s.length} disabled={busy} onClick={() => start(s)}
              style={{ ...btnQuiet, border: 'none', minHeight: 38, padding: '6px 14px', background: seats.length === s.length ? INK : 'transparent', color: seats.length === s.length ? '#fff' : INK }}>
              {s.length === 2 ? '2 players' : '4 players'}
            </button>
          ))}
        </div>
        <button disabled={busy} style={{ ...btnQuiet, minHeight: 44 }} onClick={() => start(seats)}>Restart</button>
      </div>
    </div>
  );
}
