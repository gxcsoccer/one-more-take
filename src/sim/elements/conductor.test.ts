import { describe, it, expect } from 'vitest';
import { Conductor, IceTray } from './conductor';
import { M, Field, dt, fusion } from '../elements';
describe('Heat within a thin bar and a tray', () => {
  it('develops a gradient on a cold bar and dissipates stored heat after lifting', () => {
    const rod = new Conductor(1),
      wood = new Conductor(1, M.Wood);
    for (let i = 0; i < 60; i++) {
      rod.step(290, 0);
      wood.step(290, 0);
    }
    expect(rod.temperatures[0]).toBeGreaterThan(rod.temperatures[46]);
    expect(rod.temperatures[46]).toBeGreaterThan(rod.tip);
    expect(rod.tip).toBeGreaterThan(30);
    expect(wood.temperatures[0]).toBeGreaterThan(100);
    expect(wood.tip).toBeLessThan(6);
    const before = rod.tip;
    expect(rod.step(undefined, 0)).toBeGreaterThan(0);
    for (let i = 0; i < 180; i++) rod.step(undefined, 0);
    expect(rod.tip).toBeLessThan(before / 3);
    expect(rod.temperatures.every((t) => Number.isFinite(t) && t >= 0)).toBe(true);
  });
  it('delivers exactly the heat lost by an initially room-temperature bar', () => {
    const f = new Field(98, 6),
      box = { x: 0, y: 0, w: 98, h: 6 };
    const rod = new Conductor(1);
    rod.straight(f, box);
    const sum = () => f.energy.reduce((a, b) => a + b);
    const before = sum();
    const q = rod.step(undefined, 0);
    rod.straight(f, box);
    // Backward Euler samples even the small still-air flux at the
    // new temperatures. All slices began at room temperature.
    const fromAir = (before - sum()) * 0.004 * dt;
    expect(sum() + q - fromAir).toBeCloseTo(before, 8);
    const second = sum();
    const wax = rod.contact(0.32, 18, 3.24, 0.29);
    rod.straight(f, box);
    expect(sum() + wax).toBeCloseTo(second, 8);
  });
  it('spends latent heat on whole and fractional layers before raising the water temperature', () => {
    const f = new Field(4, 5),
      box = { x: 0, y: 0, w: 4, h: 5 };
    f.fill(box, M.Ice, 0);
    const tray = new IceTray(f, box);
    const air = 20 * dt * 0.00056 * 20;
    tray.supply(6 * fusion - air);
    expect(f.solid(f.at(2, 3))).toBeCloseTo(0.5, 6);
    expect(f.material[f.at(2, 4)]).toBe(M.Water);
    expect(tray.temperature).toBe(0);
    tray.supply(14 * fusion - air + 80);
    expect(tray.temperature).toBeCloseTo(4, 5);
    expect(f.amount.reduce((s, n) => s + n)).toBe(20);
    expect(f.material.every((m) => m === M.Water)).toBe(true);
  });
});
