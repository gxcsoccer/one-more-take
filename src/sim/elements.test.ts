import { describe, expect, it } from 'vitest';
import {
  Elements,
  M,
  dt,
  fusion,
  boiling,
  softening,
  capacity,
  compress,
  vent,
  pressure,
  h2o,
  type Material,
} from './elements';

function advance(f: Elements, seconds: number) {
  for (let i = 0; i < Math.round(seconds / dt); i++) f.step();
}
const sum = (x: Float64Array) => x.reduce((v, a) => v + a, 0);
const quantity = (f: Elements, m: (n: number) => boolean) =>
  f.amount.reduce((v, n, i) => (m(f.material[i]) ? v + n : v), 0);
const air = (n: number) => n === M.Air;

describe('Heat only crosses contact surfaces', () => {
  function through(m: Material, source: number, rest: number) {
    // A four-cell sample gives us the transient, before the two
    // ends of even a very thin stick have reached equilibrium.
    const f = new Elements(6, 1);
    f.put(0, M.Plate, source);
    f.fill({ x: 1, y: 0, w: 4, h: 1 }, m, rest);
    f.put(5, M.Metal, rest);
    advance(f, 0.8);
    expect(f.temperature[0]).toBe(source);
    return Math.abs(f.temperature[5] - rest);
  }
  it.each([
    [100, 20],
    [20, 100],
  ])('orders conductors in both directions from %i to %i', (hot, room) => {
    const delta = (m: Material) => through(m, hot, room);
    const mid = [M.Wood, M.Plastic, M.Rubber, M.Glass, M.Cork].map(delta);
    expect(delta(M.Metal)).toBeGreaterThan(3 * Math.max(...mid));
    expect(delta(M.Air)).toBeLessThan(Math.min(...mid));
    expect(delta(M.Blanket)).toBeLessThan(Math.min(...mid));
    expect(delta(M.Air)).toBeGreaterThan(0);
    expect(delta(M.Vacuum)).toBe(0);
  });
  it('returns exposed objects to room temperature from either direction, including through fusion', () => {
    const f = new Elements(1, 2);
    f.put(1, M.Ice, -4);
    advance(f, 15);
    expect(f.temperature[1]).toBeGreaterThan(-4);
    expect(f.solid(1)).toBe(1);
    advance(f, 45);
    expect(f.temperature[0]).toBe(20);
    expect(f.temperature[1]).toBe(0);
    expect(f.solid(1)).toBeGreaterThan(0);
    expect(f.solid(1)).toBeLessThan(1);
    advance(f, 240);
    expect(f.material[1]).toBe(M.Water);
    expect(f.temperature[1]).toBeGreaterThan(0);
    advance(f, 900);
    expect(f.temperature[1]).toBeCloseTo(20, 2);
    expect(quantity(f, h2o)).toBe(1);
    f.put(1, M.Metal, 90);
    advance(f, 1200);
    expect(f.temperature[1]).toBeCloseTo(20, 2);
    expect(f.temperature[0]).toBe(20);
  });
  it('reaches the same temperature without losing energy, weighted by both heat capacities', () => {
    const f = new Elements(2, 1);
    f.put(0, M.Metal, 95);
    f.put(1, M.Wood, 5);
    const before = sum(f.energy);
    advance(f, 28);
    const t = before / (capacity[M.Metal] + capacity[M.Wood]);
    expect(f.temperature[0]).toBeCloseTo(t, 6);
    expect(f.temperature[1]).toBeCloseTo(t, 6);
    expect(sum(f.energy)).toBeCloseTo(before, 9);
  });
  it('cannot introduce heat into an isothermal collection or wrap an edge across a row', () => {
    const f = new Elements(3, 2, M.Vacuum);
    f.put(0, M.Blanket, 14);
    f.put(3, M.Mirror, 14);
    f.put(2, M.Flame, 216);
    advance(f, 5);
    expect(f.temperature[0]).toBeCloseTo(14, 10);
    expect(f.temperature[3]).toBeCloseTo(14, 10);
  });
  it('a larger warm block can warm an equal cup more than a small hotter nail', () => {
    function cup(size: number, t: number) {
      const f = new Elements(1, size + 6);
      f.fill({ x: 0, y: 0, w: 1, h: size }, M.Metal, t);
      f.fill({ x: 0, y: size, w: 1, h: 6 }, M.Water, 10);
      const before = sum(f.energy);
      advance(f, 5);
      expect(sum(f.energy)).toBeCloseTo(before, 7);
      return f.temperature[size + 5];
    }
    expect(cup(6, 45)).toBeGreaterThan(cup(1, 94));
  });
});

