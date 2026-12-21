import { describe, it, expect } from 'vitest';
import { dt, type Organ } from '../body';
import { Gullet } from './gullet';
import { toWorld } from './digest';
import { Stomach } from './stomach';
import { squeezing, churning } from '../../games/body/levels';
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
    expect(p.won?.stars).toEqual([true, true, true]);
    expect(p.marks().map((m) => m.count)).toEqual([3, 2, 2]);
  });
  it('allows a stop, a reversal and cancellation but never rewards them as new contractions', () => {
    const p = new Gullet(squeezing);
    const start = p.ring;
    expect(p.down(p.where(start))).toBe(true);
    run(p, 10);
    expect(p.distance).toBe(squeezing.start);
    p.move(p.where(start + 5, 190));
    p.up(true);
    expect(p.marks().map((m) => m.count)).toEqual([0, 0, 0]);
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
  it.each([
    [
      [146, 266],
      [146, 266],
      [true, false, true],
    ],
    [[410], [105, 110, 110, 85], [true, true, false]],
    [
      [105, 110, 110, 85],
      [105, 110, 110, 85],
      [true, false, false],
    ],
  ] as const)('separates best wave from both orientations %j %j', (standing, lying, stars) => {
    const p = new Gullet(squeezing);
    for (const sequence of [standing, lying]) {
      for (const ds of sequence) {
        expect(p.down(p.where(p.ring))).toBe(true);
        p.move(p.where(p.ring + ds));
        p.up();
      }
      run(p, 1.8);
    }
    expect(p.won?.stars).toEqual(stars);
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

describe('Stomach', () => {
  function circle(p: Stomach, dir = 1, r = 1) {
    const at = (i: number) => toWorld(churning, p.orbit((dir * i * Math.PI) / 16, r));
    p.down(at(0));
    for (let i = 1; i <= 32 * 3; i++) {
      p.move(at(i));
      p.step();
    }
  }
  it.each([1, -1])(
    'mixes juice along a complete stroke in direction %i and releases mush before the ring closes',
    (dir) => {
      const p = new Stomach(churning);
      circle(p, dir);
      expect(p.dissolved.size).toEqual(3);
      expect(p.smooth).toBe(true);
      run(p, 3);
      expect(p.opening).toBe(0);
      expect(p.won).toBeUndefined();
      p.up();
      run(p, 0.25);
      expect(p.opening).toBeCloseTo(1);
      expect(p.out).toBeLessThan(0.04);
      run(p, 1.37);
      expect(p.out).toBe(1);
      expect(p.opening).toBe(1);
      run(p, 0.7);
      expect(p.opening).toBe(0);
      expect(p.won?.stars).toEqual([true, true, false]);
      expect(p.marks()[dir > 0 ? 1 : 2].count).toBe(22);
      expect(p.marks()[dir > 0 ? 2 : 1].count).toBe(0);
    }
  );
  it('allows partial circles but a diameter, a short repeated arc and a long wait cannot turn food into mush', () => {
    const p = new Stomach(churning);
    const q = (u: number) => toWorld(churning, p.orbit(u));
    for (let i = 0; i < 30; i++) {
      p.down(q(0));
      p.move(q(Math.PI));
      p.up();
      p.down(q(0));
      p.move(q(0.75));
      p.move(q(0));
      p.up();
    }
    run(p, 37);
    expect(p.progress).toBeLessThan(0.12);
    expect(p.opening).toBe(0);
    expect(p.dissolved.size).toBeLessThan(3);
    for (let i = 0; i < 12; i++) {
      p.down(q((i * Math.PI) / 2));
      for (let j = 1; j <= 8; j++) p.move(q((i * Math.PI) / 2 + (j * Math.PI) / 16));
      p.up();
    }
    run(p, 2.65);
    expect(p.won?.stars).toEqual([true, true, false]);
  });
  it('only mixes the pictured juice pockets touched by the hand', () => {
    const p = new Stomach(churning);
    circle(p, 1, 1.55);
    p.up();
    run(p, 2.65);
    expect(p.won?.stars).toEqual([true, false, false]);
  });
  it.each([1, 1.55])('can stir both ways with or without the juice at radius %d', (r) => {
    const p = new Stomach(churning);
    for (const dir of [1, -1, 1]) {
      const at = (i: number) => toWorld(churning, p.orbit((dir * i * Math.PI) / 16, r));
      expect(p.down(at(0))).toBe(true);
      for (let i = 1; i <= 32; i++) p.move(at(i));
      p.up();
    }
    run(p, 2.66);
    expect(p.won?.stars).toEqual([true, r === 1, true]);
  });
});
