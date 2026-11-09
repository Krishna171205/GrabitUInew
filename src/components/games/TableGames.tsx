'use client';
import { useState } from 'react';
import Game2048 from './Game2048';
import Sudoku from './Sudoku';
import TicTacToe from './TicTacToe';
import { CARD, INK, LINE, ON_PRIMARY, PRIMARY } from './theme';

const GAMES = [
  { id: 'ttt', label: 'Tic-tac-toe', Comp: TicTacToe },
  { id: '2048', label: '2048', Comp: Game2048 },
  { id: 'sudoku', label: 'Mini sudoku', Comp: Sudoku },
] as const;

/** Game picker plus the chosen game. `banner` is shown above everything, e.g. "Your order is ready". */
export default function TableGames({ banner, onBack }: { banner?: string | null; onBack: () => void }) {
  const [id, setId] = useState<(typeof GAMES)[number]['id']>('ttt');
  const Game = GAMES.find((g) => g.id === id)!.Comp;
  return (
    <div style={{ minHeight: '100dvh', background: 'var(--gb-surface)', color: INK }}>
      <div style={{ maxWidth: 480, margin: '0 auto', padding: 'calc(12px + env(safe-area-inset-top)) 16px calc(28px + env(safe-area-inset-bottom))' }}>
        {banner && (
          <div role="status" style={{ background: PRIMARY, color: ON_PRIMARY, borderRadius: 14, padding: '12px 14px', fontWeight: 800, marginBottom: 12, textAlign: 'center' }}>{banner}</div>
        )}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <button onClick={onBack} aria-label="Back" style={{ width: 44, height: 44, borderRadius: '50%', border: `1px solid ${LINE}`, background: CARD, fontSize: 20, cursor: 'pointer', color: INK }}>←</button>
          <h1 style={{ margin: 0, fontSize: 24, fontWeight: 900 }}>Play while you wait</h1>
        </div>
        <div role="tablist" style={{ display: 'flex', gap: 6, marginBottom: 20 }}>
          {GAMES.map((g) => (
            <button
              key={g.id}
              role="tab"
              aria-selected={g.id === id}
              onClick={() => setId(g.id)}
              style={{ flex: 1, minHeight: 44, borderRadius: 12, fontWeight: 800, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit', border: g.id === id ? `2px solid ${PRIMARY}` : `1px solid ${LINE}`, background: g.id === id ? 'var(--gb-primary-pale)' : CARD, color: g.id === id ? PRIMARY : INK }}
            >{g.label}</button>
          ))}
        </div>
        <Game key={id} />
      </div>
    </div>
  );
}
