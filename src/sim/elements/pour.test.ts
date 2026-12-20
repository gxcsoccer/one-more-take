import { describe, it, expect } from 'vitest';
import kit from '../../../public/assets/matter/kit.json';
import { Pour, Vessel, transform } from './pour';
import { measure, relay } from '../../games/elements/levels/matter';
import { dt } from '../elements';

function wait(p: Pour, seconds: number) {
  for (let i = 0; i < Math.round(seconds / dt); i++) {
    p.step();
    expect(p.total).toBeCloseTo(p.volume, 6);
  }
}
function read(p: Pour) {
  expect(p.down(p.gauges[0])).toBe(true);
  p.up();
}
function start(p: Pour, i = p.index) {
  const h = p.handle(i);
  expect(p.down(h)).toBe(true);
  p.move({ x: 540, y: 233 });
}
function tip(p: Pour, i = p.index) {
  start(p, i);
  wait(p, 2.2);
  p.up();
  wait(p, 2.4);
}
describe('A measured pour', () => {
  it('carries the handle with the hand, then tips at the mouth and never changes vessels under a finger', () => {
    const p = new Pour(relay, kit.assets);
    read(p);
    const h = p.handle();
    expect(p.down(h)).toBe(true);
    const q = { x: h.x + 134, y: h.y - 86 };
    p.move(q);
    wait(p, 0.52);
    expect(p.handle().x).toBeCloseTo(q.x);
    expect(p.handle().y).toBeCloseTo(q.y);
    expect(p.amount).toBe(150);
    expect(p.pose().angle).toBe(0);
    p.move({ x: 523, y: 207 });
    while (!p.stream.length && p.age < 2) p.step();
    const lip = transform(p.pose(), p.source, p.source.lip);
    expect(p.stream[0].from).toEqual(lip);
    expect(lip.x).toBeCloseTo(p.receiver.x);
    expect(p.received).toBe(0);
    wait(p, 5);
    expect(p.index).toBe(0);
    expect(p.received).toBeCloseTo(150);
    p.up();
    wait(p, 2.5);
    for (let j = 1; j < 3; j++) {
      expect(p.index).toBe(j);
      expect(p.amount).toBeCloseTo(150);
      wait(p, 5.2);
      expect(p.pulse).toBe(true);
      read(p);
      tip(p);
    }
    expect(p.received).toBeCloseTo(150);
    expect(p.dest.id).toBe('cylinder');
    expect(p.won?.stars).toEqual([true, true, true]);
  });
  it('answers taps and wrong drags, with no water lost', () => {
    const p = new Pour(relay, kit.assets);
    p.down(p.handle());
    p.up();
    expect(p.observation[0]).toBe(1);
    wait(p, 1);
    p.down(p.handle());
    p.move({ x: 65, y: 534 });
    p.up();
    expect(p.refusal?.icon).toBe('volume-mark');
    wait(p, 1);
    expect(p.amount).toBe(150);
    expect(p.pose()).toEqual(p.home());
  });
  it('has consistent units for each unscaled, non-rectangular vessel', () => {
    const c = new Vessel(kit.assets, 'cylinder');
    expect(c.capacity).toBeCloseTo(200, 5);
    for (const id of relay.shapes) {
      const v = new Vessel(kit.assets, id);
      expect(v.unit).toBe(c.unit);
      expect(v.holds(0)).toBeGreaterThan(150);
      expect(v.holds(2.4)).toBeCloseTo(0, 5);
      expect(v.holds(0.77)).toBeCloseTo(v.holds(-0.77), 6);
    }
  });

  it('keeps 140 against 180 for over two seconds, then really pours back into the original bottle', () => {
    const p = new Pour(measure, kit.assets);
    start(p, 0);
    wait(p, 2);
    p.up();
    while (p.phase === 'pour' && p.age < 6) p.step();
    expect(p.phase).toBe('short');
    wait(p, 2.05);
    expect(p.phase).toBe('short');
    expect(p.received).toBeCloseTo(140);
    expect(p.amount).toBeCloseTo(0);
    wait(p, 1.63);
    expect(p.phase).toBe('return');
    expect(p.gate).toBe(true);
    expect(p.drain.length).toBeGreaterThan(0);
    expect(p.received).toBeLessThan(140);
    expect(p.pose().x).toBe(p.valve.x);
    wait(p, 4.3);
    expect(p.phase).toBe('pour');
    expect(p.amount).toBeCloseTo(140);
    expect(p.pose()).toEqual(p.home(0));
    expect(p.won).toBeUndefined();
  });
  it('gives full credit on the first right choice and reads a submerged stone without creating water', () => {
    const p = new Pour(measure, kit.assets);
    read(p);
    tip(p, 1);
    expect(p.phase).toBe('fill');
    expect(p.received).toBeCloseTo(180);
    expect(p.down(p.valve)).toBe(true);
    p.up();
    wait(p, 0.14);
    expect(p.tank).toBe(0);
    expect(p.inFlight).toBeGreaterThan(0);
    wait(p, 3.9);
    expect(p.phase).toBe('stone');
    expect(p.indicated).toBeCloseTo(180);
    read(p);
    p.down(p.rock);
    p.move({ x: 620, y: 291 });
    p.up(true);
    expect(p.displacement).toBe(0);
    expect(p.rockAt).toBe(-1);
    p.down(p.rock);
    p.move({ x: 620, y: 291 });
    p.up();
    wait(p, 0.56);
    expect(p.displacement).toBeGreaterThan(0);
    expect(p.displacement).toBeLessThan(20);
    wait(p, 3);
    expect(p.tank).toBeCloseTo(180);
    expect(p.indicated).toBeCloseTo(200);
    expect(p.won?.stars).toEqual([true, true, true]);
  });
  it('retains every drop in a cancelled partial pour and prevents mixing two samples', () => {
    const p = new Pour(measure, kit.assets);
    start(p, 1);
    wait(p, 0.69);
    p.up(true);
    wait(p, 1);
    expect(p.received).toBeGreaterThan(1);
    expect(p.amount).toBeGreaterThan(1);
    expect(p.down(p.handle(0))).toBe(false);
    expect(p.index).toBe(1);
    expect(p.total).toBeCloseTo(180);
  });
});
