import { describe, it, expect } from 'vitest';
import { Balance } from './balance';
import { mass } from '../../games/elements/levels/matter';

function wait(p: Balance, n = 125) {
  for (let k = 0; k < n; k++) p.step();
}
function inflate(p: Balance, n = 4) {
  const a = p.pump;
  expect(p.down(a)).toBe(true);
  p.move({ x: a.x, y: a.y + 18 * n });
  p.up();
  wait(p, 75);
}
function place(p: Balance, i: number, pan = 1) {
  const a = p.weight(i);
  expect(p.down({ x: a.x, y: a.y - 26 })).toBe(true);
  p.move({ x: p.joint(pan).x + 63, y: p.floor(pan) - 26 });
  p.up();
  wait(p);
}
describe('Air on a balance', () => {
  it('changes mass and torque with each stroke and stays level only after a comparison', () => {
    const p = new Balance(mass);
    wait(p);
    expect(p.won).toBeUndefined();
    expect([p.load(0), p.load(1)]).toEqual([150, 150]);
    inflate(p, 2);
    expect(p.load(0)).toBe(152);
    expect(p.floor(0)).toBeGreaterThan(p.floor(1));
    inflate(p, 2);
    expect(p.load(0)).toBe(154);
    expect(p.down(p.pump)).toBe(false);
    place(p, 0);
    expect(p.load(1)).toBe(152);
    expect(p.won).toBeUndefined();
    place(p, 1);
    expect(p.load(1)).toBe(154);
    expect(p.weight(0)).toEqual(mass.weights[0].at);
    expect(p.won?.stars).toEqual([true, true, true]);
  });
  it('allows weighing before pumping and preserves the pans on tilt', () => {
    const p = new Balance(mass);
    place(p, 1);
    expect(p.angle).toBeGreaterThan(0.2);
    expect(p.floor(1) - p.joint(1).y).toBeCloseTo(135);
    inflate(p);
    wait(p);
    expect(p.won?.stars).toEqual([true, true, true]);
  });
  it('can lose the extra air through the valve without using a weight', () => {
    const p = new Balance(mass);
    inflate(p, 4);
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
    expect(p.won?.stars).toEqual([true, false, true]);
  });
});
