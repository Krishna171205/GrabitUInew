'use client';
import { useCallback, useEffect, useRef, useState } from 'react';
import { addTile, canMove, move, SIZE, type Dir } from './logic';
import { btn, btnQuiet, CARD, INK, LINE, ON_PRIMARY, TINT } from './theme';

const fresh = () => addTile(addTile(Array(SIZE * SIZE).fill(0)));
// Blue scale: pale for 2 and 4, then deeper with each doubling.
const shade = (v: number) => (v <= 2 ? 'var(--gb-primary-soft)' : v <= 4 ? 'hsl(216 85% 80%)' : `hsl(216 ${Math.min(100, 70 + Math.log2(v) * 2)}% ${Math.max(22, 62 - Math.log2(v) * 3.5)}%)`);

export default function Game2048() {
  const [board, setBoard] = useState<number[]>(fresh);
  const [score, setScore] = useState(0);
  const touch = useRef<{ x: number; y: number } | null>(null);
  const over = !canMove(board);

  const go = useCallback((d: Dir) => {
    setBoard((cur) => {
      const r = move(cur, d);
      if (!r.moved) return cur;
      setScore((s) => s + r.gained);
      return addTile(r.board);
    });
  }, []);

  useEffect(() => {
    const keys: Record<string, Dir> = { ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' };
    const onKey = (e: KeyboardEvent) => { const d = keys[e.key]; if (d) { e.preventDefault(); go(d); } };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [go]);

  const reset = () => { setBoard(fresh()); setScore(0); };

  return (
    <div style={{ textAlign: 'center' }}>
      <p aria-live="polite" style={{ margin: '0 0 14px', fontWeight: 800, color: INK }}>
        Score {score}{over ? ' · No moves left' : ''}
      </p>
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
        style={{ display: 'grid', gridTemplateColumns: `repeat(${SIZE}, 1fr)`, gap: 8, padding: 8, borderRadius: 18, background: TINT, border: `1px solid ${LINE}`, width: 'min(100%, 340px)', margin: '0 auto', touchAction: 'none' }}
      >
        {board.map((v, i) => (
          <div key={i} style={{ aspectRatio: '1', borderRadius: 10, display: 'grid', placeItems: 'center', fontWeight: 900, fontSize: v >= 1024 ? 20 : v >= 128 ? 24 : 28, background: v ? shade(v) : CARD, color: v > 4 ? ON_PRIMARY : INK }}>
            {v || ''}
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', gap: 8, justifyContent: 'center', marginTop: 16 }}>
        {(['up', 'left', 'down', 'right'] as const).map((d) => (
          <button key={d} aria-label={`Move ${d}`} style={{ ...btn, minWidth: 44, padding: '10px 14px' }} onClick={() => go(d)}>
            {{ up: '↑', left: '←', down: '↓', right: '→' }[d]}
          </button>
        ))}
      </div>
      <button style={{ ...btnQuiet, marginTop: 12 }} onClick={reset}>New game</button>
    </div>
  );
}
