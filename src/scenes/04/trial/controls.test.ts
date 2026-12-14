import { describe, expect, it } from 'vitest';
import { probeTarget } from './controls';
import type { Grip } from './set';

const grips: Grip[] = [
  { prop: 'plain', at: { x: 423, y: 204 }, top: { x: 423, y: 122 }, foot: { x: 423, y: 286 }, w: 172, h: 198 },
  { prop: 'red', at: { x: 415, y: 510 }, top: { x: 415, y: 426 }, foot: { x: 415, y: 594 }, w: 172, h: 202 },
  { prop: 'sea', at: { x: 614, y: 510 }, top: { x: 614, y: 426 }, foot: { x: 614, y: 594 }, w: 172, h: 202 },
];

describe('Thermometer tips', () => {
  it('keeps the padded foot of the high jug from stealing a table reading', () => {
    const red = { x: 413, y: 300 }, blue = { x: 613, y: 300 };
    expect(probeTarget(red, grips, red)).toBe('red');
    expect(probeTarget(blue, grips, blue)).toBe('sea');
  });
  it('puts a direct tap or drop into the selected vessel no matter what occupies the rack', () => {
    for (const g of grips) for (const p of [g.at, g.foot, g.top]) {
      expect(probeTarget(p, grips, p)).toBe(g.prop);
      expect(probeTarget(p, grips)).toBe(g.prop);
    }
  });
});
