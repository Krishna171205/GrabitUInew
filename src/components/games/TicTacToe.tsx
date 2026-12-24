'use client';
import { useEffect, useState } from 'react';
import { tttAiMove, tttResult, type Mark } from './logic';
import { btn, CARD, INK, PRIMARY, ON_PRIMARY, TINT_STRONG } from './theme';

/** You are X and go first; the cafe plays O. */
export default function TicTacToe() {
  const [b, setB] = useState<Mark[]>(Array(9).fill(null));
  const result = tttResult(b);
  const xTurn = b.filter(Boolean).length % 2 === 0;

  useEffect(() => {
    if (xTurn || result) return;
    const t = setTimeout(() => {
      setB((cur) => { const i = tttAiMove(cur); if (i < 0) return cur; const n = [...cur]; n[i] = 'O'; return n; });
    }, 350);
    return () => clearTimeout(t);
  }, [xTurn, result]);

  const win = result && result !== 'draw' ? result.line : [];
  const status = result === 'draw' ? 'A draw. Well played.'
    : result ? (result.winner === 'X' ? 'You win!' : 'The cafe wins this one.')
    : xTurn ? 'Your move' : 'Thinking...';

  return (
    <div style={{ textAlign: 'center' }}>
      <p aria-live="polite" style={{ margin: '0 0 14px', fontWeight: 700, color: INK }}>{status}</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 8, width: 'min(100%, 320px)', margin: '0 auto' }}>
        {b.map((m, i) => (
          <button
            key={i}
            aria-label={`Square ${i + 1}${m ? `, ${m}` : ''}`}
            data-mark={m ?? undefined}
            disabled={!!m || !xTurn || !!result}
            onClick={() => setB((cur) => cur.map((v, j) => (j === i ? 'X' : v)))}
            style={{
              aspectRatio: '1', borderRadius: 14, fontSize: 40, fontWeight: 900, cursor: 'pointer',
              background: win.includes(i) ? PRIMARY : CARD, color: win.includes(i) ? ON_PRIMARY : m === 'X' ? INK : PRIMARY, border: `1px solid ${TINT_STRONG}`, touchAction: 'manipulation',
            }}
          >{m}</button>
        ))}
      </div>
      <button style={{ ...btn, marginTop: 16 }} onClick={() => setB(Array(9).fill(null))}>New game</button>
    </div>
  );
}
