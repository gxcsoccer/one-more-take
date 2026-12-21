import { describe, it, expect } from 'vitest';
import { Machine, bore, sphere, parts, temperatures, catchHeight, rim, type Direction, type Part } from './hat';

function apply(m: Machine, part: Part, dir: Direction, t: number, holdIce = false) {
  m.touch(part, dir);
  for (let j = 0; j < Math.round(60 * t); j++) {
    m.touch(part, dir, true);
    m.step(1 / 60, holdIce);
  }
  return m.read();
}
describe('The magician’s actual working parts', () => {
  it('starts in one room and exchanges heat with it on both sides of ambient', () => {
    const m = new Machine();
    expect(temperatures(m.read())).toEqual([20, 20, 20, 20, 20]);
    for (const i of parts) {
      m.touch(i, i % 2 ? 1 : -1);
    }
    m.step(1);
    const s = m.read();
    expect(s.ring).toBeLessThan(20);
    expect(s.liquid).toBeGreaterThan(20);
    expect(s.gas).toBeLessThan(20);
    expect(s.water).toBeGreaterThan(20);
    expect(s.ball).toBeLessThan(20);
    m.step(20);
    expect(temperatures(m.read())).toEqual([20, 20, 20, 20, 20]);
  });
  it('passes a smaller ball OR a larger ring, at 50 °C and beyond', () => {
    expect(bore(20)).toBeLessThan(sphere(20));
    expect(bore(20)).toBeGreaterThan(sphere(0));
    for (const t of [40, 50, 60, 70, 80]) expect(bore(t)).toBeGreaterThan(sphere(20));
    const m = new Machine();
    expect(apply(m, 0, 1, 1).fits).toBe(true);
    expect(m.read().ring).toBeGreaterThan(50);
    expect(apply(m, 0, 1, 8).fits).toBe(true);
    expect(apply(new Machine(), 4, -1, 1).fits).toBe(true);
    expect(apply(new Machine(), 0, -1, 2).fits).toBe(false);
    expect(apply(new Machine(), 4, 1, 2).fits).toBe(false);
  });
  it('tracks both diameters, including two simultaneous opposing strokes', () => {
    const m = new Machine();
    m.touch(0, 1);
    m.touch(4, -1);
    m.step(0.25);
    expect(m.read().fits).toBe(true);
    expect(m.read().ring).toBeLessThan(35);
    expect(m.read().ball).toBeGreaterThan(5);
  });
  it('compares the column with the measured catch and raises the platform with the gas', () => {
    const m = new Machine();
    const initial = m.read();
    expect(initial.air).toBe(7);
    expect(initial.level).toBeGreaterThan(catchHeight);
    expect(apply(m, 1, -1, 1).level).toBeCloseTo(catchHeight, 7);
    const up = apply(m, 2, 1, 1);
    expect(up.lift).toBeCloseTo(rim, 7);
    expect(up.bellows).toBeGreaterThan(2 * initial.bellows);
    expect(up.air / initial.air).toBeCloseTo((273.15 + up.gas) / 293.15, 6);
    const low = apply(m, 2, -1, 3);
    expect(low.lift).toBeLessThan(initial.lift);
    expect(low.bellows).toBeLessThan(initial.bellows);
  });
  it('keeps 0 °C on both sides of the phase change, never refreezing hot water', () => {
    const m = new Machine();
    const half = apply(m, 3, -1, 0.83);
    expect(half.water).toBe(0);
    expect(half.ice).toBeCloseTo(0.5, 1);
    const ice = apply(m, 3, -1, 1, true);
    expect(ice.ice).toBe(1);
    expect(ice.water).toBe(0);
    m.step(11, true);
    expect(m.read().ice).toBe(1);
    const melt = apply(m, 3, 1, 0.34, true);
    expect(melt.water).toBe(0);
    expect(melt.ice).toBeCloseTo(0.5, 1);
    expect(apply(m, 3, 1, 2, true).water).toBeGreaterThan(60);
    for (let n = 0; n < 100; n++) {
      m.step(0.2, true);
      expect(m.read().ice).toBe(0);
      expect(m.read().water).toBeGreaterThanOrEqual(20);
    }
  });
  it('preserves the same heat input across frame rates', () => {
    const run = (hz: number) => {
      const m = new Machine();
      for (const i of parts) m.touch(i, i % 2 ? -1 : 1);
      for (let f = 0; f < 3 * hz; f++) m.step(1 / hz);
      return m.read();
    };
    expect(run(30)).toEqual(run(120));
    expect(run(60)).toEqual(run(17));
  });
});
