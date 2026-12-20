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

function start(p: Pour, i = p.index) {
  const h = p.handle(i);
  expect(p.down(h)).toBe(true);
  p.move(p.aim);
}
function portion(p: Pour, ml: number) {
  start(p);
  const began = p.age;
  while (p.delivered < ml && p.age - began < 4) p.step();
  const fixed = p.amount;
  expect(fixed).toBeGreaterThan(0);
  p.up();
  wait(p, 0.72);
  expect(p.amount).toBeCloseTo(fixed, 8);
  expect(p.received).toBeCloseTo(p.volume - fixed);
  expect(p.pose()).toEqual(p.home());
}
function tip(p: Pour, i = p.index) {
  start(p, i);
  wait(p, 3);
  expect(p.amount).toBeCloseTo(0, 6);
  p.up();
  wait(p, 1.45);
}
function activate(p: Pour, q: { x: number; y: number }) {
  expect(p.down(q)).toBe(true);
  p.up();
}
describe('A measured pour', () => {
  it('tracks the handle, rejects a very high approach and never changes dishes under the hand', () => {
    const p = new Pour(relay, kit.assets),
      h = p.handle();
    expect(p.down(h)).toBe(true);
    const q = { x: h.x + 210, y: h.y - 101 };
    p.move(q);
    wait(p, 0.46);
    expect(p.handle().x).toBeCloseTo(q.x);
    expect(p.handle().y).toBeCloseTo(q.y);
    expect(p.pose().angle).toBe(0);
    p.move({ x: p.aim.x, y: 105 });
    wait(p, 0.48);
    expect(p.tooHigh).toBe(true);
    expect(p.amount).toBe(150);
    p.move(p.aim);
    while (!p.stream.length && p.age < 2.5) p.step();
    const lip = transform(p.pose(), p.source, p.source.lip);
    expect(p.stream[0].from).toEqual(lip);
    expect(lip.x).toBeCloseTo(p.receiver.x);
    expect(p.received).toBe(0);
    wait(p, 4);
    expect(p.index).toBe(0);
    expect(p.received).toBeCloseTo(150);
    p.up();
    wait(p, 0.54);
    expect(p.index).toBe(1);
    expect(p.transfer).toBeLessThan(1);
    const moving = p.pose();
    expect(p.down({ x: moving.x, y: moving.y - 66 })).toBe(true);
    expect(p.pose()).toEqual(moving);
    p.up(true);
  });
  it('answers taps and wrong drags, with no water lost and no discoveries', () => {
    const p = new Pour(relay, kit.assets);
    activate(p, p.handle());
    expect(p.observation[0]).toBe(0);
    p.down(p.handle());
    p.move({ x: 65, y: 534 });
    p.up();
    expect(p.refusal?.icon).toBe('volume-mark');
    wait(p, 1);
    expect(p.amount).toBe(150);
    expect(p.pose()).toEqual(p.home());
  });
  it.each([
    [false, true],
    [true, false],
    [true, true],
  ] as const)('separates the marked split (%s) from comparing heights (%s)', (split, finds) => {
    const p = new Pour(relay, kit.assets);
    for (let i = 0; i < 3; i++) {
      expect(p.index).toBe(i);
      if (finds && i < 2) {
        portion(p, 56);
        expect(p.source.line(p.amount)).not.toBeCloseTo(p.dest.line(p.received));
        expect(p.observation[0]).toBe(i + 1);
      }
      if (split && i === 2) portion(p, 75);
      tip(p);
    }
    expect(p.received).toBeCloseTo(150);
    expect(p.dest.id).toBe('cylinder');
    expect(p.won?.stars).toEqual([true, split, finds]);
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

  it('requires deliberate return even after a long look and empties into the original bottle', () => {
    const p = new Pour(measure, kit.assets);
    tip(p, 0);
    expect(p.phase).toBe('short');
    wait(p, 8.2);
    expect(p.phase).toBe('short');
    expect(p.received).toBeCloseTo(140);
    activate(p, p.handle());
    wait(p, 0.56);
    expect(p.phase).toBe('return');
    expect(p.gate).toBe(true);
    expect(p.drain.length).toBeGreaterThan(0);
    expect(p.received).toBeLessThan(140);
    expect(p.pose().x).toBe(p.valve.x);
    wait(p, 1.42);
    expect(p.phase).toBe('pour');
    expect(p.amount).toBeCloseTo(140);
    expect(p.pose()).toEqual(p.home(0));
  });
  it.each([
    [0, false],
    [0, true],
    [1, true],
  ] as const)('uses the chosen stone %i and preserves the optional measurements (%s)', (index, both) => {
    const p = new Pour(measure, kit.assets);
    if (both) {
      tip(p, 0);
      activate(p, p.handle());
      wait(p, 1.93);
    }
    tip(p, 1);
    expect(p.phase).toBe('fill');
    expect(p.received).toBeCloseTo(180);
    activate(p, p.valve);
    wait(p, 0.14);
    expect(p.tank).toBe(0);
    expect(p.inFlight).toBeGreaterThan(0);
    wait(p, 2.91);
    expect(p.phase).toBe('stone');
    expect(p.indicated).toBeCloseTo(180);
    const q = p.stone(index);
    p.down(q);
    p.move(p.rim);
    p.up(true);
    expect(p.displacement).toBe(0);
    expect(p.rockAt).toBe(-1);
    p.down(q);
    p.move(p.rim);
    p.up();
    const volume = measure.stones![index].ml;
    let partial = false;
    for (let j = 0; j < 145; j++) {
      p.step();
      partial ||= p.displacement > 0 && p.displacement < volume - 0.01;
    }
    expect(partial).toBe(true);
    expect(p.tank).toBeCloseTo(180);
    expect(p.indicated).toBeCloseTo(180 + volume);
    expect(p.indicated).toBeLessThan(p.cylinder.capacity);
    expect(p.won?.stars).toEqual([true, index === 0, both]);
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
