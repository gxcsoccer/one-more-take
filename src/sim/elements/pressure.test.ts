import { describe, expect, it } from 'vitest';
import { Pressure } from './pressure';
import { squeeze } from '../../games/elements/levels/matter';
import { M, dt } from '../elements';

function run(p: Pressure, seconds: number) {
  const total = p.total;
  for (let i = 0; i < Math.round(seconds / dt); i++) {
    p.step();
    expect(p.total).toBeCloseTo(total, 7);
  }
}
function opened() {
  const p = new Pressure(squeeze);
  expect(p.down(p.handle(0))).toBe(false);
  expect(p.refusal?.icon).toBe('hatch');
  expect(p.masses[1]).toBe(0);
  p.down(p.opening);
  p.up();
  run(p, 0.15);
  expect(p.masses[1]).toBeGreaterThan(0);
  expect(p.ready).toBe(false);
  expect(p.tracers.some((x) => x > 0 && x < 2)).toBe(true);
  run(p, 2.8);
  expect(p.ready).toBe(true);
  expect(p.density(0)).toBeCloseTo(p.density(1), 2);
  return p;
}
function push(p: Pressure, i: number, amount: number) {
  const a = p.handle(i);
  expect(p.down(a)).toBe(true);
  p.move({ x: a.x, y: a.y + amount });
  run(p, 0.4);
}

describe('Pressure, compression and a travelling pulley', () => {
  it('rejects the water stroke, then lifts with the same charge of air', () => {
    const p = opened(),
      f = p.field;
    const count = () => f.amount.reduce((a, n, i) => a + (f.material[i] === M.Water ? n : 0), 0);
    expect(count()).toBe(128);
    push(p, 2, 260);
    p.up();
    expect(count()).toBe(128);
    expect(p.rows).toBe(0);
    expect(p.refusal?.icon).toBe('chamber');
    expect(p.won).toBeUndefined();
    push(p, 0, 247);
    expect(squeeze.base - p.load.y).toBeCloseTo(p.length * 0.5);
    expect(p.load.y).toBe(p.goal);
    expect(p.density(0)).toBeGreaterThan(1.4);
    expect(p.density(1)).toBeGreaterThan(1.2);
    p.up();
    run(p, 1.6);
    expect(p.won?.stars).toEqual([true, true, true]);
    expect(p.tracers).toHaveLength(96);
  });
  it('pushes an incomplete stroke back to its stop on release and cancellation', () => {
    const p = opened();
    for (let i = 0; i < 5; i++) {
      push(p, 0, 109);
      expect(p.length).toBeGreaterThan(100);
      expect(p.load.y).toBeGreaterThan(p.goal);
      expect(p.latched).toBe(false);
      p.up(i % 2 === 0);
      run(p, 1.3);
      expect(p.length).toBe(0);
      expect(p.won).toBeUndefined();
      expect(p.total).toBeCloseTo(264, 7);
    }
  });
});
