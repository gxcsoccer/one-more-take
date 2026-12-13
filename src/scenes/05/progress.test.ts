import { describe, expect, it } from 'vitest';
import { openBook } from '../../kit/save';
import { layout, total } from './layout';
import { checkpointOf, develop, exchange, fresh, openLevel, park, repeatHint, type Save } from './progress';

function burn(s: Save) {
  s.phase = 'burn';
  return develop(s);
}
const actions = [
  [[3, 0]],
  [[3, 1]],
  [
    [0, 2],
    [3, 4],
  ],
  [[2, 6]],
  [
    [1, 3],
    [4, 6],
  ],
  [
    [4, 0],
    [0, 2],
    [5, 3],
  ],
  [
    [0, 4],
    [1, 3],
    [0, 3],
    [1, 5],
    [8, 6],
  ],
  [
    [1, 2],
    [5, 3],
    [2, 5],
    [3, 6],
    [9, 7],
  ],
];
function solve(s: Save, level: number) {
  expect(openLevel(s, level)).toBe(true);
  const giveAt = [-1, -1, -1, -1, -1, 1, 2, 2][level];
  for (const [idx, [a, b]] of actions[level].entries()) {
    if (idx === giveAt) {
      expect(burn(s)?.data?.freed).toBe(true);
      expect(checkpointOf(s)).not.toBeNull();
      s.released = true;
      s.phase = 'arrange';
    }
    expect(exchange(s, a, b)).toBe(true);
    expect(checkpointOf(s)).not.toBeNull();
  }
  expect(burn(s)?.data?.right, 'Failed on level ' + (level + 1)).toBe(true);
  expect(checkpointOf(s)).not.toBeNull();
}
describe('Ice rescue take book', () => {
  it('holds one loose spoon, remembers its gap and requires a complete chain before lighting', () => {
    const s = fresh(120);
    expect(park(s, 3)).toBe(false);
    expect(park(s, 0)).toBe(true);
    expect(park(s, 1)).toBe(false);
    expect(checkpointOf({ ...s, parked: 3 })).toBeNull();
    expect(checkpointOf({ ...s, phase: 'burn' })).toBeNull();
    const restored = checkpointOf(JSON.parse(JSON.stringify(s)))!;
    expect(restored.parked).toBe(0);
    expect(burn(s)).toBeNull();
    expect(exchange(restored, 0, 3)).toBe(true);
    expect(restored.parked).toBeNull();
    expect(restored.materials).toEqual(['wood', 'steel', 'steel', 'steel']);
    expect(burn(restored)?.data?.reason).toBe('cold');
  });
  it('keeps the hand on the last failed take only until the player changes the board', () => {
    const s = fresh(121);
    solve(s, 0);
    openLevel(s, 1);
    const first = burn(s)!;
    s.phase = 'arrange';
    expect(repeatHint(s, first)).toBe(false);
    const second = burn(s)!;
    s.phase = 'arrange';
    expect(repeatHint(s, second)).toBe(true);
    // Another wrong arrangement blocks a different spoon. There is no
    // photograph of this arrangement to explain until it has been lit.
    expect(exchange(s, 0, 1)).toBe(true);
    const copy = checkpointOf(JSON.parse(JSON.stringify(s)))!;
    expect(repeatHint(copy, second)).toBe(false);
    const third = burn(copy)!;
    copy.phase = 'arrange';
    expect(repeatHint(copy, third)).toBe(true);
    expect(park(copy, 0)).toBe(true);
    expect(repeatHint(copy, third)).toBe(false);
  });
  it('replays a pending pulse and logs it once only', () => {
    const s = fresh(91);
    s.phase = 'burn';
    expect(exchange(s, 0, 3)).toBe(false);
    const copy = checkpointOf(JSON.parse(JSON.stringify(s)))!;
    expect(develop(copy)?.data?.reason).toBe('melt');
    expect(develop(copy)).toBeNull();
    expect(copy.stats.shots).toBe(1);
    expect(copy.stats.misses).toBe(1);
    expect(checkpointOf(copy)).not.toBeNull();
  });
  it('keeps access to a won level even after a different layout loses', () => {
    const s = fresh(92);
    solve(s, 0);
    const setup = s.materials.slice();
    s.phase = 'arrange';
    expect(exchange(s, 0, 3)).toBe(true);
    expect(burn(s)?.data?.right).toBe(false);
    expect(s.wins[0]).toEqual(setup);
    expect(checkpointOf(s)).not.toBeNull();
    expect(openLevel(s, 2)).toBe(false);
    expect(openLevel(s, 1)).toBe(true);
  });
  it('restores all eight boards, including each intermediate rescue and the wrap', () => {
    const s = fresh(93);
    for (let i = 0; i < total; i++) {
      if (i === 5) {
        openLevel(s, 5);
        expect(exchange(s, 0, s.materials.length - 1)).toBe(false);
        expect(checkpointOf({ ...s, released: true })).toBeNull();
      }
      solve(s, i);
    }
    expect(s.stats.shots).toBe(11);
    expect(s.wins.length).toBe(8);
    for (const phase of ['album', 'wrap']) expect(checkpointOf({ ...s, phase })).not.toBeNull();
    s.wins[0] = layout(0).start;
    expect(checkpointOf(s)).toBeNull();
  });
  it('leaves earlier takes intact when a new shoot replaces an incompatible checkpoint', () => {
    const earlier = { level: 'ice', kind: 'take', run: 12, shot: 'previous', at: '2026-01-01', objectives: ['T07'] };
    const saved = new Map([
      ['omt.scene.ice.v1', JSON.stringify({ v: 1, entries: [earlier], checkpoint: { run: 12, done: 1 } })],
    ]);
    const book = openBook('ice', checkpointOf, {
      getItem: (k) => saved.get(k) ?? null,
      setItem: (k, v) => {
        saved.set(k, v);
      },
    });
    expect(book.checkpoint).toBeNull();
    book.write(fresh(13));
    expect(JSON.parse(saved.get('omt.scene.ice.v1')!).entries).toEqual([earlier]);
    expect(book.forRun(13)).toEqual([]);
  });
  it('discards an unrelated checkpoint, an impossible inventory and an unearned album', () => {
    const s = fresh(150);
    for (const bad of [
      null,
      { run: 123, done: 6, stats: s.stats },
      { ...s, phase: 'album' },
      { ...s, phase: 'reward' },
      { ...s, stats: { ...s.stats, asked: 1 } },
      { ...s, level: 2 },
      { ...s, released: true },
      { ...s, misses: 1 },
      { ...s, materials: ['steel', 'steel', 'steel', 'steel'] },
      { ...s, materials: [{}] },
    ])
      expect(checkpointOf(bad)).toBeNull();
  });
});
