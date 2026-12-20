import { describe, it, expect } from 'vitest';
import kit from '../../../public/assets/matter/kit.json';
import { Solids } from './solids';
import { solids } from '../../games/elements/levels/matter';
import { area, profile, below, surface, rotate } from './geometry';

describe('Rigid shapes', () => {
  it('tips all three solids against the same pipe without deforming them, then accepts the first correct fit', () => {
    const p = new Solids(solids, kit.assets);
    for (const [i, b] of solids.blocks.entries()) {
      for (const [j, s] of solids.slots.entries()) expect(p.match(i, j)).toBe(b.id === s.id);
      expect(p.pipeRadius).toBe(kit.assets.flask.lip[0]);
      expect(p.down(b.at)).toBe(true);
      for (let step = 0; step < 65; step++) {
        p.step();
        const a = p.angle(i);
        expect(p.clearsPipe(i, a)).toBe(false);
        const q = p.pieces[i].map((v) => rotate(v, a));
        expect(area(q)).toBeCloseTo(p.masses[i], 8);
        expect(p.position(i).y + p.scale * Math.max(...q.map((t) => t.y))).toBeLessThanOrEqual(p.pipe(i).y + 0.01);
      }
      p.up();
      for (let k = 0; k < 50; k++) p.step();
      expect(p.down(b.at)).toBe(true);
      p.move(solids.slots.find((s) => s.id === b.id)!.at);
      const load = p.load;
      p.up();
      expect(p.load).toBe(load);
      for (let k = 0; k < 56; k++) p.step();
      expect(p.load).toBeGreaterThan(load);
    }
    expect(p.won?.stars).toEqual([true, true, true]);
  });
  it('shows the mismatch under the finger indefinitely and does not reward a rejected slot', () => {
    const p = new Solids(solids, kit.assets);
    p.down(solids.blocks[0].at);
    p.move(solids.slots[0].at);
    for (let k = 0; k < 400; k++) p.step();
    expect(p.hover).toBe(0);
    expect(p.match(0, p.hover)).toBe(false);
    p.up();
    expect(p.where[0]).toBe(-1);
    expect(p.load).toBe(0);
    expect(p.stars()).toEqual([false, false, false]);
    for (const b of solids.blocks) {
      p.down(b.at);
      p.move(solids.slots.find((s) => s.id === b.id)!.at);
      p.up();
    }
    for (let k = 0; k < 110; k++) p.step();
    expect(p.won?.stars).toEqual([true, false, false]);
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
