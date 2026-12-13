import { expect, it } from 'vitest';
import { height, pour, radius } from './measure';

it('keeps partial measures level and in the cylinder until they reach the pouring lip', () => {
  for (const ml of [100, 200, 300, 400, 500]) {
    const start = pour(0, ml);
    expect(start.depth(-radius)).toBe(ml / 50);
    expect(start.remaining).toBe(ml);
    let left = ml;
    for (let i = 1; i <= 90; i++) {
      const angle = i * Math.PI / 180;
      const { remaining, poured, depth, edge } = pour(angle, ml);
      expect(remaining).toBeLessThanOrEqual(left + 1e-6);
      expect(poured).toBeGreaterThanOrEqual(0);
      expect(remaining + poured).toBeCloseTo(ml, 6);
      if (poured > .001 && remaining > .001) expect(depth(radius)).toBeCloseTo(height, 5);
      else if (depth(radius) < height - .01 && remaining > .001) expect(remaining).toBeCloseTo(ml, 4);
      if (remaining > .001) {
        const y = (x: number) => depth(x) * Math.cos(angle) - x * Math.sin(angle);
        expect(y(edge)).toBeCloseTo(y(radius), 5);
      }
      left = remaining;
    }
    expect(left).toBeCloseTo(0, 5);
  }
  expect(pour(.92, 100).remaining).toBeCloseTo(100, 5);
});
