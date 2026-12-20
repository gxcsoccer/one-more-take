import { describe, it, expect } from 'vitest';
import { dt, type Organ } from '../body';
import { Gullet } from './gullet';
import { squeezing } from '../../games/body/levels';
import { Demonstration } from '../../games/body/demonstrate';

function run(p: Organ, seconds: number) {
  for (let i = 0; i < Math.round(seconds / dt); i++) p.step();
}
describe('Gullet', () => {
  it('moves only under a travelling contraction behind the bolus in both orientations', () => {
    const p = new Gullet(squeezing);
    const push = (delta: number) => {
      const s = p.ring;
      expect(p.down(p.where(s, 49))).toBe(true);
      p.move(p.where(s + delta, 49));
      run(p, 0.12);
      expect(p.tightness(p.ring)).toBeGreaterThan(0.97);
      p.up();
    };
    run(p, 30);
    expect(p.distance).toBe(squeezing.start);
    expect(p.down(p.where(p.distance + 135))).toBe(false);
    push(155);
    run(p, 22);
    expect(p.distance).toBeCloseTo(squeezing.start + 155, 8);
    expect(p.tightness(p.ring)).toBe(0);
    push(-85);
    expect(p.distance).toBeCloseTo(squeezing.start + 155, 8);
    p.pressed = true;
    push(340);
    run(p, 3);
    expect(p.angle).toBeCloseTo(0);
    p.pressed = false;
    run(p, 1.6);
    expect(p.angle).toBeCloseTo(-Math.PI / 2);
    run(p, 50);
    expect(p.distance).toBe(squeezing.start);
    expect(p.won).toBeUndefined();
    push(410);
    run(p, 0.7);
    expect(p.won?.stars).toEqual([true, false, true]);
    expect(p.marks().map((m) => m.count)).toEqual([2, 3]);
  });
  it('allows a stop, a reversal and cancellation but never rewards them as new contractions', () => {
    const p = new Gullet(squeezing);
    const start = p.ring;
    expect(p.down(p.where(start))).toBe(true);
    run(p, 10);
    expect(p.distance).toBe(squeezing.start);
    p.move(p.where(start + 5, 190));
    p.up(true);
    expect(p.marks().map((m) => m.count)).toEqual([0, 0]);
    for (let stage = 0; stage < 2; stage++) {
      expect(p.down(p.where(start))).toBe(true);
      p.move(p.where(start + 146));
      p.move(p.where(start + 5));
      p.move(p.where(start + 146));
      expect(p.distance).toBeCloseTo(squeezing.start + 146);
      p.move(p.where(493));
      p.up();
      run(p, 2);
    }
    expect(p.won?.stars).toEqual([true, true, true]);
  });
  it('shows one small squeeze on its own model and leaves it stationary', () => {
    const p = new Gullet(squeezing),
      demo = new Demonstration(p);
    while (!demo.done) demo.step();
    expect(p.distance).toBeGreaterThan(p.level.start);
    expect(p.distance).toBeLessThan(p.level.exit);
    const at = p.distance;
    run(p, 6);
    expect(p.distance).toBe(at);
  });
});
