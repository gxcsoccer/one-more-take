import { finish } from './finish-fixture';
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
  it('moves the glow to the ice, spends the candle and waits for every finger', () => {
    const p = new Bridge(first),
      mass = quantity(p);
    heat(p, 1.12);
    expect(p.left).toBeGreaterThan(50);
    expect(p.scorch).toBeGreaterThan(0);
    expect(p.right).toBeLessThan(20);
    expect([...p.observedSites]).toEqual([1]);
    move(p, 0);
    expect(p.fuel).toBe(1);
    expect(p.down(p.spark)).toBe(true);
    pass(p, 0.45);
    const f = p.field,
      mid = f.at(first.slot.x + 27, first.slot.y + 2),
      middle = f.temperature[mid];
    expect(p.left).toBeGreaterThan(middle + 55);
    expect(p.right).toBeLessThan(middle);
    pass(p, 1.6);
    expect(f.temperature[mid]).toBeGreaterThan(middle + 40);
    expect(p.right).toBeGreaterThan(50);
    expect(p.liquid + p.solid).toBeCloseTo(1, 6);
    expect(p.locked).toBeGreaterThan(0);
    p.pressed = true;
    p.up();
    const reserve = p.fuel;
    pass(p, 1);
    expect(p.unlocked).toBe(true);
    expect(p.solid).toBeGreaterThan(0);
    expect(p.iceTemperature).toBe(0);
    expect(p.firing).toBe(false);
    expect(p.won).toBeUndefined();
    expect(p.held.some((i) => f.material[i] === M.Ice)).toBe(false);
    p.pressed = false;
    p.step();
    expect(finish(p)).toEqual([true, true, true]);
    pass(p, 8.1);
    expect(p.settled).toBe(true);
    expect(p.fuel).toBe(reserve);
    expect(quantity(p)).toBeCloseTo(mass, 8);
  });
  it('cannot free the key with a one second flash and a long wait', () => {
    const p = new Bridge(first);
    move(p, 0);
    heat(p, 1);
    pass(p, 30);
    expect(p.locked).toBeGreaterThan(0);
    expect(p.unlocked).toBe(false);
    expect(p.looseAt).toBeUndefined();
    expect(p.right).toBeLessThan(20);
    expect(p.won).toBeUndefined();
  });
  it('holding through release takes less than four seconds and misses both optional stars', () => {
    const p = new Bridge(first);
    move(p, 0);
    pass(p, 2);
    expect(p.observedSites.size).toBe(0);
    const start = p.age;
    heat(p, 4);
    expect(p.unlockedAt! - start).toBeLessThan(4);
    expect(finish(p)).toEqual([true, false, false]);
  });
  it('leaves at least a full second to lift after the visible cue, including after the drop', () => {
    const p = new Bridge(first);
    move(p, 0);
    p.down(p.spark);
    let cue = 0;
    while (!p.liftCue && cue < 4) {
      p.step();
      cue += dt;
    }
    expect(p.liftCue).toBe(true);
    expect(p.unlocked).toBe(false);
    const lasts = p.level.fuel * (1 - p.level.save / 100) - cue;
    expect(lasts).toBeGreaterThanOrEqual(1);
    pass(p, 1);
    expect(p.unlocked).toBe(true);
    expect(p.won).toBeUndefined();
    p.up();
    p.step();
    expect(finish(p)).toEqual([true, true, false]);
  });
  it.each([0.02, 0.53, 1.14, 2.8, first.fuel + 1])(
    'refunds any %f s wood trial and only counts a visible comparison',
    (s) => {
      const p = new Bridge(first);
      heat(p, s);
      if (s > first.fuel) expect(p.fuel).toBe(0);
      expect(p.observedSites.has(1)).toBe(s >= 1);
      expect(p.locked).toBeGreaterThan(0.9);
      expect(p.won).toBeUndefined();
      move(p, 0);
      expect(p.fuel).toBe(1);
      expect(p.iceTemperature).toBe(0);
      heat(p, 2.05);
      pass(p, 1);
      expect(finish(p)).toEqual([true, true, s >= 1]);
    }
  );
  it('keeps the candle spent on a wasteful successful attempt, even if both materials were compared', () => {
    const p = new Bridge(first);
    heat(p, 1.2);
    move(p, 0);
    heat(p, 1.1);
    pass(p, 4);
    heat(p, 3);
    expect(p.comparison[0]).toBeLessThan(p.comparison[1]);
    expect(finish(p)).toEqual([true, false, true]);
  });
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
    expect(finish(p)[0]).toBe(true);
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
    expect(f.temperature[f.at(p.racks[0].x + 27, p.racks[0].y + 2)]).toBeLessThan(mid);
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
