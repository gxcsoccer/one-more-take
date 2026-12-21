import { describe, it, expect } from 'vitest';
import { keyAt, keyPositions, keyRadius } from './rim';
import { distance } from '../../sim/body';

describe('Working glass', () => {
  it.each([77, 103, 107, 129, 137, 150, 194, 248])(
    'keeps five distinct 56 px or larger targets at radius %i',
    (r) => {
      const points = keyPositions({ x: 561, y: 271 }, r);
      expect(keyRadius(r) * 2).toBeGreaterThanOrEqual(56);
      for (const [i, p] of points.entries()) {
        if (i) expect(distance(p, points[i - 1])).toBeGreaterThan(keyRadius(r) * 2);
        for (let a = 0; a < 6.28; a += 0.12)
          expect(keyAt(points, r, { x: p.x + 28 * Math.cos(a), y: p.y + 28 * Math.sin(a) })).toBe(i);
      }
    }
  );
});
