'use client';
import { useState } from 'react';
import { clashes, N, newSudoku, sudokuSolved } from './logic';
import { btn, btnQuiet, CARD, INK, PRIMARY, ON_PRIMARY } from './theme';

/** 6x6 sudoku: digits 1-6 once per row, column and 2x3 box. Pick a cell, then a digit. */
export default function Sudoku() {
  const [game, setGame] = useState(() => newSudoku());
  const [grid, setGrid] = useState<number[]>(game.puzzle);
  const [sel, setSel] = useState<number | null>(null);
  const solved = sudokuSolved(grid);

  const put = (v: number) => {
    if (sel == null || game.puzzle[sel]) return;
    setGrid((g) => g.map((x, i) => (i === sel ? v : x)));
  };
  const restart = () => { const g = newSudoku(); setGame(g); setGrid(g.puzzle); setSel(null); };

  return (
    <div style={{ textAlign: 'center' }}>
      <p aria-live="polite" style={{ margin: '0 0 14px', fontWeight: 700, color: INK }}>
        {solved ? 'Solved!' : 'Fill every row, column and box with 1 to 6'}
      </p>
      <div style={{ display: 'grid', gridTemplateColumns: `repeat(${N}, 1fr)`, width: 'min(100%, 340px)', margin: '0 auto', border: `3px solid ${INK}`, borderRadius: 12, overflow: 'hidden', background: INK, gap: 1 }}>
        {grid.map((v, i) => {
          const given = !!game.puzzle[i];
          const r = Math.floor(i / N), c = i % N;
          return (
            <button
              key={i}
              aria-label={`Row ${r + 1} column ${c + 1}${v ? `, ${v}` : ', empty'}`}
              data-entry={!given && v ? '' : undefined}
              onClick={() => setSel(i)}
              style={{
                aspectRatio: '1', border: 'none', fontSize: 22, fontWeight: given ? 900 : 700, cursor: 'pointer', touchAction: 'manipulation',
                background: sel === i ? PRIMARY : CARD,
                color: clashes(grid, i) ? '#C0392B' : sel === i ? ON_PRIMARY : given ? INK : PRIMARY,
                // thicker seams between the 2x3 boxes
                marginRight: c === 2 ? 2 : 0, marginBottom: r % 2 === 1 && r < N - 1 ? 2 : 0,
              }}
            >{v || ''}</button>
          );
        })}
      </div>
      <div style={{ display: 'flex', gap: 6, justifyContent: 'center', width: 'min(100%, 340px)', margin: '16px auto 0' }}>
        {[1, 2, 3, 4, 5, 6, 0].map((d) => (
          <button key={d} aria-label={d ? `Put ${d}` : 'Clear cell'} style={{ ...(d ? btn : btnQuiet), flex: 1, maxWidth: 48, minWidth: 40, padding: '10px 0' }} onClick={() => put(d)}>
            {d || '⌫'}
          </button>
        ))}
      </div>
      <button style={{ ...btn, marginTop: 12 }} onClick={restart}>New puzzle</button>
    </div>
  );
}
