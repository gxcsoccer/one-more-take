import { describe, it, expect } from 'vitest';
import { Field, M, fusion, boiling, type Material } from './materials';
import { expanded, column, pressure } from './expansion';

describe('Stored heat and expansion', () => {
  it('holds at zero and one hundred when heating and cooling the same half-cell', () => {
    const f = new Field(1, 1);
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
  it('keeps the calibration of the original rods, bulb and gas at their reference readings', () => {
    expect(expanded(20, 0.08, 150)).toBe(1);
    expect(expanded(170, 0.08, 150)).toBeCloseTo(1.08);
    expect(column(20, 15, 3, 200, 80)).toBeCloseTo(15.5);
    const f = new Field(1, 1, M.Air);
    const p = pressure(f, 0);
    expect(p).toBeCloseTo(1);
    f.put(0, M.Air, 20, 2);
    expect(pressure(f, 0)).toBeCloseTo(2 * p, 5);
    f.put(0, M.Air, 50, 2);
    expect(pressure(f, 0)).toBeGreaterThan(2 * p);
  });
});
