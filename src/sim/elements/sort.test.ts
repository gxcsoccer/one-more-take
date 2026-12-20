import { describe, it, expect } from 'vitest';
import kit from '../../../public/assets/matter/kit.json';
import { delivery } from '../../games/elements/levels/matter';
import { Delivery, STONE, WATER, GAS } from './sort';
import { dt, M } from '../elements';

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

    if (p.current === WATER) {
      expect(p.retained + p.loss).toBeCloseTo(p.water, 6);
      if (!p.sealed) expect(p.retained).toBeLessThanOrEqual(p.vessels[p.bay].holds(q.angle) + 1e-5);
    } else if (p.current === GAS) expect(p.retained + p.released).toBe(p.air);
  }
  expect(p.travelling).toBe(false);
  expect(step * dt).toBeCloseTo(2.5, 1);
}

function extra(p: Delivery) {
  expect(p.down(p.level.spigot)).toBe(true);
  for (let n = 0; n < 42; n++) p.step();
  p.up();
  expect(p.water).toBe(p.level.extra);
}
function check(p: Delivery, i: number) {
  expect(p.down(p.item(i))).toBe(true);
  p.move(p.level.gate);
  p.up();
  for (let n = 0; n < 34; n++) p.step();
  expect(p.fitsGate).toBe(i !== STONE);
  if (i === GAS) {
    expect(p.testingGas).toBe(true);
    expect(p.field.amount.reduce((a, v, j) => a + (p.field.material[j] === M.Air ? v : 0), 0)).toBe(p.air);
  }
  expect(p.observedSites.has(i)).toBe(true);
  for (let n = 0; n < 48; n++) p.step();
  expect(p.atGate).toBe(false);
}
describe('Cargo on the bumpy conveyor', () => {
  it('uses the same ride for all nine combinations and never rejects the solid before the ride', () => {
    for (const i of [STONE, WATER, GAS])
      for (const j of [0, 1, 2]) {
        const p = new Delivery(delivery, kit.assets);
        load(p, i, j);
        expect(p.travelling).toBe(true);
        for (let n = 0; n < 55; n++) p.step();
        expect(p.travelled).toBeGreaterThan(140);
        expect(p.pose().x).not.toBe(p.home(j).x);
        for (let n = 0; n < 101; n++) p.step();
        expect(p.travelling).toBe(false);
        expect(p.placed(i)).toBe(j >= i ? j : -1);
        if (i === WATER && j === 0) expect(p.loss).toBeGreaterThan(28);
        if (i === GAS && j !== 2) expect(p.released).toBe(p.air);
      }
  });
  it.each([
    [true, false],
    [false, true],
    [true, true],
  ] as const)('can carry extra water (%s) separately from trying the gate (%s)', (more, finds) => {
    const p = new Delivery(delivery, kit.assets);
    if (more) extra(p);
    for (const i of [STONE, WATER, GAS]) {
      expect(p.down(p.item(i))).toBe(true);
      p.up();
      expect(p.observedSites.has(i)).toBe(false);
      if (finds) check(p, i);
      load(p, i, i);
      ride(p);
      expect(p.placed(i)).toBe(i);
      expect(p.guide()).toHaveLength(0);
      expect(p.introduction).toBe(-Infinity);
    }
    expect(p.loss).toBe(0);
    expect(p.won?.stars).toEqual([true, more, finds]);
  });
  it('keeps a useful failed trial, permits repacking and scores only the final manifest', () => {
    const p = new Delivery(delivery, kit.assets);
    extra(p);
    load(p, WATER, 0);
    ride(p);
    expect(p.loss).toBeGreaterThan(0);
    load(p, GAS, 1);
    ride(p);
    expect(p.released).toBe(p.air);
    load(p, STONE, 2);
    ride(p);
    expect(p.docks[2]).toBe(STONE);
    for (const i of [GAS, STONE, WATER]) {
      check(p, i);
      load(p, i, i);
      ride(p);
    }
    expect(p.docks).toEqual([STONE, WATER, GAS]);
    expect(p.won?.stars).toEqual([true, true, true]);
  });
  it('hints after eight idle seconds and never gives a carrier away', () => {
    const p = new Delivery(delivery, kit.assets);
    for (let n = 0; n < 479; n++) p.step();
    expect(p.guide()).toEqual([]);
    p.step();
    p.step();
    expect(p.guide()).toEqual([delivery.supplies[0]]);
    load(p, STONE, 1);
    ride(p);
    expect(p.guide()).toEqual([]);
    p.down(p.item(STONE));
    p.move(p.level.supplies[0]);
    p.up(true);
    expect(p.placed(STONE)).toBe(1);
  });
});
