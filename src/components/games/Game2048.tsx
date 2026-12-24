'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { addTile, canMove, move, SIZE, type Dir } from './logic';
import { btn, btnQuiet, table } from './theme';

const fresh = () => addTile(addTile(Array(SIZE * SIZE).fill(0)));
const INK = '#2A1E16';
// Each doubling gets its own colour, cream to caramel to the Ludo jewel tones, so a glance
// tells 64 from 128. [face, text]
const TILE: Record<number, [string, string]> = {
  2: ['#FFFCF4', INK], 4: ['#F3E6CF', INK], 8: ['#F2A65A', '#fff'], 16: ['#EB7F3F', '#fff'],
  32: ['#E25A3A', '#fff'], 64: ['#C8372D', '#fff'], 128: ['#F0CB5C', INK], 256: ['#E9A100', '#fff'],
  512: ['#C98400', '#fff'], 1024: ['#2D5BD0', '#fff'], 2048: ['#1F8A4C', '#fff'],
};
const tile = (v: number) => TILE[v] ?? ['#1B1B1F', '#fff'];
// Darker lip under each tile gives it thickness, like the Ludo die.
const lip = (hex: string) => `color-mix(in srgb, ${hex} 72%, #000)`;
const BEST_KEY = 'gb-2048-best';
const CSS = `
@keyframes t48-pop { 0% { transform: scale(.4); opacity: 0 } 70% { transform: scale(1.08); opacity: 1 } 100% { transform: scale(1) } }
@keyframes t48-bump { 40% { transform: scale(1.12) } }
@media (prefers-reduced-motion: reduce) { .t48-anim { animation: none !important } }`;

export default function Game2048() {
  const [board, setBoard] = useState<number[]>(fresh);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(0);
  const [spawned, setSpawned] = useState(-1);
  const [keepGoing, setKeepGoing] = useState(false);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const over = !canMove(board);
  const won = !keepGoing && board.some((v) => v >= 2048);

  useEffect(() => { try { setBest(Number(localStorage.getItem(BEST_KEY)) || 0); } catch { /* storage blocked: best stays 0 */ } }, []);
  useEffect(() => {
    if (score <= best) return;
    setBest(score);
    try { localStorage.setItem(BEST_KEY, String(score)); } catch { /* ignore */ }
  }, [score, best]);

  const go = useCallback((d: Dir) => {
    setBoard((cur) => {
      const r = move(cur, d);
      if (!r.moved) return cur;
      setScore((s) => s + r.gained);
      const next = addTile(r.board);
      setSpawned(next.findIndex((v, i) => v !== r.board[i]));
      return next;
    });
  }, []);

  useEffect(() => {
    const keys: Record<string, Dir> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
    const onKey = (e: KeyboardEvent) => { const d = keys[e.key]; if (d) { e.preventDefault(); go(d); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  const reset = () => { setBoard(fresh()); setScore(0); setSpawned(-1); setKeepGoing(false); };
  const stat = (label: string, n: number) => (
    <div style={{ flex: 1, padding: '6px 12px', borderRadius: 14, background: 'rgba(255,255,255,.1)', textAlign: 'left' }}>
      <div style={{ fontSize: 12, opacity: 0.75 }}>{label}</div>
      <div style={{ fontSize: 22, fontWeight: 900, fontVariantNumeric: 'tabular-nums' }}>{n}</div>
    </div>
  );
  const pad = (d: Dir, glyph: string, area: string) => (
    <button aria-label={`Move ${d}`} onClick={() => go(d)} style={{ gridArea: area, width: 48, height: 44, borderRadius: 12, border: 'none', background: 'rgba(255,255,255,.14)', color: '#fff', fontSize: 20, fontWeight: 900, cursor: 'pointer', touchAction: 'manipulation', boxShadow: '0 3px 0 rgba(0,0,0,.25)' }}>{glyph}</button>
  );

  return (
    <div style={{ textAlign: 'center' }}>
      <style>{CSS}</style>
      <div style={table}>
        <div style={{ display: 'flex', gap: 8, width: 'min(100%, 340px)', margin: '0 auto 12px' }}>{stat('Score', score)}{stat('Best', best)}</div>

        <div
          role="application"
          aria-label="2048 board. Swipe or use arrow keys."
          onTouchStart={(e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
          onTouchEnd={(e) => {
            const s = touch.current; touch.current = null;
            if (!s) return;
            const dx = e.changedTouches[0].clientX - s.x, dy = e.changedTouches[0].clientY - s.y;
            if (Math.max(Math.abs(dx), Math.abs(dy)) < 24) return;
            go(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'));
          }}
          // touch-action none keeps the page from scrolling while swiping on the board
          style={{ position: 'relative', display: 'grid', gridTemplateColumns: `repeat(${SIZE}, 1fr)`, gap: 8, padding: 10, borderRadius: 18, width: 'min(100%, 340px)', margin: '0 auto', touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none', boxSizing: 'border-box', background: 'var(--gm-wood, linear-gradient(145deg, #6B4630, #4A2F20 55%, #2E1D14))', boxShadow: '0 12px 22px rgba(0,0,0,.4), inset 0 1px 0 rgba(255,255,255,.18)' }}
        >
          {board.map((v, i) => {
            const [face, text] = tile(v);
            return (
              <div key={i} style={{ aspectRatio: '1', borderRadius: 10, background: 'rgba(0,0,0,.28)', boxShadow: 'inset 0 2px 4px rgba(0,0,0,.35)' }}>
                {v > 0 && (
                  // Keyed by value so a tile that just changed remounts and plays its animation.
                  <div key={v} className="t48-anim" style={{
                    width: '100%', height: '100%', borderRadius: 10, display: 'grid', placeItems: 'center',
                    background: face, color: text, fontWeight: 900, fontVariantNumeric: 'tabular-nums',
                    fontSize: v >= 1024 ? 22 : v >= 128 ? 27 : 32, boxShadow: `0 4px 0 ${lip(face)}, inset 0 1px 0 rgba(255,255,255,.45)`,
                    transform: 'translateY(-3px)', animation: i === spawned ? 't48-pop .22s ease-out' : v > 2 ? 't48-bump .16s ease-out' : undefined,
                  }}>{v}</div>
                )}
              </div>
            );
          })}
          {(over || won) && (
            <div style={{ position: 'absolute', inset: 0, borderRadius: 18, display: 'grid', placeContent: 'center', gap: 12, background: 'rgba(0,0,0,.6)', backdropFilter: 'blur(2px)' }}>
              <b style={{ fontSize: 26 }}>{won ? 'You made 2048!' : 'No moves left'}</b>
              <span style={{ opacity: 0.85 }}>Score {score}</span>
              <button style={btn} onClick={won ? () => setKeepGoing(true) : reset}>{won ? 'Keep going' : 'Try again'}</button>
            </div>
          )}
        </div>

        <div style={{ display: 'grid', gridTemplateAreas: '". u ." "l d r"', gap: 6, justifyContent: 'center', marginTop: 14 }}>
          {pad('up', '↑', 'u')}{pad('left', '←', 'l')}{pad('down', '↓', 'd')}{pad('right', '→', 'r')}
        </div>
      </div>
      <button style={{ ...btnQuiet, marginTop: 14 }} onClick={reset}>New game</button>
    </div>
  );
}
