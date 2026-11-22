import { describe, expect, it } from 'vitest';
import { ludoAiPick, ludoApply, ludoMoves, ludoSquare, LUDO_HOME, move, newSudoku, sudokuSolved, tttAiMove, tttResult, type Mark } from './logic';

describe('tic-tac-toe', () => {
  it('detects a win, a draw and an open board', () => {
    expect(tttResult(['X', 'X', 'X', null, 'O', 'O', null, null, null])).toMatchObject({ winner: 'X' });
    const draw: Mark[] = ['X', 'O', 'X', 'X', 'O', 'O', 'O', 'X', 'X'];
    expect(tttResult(draw)).toBe('draw');
    expect(tttResult(Array(9).fill(null))).toBeNull();
  });
  it('AI takes a win, else blocks', () => {
    expect(tttAiMove(['O', 'O', null, 'X', 'X', null, null, null, null])).toBe(2);
    expect(tttAiMove(['X', 'X', null, null, 'O', null, null, null, null])).toBe(2);
  });
});

describe('2048 merge', () => {
  it('merges equal pairs once and scores them', () => {
    const b = [2, 2, 2, 2, ...Array(12).fill(0)];
    const r = move(b, 'left');
    expect(r.board.slice(0, 4)).toEqual([4, 4, 0, 0]);
    expect(r.gained).toBe(8);
    expect(r.moved).toBe(true);
  });
  it('slides vertically and reports no-op moves', () => {
    const b = Array(16).fill(0); b[12] = 2; b[8] = 2;
    expect(move(b, 'up').board[0]).toBe(4);
    expect(move(b, 'down').board[12]).toBe(4);
    const one = Array(16).fill(0); one[12] = 2;
    expect(move(one, 'down').moved).toBe(false);
  });
});

describe('mini sudoku', () => {
  it('generates a valid solution and a puzzle that agrees with it', () => {
    for (let n = 0; n < 20; n++) {
      const { solution, puzzle } = newSudoku();
      expect(sudokuSolved(solution)).toBe(true);
      expect(puzzle.filter((v) => !v)).toHaveLength(18);
      puzzle.forEach((v, i) => v && expect(v).toBe(solution[i]));
    }
  });
  it('rejects a clashing or incomplete grid', () => {
    const { solution } = newSudoku();
    const bad = [...solution]; bad[0] = bad[1];
    expect(sudokuSolved(bad)).toBe(false);
    expect(sudokuSolved(solution.map((v, i) => (i ? v : 0)))).toBe(false);
  });
});

describe('ludo', () => {
  const base = () => [[-1, -1, -1, -1], [-1, -1, -1, -1], [-1, -1, -1, -1], [-1, -1, -1, -1]];
  it('needs a 6 to leave base and an exact roll to finish', () => {
    const t = base();
    expect(ludoMoves(t, 0, 5)).toEqual([]);
    expect(ludoMoves(t, 0, 6)).toEqual([0, 1, 2, 3]);
    t[0] = [54, 53, -1, LUDO_HOME];
    expect(ludoMoves(t, 0, 3)).toEqual([1]);
  });
  it('maps each seat onto the shared track 13 squares apart', () => {
    expect(ludoSquare(1, 0)).toBe(13);
    expect(ludoSquare(3, 50)).toBe(37);
    expect(ludoSquare(0, 51)).toBe(-1);
  });
  it('captures on an unsafe square with an extra roll, never on a safe one', () => {
    const t = base();
    t[0][0] = 2; t[2][0] = 24; // seat 2 at its progress 24 = track square 50 = seat 0 progress 50
    const r = ludoApply(t, 0, 0, 4); // seat 0 lands on square 6
    expect(r.captured).toBe(false);
    t[2][0] = 32; // track square 6
    const hit = ludoApply(t, 0, 0, 4);
    expect(hit.captured).toBe(true);
    expect(hit.again).toBe(true);
    expect(hit.tokens[2][0]).toBe(-1);
    t[2][0] = 34; // track square 8 is a star
    expect(ludoApply(t, 0, 0, 6).tokens[2][0]).toBe(34);
  });
  it('AI prefers a capture', () => {
    const t = base();
    t[1] = [10, 30, -1, -1];
    t[0][0] = 46; // track square 46, seat 1 progress 33
    expect(ludoAiPick(t, 1, 3)).toBe(1);
  });
});
