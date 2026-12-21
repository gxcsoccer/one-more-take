import { describe, expect, it } from 'vitest';
import { first } from '../../games/elements/levels/heat';
import { dt, M, h2o } from '../elements';
import { Bridge } from './bridge';
import { centre } from './lab';

function pass(p: Bridge, seconds: number) {
  for (let n = 0; n < Math.round(seconds / dt); n++) p.step();
}
function move(p: Bridge, index: number) {
  const pos = p.position(index);
  expect(p.down(pos)).toBe(true);
  p.move(centre(p.level.slot));
  p.up();
  expect(p.bar).toBe(index);
}
function heat(p: Bridge, seconds = 14) {
  expect(p.down(p.spark)).toBe(true);
  pass(p, seconds);
  p.up();
  p.step();
}
function quantity(p: Bridge) {
  const f = p.field;
  return f.amount.reduce((sum, n, i) => sum + (h2o(f.material[i]) ? n : 0), 0);
}
describe('A finite candle', () => {
  it('conducts from frame one, before any flame or gesture', () => {
    const p = new Bridge(first);
    expect(p.down({ x: 5, y: 50 })).toBe(false);
    p.down(p.position(0));
    p.up();
    pass(p, 2);
    expect(p.stars()).toEqual([false, false, false]);
    expect(p.field.ticks).toBeGreaterThan(0);
    expect(p.bar).toBe(1);
    expect(p.left).toBeCloseTo(20, 1);
    expect(p.right).toBeLessThan(20);
    expect(p.fuel).toBe(1);
    expect(p.solid).toBeLessThan(1);
    expect(p.solid).toBeGreaterThan(0.91);
    expect(p.won).toBeUndefined();
  });
  it('runs the front to the last actual key contact and waits for release', () => {
    const p = new Bridge(first);
    const mass = quantity(p);
    heat(p, 1.1);
    expect(p.left).toBeGreaterThan(50);
    expect(p.scorch).toBeGreaterThan(0);
    expect(p.right).toBeLessThan(20);
    expect([...p.observedSites]).toEqual([1]);
    move(p, 0);
    expect(p.down(p.spark)).toBe(true);
    pass(p, 0.7);
    const f = p.field,
      mid = f.at(first.slot.x + 27, first.slot.y + 2);
    const middle = f.temperature[mid];
    expect(p.left).toBeGreaterThan(middle + 90);
    expect(p.right).toBeLessThan(24);
    pass(p, 4);
    expect(f.temperature[mid]).toBeGreaterThan(middle + 40);
    expect(p.solid).toBeLessThan(0.95);
    expect(p.liquid + p.solid).toBeCloseTo(1, 6);
    expect(p.locked).toBeGreaterThan(0);
    pass(p, 4);
    expect(p.unlocked).toBe(true);
    expect(p.solid).toBeGreaterThan(0);
    expect(p.iceTemperature).toBe(0);
    expect(p.firing).toBe(false);
    expect(p.won).toBeUndefined();
    expect(p.held.some((i) => f.material[i] === M.Ice)).toBe(false);
    const reserve = p.fuel;
    pass(p, 0.3);
    expect(p.fuel).toBe(reserve);
    p.up();
    p.step();
    expect(p.won?.stars).toEqual([true, true, true]);
    expect(quantity(p)).toBeCloseTo(mass, 8);
    pass(p, 8.1);
    expect(p.settled).toBe(true);
    expect(p.fuel).toBe(reserve);
  }, 15_000);
  it('needs no wood trial to free the key, but earns no comparison without one', () => {
    const p = new Bridge(first);
    move(p, 0);
    pass(p, 2);
    expect(p.observedSites.size).toBe(0);
    expect(p.fuel).toBe(1);
    heat(p, 9);
    expect(p.won?.stars).toEqual([true, true, false]);
  });
  it('can spend more wax while still comparing both without failure', () => {
    const p = new Bridge(first);
    heat(p, 4.3);
    move(p, 0);
    heat(p, 9);
    expect(p.comparison[0]).toBeLessThan(p.comparison[1]);
    expect(p.won?.stars).toEqual([true, false, true]);
  });
  it('cannot win on wood, even holding through burnout. The new candle costs no stars', () => {
    const p = new Bridge(first);
    heat(p, first.fuel + 1);
    expect(p.fuel).toBe(0);
    expect(p.locked).toBeGreaterThan(0.9);
    expect(p.won).toBeUndefined();
    move(p, 0);
    expect(p.fuel).toBe(0);
    heat(p, 9);
    expect(p.won?.stars).toEqual([true, true, true]);
  }, 15000);
  it.each([1, -1])('requires a hot metal tip even after the room has thawed all the ice (bar %i)', (i) => {
    const p = new Bridge(first);
    p.seat(i);
    p.field.fill(first.ice, M.Water, 20);
    heat(p, 0.4);
    expect(p.locked).toBe(0);
    expect(p.looseAt).toBeDefined();
    expect(p.unlocked).toBe(false);
    expect(p.won).toBeUndefined();
    move(p, 0);
    pass(p, 0.05);
    expect(p.won).toBeUndefined();
    heat(p, 5);
    expect(p.won?.stars[0]).toBe(true);
  });
  it('moves on release only and carries the residual heat with the lifted beam', () => {
    const p = new Bridge(first),
      target = centre(p.level.slot);
    p.down(p.position(0));
    p.move(target);
    pass(p, 0.2);
    expect(p.bar).toBe(1);
    p.up(true);
    expect(p.bar).toBe(1);
    move(p, 0);
    heat(p, 0.75);
    const f = p.field;
    const before = f.energy.reduce((s, n) => s + n, 0);
    const mid = f.temperature[f.at(first.slot.x + 27, first.slot.y + 2)];
    expect(p.down(p.position(0))).toBe(true);
    p.move({ x: 486, y: 573 });
    expect(p.bar).toBe(0);
    p.up();
    expect(p.bar).toBe(-1);
    expect(f.energy.reduce((s, n) => s + n, 0)).toBeCloseTo(before, 7);
    expect(f.temperature[f.at(p.racks[0].x + 27, p.racks[0].y + 2)]).toBeCloseTo(mid);
    pass(p, 3);
    expect(p.solid).toBeGreaterThan(0.85);
    expect(p.won).toBeUndefined();
    expect(f.temperature[f.at(p.racks[0].x + 27, p.racks[0].y + 2)]).toBeGreaterThan(mid);
  });
  it('removes the heat reservoir on sliding away or cancellation', () => {
    const p = new Bridge(first),
      i = p.field.at(first.flame.x, first.flame.y);
    p.down(p.spark);
    pass(p, 0.8);
    expect(p.boost).toBe(1);
    expect(p.field.material[i]).toBe(M.Flame);
    const reserve = p.fuel;
    p.move({ x: 110, y: 581 });
    pass(p, 0.3);
    expect(p.fuel).toBe(reserve);
    expect(p.boost).toBe(0);
    expect(p.field.material[i]).toBe(M.Room);
    p.move(p.spark);
    pass(p, 0.3);
    expect(p.fuel).toBeLessThan(reserve);
    p.up(true);
    p.step();
    expect(p.field.material[i]).toBe(M.Room);
  });
});
