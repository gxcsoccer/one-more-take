import { describe, it, expect } from 'vitest';
import kit from '../../../public/assets/matter/kit.json';
import { delivery } from '../../games/elements/levels/matter';
import { Delivery, STONE, WATER, GAS } from './sort';
import { dt } from '../elements';

function load(p: Delivery, i: number, j: number) {
  expect(p.down(p.item(i))).toBe(true);
  const h = p.home(j);
  p.move({ x: h.x, y: h.y - 92 });
  p.up();
}
function ride(p: Delivery) {
  let step = 0;
  while (p.travelling && step++ < 6 / dt) {
    p.step();
    if (!p.travelling) break;
    const q = p.pose();
    expect(p.parked * p.transition).toBeCloseTo(0, 6);
    expect(Number.isFinite(q.x + q.y + q.angle)).toBe(true);
    if (p.current === GAS && p.bay !== 2) {
      expect(q).toEqual(p.home(p.bay));
      expect(p.parked).toBe(1);
      expect(p.travelled).toBe(0);
    }
    if (p.current === WATER) {
      expect(p.retained + p.loss).toBeCloseTo(delivery.water, 6);
      if (!p.sealed) expect(p.retained).toBeLessThanOrEqual(p.vessels[p.bay].holds(q.angle) + 1e-5);
    } else if (p.current === GAS) expect(p.retained + p.released).toBe(p.air);
  }
  expect(p.travelling).toBe(false);
}
describe('Cargo on the bumpy conveyor', () => {
  it.each([
    [STONE, WATER, GAS],
    [WATER, GAS, STONE],
    [GAS, STONE, WATER],
  ])('rewards deliberate observations and a correct first run %i %i %i', (a, b, c) => {
    const p = new Delivery(delivery, kit.assets);
    for (const i of [a, b, c]) {
      expect(p.down(p.item(i))).toBe(true);
      p.up();
      expect(p.observedSites.has(i)).toBe(true);
      load(p, i, i);
      ride(p);
      expect(p.placed(i)).toBe(i);
    }
    expect(p.tried.size).toBe(0);
    expect(p.won?.stars).toEqual([true, true, true]);
  });
  it('lets the child inspect a delivered item without removing it', () => {
    const p = new Delivery(delivery, kit.assets);
    load(p, STONE, STONE);
    ride(p);
    expect(p.down(p.item(STONE))).toBe(true);
    p.up();
    expect(p.placed(STONE)).toBe(STONE);
    expect(p.observation).toEqual([1, 3]);
    expect(p.down(delivery.supplies[STONE])).toBe(true);
    p.move(p.item(WATER));
    p.up(true);
    expect(p.placed(STONE)).toBe(STONE);
    expect(p.observation).toEqual([1, 3]);
  });
  it('retains a solid, leaks through open rims and seals the gas before the first bump', () => {
    const p = new Delivery(delivery, kit.assets);
    load(p, STONE, 1);
    expect(p.travelling).toBe(false);
    expect(p.refusal?.icon).toBe('stone');
    load(p, WATER, 0);
    for (let i = 0; i < 28; i++) p.step();
    expect(p.loss).toBe(0);
    ride(p);
    expect(p.loss).toBeGreaterThan(28);
    expect(p.docks[0]).toBe(-1);
    for (const j of [0, 1]) {
      load(p, GAS, j);
      for (let i = 0; i < 16; i++) p.step();
      expect(p.released).toBe(p.air);
      ride(p);
      expect(p.placed(GAS)).toBe(-1);
    }
    for (const i of [WATER, STONE, GAS]) {
      load(p, i, i);
      ride(p);
      expect(p.placed(i)).toBe(i);
    }
    expect(p.released).toBe(0);
    expect(p.comparison).toEqual([0, 3]);
    expect(p.won?.stars).toEqual([true, false, false]);
  });
  it('also carries water in the sealed tank and allows repacking it for gas', () => {
    const p = new Delivery(delivery, kit.assets);
    load(p, WATER, 2);
    ride(p);
    expect(p.loss).toBe(0);
    expect(p.docks[2]).toBe(WATER);
    load(p, WATER, 1);
    ride(p);
    expect(p.docks[2]).toBe(-1);
    load(p, GAS, 2);
    ride(p);
    load(p, STONE, 0);
    ride(p);
    expect(p.docks).toEqual([STONE, WATER, GAS]);
    expect(p.won?.stars).toEqual([true, true, false]);
  });
});
