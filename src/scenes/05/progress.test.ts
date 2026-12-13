import { describe, expect, it } from 'vitest';
import { openBook } from '../../kit/save';
import { layout, total } from './layout';
import {
  cleanPrint,
  film,
  frames,
  checkpointOf,
  develop,
  exchange,
  fresh,
  openLevel,
  park,
  retryTake,
  type Save,
} from './progress';

function burn(s: Save) {
  s.phase = 'burn';
  return develop(s);
}
const actions = [
  [[3, 0]],
  [[4, 1]],
  [
    [0, 2],
    [3, 4],
  ],
  [[2, 5]],
  [
    [1, 3],
    [4, 6],
  ],
  [
    [4, 2],
    [3, 1],
    [1, 4],
    [2, 5],
    [8, 6],
  ],
  [
    [0, 6],
    [5, 7],
    [1, 0],
    [6, 2],
    [7, 3],
    [9, 4],
  ],
  [
    [5, 2],
    [1, 3],
    [2, 4],
    [3, 5],
    [8, 6],
  ],
];
function solve(s: Save, level: number) {
  expect(openLevel(s, level)).toBe(true);
  const giveAt = level < 5 ? -1 : 2;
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
  it('leaves the failed photo behind on retry, keeping the attempt across reload', () => {
    const s = fresh(121);
    expect(retryTake(s)).toBe(false);
    expect(burn(s)?.data?.reason).toBe('melt');
    expect(retryTake(s)).toBe(true);
    const copy = checkpointOf(JSON.parse(JSON.stringify(s)))!;
    expect(copy.phase).toBe('arrange');
    expect(copy.misses).toBe(1);
    expect(burn(copy)?.data?.attempt).toBe(2);
    expect(copy.misses).toBe(2);
    expect(retryTake(copy)).toBe(true);
    expect(exchange(copy, 0, 3)).toBe(true);
    expect(burn(copy)?.data?.right).toBe(true);
    expect(copy.misses).toBe(0);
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
    expect(s.stamped).toEqual(Array(total).fill(true));
    expect(film(s)).toBe(0);
    expect(cleanPrint(s)).toBe(true);
    expect(frames(0)).toBe(1);
    expect(frames(7)).toBe(2);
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
  it('feeds film once at ignition, even if a take reloads or a rescue is interrupted', () => {
    const s = fresh(108);
    expect(film(s)).toBe(1);
    s.phase = 'burn';
    expect(film(s)).toBe(0);
    const pending = checkpointOf(structuredClone(s))!;
    expect(film(pending)).toBe(0);
    expect(develop(pending)?.data?.clean).toBe(false);
    expect(develop(pending)).toBeNull();
    expect(pending.burns).toBe(1);
    expect(retryTake(pending)).toBe(true);
    expect(exchange(pending, 0, 3)).toBe(true);
    expect(burn(pending)?.data?.clean).toBe(false);
    expect(pending.stamped).toEqual([false]);
    expect(openLevel(pending, 0)).toBe(true);
    expect(film(pending)).toBe(1);
    expect(exchange(pending, 1, 3)).toBe(true);
    expect(burn(pending)?.data?.clean).toBe(true);
    const best = pending.wins[0].slice();
    expect(pending.stamped).toEqual([true]);
    expect(retryTake(pending)).toBe(true);
    expect(exchange(pending, 1, 2)).toBe(true);
    expect(burn(pending)?.data?.clean).toBe(false);
    expect(pending.wins[0]).toEqual(best);
    expect(pending.stamped[0]).toBe(true);
    expect(checkpointOf(structuredClone(pending))).toEqual(pending);
  });
  it('remembers a miss before the spoon was released but still awards the rescue', () => {
    const s = fresh(109);
    for (let i = 0; i < 5; i++) solve(s, i);
    openLevel(s, 5);
    expect(film(s)).toBe(2);
    expect(burn(s)?.data?.reason).toBe('melt');
    expect(film(s)).toBe(1);
    retryTake(s);
    for (const [a, b] of actions[5].slice(0, 2)) exchange(s, a, b);
    expect(burn(s)?.data?.freed).toBe(true);
    expect(film(s)).toBe(0);
    const again = checkpointOf(structuredClone(s))!;
    expect(again.misses).toBe(0);
    again.released = true;
    again.phase = 'arrange';
    for (const [a, b] of actions[5].slice(2)) exchange(again, a, b);
    expect(burn(again)?.data).toMatchObject({ right: true, clean: false });
    expect(again.stamped[5]).toBe(false);
    expect(again.wins).toHaveLength(6);
    solve(again, 5);
    expect(again.stamped[5]).toBe(true);
    expect(again.burns).toBe(2);
  });
  it('finishes the original boards and reconstructs their prints after the puzzle update', () => {
    const s = fresh(110);
    s.original = true;
    for (let i = 0; i < 5; i++) {
      openLevel(s, i);
      for (const [a, b] of [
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
      ][i])
        expect(exchange(s, a, b)).toBe(true);
      expect(burn(s)?.data?.right).toBe(true);
    }
    const old = (m: string) => Array.from(m, (c) => (c === 's' ? ('steel' as const) : ('wood' as const)));
    const prior = { ...s, level: 5, phase: 'burn', materials: old('sswwws'), burns: undefined, stamped: undefined };
    const restored = checkpointOf(prior)!;
    expect(restored.original).toBe(true);
    expect(restored.stamped.some(Boolean)).toBe(false);
    expect(develop(restored)?.data?.freed).toBe(true);
    restored.released = true;
    restored.phase = 'arrange';
    exchange(restored, 0, 2);
    exchange(restored, 5, 3);
    expect(burn(restored)?.data?.right).toBe(true);
    expect(openLevel(restored, 6)).toBe(true);
    expect(restored.materials).toEqual(layout(6, true).start);
    restored.wins.push(old('wwsswssww'), old('swwwwsssww'));
    restored.stats.shots += 4;
    const album = checkpointOf({ ...restored, phase: 'album', stamped: undefined, burns: undefined });
    expect(album?.wins).toHaveLength(8);
    expect(album?.stamped).toEqual(Array(8).fill(false));
    expect(checkpointOf({ ...s, burns: -1 })).toBeNull();
    expect(checkpointOf({ ...s, stamped: [true] })).toBeNull();
  });

  it('keeps the crossing notes on a suspended board only until play resumes', () => {
    const s = fresh(111);
    solve(s, 0);
    solve(s, 1);
    openLevel(s, 2);
    s.crossingNotes = true;
    expect(checkpointOf(structuredClone(s))).toEqual(s);
    expect(checkpointOf({ ...s, phase: 'burn' })).toBeNull();
    expect(openLevel(s, 1)).toBe(true);
    expect(s.crossingNotes).toBeUndefined();
    expect(checkpointOf({ ...s, crossingNotes: true })).toBeNull();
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
