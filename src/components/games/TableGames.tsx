'use client';
import { useState } from 'react';
import Game2048 from './Game2048';
import Ludo from './Ludo';
import Sudoku from './Sudoku';
import TicTacToe from './TicTacToe';
import { CARD, INK, LINE, ON_PRIMARY, PRIMARY } from './theme';

const GAMES = [
  { id: 'ttt', label: 'Tic-tac-toe', Comp: TicTacToe, how: [
    'You are X and go first. The cafe plays O.',
    'Take turns tapping an empty square to place your mark.',
    'Get three in a row across, down or corner to corner to win.',
    'If all nine squares fill with no line, it is a draw.',
  ] },
  { id: '2048', label: '2048', Comp: Game2048, how: [
    'Swipe on the board, or use the arrows, to slide every tile that way.',
    'Two tiles with the same number that bump into each other merge into one, worth both added together.',
    'Each merge adds to your score. A new 2 or 4 drops in after every move.',
    'Build a 2048 tile to win. The game ends when the board is full and nothing can merge.',
  ] },
  { id: 'sudoku', label: 'Mini sudoku', Comp: Sudoku, how: [
    'The grid is 6 by 6, split into six boxes of 2 rows by 3 columns.',
    'Tap an empty square, then tap a number from 1 to 6 to fill it.',
    'Every row, every column and every box must hold 1 to 6 once each.',
    'A red number clashes with another in its row, column or box. Bold numbers are given and cannot change.',
  ] },
  { id: 'ludo', label: 'Ludo', Comp: Ludo, how: [
    'You are red. Be the first to get all four pawns to the centre.',
    'Tap the die in the middle to roll. You need a 6 to bring a pawn out onto your arrow square.',
    'Tap a bobbing pawn to move it that many squares clockwise, then up your coloured lane to the centre. You need the exact number to finish.',
    'Land on a rival and they go back to their base. Stars and arrow squares are safe.',
    'Rolling a 6, knocking out a rival or bringing a pawn home gives you another roll.',
  ] },
] as const;

/** Game picker plus the chosen game. `banner` is shown above everything, e.g. "Your order is ready". */
export default function TableGames({ banner, onBack }: { banner?: string | null; onBack: () => void }) {
  return (
    <div style={{ minHeight: '100dvh', background: 'var(--gb-surface)', color: INK }}>
      <div style={{ maxWidth: 480, margin: '0 auto', padding: 'calc(12px + env(safe-area-inset-top)) 16px calc(28px + env(safe-area-inset-bottom))' }}>
        {banner && (
          <div role="status" style={{ background: PRIMARY, color: ON_PRIMARY, borderRadius: 14, padding: '12px 14px', fontWeight: 700, marginBottom: 12, textAlign: 'center' }}>{banner}</div>
        )}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
          <button onClick={onBack} aria-label="Back" style={{ width: 44, height: 44, borderRadius: '50%', border: `1px solid ${LINE}`, background: CARD, fontSize: 20, cursor: 'pointer', color: INK }}>←</button>
          <h1 style={{ margin: 0, fontFamily: 'var(--gb-serif)', fontSize: 26, fontWeight: 400, lineHeight: 1.1 }}>Play while you wait</h1>
        </div>
        <GameDeck />
      </div>
    </div>
  );
}

/** The picker, the chosen game and how to play it, without a page around them (a cafe page shows them inline). */
export function GameDeck() {
  const [id, setId] = useState<(typeof GAMES)[number]['id']>('ttt');
  const game = GAMES.find((g) => g.id === id)!;
  const Game = game.Comp;
  return (
    <>
      <div role="tablist" style={{ display: 'flex', gap: 6, marginBottom: 20 }}>
        {GAMES.map((g) => (
          <button
            key={g.id}
            role="tab"
            aria-selected={g.id === id}
            onClick={() => setId(g.id)}
            style={{ flex: 1, minHeight: 44, borderRadius: 12, fontWeight: 600, fontSize: 14, cursor: 'pointer', fontFamily: 'inherit', border: g.id === id ? `2px solid ${PRIMARY}` : `1px solid ${LINE}`, background: g.id === id ? PRIMARY : CARD, color: g.id === id ? ON_PRIMARY : INK }}
          >{g.label}</button>
        ))}
      </div>
      <Game key={id} />
      <details key={`how-${id}`} style={{ marginTop: 20, background: CARD, border: `1px solid ${LINE}`, borderRadius: 16, padding: '0 16px' }}>
        <style>{'.how-sum{list-style:none}.how-sum::-webkit-details-marker{display:none}.how-chev{transition:transform .2s}details[open] .how-chev{transform:rotate(180deg)}'}</style>
        <summary className="how-sum" style={{ minHeight: 48, display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontWeight: 700, cursor: 'pointer' }}>
          How to play {game.label}
          <span aria-hidden style={{ width: 32, height: 32, borderRadius: '50%', display: 'grid', placeItems: 'center', background: 'var(--gb-primary-pale)', color: PRIMARY, flex: 'none' }}>
            <svg className="how-chev" width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 6l4 4 4-4" /></svg>
          </span>
        </summary>
        <ol style={{ margin: '0 0 16px', paddingLeft: 20, lineHeight: 1.5, fontSize: 15, display: 'grid', gap: 8 }}>
          {game.how.map((step) => <li key={step}>{step}</li>)}
        </ol>
      </details>
    </>
  );
}
