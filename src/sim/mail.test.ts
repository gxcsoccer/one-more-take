import { describe, expect, it } from 'vitest';
import { area, clip, deliver, grams, lip, mark, outside, press, rack, roof, water } from './mail';

describe('A diving bell, a float and a spring-mounted stamp', () => {
  it('keeps the same water in the tank and a dry letter under the roof throughout the dive', () => {
    const start = water(3), sum = start.wi * area + start.wo * outside;
    expect(start.wo).toBeGreaterThan(roof);
    for (let i = 0; i <= 120; i++) {
      const rise = (start.high + 1.05) * i / 120, { wi, wo } = water(3, rise);
      expect(wi * area + wo * outside).toBeCloseTo(sum);
      if (lip + rise >= wo) expect(wi).toBeCloseTo(wo);
      else expect(wi).toBeGreaterThanOrEqual(lip + rise - 1e-6);
      expect(press(wi, 0, rise).dry).toBeGreaterThan(0);
    }
  });

  it('aligns the three clips by contact and wetness, even while the spring is recoiling', () => {
    for (const lane of [-1, 0, 1] as const) {
      const needed = 4 + lane;
      expect(press(mark(needed - 1), lane).gap).toBeCloseTo(1.037205, 5);
      expect(press(mark(needed), lane).compression).toBeCloseTo(.202795, 5);
      expect(press(mark(needed), lane).dry).toBeCloseTo(.628);
      expect(press(mark(needed + 1), lane).dry).toBeCloseTo(-.612);
      for (let k = 0; k <= 6; k++) {
        const wi = mark(k);
        expect(press(wi, lane).print).toBe(k < needed ? 'blank' : k === needed ? 'right' : 'wet');
        for (let i = 0; i <= 20; i++) {
          const { base, compression } = press(wi, lane, (rack - clip(lane)) * i / 20);
          expect(compression).toBeLessThanOrEqual(1.450001);
          expect(wi + 13.002795 - compression).toBeLessThanOrEqual(base + 1e-6);
          expect(base).toBeLessThanOrEqual(rack);
        }
      }
    }
  });

  it('measures cumulative inlet volume, spends only real puffs and keeps a failed request', () => {
    const start = { k: 4, puffs: 1, ml: 0 };
    const d = deliver(start, ['out', 'in'], 0);
    expect(d.end).toEqual({ k: 4, puffs: 0, ml: 500 });
    expect(grams(start.puffs)).toBe(313);
    expect(grams(d.end.puffs)).toBe(312.4);
    const lost = deliver(start, ['in', 'in'], -1);
    expect(lost.stamp.print).toBe('right');
    expect(lost.result).toBe('flat');
    expect(lost.end).toEqual({ k: 3, puffs: 0, ml: 0 });
  });
});
