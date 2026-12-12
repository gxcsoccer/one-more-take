import { describe, expect, it } from 'vitest';
import { belt, climb, inTime, mark, race, stripe, stride } from './stride';
import { bend, boxHeight, flight, ground, heel, jump, landing, origin, padX, progress, ready, sit, windup, type V } from './stunt';

describe('The toy stunt double', () => {
  it('bends two rigid bones about their common pin in three dimensions', () => {
    for (const d of [[3, -8, 1.27], [-4.7, -9.14, .6], [0, -10, -2], [1, 1, 1]] as V[]) {
      for (const side of [-1, 1]) {
        const k = bend(d, 5.903, 6.27, side);
        expect(Math.hypot(...k)).toBeCloseTo(5.903, 9);
        expect(Math.hypot(...k.map((v, i) => v - d[i]))).toBeCloseTo(6.27, 9);
        expect(side * (k[1] * d[0] - k[0] * d[1])).toBeGreaterThan(0);
      }
    }
  });
  it('plants the running foot at belt speed, climbs the deck and reaches the rehearsed take-off pose', () => {
    const foot = (t: number) => race(t, false).feet[0];
    expect(foot(.39)[0] - foot(.09)[0]).toBeCloseTo(belt(.09) - belt(.39), 8);
    expect(foot(.39)[1]).toBeCloseTo(ground + heel);
    expect(foot(.75)[1]).toBeGreaterThan(ground + heel);
    for (let i = 800; i <= 1140; i++) {
      const t = i / 100;
      const [left, right] = race(t, true).feet;
      expect(left[1] - heel).toBeCloseTo(ground);
      if (climb(t).box > 0) expect(right[1] - heel + 1e-8).toBeGreaterThanOrEqual(ground + boxHeight * .768);
    }
    expect(race(9.5, true).feet[1][1] - heel).toBeCloseTo(8.41792);
    for (const t of [12.5, 13, 14.5, 15]) for (const step of [true, false]) {
      const p = race(t, step), expected = jump(0, 4.282575);
      expect(p.feet.flat()).toEqual(expected.feet.flat().map(x => expect.closeTo(x, 8)));
      expect(p.centre[0]).toBeCloseTo(origin);
    }
  });
  it('rolls one continuous white stripe under the shoe for exactly two seconds', () => {
    expect(stripe(13)).toBeCloseTo(mark + stride, 9);
    expect(stripe(15)).toBeCloseTo(mark - stride, 9);
    expect(stripe(14)).toBeCloseTo(jump(0, 0).feet[0][0] + 1.185);
    expect([12.999, 13, 14.999, 15, 16].map(inTime)).toEqual([false, true, true, false, false]);
    const ticks = Array.from({ length: 1600 }, (_, i) => i / 100);
    expect(ticks.filter(inTime)).toHaveLength(200);
    expect(ticks.every(t => belt(t + .01) > belt(t))).toBe(true);
  });
  it('follows the pad from impact through compression and holds the final bow', () => {
    const impact = windup + flight;
    expect(progress(windup)).toBe(0);
    expect(progress(impact)).toBeCloseTo(1);
    expect(landing(impact).compression).toBeCloseTo(1);
    expect(landing(impact + .21).compression).toBeCloseTo(.61);
    for (let i = 0; i < 120; i++) {
      const age = impact + .015 * i, floor = 1.136 + 3.146575 * landing(age).compression;
      const p = jump(age, floor);
      expect(p.angles).toEqual([expect.closeTo(0), expect.closeTo(0)]);
      for (const foot of p.feet) expect(foot[1] - heel).toBeCloseTo(floor);
    }
    expect(jump(impact, 4.282575).centre[0]).toBeCloseTo(padX);
    expect(landing(impact + 10).bow).toBe(1);
    expect(jump(impact + 10, 4.12).turn[2]).toBeGreaterThan(.55);
    expect(sit(1).feet[1][1]).toBeCloseTo(ground + heel);
    expect(ready(1).feet[1][1]).toBeGreaterThan(ready().feet[1][1]);
  });
});
