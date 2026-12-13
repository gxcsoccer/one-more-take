import { describe, expect, it } from 'vitest';
import { cut, reset } from './evidence';
import { book, checkpointOf, fresh, type Save } from './progress';
import { change, course, final, long, ready, short, total, type Edit, type Outcome } from './rules';

const saved = (s: Save) => checkpointOf(JSON.parse(JSON.stringify(s)));
function tryEdit(s: Save, edit: Edit) {
  expect(change(s, edit)).toBe(true);
  expect(saved(s)).toEqual(s);
}
function commit(s: Save, expected: Outcome) {
  const n = book.forRun(s.run).length;
  expect(ready(s)).toBe(true);
  cut(s);
  expect(s.result).toBe(expected);
  expect(saved(s)).toEqual(s);
  expect(change(s, { type: 'brake' })).toBe(false);
  cut(saved(s)!);
  expect(book.forRun(s.run)).toHaveLength(n + 1);
  reset(s);
  expect(saved(s)).toEqual(s);
}
describe('The courier’s take book', () => {
  it('retains missed predictions, results and edits through every checkpoint', () => {
    const s = fresh(1213);
    expect(saved(s)).toEqual(s);
    s.elapsed = course(s).arrive;
    commit(s, 'slip');
    expect(s.stats.free).toBe(true);
    expect(s.done).toBe(short);
    tryEdit(s, { type: 'plate', material: 'wood' });
    s.elapsed = course(s).arrive;
    commit(s, 'right');
    tryEdit(s, { type: 'runner', material: 'plastic' });
    tryEdit(s, { type: 'runner', material: 'rubber' });
    commit(s, 'order');
    tryEdit(s, { type: 'runner', material: 'steel' });
    tryEdit(s, { type: 'runner', material: 'wood' });
    tryEdit(s, { type: 'clear', index: 1 });
    expect(ready(s)).toBe(false);
    tryEdit(s, { type: 'runner', material: 'air' });
    commit(s, 'right');
    tryEdit(s, { type: 'arrow', index: 0, arrow: 'up' });
    tryEdit(s, { type: 'arrow', index: 1, arrow: 'same' });
    commit(s, 'arrows');
    for (const i of [0, 1]) {
      expect(s.arrows).toEqual([null, null]);
      tryEdit(s, { type: 'arrow', index: i, arrow: 'down' });
      tryEdit(s, { type: 'arrow', index: 1 - i, arrow: 'up' });
      commit(s, 'right');
    }
    expect(s.done).toBe(long);
    tryEdit(s, { type: 'brake' });
    s.elapsed = course(s).approach;
    expect(change(s, { type: 'brake' })).toBe(false);
    expect(change(s, { type: 'plate', material: 'wood' })).toBe(false);
    expect(saved(s)).toEqual(s);
    s.elapsed = course(s).leave;
    tryEdit(s, { type: 'plate', material: 'wood' });
    s.elapsed = course(s).arrive;
    commit(s, 'right');
    expect(s.done).toBe(final);
    tryEdit(s, { type: 'brake', side: 0 });
    tryEdit(s, { type: 'plate', index: 0, material: 'wood' });
    cut(s);
    expect(s.result).toBe('');
    tryEdit(s, { type: 'plate', index: 1, material: 'steel' });
    tryEdit(s, { type: 'plate', index: 0, material: 'steel' });
    tryEdit(s, { type: 'brake', side: 1 });
    expect(s.stats.shots).toBe(0);
    commit(s, 'slip');
    expect([s.roll, s.attempt, s.stops, s.liners]).toEqual([1, 1, [false, false], [null, null]]);
    tryEdit(s, { type: 'plate', index: 0, material: 'steel' });
    tryEdit(s, { type: 'plate', index: 1, material: 'wood' });
    tryEdit(s, { type: 'brake', side: 0 });
    commit(s, 'right');
    expect([s.done, s.stats.shots, s.stats.first, s.stats.misses]).toEqual([total, 2, 0, 4]);
    const attempts = book.forRun(s.run).map(e => e.data!);
    expect(attempts.filter(d => d.free)).toHaveLength(1);
    expect(attempts.filter(d => d.prediction).map(d => [d.first, d.attempt, d.result])).toEqual([
      [38, 1, 'slip'], [4, 2, 'right'],
    ]);
    expect(book.forRun(s.run + 1)).toEqual([]);
  });

  it('will not invent a win or a stamp from a damaged book', () => {
    const s = fresh(2);
    const invalid = (patch: object) => expect(checkpointOf({ ...s, ...patch })).toBeNull();
    for (const a of [null, false, [], [1], [1, 2], { length: 2 }]) invalid({ liners: a });
    invalid({ run: 0 });
    invalid({ result: 'right' });
    invalid({ stops: [true, false] });
    invalid({ elapsed: -1 });
    invalid({ done: total, liners: [null, null] });
    invalid({ done: final, stops: [true, true] });
    invalid({ done: final, stats: { ...s.stats, first: 1, shots: 1 } });
    invalid({ done: final, result: 'right', liners: ['steel', 'steel'], stops: [false, true], stats: { ...s.stats, first: 1, shots: 1 } });
    invalid({ done: long, liners: ['wood', 'steel'], elapsed: .1 });
    invalid({ done: long, elapsed: 2, stats: { ...s.stats, time: Infinity } });
  });
});
