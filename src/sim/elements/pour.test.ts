import { finish } from './finish-fixture';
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
  wait(p, 4.9);
  expect(p.amount).toBeCloseTo(0, 6);
  p.up();
  wait(p, 1.45);
}
function activate(p: Pour, q: { x: number; y: number }) {
  expect(p.down(q)).toBe(true);
  p.up();
}
describe('A measured pour', () => {
  it('tracks the handle, pours from high above the rim and never changes dishes under the hand', () => {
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
  it.each([0, 1, 2])('accepts low and high pours on leg %i with less than 5 ml in transit at release', (index) => {
    for (const height of [-380, -65, 0, 75, 125]) {
      const p = new Pour(relay, kit.assets);
      p.index = index;
      expect(p.down(p.handle())).toBe(true);
      p.move({ ...p.aim, y: p.aim.y + height });
      wait(p, 1);
      const delivered = p.delivered;
      expect(delivered).toBeGreaterThan(10);
      wait(p, 1);
      expect(p.delivered - delivered).toBeCloseTo(40);
      expect(p.observedSites.has(1)).toBe(height <= 0);
      expect(p.observedSites.has(0)).toBe(false);
      const read = p.received;
      p.up();
      wait(p, 0.7);
      expect(p.received - read).toBeLessThanOrEqual(5);
      expect(p.observedSites.has(0)).toBe(true);
    }
  });
  it.each([
    [68, false],
    [70, true],
    [75, true],
    [79, true],
    [81, false],
    [88, false],
  ] as const)('scores a stop at %i ml within the marked band only', (ml, earns) => {
    const p = new Pour(relay, kit.assets);
    p.index = 2;
    portion(p, ml - 0.28);
    expect(p.bonus).toBe(earns);
    expect(Math.abs(p.received - ml)).toBeLessThan(0.5);
  });
  it.each([
    [false, true],
    [true, false],
    [true, true],
  ] as const)('keeps the split (%s) and two finds (%s) independent', (split, finds) => {
    const p = new Pour(relay, kit.assets);
    for (let i = 0; i < 3; i++) {
      expect(p.index).toBe(i);
      if (i === 2 && (finds || split)) {
        start(p);
        if (!finds) p.move({ ...p.aim, y: p.aim.y + 125 });
        wait(p, split ? 2.2 : 1.6);
        p.up();
        wait(p, 0.56);
        expect(p.observedSites.has(0)).toBe(true);
      }
      start(p);
      if (!finds) p.move({ ...p.aim, y: p.aim.y + 125 });
      wait(p, 4.9);
      p.up();
      wait(p, 1.45);
    }
    expect(p.received).toBeCloseTo(150);
    expect(p.dest.id).toBe('cylinder');
    expect(finish(p)).toEqual([true, split, finds]);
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
    expect(p.down(p.handle(1))).toBe(false);
    expect(p.refusal).toEqual({ icon: 'replay', where: p.handle(1) });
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
  it('flows only under the hand and waits for all fingers to lift before changing scene', () => {
    const p = new Pour(measure, kit.assets);
    tip(p, 1);
    expect(p.phase).toBe('fill');
    expect(p.received).toBeCloseTo(180);
    expect(p.down(p.valve)).toBe(true);
    wait(p, 0.14);
    expect(p.tank).toBe(0);
    expect(p.inFlight).toBeGreaterThan(0);
    p.up();
    expect(p.gate).toBe(false);
    wait(p, 2);
    const partial = p.tank;
    expect(partial).toBeGreaterThan(1);
    expect(partial).toBeLessThan(14);
    expect(p.canReturn).toBe(false);
    wait(p, 9);
    expect(p.tank).toBe(partial);
    expect(p.down(p.valve)).toBe(true);
    p.move({ ...p.valve, x: p.valve.x - 154 });
    wait(p, 0.54);
    expect(p.tank).toBe(partial);
    p.move(p.valve);
    wait(p, 0.38);
    p.up(true);
    expect(p.gate).toBe(false);
    wait(p, 1.1);
    expect(p.tank).toBeLessThan(56);
    expect(p.down(p.valve)).toBe(true);
    wait(p, 4);
    expect(p.tank).toBeCloseTo(180);
    expect(p.phase).toBe('fill');
    p.pressed = true;
    p.up();
    wait(p, 1.2);
    expect(p.phase).toBe('fill');
    p.pressed = false;
    wait(p, 1.2);
    expect(p.phase).toBe('stone');
    expect(p.indicated).toBeCloseTo(180);
  });
  it.each([
    [0, false],
    [0, true],
    [1, true],
    [1, false],
  ] as const)('keeps the first prediction %i and allows re-measurement (%s)', (guess, both) => {
    const p = new Pour(measure, kit.assets);
    tip(p, 1);
    expect(p.down(p.valve)).toBe(true);
    wait(p, 3.6);
    p.up();
    wait(p, 1.6);
    expect(p.phase).toBe('stone');
    expect(p.prediction).toBe(-1);
    const drop = (i: number) => {
      expect(p.down(p.stone(i))).toBe(true);
      p.move(p.rim);
      p.up();
      expect(p.fits).toBe(false);
      const volume = measure.stones![i].ml;
      let partial = false;
      for (let j = 0; j < 145; j++) {
        p.step();
        partial ||= p.displacement > 0 && p.displacement < volume - 0.01;
      }
      expect(partial).toBe(true);
      expect(p.tank).toBeCloseTo(180);
      expect(p.indicated).toBeCloseTo(180 + volume);
      expect(p.won).toBeUndefined();
    };
    expect(p.down(p.stone(0))).toBe(true);
    p.move(p.rim);
    p.up(true);
    expect(p.rockAt).toBe(-1);
    expect(p.prediction).toBe(-1);
    activate(p, p.stone(guess));
    expect(p.prediction).toBe(guess);
    expect(p.bonus).toBe(false);
    drop(0);
    expect(p.fits).toBe(true);
    if (both) {
      activate(p, p.rock);
      expect(p.indicated).toBeCloseTo(180);
      drop(1);
      expect(p.fits).toBe(false);
      expect(p.finish()).toBe(false);
      wait(p, 3.5);
      expect(p.won).toBeUndefined();
      expect(p.down(p.rock)).toBe(true);
      p.move({ ...p.rim, x: p.rim.x - 98, y: p.rim.y + 44 });
      expect(p.rock.x).toBe(p.vat.x);
      p.move(p.rim);
      expect(p.displacement).toBeCloseTo(0);
      p.up(true);
      expect(p.indicated).toBeCloseTo(190);
      expect(p.down(p.rock)).toBe(true);
      p.move(p.rim);
      p.up();
      expect(p.indicated).toBeCloseTo(180);
      drop(0);
    }
    expect(p.prediction).toBe(guess);
    wait(p, 0.08);
    expect(finish(p)).toEqual([true, guess === 0, both]);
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
