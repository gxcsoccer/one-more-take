import { describe, expect, it } from 'vitest';
import { bath, degrees, dispense, heatFlow, mix, pulse, sensor, settle, trace, watch } from '../../sim/heat';
import { band, blind, capacity, choices, covered, demo, dose, final, finish, hot, left, lift, movement,
  need, order, orders, pull, slack, sources, stationWater, supply, verdict, water, type Take, type Vessel } from './rules';

const take = (done: number, attempt = 0): Take => ({ done, attempt, rehearsal: 2, station: -1, pours: [] });
function deliver(s: Take, v: Vessel, n: number) {
  const a = lift(s, v);
  pull(a, n);
  s.pours.push(a.pour);
}

describe('A metered bath', () => {
  it('starts with twelve cups, rounds once, and transfers energy from warmer to cooler', () => {
    const w = bath(35);
    expect([0, 1, 2, 3, 4, 5, 6].map(n => degrees(mix(w, hot, n)))).toEqual([35, 36, 37, 38, 39, 39, 40]);
    expect(mix(w, hot, 3)).toEqual({ celsius: 38, parts: 15 });
    expect(mix(mix(w, 50, 1), 50, 2)).toEqual(mix(w, hot, 3));
    for (const t of [24, 35, 50]) {
      const mixed = mix(w, t, 4);
      expect(mixed.celsius * mixed.parts).toBeCloseTo(12 * 35 + 4 * t);
      expect(heatFlow(w, t, 4)).toBe(t > 35 ? 'in' : t < 35 ? 'out' : 'none');
      expect(heatFlow(w, t, 0)).toBe('none');
    }
  });
  it('lets the child recover by adding the other water and changes the supply on take two', () => {
    const first = take(0), second = take(1);
    expect(supply(first, 'kettle')).toBe(supply(second, 'bucket'));
    deliver(first, 'kettle', 3);
    expect(verdict(first)).toBe('hot');
    deliver(first, 'bucket', 1);
    expect(verdict(first)).toBe('right');
    expect(left(first, 'bucket')).toBe(capacity.bucket - 1);
    deliver(second, 'kettle', 3);
    expect(verdict(second)).toBe('right');
  });
  it('measures the moving column, including early releases in both directions', () => {
    expect(sensor(20, 50, 0)).toBe(20);
    expect(sensor(20, 50, settle / 2)).toBe(42.5);
    expect(sensor(50, 24, settle / 2)).toBe(30.5);
    expect(sensor(20, 50, settle)).toBe(50);
    expect(sensor(50, 24, 9)).toBe(24);
  });
  it('keeps the actual gaps between clicks, no undo or phantom doses', () => {
    const s = take(final), a = lift(s, 'pitcher'), w = bath(35);
    pull(a, 1);
    const t = a.pour.starts[0];
    expect(movement(a).progress).toBeCloseTo(0);
    expect(dispense(a.pour, t)).toBe(0);
    expect(dispense(a.pour, t + pulse / 2)).toBeCloseTo(.5);
    a.age = 6;
    expect(a.released).toBe(false);
    expect(movement(a)).toEqual({ progress: 0, front: 0, tail: 0 });
    pull(a, 3);
    pull(a, 1);
    a.released = true;
    pull(a, 5);
    expect(a.pour.starts).toHaveLength(3);
    expect(watch(w, a.pour, 5)).toEqual(mix(w, 50, 1));
    const readings = trace(w, a.pour);
    expect(readings[3][1]).toBe(36.15);
    expect(readings[4][0]).toBeGreaterThan(6);
    expect(readings[4][1]).toBe(36.15);
    expect(readings[9][1]).toBe(38);
    a.age = finish(a);
    expect(movement(a).progress).toBeCloseTo(0);
  });
});

describe('The lift', () => {
  it('gives seven full bands and a unique interior answer for every constrained order', () => {
    const step = band(1180, 820);
    expect(step).toBeGreaterThanOrEqual(40);
    const samples = Array.from({ length: step * 7 }, (_, i) => dose(slack + i + .5, step, 6));
    const goals = [...orders.slice(2), ...blind];
    for (const o of goals) {
      expect(need(o, 0) || need(o, 6)).toBe(false);
      const hits = samples.filter(n => need(o, n));
      expect(hits).toHaveLength(step);
      expect(hits.length / samples.length).toBeLessThanOrEqual(.15);
      expect(new Set(hits).size).toBe(1);
      if (o.source) {
        expect(sources.filter((_, i) => stationWater(o, i) === hot)).toEqual([o.source]);
        for (const n of samples) expect(degrees(mix(bath(o.from), 24, n))).toBeLessThan(o.goal);
      }
    }
    expect(orders.slice(2).map(o => o.source)).toEqual(sources);
    expect(1 / 7 ** (orders.length - 2)).toBeCloseTo(.002915, 6);
  });
  it('makes the two rehearsals comparable, changes the start on a retake and rejects every cup', () => {
    const rehearsal = take(final);
    for (const i of [0, 1]) {
      rehearsal.rehearsal = i;
      rehearsal.pours = [];
      expect(demo(rehearsal)).toBe(true);
      expect(covered(rehearsal)).toBe(false);
      const v = choices(rehearsal)[0];
      deliver(rehearsal, v, capacity[v]);
      expect(degrees(water(rehearsal))).toBe(i ? 40 : 36);
    }
    const solutions = blind.map((_, i) => {
      const s = take(final, i);
      expect(covered(s)).toBe(true);
      expect(choices(s)).toEqual(['cup', 'pitcher']);
      deliver(s, 'cup', 1);
      expect(verdict(s)).toBe('cold');
      return [0, 1, 2, 3, 4, 5, 6].find(n => need(order(s), n));
    });
    expect(solutions).toEqual([3, 2, 4, 5]);
  });
});
