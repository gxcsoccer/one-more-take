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
function probe(p: Bridge, x: number, y: number) {
  const dial = p.dial;
  expect(p.down(dial)).toBe(true);
  p.move({ x: dial.x + x - p.probe.x, y: dial.y + y - p.probe.y });
  p.up();
  return p.reading();
}
function quantity(p: Bridge) {
  const f = p.field;
  return f.amount.reduce((sum, n, i) => sum + (h2o(f.material[i]) ? n : 0), 0);
}
describe('Heat 1', () => {
  it('idles, misses and taps leave the experiment untouched', () => {
    const p = new Bridge(first);
    expect(p.down({ x: 5, y: 50 })).toBe(false);
    p.down(p.position(0));
    p.up();
    pass(p, 25);
    expect(p.tried.size).toBe(0);
    expect(p.stars()).toEqual([false, false, false]);
    expect(p.field.ticks).toBe(0);
    expect(p.bar).toBe(1);
    expect(p.runs[1].length).toBeGreaterThan(30);
    expect(Math.max(...p.runs[1])).toBeCloseTo(20, 0);
    expect(Math.min(...p.runs[1])).toBeCloseTo(20, 0);
    expect(p.solid).toBe(1);
  });
  it('makes the front travel down the beam and rewards trying both materials', () => {
    const p = new Bridge(first);
    const mass = quantity(p);
    expect(probe(p, 295, 415)).toBeGreaterThan(55);
    expect(probe(p, 641, 415)).toBeLessThan(20);
    expect(probe(p, 505, 398)).toBeCloseTo(20, 0);
    expect(p.solid).toBeGreaterThan(0.99);
    expect(p.stars()).toEqual([false, false, true]);
    const wood = p.runs[1].slice();
    move(p, 0);
    expect(p.stars()).toEqual([false, true, true]);
    pass(p, 0.7);
    const left = probe(p, 271, 414),
      middle = probe(p, 505, 398),
      far = probe(p, 651, 414);
    expect(left).toBeGreaterThan(155);
    expect(left - middle).toBeGreaterThan(120);
    expect(far).toBeLessThan(24);
    probe(p, 505, 398);
    pass(p, 4);
    expect(p.reading()).toBeGreaterThan(middle + 40);
    expect(p.solid).toBeLessThan(0.91);
    expect(p.liquid + p.solid).toBeCloseTo(1, 6);
    expect(p.locked).toBeGreaterThan(0);
    pass(p, 6);
    expect(p.won?.stars).toEqual([true, true, true]);
    expect(p.runs[1]).toEqual(wood);
    expect(p.runs[0].at(-1)).toBeGreaterThan(90);
    expect(p.locked).toBe(0);
    expect(quantity(p)).toBeCloseTo(mass, 8);
  }, 15_000);
  it('releases at the last actual key contact and never awards an untouched probe', () => {
    const p = new Bridge(first);
    move(p, 0);
    pass(p, 9);
    expect(p.won).toBeUndefined();
    expect(p.held.some((i) => p.field.material[i] === M.Ice)).toBe(true);
    pass(p, 2);
    expect(p.won?.stars).toEqual([true, false, false]);
    expect(p.won?.at).toBeCloseTo(10, 0);
    expect(p.held.some((i) => p.field.material[i] === M.Ice)).toBe(false);
    const seconds = p.won?.at;
    pass(p, 9);
    expect(p.settled).toBe(true);
    expect(p.won?.at).toBe(seconds);
    expect(p.liquid).toBeGreaterThan(0.99);
    expect(quantity(p)).toBeCloseTo(first.ice.w * first.ice.h, 8);
  }, 15_000);
  it.each([1, -1])('requires metal carrying heat, even with all the ice thawed on trial %i', (index) => {
    const p = new Bridge(first);
    p.down({ x: 196, y: 300 });
    p.up();
    p.seat(index);
    // Reproduce the most extreme idle state without a full six-minute
    // field simulation in every test run, including the last key contact.
    p.field.fill(first.ice, M.Water, 20);
    pass(p, 0.25);
    expect(p.locked).toBe(0);
    expect(p.won).toBeUndefined();
    move(p, 0);
    pass(p, 0.05);
    expect(p.won).toBeUndefined();
    pass(p, 5);
    expect(p.won?.stars).toEqual([true, false, false]);
  });
  it('earns the wood comparison only by inspecting its cold end while the other end is hot', () => {
    const p = new Bridge(first);
    expect(p.tried.size).toBe(0);
    const q = p.probeSites[1];
    expect(probe(p, q.x, q.y)).toBeLessThan(20);
    expect(p.tried.has(1)).toBe(true);
    move(p, 0);
    pass(p, 12);
    expect(p.won?.stars).toEqual([true, true, false]);
  });
  it('residual heat follows the lifted beam, with no shortcut across the gap', () => {
    const p = new Bridge(first);
    move(p, 0);
    pass(p, 0.75);
    const f = p.field;
    const before = f.energy.reduce((s, n) => s + n, 0);
    const mid = f.temperature[f.at(first.slot.x + 27, first.slot.y + 2)];
    const a = p.position(0);
    expect(p.down(a)).toBe(true);
    p.move({ x: 486, y: 573 });
    p.up();
    expect(p.bar).toBe(-1);
    expect(f.energy.reduce((s, n) => s + n, 0)).toBeCloseTo(before, 7);
    expect(f.temperature[f.at(p.racks[0].x + 27, p.racks[0].y + 2)]).toBeCloseTo(mid);
    pass(p, 3);
    expect(p.solid).toBeGreaterThan(0.95);
    expect(p.won).toBeUndefined();
    expect(f.temperature[f.at(p.racks[0].x + 27, p.racks[0].y + 2)]).toBeGreaterThan(mid);
  });
});

it('turns up only the held flame, then settles back to its original setting', () => {
  const p = new Bridge(first),
    i = p.field.at(first.flame.x, first.flame.y);
  const base = p.field.temperature[i];
  p.down({ x: 196, y: 300 });
  pass(p, 0.8);
  expect(p.boost).toBe(1);
  expect(p.field.temperature[i]).toBeGreaterThan(base);
  p.up(true);
  pass(p, 0.35);
  expect(p.boost).toBe(0);
  expect(p.field.temperature[i]).toBe(base);
});
