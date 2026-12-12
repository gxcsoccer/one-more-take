import { describe, expect, it } from 'vitest';
import { call, deliver, resetTake, sign } from './evidence';
import { book, canClap, canLift, checkpointOf, fresh, type Save } from './progress';
import { covered, demo, final, lift, locked, order, patience, pull, total, water, type Vessel } from './rules';

const tag = (read: number) => ({ read, seconds: 3.2, column: read });
function pour(s: Save, k: Vessel, n: number) {
  const a = lift(s, k);
  pull(a, n);
  deliver(s, a.pour);
}
function resume(s: Save) {
  const saved = checkpointOf(JSON.parse(JSON.stringify(s)));
  expect(saved).toEqual(s);
  return saved!;
}

describe('On the bath set', () => {
  it('opens on labelled handles, requires a reading on the swap and preserves early readings', () => {
    const s = fresh(1);
    expect(canLift(s, 'kettle')).toBe(true);
    expect(canLift(s, 'bucket')).toBe(true);
    expect(canClap(s)).toBe(false);
    pour(s, 'kettle', 2);
    call(s);
    resetTake(s);
    expect(s.done).toBe(1);
    expect(canLift(s, 'kettle')).toBe(false);
    pour(s, 'kettle', 3);
    expect(s.pours).toHaveLength(0);
    sign(s, 1, { read: 23, seconds: .12, column: 23 });
    pour(s, 'bucket', 1);
    expect(water(s).celsius).toBeGreaterThan(40);
    const entries = book.forRun(s.run), row = entries[entries.length - 1].data!;
    expect(row).toMatchObject({ read: 23, supply: 50, before: 40, after: 41, manual: true, flow: 'in' });
    expect(JSON.parse(String(row.trace))[3][1]).toBeCloseTo(40.77);
    call(s);
    expect(resume(s).result).toBe('hot');
  });
  it('records the source, the supply used and the failure, then restarts only this order', () => {
    const s = { ...fresh(2), done: 2 };
    for (let i = 0; i < 3; i++) {
      expect(canLift(s, 'pitcher')).toBe(false);
      sign(s, 2, tag(24));
      pour(s, 'pitcher', 2);
      expect(locked(s)).toBe(true);
      call(s);
      call(s);
      expect(s.result).toBe('cold');
      expect(resume(s).lamps).toBe(2 - i);
      resetTake(s);
      expect(s.done).toBe(2);
      expect(s.attempt).toBe(i + 1);
    }
    expect(s.lamps).toBe(3);
    expect(s.stats.walkouts).toBe(1);
    expect(book.forRun(s.run).filter(e => e.shot === 'bath-probe').map(e => e.data?.station)).toEqual(['fire', 'fire', 'fire']);
    sign(s, 0, tag(50));
    pour(s, 'pitcher', 2);
    call(s);
    expect(resume(s).result).toBe('right');
  });
  it('runs the clock in all three waves, including while choosing a supply', () => {
    for (const done of [0, 1, 2, 3, 4, final]) {
      const s = { ...fresh(40 + done), done, rehearsal: done === final ? 2 : 0 };
      call(s, true);
      expect(s.result).toBe('');
      s.elapsed = s.stats.time = patience(s);
      call(s, true);
      expect(resume(s).result).toBe('late');
      expect(s.lamps).toBe(2);
      resetTake(s);
      expect(s.done).toBe(done);
      expect(s.elapsed).toBe(0);
    }
  });
  it('finishes the rehearsals, locks zero through a reload, then reveals a new order exactly once', () => {
    let s = { ...fresh(3), done: final };
    expect(demo(s)).toBe(true);
    pour(s, 'cup', 1);
    call(s);
    resetTake(s);
    expect(s.rehearsal).toBe(1);
    pour(s, 'pitcher', 4);
    expect(canClap(s)).toBe(false);
    pour(s, 'pitcher', 2);
    call(s);
    resetTake(s);
    expect(covered(s)).toBe(true);
    pour(s, 'pitcher', 0);
    s = resume(s);
    expect(locked(s)).toBe(true);
    expect(canClap(s)).toBe(true);
    pour(s, 'cup', 1);
    expect(water(s).parts).toBe(12);
    call(s);
    s = resume(s);
    call(s);
    expect(s.stats.shots).toBe(1);
    expect(s.lamps).toBe(2);
    resetTake(s);
    expect(order(s)).toMatchObject({ from: 36, goal: 38 });
    pour(s, 'pitcher', 2);
    call(s);
    expect(resume(s).result).toBe('right');
    resetTake(s);
    expect(resume(s).done).toBe(total);
    expect(s.stats.first).toBe(0);
    const shots = book.forRun(s.run).filter(e => e.data?.prediction);
    expect(shots.map(e => [e.data?.amount, e.data?.after, e.data?.reason])).toEqual([[0, 35, 'cold'], [2, 38, 'right']]);
  });
  it('rejects tampering, repeated deliveries, bad times, and impossible water or outcomes', () => {
    const s = { ...fresh(4), done: final, rehearsal: 2 };
    pour(s, 'pitcher', 3);
    const p = s.pours[0];
    for (const changes of [{ result: 'hot' }, { pours: [p, p] }, { lamps: 0 }, { tags: { cup: tag(80) } },
      { pours: [{ ...p, supply: 51 }] }, { pours: [{ ...p, starts: [3, 2] }] }, { pours: [{ ...p, vessel: 'cup' }] },
      { pours: [{ ...p, starts: [Infinity] }] }, { tags: { bucket: '<svg>' } }, { station: 0 }, { rehearsal: 9 }]) {
      expect(checkpointOf({ ...s, ...changes })).toBeNull();
    }
  });
});
