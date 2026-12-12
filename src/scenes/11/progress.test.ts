import { describe, expect, it } from 'vitest';
import { connect, cut, reset, work } from './evidence';
import { book, checkpointOf, fresh, type Save } from './progress';
import { absent, cycle, final, test, total } from './rules';

function resume(s: Save) {
  const copy = checkpointOf(JSON.parse(JSON.stringify(s)));
  expect(copy).toEqual(s);
  return copy!;
}
function solve(s: Save) {
  const { fault, prints } = test(s.roll);
  s.suspect = fault;
  s.choice = prints.findIndex(p => absent(fault, p));
}

describe('The stunt log', () => {
  it('keeps the first miss, both plug attempts and the saved result without charging twice', () => {
    let s = fresh(1);
    cut(s);
    s = resume(s);
    connect(s);
    cut(s);
    expect(s.stats.misses).toBe(1);
    reset(s);
    expect(s.done).toBe(0);
    connect(s);
    s = resume(s);
    connect(s);
    cut(s);
    s = resume(s);
    reset(s);
    expect(s.done).toBe(1);
    expect(book.forRun(s.run).map(e => e.shot)).toEqual(['stunt-take', 'stunt-connect', 'stunt-take']);
    expect(book.forRun(s.run).map(e => e.data?.attempt)).toEqual([1, 2, 2]);
  });
  it('preserves the cue and belt time through a cutaway, a wrong action and a missed stripe', () => {
    let s = { ...fresh(2), done: 2 };
    s.stats.time = 80;
    s.elapsed = 3.75;
    work(s, 'food');
    work(s, 'pump');
    cut(s);
    s = resume(s);
    expect(s.showing).toBe(true);
    expect(s.actions).toEqual(['food']);
    expect(s.result).toBe('');
    s.showing = false;
    work(s, 'air');
    s = resume(s);
    expect(s.result).toBe('wrong');
    expect(book.forRun(s.run)[1].data).toMatchObject({ cue: 'pump', part: 'air', at: 3.75, right: false });
    reset(s);
    expect(s.elapsed).toBe(0);
    expect(s.done).toBe(2);
    expect(s.attempt).toBe(1);
    s.elapsed = 16;
    cut(s);
    s = resume(s);
    expect(s.result).toBe('late');
    reset(s);
    work(s, 'food');
    s.showing = false;
    work(s, 'pump');
    s.showing = false;
    s.elapsed = 14;
    cut(s);
    s = resume(s);
    reset(s);
    expect(s.done).toBe(3);
    expect(s.stats).toMatchObject({ misses: 2, cuts: 2, first: 0, shots: 0 });
  });
  it('locks the pair on one clap, rotates tests and saves each original prediction', () => {
    let s = { ...fresh(3), done: final };
    s.suspect = 'reel';
    cut(s);
    expect(s.stats.shots).toBe(0);
    s.choice = 2;
    s.slow = true;
    cut(s);
    s = resume(s);
    cut(s);
    expect(s.result).toBe('fault');
    expect(s.stats.shots).toBe(1);
    reset(s);
    expect(s).toMatchObject({ roll: 1, suspect: null, choice: -1, attempt: 1, slow: false });
    s.suspect = 'reel';
    s.choice = 1;
    cut(s);
    s = resume(s);
    expect(s.result).toBe('effect');
    reset(s);
    solve(s);
    cut(s);
    s = resume(s);
    reset(s);
    expect(resume(s).done).toBe(total);
    expect(s.stats).toMatchObject({ misses: 2, cuts: 0, first: 0, shots: 3 });
    const record = book.forRun(s.run);
    expect(record.map(e => e.data?.result)).toEqual(['fault', 'effect', 'right']);
    expect(record[0].data).toMatchObject({ suspect: 'reel', choice: 'shoe', fault: 'frame', slow: true, missing: 'shoe' });
    expect(record[1].data).toMatchObject({ suspect: 'reel', choice: 'air', fault: 'reel', slow: false, missing: 'shoe' });
  });
  it('lets every test score first time and rotates past the end of the reel', () => {
    for (let i = 0; i < cycle; i++) {
      const s = { ...fresh(10 + i, i), done: final };
      solve(s);
      cut(s);
      expect(resume(s).stats.first).toBe(1);
      reset(s);
      expect(resume(s).roll).toBe((i + 1) % cycle);
    }
  });
  it('rejects a forged outcome, bad choices, impossible scores and partial transitions', () => {
    const s = fresh(98);
    for (const update of [
      { result: 'right' }, { choice: 0 }, { done: 2, connected: true }, { done: 3, actions: ['food'] },
      { done: final, choice: 3 }, { done: final, suspect: 'shoe' }, { done: 2, showing: true },
      { done: total }, { roll: cycle }, { attempt: 1 }, { stats: { ...s.stats, cuts: 1 } },
      { done: 2, elapsed: 17 }, { done: 3, elapsed: NaN }, { done: 4, actions: ['frame', 'reel', 'air'] },
    ]) expect(checkpointOf({ ...s, ...update })).toBeNull();
  });
});
