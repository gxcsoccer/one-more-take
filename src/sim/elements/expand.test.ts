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
function passRing(p: Expand, trial: number, duration: number) {
  if (trial) hold(p, trial, p.level.ring);
  hold(p, duration);
  expect(p.through).toBeGreaterThan(0);
  run(p, 1.62);
  next(p);
}
function attach(p: Expand, cancel = false) {
  expect(p.down(p.level.stem)).toBe(true);
  p.move(p.target);
  p.up(cancel);
}
function throughGas(p: Expand) {
  attach(p);
  hold(p, 3.67);
  expect(p.pastMark).toBe(true);
  hold(p, 0.83, p.cooler);
  next(p);
  hold(p, 3.28);
  expect(p.pastMark).toBe(true);
  hold(p, 1.86, p.cooler);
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
    expect(p.contact).toBe(true);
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
  it('conducts both ways at the contact, opening a gap and losing it on a long hold', () => {
    const p = new Expand(expansion);
    cross(p);
    p.down(p.hotPlate);
    run(p, 2.8);
    expect(p.free).toBe(true);
    expect(p.bodies.temperature[1]).toBeGreaterThan(28);
    expect(p.through).toBe(0);
    run(p, 8);
    expect(p.free).toBe(false);
    expect(p.bodies.temperature[1]).toBeGreaterThan(p.limit);
    p.up();
    expect(p.through).toBe(0);
    hold(p, 2.6, p.cooler);
    expect(p.bodies.temperature[1]).toBeLessThan(23);
    hold(p, 2.7);
    expect(p.through).toBeGreaterThan(0);
    expect(p.bonus).toBe(true);
  });
  it('the ball expands faster under direct heat. Cooling and retrying cost no star', () => {
    const p = new Expand(expansion);
    cross(p);
    hold(p, 3, p.level.ring);
    expect(p.bodies.temperature[0]).toBeGreaterThan(20);
    expect(p.bodies.temperature[1]).toBeGreaterThan(p.bodies.temperature[0]);
    expect(p.free).toBe(false);
    hold(p, 2.9, p.cooler);
    passRing(p, 0, 2.83);
    throughGas(p);
    expect(finish(p)).toEqual([true, true, true]);
  });
  it.each([
    [0, 2.7],
    [0.61, 2.95],
    [0.61, 5.1],
  ])('protects the ball and tries both independently (ball %fs, ring %fs)', (ball, ring) => {
    const p = new Expand(expansion);
    cross(p);
    passRing(p, ball, ring);
    const saved = p.comparison;
    expect(saved[0] <= p.limit).toBe(ring < 4);
    expect(p.observation[0]).toBe(ball ? 2 : 1);
    throughGas(p);
    expect(finish(p)).toEqual([true, ring < 4, !!ball]);
    expect(p.comparison).toEqual(saved);
  });
  it('signals the missing tube, allows cancellation, and keeps the liquid until Next', () => {
    const p = new Expand(expansion);
    cross(p);
    passRing(p, 0, 2.7);
    expect(p.down(p.hotPlate)).toBe(false);
    expect(p.refusal?.icon).toBe('tube-stem');
    run(p, 1);
    expect(p.column).toBeCloseTo(15.5);
    attach(p, true);
    expect(p.attached).toBe(false);
    attach(p);
    expect(p.attached).toBe(true);
    hold(p, 3.5);
    expect(p.column).toBeGreaterThan(162);
    expect(p.ready).toBe(false);
    const warm = p.column;
    run(p, 0.36);
    expect(p.column).toBeLessThan(warm);
    hold(p, 1, p.cooler);
    expect(p.column).toBeLessThanOrEqual(78);
    run(p, 6);
    expect(p.stage).toBe(2);
    next(p);
    expect(p.film).toBe(0);
    hold(p, 3.6);
    const h = p.film;
    expect(h).toBeGreaterThanOrEqual(84);
    expect((h * (3 * 35 * 35 + h * h)) / 6).toBeCloseTo(847960 * (pressure(p.bodies, 3) - 1), 5);
    p.down(p.cooler);
    run(p, 2);
    expect(p.won).toBeUndefined();
    expect(p.film).toBeLessThanOrEqual(16);
    expect(p.bodies.amount[3]).toBe(1);
    p.up();
    p.step();
    expect(finish(p)[0]).toBe(true);
  });
});
