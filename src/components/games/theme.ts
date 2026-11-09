import type { CSSProperties } from 'react';

// App tokens (globals.css .gb-app), so a cafe skin recolours the games too.
export const PRIMARY = 'var(--gb-primary)';
export const ON_PRIMARY = 'var(--gb-on-primary)';
export const TINT = 'var(--gb-primary-pale)';
export const TINT_STRONG = 'var(--gb-primary-soft)';
export const INK = 'var(--gb-text-strong)';
export const CARD = 'var(--gb-card)';
export const LINE = 'var(--gb-line-3)';

export const btn: CSSProperties = {
  border: 'none', borderRadius: 14, padding: '12px 18px', minHeight: 44, fontSize: 15, fontWeight: 800,
  background: PRIMARY, color: ON_PRIMARY, cursor: 'pointer', fontFamily: 'inherit', touchAction: 'manipulation',
};
// Secondary: white card with a border, like the table picker's unselected cells.
export const btnQuiet: CSSProperties = { ...btn, background: CARD, color: INK, border: `1px solid ${LINE}` };
