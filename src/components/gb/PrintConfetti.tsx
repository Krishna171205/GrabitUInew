'use client';
import { useState } from 'react';
import { motion } from 'framer-motion';

const COLORS = ['#0055D4', '#FFB100', '#38743F', '#F06292', '#99BBFF', '#FFFFFF'];
const PER_SIDE = 22;

type Piece = { x: number; y: number; rotate: number; size: number; color: string; round: boolean; delay: number };

/** One popper's worth of confetti: thrown up and inward from a bottom corner, then falling. */
function makePieces(side: -1 | 1): Piece[] {
  return Array.from({ length: PER_SIDE }, () => ({
    x: -side * (60 + Math.random() * 220),
    y: -(220 + Math.random() * 320),
    rotate: (Math.random() - 0.5) * 720,
    size: 6 + Math.random() * 6,
    color: COLORS[Math.floor(Math.random() * COLORS.length)],
    round: Math.random() < 0.35,
    delay: Math.random() * 0.12,
  }));
}

/**
 * Two party poppers going off from the bottom corners the moment the bill finishes
 * printing. Pointer-transparent and gone after two seconds; the caller skips it entirely
 * under reduced motion.
 */
export function PrintConfetti() {
  const [sides] = useState(() => ({ left: makePieces(-1), right: makePieces(1) }));

  return (
    <div aria-hidden style={{ position: 'fixed', inset: 0, pointerEvents: 'none', zIndex: 30, overflow: 'hidden' }}>
      {([['left', -1], ['right', 1]] as const).map(([key, side]) => (
        <div key={key} style={{ position: 'absolute', bottom: 120, [key]: 18 }}>
          <motion.span
            initial={{ scale: 0, rotate: side * 20 }}
            animate={{ scale: [0, 1.4, 1, 0], rotate: side * -10 }}
            transition={{ duration: 1.4, times: [0, 0.15, 0.6, 1] }}
            style={{ display: 'block', fontSize: 40, transform: side === 1 ? 'scaleX(-1)' : undefined }}
          >
            🎉
          </motion.span>
          {sides[key].map((p, i) => (
            <motion.span
              key={i}
              initial={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
              animate={{ x: [0, p.x * 0.8, p.x], y: [0, p.y, p.y + 420], rotate: p.rotate, opacity: [1, 1, 0] }}
              transition={{ duration: 1.9, delay: p.delay, times: [0, 0.35, 1], ease: ['easeOut', 'easeIn'] }}
              style={{ position: 'absolute', left: 20, top: 10, width: p.size, height: p.round ? p.size : p.size * 0.45, borderRadius: p.round ? '50%' : 2, background: p.color, boxShadow: p.color === '#FFFFFF' ? '0 0 0 1px rgba(0,0,0,.08)' : undefined }}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
