import { describe, expect, it } from 'vitest';
import { openBook } from '../../kit/save';
import { levels, type Site } from './model';
import { askOwn, checkpointOf, develop, fresh, openLevel, type Save } from './progress';

const solutions: Site[][] = [
  ['high'], ['high', 'low'], ['back', 'kick', 'high', 'shin'], ['high', 'kick', 'leg', 'legBack'],
  ['high', 'kick', 'low', 'arm', 'air', 'gut'], ['kick', 'high', 'low', 'fork', 'legBack'],
  ['high', 'back', 'low', 'kick', 'armBack', 'legBack'],
];
const reopen = (s: Save) => checkpointOf(JSON.parse(JSON.stringify(s)));
function complete() {
  const s = fresh(13);
  for (const n of levels) {
    expect(openLevel(s, n)).toBe(true);
    expect(reopen(s)).toEqual(s);
    s.sites = solutions[n - 1].slice();
    s.phase = 'roll';
    expect(reopen(s)).toEqual(s);
    const record = develop(s)!;
    expect(record.kind).toBe('got-shot');
    expect(record.objectives).toEqual(['H01', 'I04']);
    expect(record.data?.setup).toBe(s.sites.join(','));
    expect(reopen(s)).toEqual(s);
    expect(s.wins).toHaveLength(n);
  }
  s.phase = 'album';
  return s;
}

describe('Film, questions and evidence', () => {
  it('develops the immutable pending shot only once, even over a reload', () => {
    const s = fresh(2);
    expect(openLevel(s, 2)).toBe(false);
    s.sites = ['low'];
    s.phase = 'roll';
    expect(openLevel(s, 1)).toBe(false);
    const loaded = reopen(s)!;
    expect(develop(loaded)?.data).toMatchObject({ right: false, reason: 'away', attempt: 1, beat: 1 });
    expect(develop(loaded)).toBeNull();
    expect(reopen(loaded)?.stats).toMatchObject({ shots: 1, misses: 1 });
    loaded.phase = 'roll';
    loaded.sites = ['high'];
    expect(develop(loaded)?.data).toMatchObject({ right: true, clean: false, attempt: 2 });
    expect(reopen(loaded)?.stamped).toEqual([false]);
    expect(loaded.stats.shots).toBe(2);
    expect(openLevel(loaded, 1)).toBe(true);
    loaded.phase = 'roll';
    loaded.sites = ['high'];
    expect(develop(loaded)?.data).toMatchObject({ clean: true, attempt: 3 });
    expect(reopen(loaded)?.attempts[0]).toBe(3);
    expect(reopen(loaded)?.stamped).toEqual([true]);
  });
  it('a messy reshoot cannot borrow the first-try stamp or replace its layout', () => {
    const s = complete();
    expect(reopen(s)).toEqual(s);
    expect(openLevel(s, 2)).toBe(true);
    s.phase = 'roll';
    s.sites[1] = 'high2';
    expect(develop(s)?.data).toMatchObject({ reason: 'stuckHigh', attempt: 2 });
    s.phase = 'roll';
    s.sites[1] = 'low2';
    expect(develop(s)?.data).toMatchObject({ clean: false, attempt: 3 });
    expect(reopen(s)?.wins[1]).toEqual(['high', 'low']);
    expect(s.stamped.every(Boolean)).toBe(true);
    s.phase = 'wrap';
    expect(reopen(s)?.stats).toMatchObject({ shots: 9, misses: 1 });
  });
  it('rejects invented awards, crossed parts, duplicate seats and tampered old saves', () => {
    const s = complete();
    const reject = (edit: (a: Save) => void) => {
      const bad = structuredClone(s);
      edit(bad);
      expect(reopen(bad)).toBeNull();
    };
    reject(a => { a.wins[5][3] = 'arm'; });
    reject(a => { a.wins[2][3] = null; });
    reject(a => { a.wins[1][1] = 'high'; });
    reject(a => { a.wins[0][0] = 'air'; });
    reject(a => { a.sites[0] = null; });
    reject(a => { a.attempts.pop(); });
    reject(a => { a.attempts[4]--; });
    reject(a => { a.stats.shots = 6; });
    reject(a => { a.stats.asked = 4; });
    reject(a => { a.stamped.pop(); });
    reject(a => { a.sites.splice(2, 1); });
    reject(a => { a.sites[4] = 'arm'; });
    expect(checkpointOf({ ...fresh(8), phase: 'wrap' })).toBeNull();
    expect(checkpointOf({ ...fresh(8), phase: 'result' })).toBeNull();
    expect(checkpointOf({ ...fresh(8), phase: 'album' })).toBeNull();
    const old = { run: 1, actions: [], roll: [], done: 3 };
    const entry = { level: 'stunt', run: 1, at: '2026-01-01', kind: 'take', objectives: ['H01'], shot: 'belt' };
    let stored = JSON.stringify({ v: 1, checkpoint: old, entries: [entry] });
    const book = openBook('stunt', checkpointOf, { getItem: () => stored, setItem: (_, next) => { stored = next; } });
    expect(book.checkpoint).toBeNull();
    book.write(fresh(2));
    expect(JSON.parse(stored).entries).toEqual([entry]);
  });
  it('records H03 only for a child’s own submitted words', () => {
    const s = complete();
    expect(askOwn(s, 'Why?')).toBeNull();
    s.phase = 'wrap';
    for (const entry of ['', '  ', '？？', '1234', 'x'.repeat(161)]) expect(askOwn(s, entry)).toBeNull();
    const q = '跑步时为什么心跳变快？';
    expect(askOwn(s, '  ' + q)).toMatchObject({ objectives: ['H03'], data: { question: q } });
    expect(askOwn(s, q)).toBeNull();
    expect(reopen(s)?.question).toBe(q);
    expect(s.stats).toMatchObject({ asked: 0, shots: 7 });
  });
});
