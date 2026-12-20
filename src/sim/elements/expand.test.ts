import { describe, expect, it } from 'vitest';
import { expansion } from '../../games/elements/levels/heat';
import { Expand, expanded } from './expand';
import { dt, pressure } from '../elements';

function run(p: Expand, seconds: number) {
  for (let i = 0; i < Math.round(seconds / dt) && !p.won; i++) p.step();
}
function heat(p: Expand, seconds: number, at = p.hotPlate) {
  expect(p.down(at)).toBe(true);
  run(p, seconds);
  p.up();
}
function cross(p: Expand) {
  heat(p, 7);
  expect(p.stage).toBe(0);
  run(p, 0.2);
  expect(p.stage).toBe(1);
}
function toTube(p: Expand) {
  cross(p);
  heat(p, 7);
  expect(p.stage).toBe(1);
  run(p, 0.2);
  expect(p.stage).toBe(2);
}
function attach(p: Expand, cancel = false) {
  expect(p.down(p.level.stem)).toBe(true);
  p.move(p.target);
  p.up(cancel);
}

describe('Thermal expansion', () => {
  it('expands from a fixed end and contracts on cooling', () => {
    const p = new Expand(expansion);
    expect(p.length).toBeCloseTo(424);
    expect(expanded(170)).toBeCloseTo(1.08);
    heat(p, 2);
    const hot = p.length;
    expect(hot).toBeGreaterThan(424);
    expect(p.contact).toBe(false);
    run(p, 6);
    expect(p.length).toBeLessThan(hot);
    heat(p, 5);
    expect(p.contact).toBe(true);
    run(p, 3);
    expect(p.stage).toBe(1);
  });
  it('waits for a second contact on empty glass after the moving finger lifts', () => {
    const p = new Expand(expansion);
    p.pressed = true;
    expect(p.down({ x: 8, y: 756 })).toBe(false);
    heat(p, 7);
    expect(p.grip).toBeUndefined();
    run(p, 3);
    expect(p.stage).toBe(0);
    p.pressed = false;
    run(p, 0.2);
    expect(p.stage).toBe(1);
  });
  it('cannot cross a gap larger than the fully expanded bar', () => {
    const p = new Expand({ ...expansion, gap: 38 });
    heat(p, 14);
    run(p, 4);
    expect(p.contact).toBe(false);
    expect(p.stage).toBe(0);
  });
  it('shows the hole opening for 4 to 5 seconds and leaves both dials up until release', () => {
    const p = new Expand(expansion);
    cross(p);
    expect(p.down(p.hotPlate)).toBe(true);
    run(p, 4);
    expect(p.free).toBe(false);
    run(p, 1);
    expect(p.free).toBe(true);
    run(p, 6);
    expect(p.stage).toBe(1);
    expect(p.gauges.length).toBe(2);
    expect(p.bonus).toBe(false);
    expect(p.comparison).toEqual([1, 2]);
    p.up();
    run(p, 0.4);
    expect(p.stage).toBe(2);
  });
  it('heating the ball wedges it more tightly, then the ring can clear it after cooling', () => {
    const p = new Expand(expansion);
    cross(p);
    heat(p, 4, p.level.ring);
    expect(p.ballSize).toBeGreaterThan(1);
    expect(p.free).toBe(false);
    expect(p.bodies.temperature[0]).toBe(20);
    expect(p.bodies.temperature[1]).toBeGreaterThan(120);
    heat(p, 5);
    expect(p.free).toBe(false);
    heat(p, 3);
    expect(p.through).toBeGreaterThan(0);
    run(p, 2);
    expect(p.stage).toBe(2);
    expect(p.bonus).toBe(true);
    expect(p.comparison).toEqual([2, 2]);
  });
  it('rewards comparing the ball with the ring and taking two distinct hot readings', () => {
    const p = new Expand(expansion);
    heat(p, 0.11, p.gauges[0]);
    cross(p);
    heat(p, 0.11, p.gauges[0]);
    expect(p.observation).toEqual([0, 2]);
    heat(p, 1, p.level.ring);
    heat(p, 0.1, p.gauges[1]);
    heat(p, 3);
    heat(p, 0.1, p.gauges[0]);
    expect(p.observation).toEqual([2, 2]);
    heat(p, 7);
    run(p, 0.15);
    attach(p);
    heat(p, 6);
    run(p, 6);
    heat(p, 6);
    run(p, 6);
    expect(p.won?.stars).toEqual([true, true, true]);
  });
  it('requires a connected stem and the rise and fall of liquid before switching to air', () => {
    const p = new Expand(expansion);
    toTube(p);
    expect(p.down(p.hotPlate)).toBe(true);
    p.up();
    expect(p.attached).toBe(false);
    attach(p, true);
    expect(p.attached).toBe(false);
    attach(p);
    expect(p.attached).toBe(true);
    const low = p.column;
    heat(p, 3);
    const high = p.column;
    expect(high).toBeGreaterThan(low);
    expect(p.pastMark).toBe(false);
    run(p, 2);
    expect(p.column).toBeLessThan(high);
    heat(p, 7);
    expect(p.pastMark).toBe(true);
    expect(p.down(p.gauges[0])).toBe(true);
    run(p, 6);
    expect(p.stage).toBe(2);
    expect(p.column).toBeLessThan(78);
    p.up();
    run(p, 0.25);
    expect(p.stage).toBe(3);
    expect(p.won).toBeUndefined();
  });
  it('expands a fixed amount of air under a flexible film and waits until it shrinks again', () => {
    const p = new Expand(expansion);
    heat(p, 0.2, p.gauges[0]);
    toTube(p);
    attach(p);
    heat(p, 5.5);
    run(p, 6);
    expect(p.stage).toBe(3);
    expect(p.film).toBeCloseTo(0);
    heat(p, 0.2, p.gauges[0]);
    heat(p, 5.2);
    const h = p.film;
    expect(h).toBeGreaterThan(84);
    expect((h * (3 * 35 * 35 + h * h)) / 6).toBeCloseTo(847960 * (pressure(p.bodies, 3) - 1), 5);
    expect(p.won).toBeUndefined();
    run(p, 6);
    expect(p.film).toBeLessThan(16);
    expect(p.bodies.amount[3]).toBe(1);
    expect(p.won?.stars).toEqual([true, false, false]);
  });
});
