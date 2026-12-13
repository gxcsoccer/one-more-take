import { describe, expect, it } from 'vitest';
import { advance, burn, duration, pulse, spoon, type Material } from '../../sim/ice';
import { layout, total } from './layout';
import { cause, outcome } from './rules';

function all(i: number, released: boolean) {
  const board = layout(i),
    n = board.start.length;
  const count = board.start.filter((p) => p === 'wood').length;
  const layouts: Material[][] = [];
  for (let mask = 0; mask < 2 ** n; mask++) {
    const m = Array.from({ length: n }, (_, j): Material => (mask & (1 << j) ? 'wood' : 'steel'));
    if (m.filter((p) => p === 'wood').length !== count) continue;
    if (board.gift !== undefined && !released && m.at(-1) !== 'steel') continue;
    layouts.push(m);
  }
  return layouts;
}
describe('Spoon puzzles', () => {
  it('gives each board a temptation, a solution and no shortcut past the first rescue', () => {
    expect(total).toBe(8);
    for (let i = 0; i < total; i++) {
      const b = layout(i),
        start = outcome(b, b.start, false);
      expect(start.won || start.reward).toBe(false);
      const first = all(i, false).map((m) => outcome(b, m, false));
      if (i < 5) expect(first.some((x) => x.won)).toBe(true);
      else {
        expect(first.some((x) => x.reward)).toBe(true);
        expect(first.some((x) => x.won)).toBe(false);
        // With one silver spoon still in the ice the far rescue is impossible.
        expect(first.some((x) => x.right.every((ok, j) => j === b.gift || ok))).toBe(false);
        expect(all(i, true).some((m) => outcome(b, m, true).won)).toBe(true);
      }
    }
  });
  it('preserves the tempting first mistake and its actual reason on each board', () => {
    const tempting = ['melt', 'blocked', 'blocked', 'detour', 'melt', 'blocked', 'melt', 'melt'];
    expect(
      tempting.map((_, i) => {
        const board = layout(i);
        return outcome(board, board.start, false).reason;
      })
    ).toEqual(tempting);
    // Taking only the newly freed spoon still leaves the long path broken.
    for (const [index, moves] of [
      [5, [[4, 0]]],
      [
        6,
        [
          [0, 4],
          [1, 3],
        ],
      ],
      [
        7,
        [
          [1, 2],
          [5, 3],
        ],
      ],
    ] as const) {
      const board = layout(index),
        m = board.start.slice();
      for (const [a, b] of moves) [m[a], m[b]] = [m[b], m[a]];
      expect(outcome(board, m, false).reason).toBe('gift');
      expect(outcome(board, m, true).reason).toBe('blocked');
    }
  });
  it('never disagrees with the on-screen temperature front, including early cutoffs', () => {
    for (let i = 0; i < total; i++) {
      const board = layout(i);
      for (const released of board.gift === undefined ? [false] : [false, true]) {
        for (const materials of all(i, released)) {
          const run = pulse(board, materials),
            pieces = materials.map(spoon);
          const stop = duration(board, materials, run);
          expect(stop).toBeLessThanOrEqual(burn);
          advance(board, pieces, run, stop);
          const warm = run.hits.map((t, j) => Number.isFinite(t) || (released && j === board.gift));
          expect(outcome(board, materials, released).warm).toEqual(warm);
          for (const t of run.hits) if (Number.isFinite(t)) expect(stop - t).toBeGreaterThanOrEqual(0.78);
        }
      }
    }
  });
  it('separates a slow wooden link from a too-long loop and hot metal reaching the queen', () => {
    expect(outcome(layout(1), layout(1).start, false).reason).toBe('blocked');
    expect(outcome(layout(3), layout(3).start, false).reason).toBe('detour');
    expect(outcome(layout(0), layout(0).start, false).reason).toBe('melt');
    const b = layout(2);
    expect(outcome(b, b.start, false).right).toEqual([false, true]);
  });
  it('marks the actual hot contact, last lit segment or metal branch on every possible miss', () => {
    for (let i = 0; i < total; i++) {
      const board = layout(i);
      for (const released of board.gift === undefined ? [false] : [false, true]) {
        for (const m of all(i, released)) {
          const r = outcome(board, m, released),
            mark = cause(board, m, released);
          if (r.won || r.reward) {
            expect(mark).toBeNull();
            continue;
          }
          const run = pulse(board, m),
            pieces = m.map(spoon);
          advance(board, pieces, run, duration(board, m, run));
          if (r.reason === 'melt') {
            expect(mark?.kind).toBe('spoon');
            const index = mark!.index;
            expect(m[index]).toBe('steel');
            expect(Math.min(...pieces[index].surface)).toBeGreaterThan(0);
            const queen = board.actors.find((p) => !p.thaw)!;
            const link = board.links.find((edge) => edge.slot === index)!;
            expect([link.a, link.b]).toContain(queen.at);
          } else if (r.reason === 'blocked') {
            expect(mark?.kind, JSON.stringify([i, m, r, mark])).toBe('spoon');
            expect(m[mark!.index]).toBe('wood');
            expect(Math.max(...pieces[mark!.index].surface)).toBeGreaterThan(0);
          } else {
            expect(mark?.kind).toBe('path');
            if (mark?.kind !== 'path') continue;
            const edge = board.links[mark.index];
            const front = edge.slot < 0 ? run.pipes[mark.index] : pieces[edge.slot];
            expect(
              Math.abs(front.a / edge.length - mark.fraction) < 0.00001 ||
                Math.abs(1 - front.b / edge.length - mark.fraction) < 0.00001
            ).toBe(true);
          }
        }
      }
    }
  });
  it('picks the Queen’s own branch when the duck and Queen both get warm', () => {
    const b = layout(4);
    // The upper branch starts cold. A side pipe diverts heat from the lower rescue.
    const m: Material[] = ['wood', 'wood', 'steel', 'steel', 'steel', 'steel', 'steel', 'wood'];
    expect(outcome(b, m, false).warm).toEqual([true, true]);
    expect(cause(b, m, false)).toEqual({ kind: 'spoon', index: 4 });
  });
  it('points to the wood beside the duckling after the X crossing is hot', () => {
    expect(cause(layout(2), ['steel', 'steel', 'steel', 'wood', 'wood', 'wood'], false)).toEqual({
      kind: 'spoon',
      index: 3,
    });
  });
});
