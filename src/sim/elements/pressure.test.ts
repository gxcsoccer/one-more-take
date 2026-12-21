import { finish } from './finish-fixture';
import { describe, it, expect } from 'vitest';
import { Pressure } from './pressure';
import { squeeze } from '../../games/elements/levels/matter';
import { M, dt } from '../elements';

function run(p: Pressure, seconds: number) {
  const total = p.total;
  for (let i = 0; i < Math.round(seconds / dt); i++) {
    p.step();
    expect(p.total).toBeCloseTo(total, 7);
    if (!p.open) expect(p.masses[1] + p.masses[2]).toBe(0);
  }
}
function push(p: Pressure, i: number, amount: number) {
  const a = p.handle(i);
  expect(p.down(a)).toBe(true);
  p.move({ x: a.x, y: a.y + amount });
  run(p, 0.4);
}
describe('Pressure, compression and a travelling pulley', () => {
  it('packs the same air into less space, holds it there, then spreads it on a separate tap', () => {
    const p = new Pressure(squeeze);
    expect(p.down(p.opening)).toBe(false);
    expect(p.refusal?.icon).toBe('piston');
    const air = p.density(0);
    expect(p.ml(0)).toBe(p.ml(2));
    push(p, 0, 250);
    expect(p.latched).toBe(false);
    expect(squeeze.base - p.load.y).toBeCloseTo(p.length * 0.5);
    expect(p.load.y).toBe(p.highMark);
    p.up();
    expect(p.latched).toBe(true);
    run(p, 5.3);
    expect(p.ml(0)).toBe(50);
    expect(p.density(0) * p.ml(0)).toBeCloseTo(air * 160, 7);
    expect(p.tracers.every((t) => t === 0)).toBe(true);
    expect(p.open).toBe(false);
    expect(p.won).toBeUndefined();
    expect(p.down(p.opening)).toBe(true);
    p.up(true);
    expect(p.open).toBe(false);
    expect(p.down(p.opening)).toBe(true);
    run(p, 1);
    p.up();
    run(p, 0.15);
    expect(p.masses[1]).toBeGreaterThan(0);
    expect(p.ready).toBe(false);
    expect(p.load.y).toBeGreaterThan(p.highMark);
    expect(p.load.y).toBeLessThan(squeeze.base);
    expect(p.tracers.some((t) => t > 0 && t < 2)).toBe(true);
    run(p, 3.2);
    expect(p.ready).toBe(true);
    expect(p.load.y).toBe(squeeze.base);
    expect(p.rows).toBe(0);
    expect(p.comparison).toEqual([110, 110]);
    for (const side of [0, 2]) {
      const count = p.tracers.filter((n) => Math.abs(n - side) < 0.01).length;
      expect(count).toBeGreaterThanOrEqual(45);
      expect(count).toBeLessThanOrEqual(48);
    }
    expect(p.density(0)).toBeCloseTo(p.density(1), 2);
    expect([p.ml(0), p.pipeVolume, p.ml(1), p.gasVolume]).toEqual([160, 10, 160, 330]);
    expect(finish(p)).toEqual([true, true, false]);
  });
  it.each([true, false])(
    'lets the player feel the water stop and compare both readings, water first %s',
    (waterFirst) => {
      const p = new Pressure(squeeze);
      const water = () => {
        const f = p.field;
        const count = () => f.amount.reduce((a, n, i) => a + (f.material[i] === M.Water ? n : 0), 0);
        const rows = p.rows;
        expect(count()).toBe(128);
        push(p, 2, 260);
        p.up();
        expect(count()).toBe(128);
        expect(p.rows).toBe(rows);
        expect(p.ml(2)).toBe(160);
        expect(p.blockedAt).toBeGreaterThanOrEqual(0);
        expect(p.refusal).toBeUndefined();
      };
      if (waterFirst) water();
      push(p, 0, 90);
      p.up();
      run(p, 0.55);
      push(p, 0, 151);
      p.up();
      if (!waterFirst) water();

      expect(p.down(p.opening)).toBe(true);
      p.up();
      run(p, 3.1);
      expect(p.tracers).toHaveLength(96);
      expect(p.gasVolume).toBe(330);
      expect(finish(p)).toEqual([true, false, true]);
    }
  );
  it('finds a rebounding gas, a resistant liquid and an extra lift without a label tap', () => {
    const p = new Pressure(squeeze);
    push(p, 2, 120);
    p.up();
    push(p, 0, 70);
    p.up();
    run(p, 0.41);
    expect(p.observation).toEqual([2, 2]);
    push(p, 0, 253);
    p.up();
    expect(p.down(p.opening)).toBe(true);
    p.up();
    run(p, 3.7);
    expect(finish(p)).toEqual([true, true, true]);
  });
  it('allows both discoveries at the stop and again as the gas fills the second chamber', () => {
    const p = new Pressure(squeeze);
    push(p, 0, 212);
    p.up();
    expect(p.latched).toBe(true);
    expect(p.down(p.handle(0))).toBe(true);
    p.up();
    run(p, 0.84);
    expect(p.latched).toBe(false);
    expect(p.rows).toBe(0);
    expect(p.observedSites.has(1)).toBe(true);
    const q = new Pressure(squeeze);
    push(q, 0, 212);
    q.up();
    expect(q.down(q.opening)).toBe(true);
    q.up();
    run(q, 1.68);
    expect(q.rows).toBe(0);
    expect(q.observedSites.size).toBe(0);
    push(q, 0, 82);
    q.up();
    expect(q.ready).toBe(false);
    run(q, 0.7);
    expect(q.observedSites.has(1)).toBe(true);
    push(q, 2, 90);
    q.up();
    run(q, 4.4);
    expect(q.total).toBeCloseTo(264, 6);
    expect(q.gasVolume).toBe(330);
    expect(finish(q)).toEqual([true, true, true]);
  });
  it('springs back from partial strokes and interrupted full strokes without losing air', () => {
    const p = new Pressure(squeeze);
    for (let i = 0; i < 5; i++) {
      const cancel = i % 2 === 0;
      push(p, 0, cancel ? 245 : 109);
      expect(p.length).toBeGreaterThan(100);
      expect(p.latched).toBe(false);
      p.up(cancel);
      run(p, 1.3);
      expect(p.length).toBe(0);
      expect(p.won).toBeUndefined();
      expect(p.total).toBeCloseTo(264, 7);
    }
  });
});
