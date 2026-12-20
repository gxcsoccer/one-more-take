import { describe, expect, it } from 'vitest';
import kit from '../../../public/assets/body/kit.json';
import { distance, type Pair } from '../body';
import { Track, offset } from './paths';

describe('Atlas curves', () => {
  it.each(Object.entries(kit.paths))('travels in distance units on %s', (_name, points) => {
    const t = new Track(points as Pair[]);
    expect(t.at(-50)).toMatchObject({ x: points[0][0], y: points[0][1] });
    expect(t.at(t.length + 50)).toMatchObject({ x: points.at(-1)![0], y: points.at(-1)![1] });
    for (let s = 3; s < t.length - 3; s += 21) {
      const p = t.at(s),
        q = t.at(s + 2);
      expect(Math.hypot(p.dx, p.dy)).toBeCloseTo(1);
      expect(distance(p, q)).toBeCloseTo(2, 1);
      expect(distance(offset(p, 7), p)).toBeCloseTo(7);
      expect(distance(t.nearest(p), p)).toBeLessThan(0.001);
    }
  });
  it('chooses the nearest exposed section even if the closest bend is hidden inside the wall', () => {
    const upper = new Track(kit.paths.upper as Pair[]);
    const portion = upper.nearest({ x: 445, y: 164 }, 132, upper.length - 55);
    expect(portion.x).toBeGreaterThan(409);
    expect(portion.y).toBeGreaterThan(245);
  });
});