describe('Phase changes use stored heat', () => {
  it('holds at zero and one hundred when heating and cooling the same half-cell', () => {
    const f = new Elements(1, 1);
    f.put(0, M.Ice, -4, 0.5);
    const change = (q: number, m: Material, t: number) => {
      f.heat(0, 0.5 * q);
      expect(f.temperature[0]).toBeCloseTo(t, 8);
      expect(f.material[0]).toBe(m);
      expect(f.amount[0]).toBe(0.5);
    };
    change(4 + fusion / 2, M.Ice, 0);
    expect(f.solid(0)).toBeCloseTo(0.5);
    change(fusion / 2 + 70, M.Water, 70);
    change(30 + boiling * 0.5, M.Water, 100);
    change(boiling * 0.5 + 10, M.Steam, 110);
    change(-10 - boiling * 0.25, M.Water, 100);
    change(-boiling * 0.75 - 100 - fusion * 0.75, M.Ice, 0);
    expect(f.solid(0)).toBeCloseTo(0.75);
    change(-fusion * 0.25 - 4, M.Ice, -4);
  });
  it('holds wax at sixty and re-solidifies it', () => {
    const f = new Elements(1, 1);
    f.put(0, M.Wax, 55);
    f.heat(0, 5 + softening / 2);
    expect(f.temperature[0]).toBe(60);
    expect(f.solid(0)).toBe(0.5);
    f.heat(0, softening / 2 + 6);
    expect(f.material[0]).toBe(M.Melt);
    expect(f.temperature[0]).toBe(66);
    f.heat(0, -7 - softening);
    expect(f.material[0]).toBe(M.Wax);
    expect(f.temperature[0]).toBe(59);
  });
  it('keeps the total for an isolated melting pair, including the latent heat', () => {
    const f = new Elements(2, 1);
    f.put(0, M.Metal, 86);
    f.put(1, M.Ice, -5);
    const before = sum(f.energy);
    advance(f, 1);
    expect(f.material[1]).toBe(M.Water);
    expect(f.temperature[0]).toBeCloseTo(27);
    expect(f.temperature[1]).toBeCloseTo(27);
    expect(sum(f.energy)).toBeCloseTo(before, 8);
  });
});

describe('Water, air and space', () => {
  it('falls into an uneven vessel, fills to one surface and never changes the liquid amount', () => {
    const f = new Elements(13, 10, M.Vacuum);
    f.fill({ x: 0, y: 9, w: 13, h: 1 }, M.Glass);
    f.fill({ x: 0, y: 8, w: 4, h: 1 }, M.Glass);
    f.fill({ x: 1, y: 0, w: 4, h: 4 }, M.Water, 26);
    f.put(f.at(0, 0), M.Water, 14, 0.34);
    const before = sum(f.energy);
    advance(f, 8);
    expect(quantity(f, h2o)).toBeCloseTo(16.34, 8);
    expect(sum(f.energy)).toBeCloseTo(before, 7);
    for (let x = 0; x < 13; x++) {
      expect(f.amount[f.at(x, 8)]).toBe(1);
      expect(f.amount[f.at(x, 7)]).toBeCloseTo(7.34 / 13, 5);
    }
    expect(Math.max(...f.amount)).toBeLessThanOrEqual(1);
  });
  it('fills connected gas chambers, keeps its mass and pushes back harder when squeezed', () => {
    const f = new Elements(6, 10, M.Vacuum);
    f.fill({ x: 0, y: 0, w: 2, h: 3 }, M.Air, 20);
    advance(f, 5);
    for (const a of f.amount) expect(a).toBeCloseTo(0.1, 5);
    const p = pressure(f, 59);
    for (let row = 0; row < 5; row++) expect(compress(f, 0, row, 6)).toBe(true);
    advance(f, 5);
    expect(pressure(f, 59)).toBeCloseTo(2 * p, 5);
    expect(quantity(f, air)).toBeCloseTo(6, 8);
    const k = f.at(1, 7);
    f.heat(k, 50 / f.inverse[k]);
    expect(pressure(f, k)).toBeGreaterThan(2 * p);
  });
  it('stops the entire piston face on water, including its last column', () => {
    const f = new Elements(6, 3, M.Air);
    f.put(5, M.Water, 30);
    const before = f.amount.slice();
    expect(compress(f, 0, 0, 6)).toBe(false);
    expect(f.amount).toEqual(before);
    expect(f.material[0]).toBe(M.Air);
  });
  it('keeps a sealed dry pocket until it has an outlet', () => {
    const f = new Elements(1, 5, M.Air);
    f.put(0, M.Water, 20);
    advance(f, 1);
    expect(f.material[0]).toBe(M.Water);
    expect(quantity(f, air)).toBeCloseTo(4);
    expect(vent(f, 4)).toBeCloseTo(4);
    advance(f, 0.2);
    expect(f.material[4]).toBe(M.Water);
    expect(quantity(f, h2o)).toBeCloseTo(1);
  });
});
