import { describe, it, expect } from 'vitest';
import { Balance } from './balance';
import { mass } from '../../games/elements/levels/matter';

function wait(p: Balance, n = 125) {
  for (let k = 0; k < n; k++) p.step();
}
function inflate(p: Balance, n = 1) {
  for (let i = 0; i < n; i++) {
    const a = p.pump;
    expect(p.down(a)).toBe(true);
    p.move({ x: a.x, y: a.y + 74 });
    p.up();
    wait(p, 30);
  }
}
function read(p: Balance) {
  for (const g of p.gauges) {
    expect(p.down(g)).toBe(true);
    p.up();
  }
}
function place(p: Balance, i: number, pan = 1) {
  const a = p.weight(i);
  expect(p.down({ x: a.x, y: a.y - 26 })).toBe(true);
  p.move({ x: p.joint(pan).x + 63, y: p.floor(pan) - 26 });
  p.up();
  wait(p);
}
describe('Air on a balance', () => {
  it('adds one gram per press, stops at five and visibly resists further strokes', () => {
    const p = new Balance(mass);
    wait(p);
    expect(p.won).toBeUndefined();
    expect([p.load(0), p.load(1)]).toEqual([150, 150]);
    for (let k = 1; k <= 5; k++) {
      const a = p.pump,
        before = p.firmness;
      expect(p.down(a)).toBe(true);
      p.move({ ...a, y: a.y + 23 });
      expect(p.load(0)).toBe(149 + k);
      for (const delta of [75, 2, 260, 0, 90]) p.move({ ...a, y: a.y + delta });
      expect(p.stroke).toBeLessThanOrEqual(48);
      p.up();
      wait(p, 34);
      expect(p.load(0)).toBe(150 + k);
      expect(p.firmness).toBeGreaterThan(before);
      expect(p.floor(0)).toBeGreaterThan(p.floor(1));
    }
    const q = p.pump;
    expect(p.down(q)).toBe(true);
    p.move({ ...q, y: q.y + 92 });
    expect(p.stroke).toBeLessThan(5);
    expect(p.extra).toBe(5);
    p.up();
    wait(p, 34);
    read(p);
    place(p, 1);
    expect(p.load(1)).toBe(155);
    expect(p.won?.stars).toEqual([true, true, true]);
  });
  it('leaves a 2 g weight on its pan until deliberately removed, even on cancel', () => {
    const p = new Balance(mass);
    inflate(p, 5);
    place(p, 0);
    place(p, 1);
    expect(p.pans).toEqual([1, -1]);
    expect(p.load(1)).toBe(152);
    expect(p.won).toBeUndefined();
    for (const cancel of [true, false]) {
      expect(p.down(p.weight(0))).toBe(true);
      p.move(mass.weights[0].at);
      wait(p, 42);
      expect(p.load(1)).toBe(150);
      p.up(cancel);
      wait(p, 46);
      expect(p.pans[0]).toBe(cancel ? 1 : -1);
    }
    read(p);
    place(p, 1);
    expect(p.won?.stars).toEqual([true, true, true]);
  });
  it('balances a smaller charge with the 2 g weight on the first try', () => {
    const p = new Balance(mass);
    inflate(p, 2);
    read(p);
    place(p, 0);
    expect(p.load(0)).toBe(152);
    expect(p.comparison).toEqual([2, 5]);
    expect(p.won?.stars).toEqual([true, false, true]);
  });
  it('allows weighing before pumping and preserves the pans on tilt', () => {
    const p = new Balance(mass);
    place(p, 1);
    expect(p.angle).toBeGreaterThan(0.2);
    expect(p.floor(1) - p.joint(1).y).toBeCloseTo(135);
    read(p);
    inflate(p, 5);
    wait(p);
    expect(p.won?.stars).toEqual([true, true, false]);
  });
  it('returns to the initial observation after venting and needs a weight to finish', () => {
    const p = new Balance(mass);
    inflate(p, 4);
    read(p);
    const valve = () => {
      expect(p.down(p.valve)).toBe(true);
      p.up();
    };
    valve();
    wait(p, 44);
    valve();
    expect(p.extra).toBe(2);
    expect(p.load(1)).toBe(150);
    wait(p);
    expect(p.won).toBeUndefined();
    valve();
    wait(p, 220);
    expect(p.extra).toBe(0);
    expect(p.won).toBeUndefined();
    expect(p.observation).toEqual([0, 2]);
    expect(p.guide()[0]).toEqual(p.pump);
    inflate(p, 2);
    place(p, 0);
    expect(p.won?.stars).toEqual([true, false, false]);
  });
  it('does not award an empty balance after a single pump and a release', () => {
    const p = new Balance(mass);
    inflate(p);
    expect(p.down(p.valve)).toBe(true);
    p.up();
    wait(p, 360);
    expect(p.pans).toEqual([-1, -1]);
    expect(p.extra).toBe(0);
    expect(p.balanced).toBe(false);
    expect(p.won).toBeUndefined();
  });
});
