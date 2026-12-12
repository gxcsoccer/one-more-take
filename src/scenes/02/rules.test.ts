import { describe, expect, it } from 'vitest';
import { battery, visibleByLight } from '../../kit/blackout';
import { Run } from '../../kit/run';
import { bounded, direction, intercept, mirrorNormal, reflect } from '../../sim/beam';
import { alcove, bounds, catEyes, corner, draw, emits, exit, face, flag, hidingPlace, hold, mirror, origin, plane, pool, read, recap, result, seconds, total, waves, type Prop, type Rig } from './rules';

const aim = (point: Rig['aim'], on = true, turned = false): Rig => ({ aim: point, on, turned });

describe('Blackout Hide-and-Seek', () => {
  it('bounds both axes and leaves a stable 40 px square in the 1180 × 820 frame', () => {
    expect(bounded({ x: -300, y: 99 }, bounds)).toEqual({ x: bounds.left, y: bounds.top });
    expect(bounded({ x: 400, y: -1 }, bounds)).toEqual({ x: bounds.right, y: bounds.bottom });
    const half = 20 * 62.4 / 820 * (173 - plane) / 173;
    for (const index of [0, 1, 3]) for (let time = 0; time < 9; time += .25) {
      const p = index === 3 ? mirror : hidingPlace(index, time);
      for (const x of [-half, half]) for (const y of [-half, half]) {
        const hit = read(index, time, aim({ x: p.x + x, y: p.y + y }, true, true));
        expect(hit.clean).toBe(true);
        expect(hit.disturbing).toBe(false);
      }
    }
    expect(waves.flatMap(w => w.targets)).toHaveLength(total);
  });

  it('can catch the swing with one touch, but never in darkness', () => {
    for (let time = 0; time < 9; time += .1) {
      const p = hidingPlace(1, time);
      expect(read(1, time + hold, aim(p)).clean).toBe(true);
      expect(read(1, time, aim(p, false)).clean).toBe(false);
    }
    expect(read(0, 0, aim(face)).disturbing).toBe(true);
    expect(read(0, 0, aim(face, false)).disturbing).toBe(false);
  });

  it('borrows real green light and never consumes battery while the red lamp is off', () => {
    const direct = read(2, 0, aim(exit));
    expect(direct.byExit).toBe(true);
    expect(direct.blocked).toBe(true);
    expect(direct.end.x).toBe(alcove.x);
    expect(direct.end.z).toBeLessThan(alcove.far);
    expect(read(2, 0, aim(exit), false).byExit).toBe(false);
    expect(read(2, 0, aim(exit, false)).byExit).toBe(true);
    expect(read(2, 0, aim(exit, false), false).byExit).toBe(false);
    expect(battery(1, true, seconds, seconds)).toBe(0);
    expect(battery(.5, true, seconds, seconds)).toBe(0);
    expect(battery(0, false, seconds / 2, seconds)).toBe(1);
    expect(battery(.6, false, 1, seconds)).toBeGreaterThan(.6);
  });

  it('a screen blocks the direct ray, both mirror stops obey reflection, only one reaches the fourth duck', () => {
    expect(intercept(origin, corner, flag)?.x).toBe(flag.x);
    expect(intercept(origin, mirror, flag)).toBeUndefined();
    expect(intercept(mirror, corner, flag)).toBeUndefined();
    for (const target of [catEyes, corner]) {
      const out = reflect(direction(origin, mirror), mirrorNormal(origin, mirror, target));
      const goal = direction(mirror, target);
      for (const axis of ['x', 'y', 'z'] as const) expect(out[axis]).toBeCloseTo(goal[axis], 8);
    }
    const direct = read(3, 0, aim(corner, true, true));
    expect(direct.end.x).toBe(flag.x);
    expect(direct.clean).toBe(false);
    expect(read(3, 0, aim(mirror))).toMatchObject({ bounce: true, catLit: true, clean: false });
    expect(read(3, 0, aim(mirror, false, true)).clean).toBe(false);
    expect(read(3, 0, aim(mirror, true, true)).clean).toBe(true);
    // Fixed grid over both rails, with the mirror already in the correct position.
    let hits = 0;
    for (let x = 0; x < 100; x++) for (let y = 0; y < 100; y++) {
      const p = { x: bounds.left + (x + .5) * (bounds.right - bounds.left) / 100,
        y: bounds.bottom + (y + .5) * (bounds.top - bounds.bottom) / 100 };
      if (read(3, 0, aim(p, true, true)).clean) hits++;
    }
    expect(hits).toBeGreaterThan(0);
    expect(hits / 10000).toBeLessThan(.15);
  });

  it('closes off light from the neighbouring compartments', () => {
    expect(visibleByLight(false, true)).toBe(true);
    expect(visibleByLight(false, false)).toBe(false);
    for (const lit of [true, false]) {
      expect(visibleByLight(false, lit, true)).toBe(false);
      expect(visibleByLight(true, lit, true)).toBe(true);
    }
    expect(pool.filter(emits)).toEqual(['jar', 'exit', 'bulb', 'candle']);
  });

  it('has one success among all 32 guesses, neither extreme, on every possible mixed tray', () => {
    let n = 0;
    for (let mask = 0; mask < 1 << pool.length; mask++) {
      const set = pool.filter((_, i) => mask & 1 << i);
      if (set.length !== 5 || !set.some(emits)) continue;
      n++;
      const winners = Array.from({ length: 32 }, (_, guess) =>
        result(set, set.map((_, i) => !!(guess & 1 << i))).every(r => r.correct));
      expect(winners.filter(Boolean)).toHaveLength(1);
      expect(winners[0] || winners[31]).toBe(false);
    }
    expect(n).toBe(125);
  });

  it('draws different trays and guarantees all five assisted objects have been observed', () => {
    let seed = 42, last: Prop[] = [];
    const rng = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 2 ** 32;
    for (const random of [() => 0, () => .99999, rng]) for (let i = 0; i < 160; i++) {
      const first = draw(last, random), second = draw(first, random), third = recap(first, second, random);
      for (const items of [first, second, third]) {
        expect(new Set(items).size).toBe(5);
        expect(items.every(k => pool.includes(k))).toBe(true);
        expect(items.some(emits) && !items.every(emits)).toBe(true);
        expect(items.some(k => !last.includes(k))).toBe(true);
        last = items;
      }
      expect(third.every(k => first.includes(k) || second.includes(k))).toBe(true);
    }
  });

  it('cannot change a prediction during the reveal or time out of the comparison', () => {
    const run = new Run(waves, hold);
    run.open(2, 0);
    expect(run.submit()).toBe(false);
    run.move();
    expect(run.submit()).toBe(true);
    run.tick(60);
    expect(run.submit()).toBe(false);
    expect(run.phase).toBe('shot');
    expect(run.tick(.01, true)).toBe('hit');
    expect(run.tick(2)).toBe('wrap');
  });
});
