import { describe, it, expect } from 'vitest';
import kit from '../../../public/assets/matter/kit.json';
import { Solids } from './solids';
import { solids } from '../../games/elements/levels/matter';
import { area, profile, below, surface, rotate } from './geometry';

describe('Rigid shapes', () => {
  it('accepts only matching outlines and loads the springs only after landing', () => {
    const p = new Solids(solids, kit.assets);
    for (const [i, b] of solids.blocks.entries()) {
      for (const [j, s] of solids.slots.entries()) expect(p.match(i, j)).toBe(b.id === s.id);
      const drop = (n: number) => {
        expect(p.down(b.at)).toBe(true);
        p.move(solids.slots[n].at);
        p.up();
      };
      const slot = solids.slots.findIndex((s) => s.id === b.id);
      drop((slot + 1) % 3);
      expect(p.where[i]).toBe(-1);
      const before = p.load;
      drop(slot);
      expect(p.load).toBe(before);
      for (let n = 0; n < 52; n++) p.step();
      expect(p.load).toBeGreaterThan(before);
    }
    expect(p.won?.stars).toEqual([true, true, true]);
  });
});
describe('Horizontal free surfaces', () => {
  it.each(['bowl', 'flask', 'cylinder', 'bottle', 'stepped', 'basin', 'cup'])(
    'conserves area in the rotated %s profile',
    (id) => {
      const q = profile(kit.assets, id);
      for (const t of [0, 0.1, -0.51, 1.32, 1.61, 2.43, -2.7, Math.PI]) {
        const poly = q.map((p) => rotate(p, t));
        expect(area(poly)).toBeCloseTo(area(q), 8);
        for (const fraction of [0.05, 0.19, 0.49, 0.74, 0.95]) {
          const y = surface(poly, area(q) * fraction);
          expect(area(below(poly, y)) / area(q)).toBeCloseTo(fraction, 5);
        }
      }
    }
  );
});
