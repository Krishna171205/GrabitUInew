/** Pure rules for the table games, kept apart from the components so they can be tested. */

// ---- tic-tac-toe -------------------------------------------------------------

export type Mark = 'X' | 'O' | null;

const LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
] as const;

/** The winning mark and its line, 'draw' on a full board, or null while play goes on. */
export function tttResult(b: Mark[]): { winner: 'X' | 'O'; line: readonly number[] } | 'draw' | null {
  for (const line of LINES) {
    const [a, c, d] = line;
    if (b[a] && b[a] === b[c] && b[a] === b[d]) return { winner: b[a] as 'X' | 'O', line };
  }
  return b.every(Boolean) ? 'draw' : null;
}

/** The cafe's move as O: win, else block, else centre, corner, edge. Beatable on purpose
 *  (it never looks two moves ahead), so a customer can win. */
export function tttAiMove(b: Mark[], rand = Math.random): number {
  const open = b.flatMap((m, i) => (m ? [] : [i]));
  for (const me of ['O', 'X'] as const) {
    for (const i of open) {
      const next = [...b];
      next[i] = me;
      const r = tttResult(next);
      if (r && r !== 'draw') return i;
    }
  }
  if (!b[4]) return 4;
  for (const group of [[0, 2, 6, 8], [1, 3, 5, 7]]) {
    const free = group.filter((i) => !b[i]);
    if (free.length) return free[Math.floor(rand() * free.length)];
  }
  return -1;
}

// ---- 2048-style merge ----------------------------------------------------------

export type Dir = 'left' | 'right' | 'up' | 'down';
export const SIZE = 4;

/** Slides one row toward index 0, merging equal neighbours once each. */
function slide(row: number[]): { row: number[]; gained: number } {
  const tiles = row.filter(Boolean);
  const out: number[] = [];
  let gained = 0;
  for (let i = 0; i < tiles.length; i++) {
    if (tiles[i] === tiles[i + 1]) {
      out.push(tiles[i] * 2);
      gained += tiles[i] * 2;
      i++;
    } else out.push(tiles[i]);
  }
  while (out.length < row.length) out.push(0);
  return { row: out, gained };
}

/** Moves a flat SIZE*SIZE board. `moved` is false when nothing could shift. */
export function move(board: number[], dir: Dir): { board: number[]; moved: boolean; gained: number } {
  const next = [...board];
  let gained = 0;
  for (let k = 0; k < SIZE; k++) {
    // Indexes of one row or column, ordered so the slide direction is toward index 0.
    const idx = Array.from({ length: SIZE }, (_, j) => {
      if (dir === 'left') return k * SIZE + j;
      if (dir === 'right') return k * SIZE + (SIZE - 1 - j);
      if (dir === 'up') return j * SIZE + k;
      return (SIZE - 1 - j) * SIZE + k;
    });
    const r = slide(idx.map((i) => board[i]));
    idx.forEach((i, j) => { next[i] = r.row[j]; });
    gained += r.gained;
  }
  return { board: next, moved: next.some((v, i) => v !== board[i]), gained };
}

/** Drops a 2 (or, one time in ten, a 4) on a random empty cell. */
export function addTile(board: number[], rand = Math.random): number[] {
  const empty = board.flatMap((v, i) => (v ? [] : [i]));
  if (!empty.length) return board;
  const next = [...board];
  next[empty[Math.floor(rand() * empty.length)]] = rand() < 0.9 ? 2 : 4;
  return next;
}

export function canMove(board: number[]): boolean {
  return (['left', 'right', 'up', 'down'] as const).some((d) => move(board, d).moved);
}

// ---- mini sudoku (6x6, boxes 2 rows by 3 columns) ------------------------------

export const N = 6;
const BOX_R = 2;
const BOX_C = 3;

function shuffle<T>(a: T[], rand: () => number): T[] {
  const out = [...a];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/** A shuffled valid 6x6 grid plus a puzzle with `holes` cells blanked (0). Starts from a
 *  known pattern and only applies swaps that keep it valid: digit relabel, rows inside a
 *  band, bands, columns inside a stack, stacks. */
export function newSudoku(holes = 18, rand = Math.random): { solution: number[]; puzzle: number[] } {
  const digits = shuffle([1, 2, 3, 4, 5, 6], rand);
  const rows = shuffle([0, 1, 2], rand).flatMap((band) => shuffle([0, 1], rand).map((r) => band * BOX_R + r));
  const cols = shuffle([0, 1], rand).flatMap((stack) => shuffle([0, 1, 2], rand).map((c) => stack * BOX_C + c));
  const solution: number[] = [];
  for (let r = 0; r < N; r++) {
    for (let c = 0; c < N; c++) {
      const rr = rows[r], cc = cols[c];
      solution.push(digits[(BOX_C * (rr % BOX_R) + Math.floor(rr / BOX_R) + cc) % N]);
    }
  }
  const puzzle = [...solution];
  shuffle(Array.from({ length: N * N }, (_, i) => i), rand).slice(0, holes).forEach((i) => { puzzle[i] = 0; });
  return { solution, puzzle };
}

/** Cells of the row, column and box that cell `i` belongs to. */
export function peersOf(i: number): number[][] {
  const r = Math.floor(i / N), c = i % N;
  const br = r - (r % BOX_R), bc = c - (c % BOX_C);
  return [
    Array.from({ length: N }, (_, k) => r * N + k),
    Array.from({ length: N }, (_, k) => k * N + c),
    Array.from({ length: N }, (_, k) => (br + Math.floor(k / BOX_C)) * N + bc + (k % BOX_C)),
  ];
}

/** True when cell `i` holds a digit repeated somewhere in its row, column or box. */
export function clashes(grid: number[], i: number): boolean {
  return !!grid[i] && peersOf(i).some((group) => group.some((j) => j !== i && grid[j] === grid[i]));
}

/** Full and no clashes. Any valid fill counts, not only the generated one. */
export function sudokuSolved(grid: number[]): boolean {
  return grid.every((v, i) => v && !clashes(grid, i));
}
