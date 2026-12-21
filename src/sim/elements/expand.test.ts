import { finish } from './finish-fixture';
import { describe, it, expect } from 'vitest';
import { expansion } from '../../games/elements/levels/heat';
import { Expand, expanded } from './expand';
import { dt, pressure } from '../elements';

function run(p: Expand, s: number) {
  for (let i = 0; i < Math.round(s / dt); i++) p.step();
}
function hold(p: Expand, s: number, at = p.hotPlate) {
  expect(p.down(at)).toBe(true);
  run(p, s);
  p.up();
  p.step();
}
function next(p: Expand) {
  expect(p.ready).toBe(true);
  const previous = p.stage;
  hold(p, 0.12, p.proceed);
  expect(p.stage).toBe(previous + 1);
}
function cross(p: Expand) {
  hold(p, 4.6);
  expect(p.stage).toBe(0);
  expect(p.ready).toBe(true);
  next(p);
}
function attach(p: Expand, cancel = false) {
  expect(p.down(p.level.stem)).toBe(true);
  p.move(p.target);
  p.up(cancel);
}
function startPair(p: Expand) {
  cross(p);
  hold(p, 0.55, p.cooler);
  hold(p, 1.92);
  expect(p.through).toBeGreaterThan(0);
  run(p, 1.5);
  next(p);
}
function testPair(p: Expand, guess: number) {
  expect(p.pair?.asking).toBe(true);
  expect(p.down(p.hotPlate)).toBe(false);
  expect(p.down(p.cooler)).toBe(false);
  expect(p.refusal?.icon).toBe(p.stage === 3 ? 'flask' : 'tube');
  hold(p, 0.12, p.question(guess));
  expect(p.pair?.guess).toBe(guess);
  expect(p.down(p.cooler)).toBe(false);
  expect(p.refusal?.icon).toBe('hot-plate');
  hold(p, 2.83);
  const pair = p.pair!;
  expect(pair.guess).toBe(guess);
  expect(pair.top).toBeGreaterThanOrEqual(pair.target);
  expect(pair.higher).toBe(p.stage === 3 ? 0 : 1);
  expect(pair.height(pair.higher)).toBeGreaterThan(pair.height(1 - pair.higher));
  expect(pair.samples.temperature[0]).toBeGreaterThan(20);
  expect(pair.samples.temperature[1]).toBeGreaterThan(20);
  const hot = pair.top;
  if (p.stage === 3) {
    expect((hot * (3 * 35 ** 2 + hot ** 2)) / 6).toBeCloseTo(847960 * (pressure(pair.samples, 0) - 1), 5);
    expect(pair.samples.amount[0]).toBe(1);
  }
  run(p, 0.33);
  expect(pair.top).toBeLessThan(hot);
  expect(p.ready).toBe(false);
  hold(p, 1.86, p.cooler);
  expect(pair.top).toBeLessThanOrEqual(pair.back);
  expect(p.ready).toBe(true);
}
describe('Thermal expansion', () => {
  it('anchors the bar and shows its mean cooling immediately on release', () => {
    const p = new Expand(expansion);
    expect(p.length).toBeCloseTo(424);
    expect(expanded(170)).toBeCloseTo(1.08);
    hold(p, 1.74);
    expect(p.contact).toBe(false);
    const hot = p.length;
    expect(hot).toBeGreaterThan(424);
    expect(p.carrier.temperature[0]).toBeGreaterThan(20);
    let t = p.reading();
    for (let i = 0; i < 160; i++) {
      p.step();
      expect(p.reading()).toBeLessThanOrEqual(t + 1e-9);
      t = p.reading();
    }
    expect(p.length).toBeLessThan(hot);
    hold(p, 5);
    expect(p.crossed).toBeGreaterThan(0);
    run(p, 8);
    expect(p.stage).toBe(0);
    expect(p.ready).toBe(true);
  });
  it('requires a deliberate next tap and waits for every contact to lift', () => {
    const p = new Expand(expansion);
    hold(p, 5.5);
    expect(p.down(p.proceed)).toBe(true);
    p.up(true);
    run(p, 0.4);
    expect(p.stage).toBe(0);
    p.pressed = true;
    hold(p, 0.09, p.proceed);
    run(p, 3);
    expect(p.stage).toBe(0);
    p.pressed = false;
    p.step();
    expect(p.stage).toBe(1);
  });
  it('cannot cross a gap beyond the fully expanded bar', () => {
    const p = new Expand({ ...expansion, gap: 38 });
    hold(p, 14);
    run(p, 4);
    expect(p.contact).toBe(false);
    expect(p.stage).toBe(0);
    expect(p.ready).toBe(false);
  });

  it('keeps the ball in contact until the tray separates it, even with a long hold', () => {
    const p = new Expand(expansion);
    cross(p);
    expect(p.down(p.hotPlate)).toBe(true);
    for (let i = 0; i < 11 / dt; i++) {
      p.step();
      expect(p.free).toBe(false);
    }
    p.up();
    expect(p.bodies.temperature[1]).toBeGreaterThan(100);
    expect(p.observation).toEqual([1, 2]);
    expect(p.refusal?.icon).toBe('cold-plate');
    hold(p, 1.46, p.cooler);
    expect(p.bodies.temperature[1]).toBeLessThan(30);
    expect(p.parked).toBe(1);
    hold(p, 1.19);
    expect(p.through).toBeGreaterThan(0);
    expect(p.bonus).toBe(true);
  });
  it('allows a tap to park the ball but loses the clearance if held past the cue', () => {
    const p = new Expand(expansion);
    cross(p);
    hold(p, 0.056, p.cooler);
    run(p, 0.4);
    expect(p.parked).toBe(1);
    p.down(p.hotPlate);
    run(p, 1.54);
    expect(p.free).toBe(true);
    run(p, 1);
    expect(p.free).toBe(true);
    run(p, 1.6);
    expect(p.free).toBe(false);
    p.up();
    expect(p.through).toBe(0);
    expect(p.parked).toBe(0);
    expect(p.bodies.temperature[1]).toBeGreaterThan(p.limit);
  });
  it('locks the ball reading on release and allows another try even after both comparisons', () => {
    const p = new Expand(expansion);
    cross(p);
    hold(p, 1.53, p.level.ring);
    hold(p, 0.14, p.cooler);
    hold(p, 3.06);
    expect(p.through).toBeGreaterThan(0);
    expect(p.bonus).toBe(false);
    const saved = p.comparison;
    run(p, 1.52);
    next(p);
    attach(p);
    testPair(p, 1);
    next(p);
    testPair(p, 1);
    expect(p.comparison).toEqual(saved);
    expect(p.canFinish).toBe(true);
    hold(p, 0.08, p.replay);
    expect(p.stage).toBe(1);
    expect(p.canFinish).toBe(false);
    expect(p.saved).toBeUndefined();
    expect(p.observation).toEqual([1, 2]);
    hold(p, 1.43);
    hold(p, 1.16, p.cooler);
    hold(p, 1.4);
    run(p, 1.65);
    expect(p.bonus).toBe(true);
    expect(p.observation).toEqual([2, 2]);
    next(p);
    attach(p);
    testPair(p, 0);
    next(p);
    testPair(p, 0);
    expect(finish(p)).toEqual([true, true, true]);
  });
  it('requires the stem and a fresh prediction for each comparison without forcing a find', () => {
    const p = new Expand(expansion);
    startPair(p);
    expect(p.down(p.hotPlate)).toBe(false);
    expect(p.refusal?.icon).toBe('tube-stem');
    attach(p, true);
    expect(p.attached).toBe(false);
    attach(p);
    expect(p.attached).toBe(true);
    expect(p.pair?.height(0)).toBeCloseTo(15.5);
    testPair(p, 1);
    const q = p.proceed;
    run(p, 4);
    expect(p.stage).toBe(2);
    next(p);
    expect(p.proceed).toEqual(q);
    expect(p.pair?.top).toBe(0);
    testPair(p, 0);
    expect(p.observation).toEqual([0, 2]);
    expect(finish(p)).toEqual([true, true, false]);
  });
});
