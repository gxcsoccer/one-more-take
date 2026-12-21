import { finish } from './finish-fixture';
import { describe, it, expect } from 'vitest';
import kit from '../../../public/assets/matter/kit.json';
import { Solids } from './solids';
import { solids } from '../../games/elements/levels/matter';
import { area, profile, below, surface, rotate } from './geometry';

function water(p: Solids, j: number) {
  expect(p.down(p.level.water)).toBe(true);
  p.move(p.level.slots[j].at);
  p.up();
  expect(p.outlet).toBe(j);
  expect(p.down(p.level.water)).toBe(false);
  for (let k = 0; k < 79; k++) p.step();
}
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
    expect(p.won).toBeUndefined();
    water(p, 1);
    expect(finish(p)).toEqual([true, true, false]);
  });
  it('can test a seated block at full size without lifting it off the scale', () => {
    const p = new Solids(solids, kit.assets);
    const widths = p.pieces.map((_, i) => p.width(i));
    for (const [i, b] of solids.blocks.entries()) {
      p.down(b.at);
      p.move(solids.slots.find((s) => s.id === b.id)!.at);
      p.up();
      for (let t = 0; t < 96; t++) p.step();
      const at = p.position(i),
        load = p.load;
      expect(p.down(at)).toBe(true);
      for (let t = 0; t < 35; t++) p.step();
      expect(p.gauge(i)).toBe(1);
      expect(p.width(i)).toBe(widths[i]);
      expect(p.position(i)).toEqual(at);
      expect(p.load).toBe(load);
      p.up();
    }
    expect(p.comparison).toEqual([3, 3]);
    water(p, 1);
    expect(finish(p)).toEqual([true, true, false]);
  });
  it.each([0, 1, 2, 3])(
    'can pour after seating %i solids in any order, with no auto-finish before the last requirement',
    (after) => {
      const orders = [
        [0, 1, 2],
        [0, 2, 1],
        [1, 0, 2],
        [1, 2, 0],
        [2, 0, 1],
        [2, 1, 0],
      ];
      for (const order of orders) {
        const p = new Solids(solids, kit.assets);
        for (let i = 0; i <= 3; i++) {
          expect(p.won).toBeUndefined();
          if (i === after) {
            expect(p.down(p.water)).toBe(true);
            p.move(solids.slots[0].at);
            p.up();
            for (let n = 0; n < 23; n++) p.step();
            expect(p.observation).toEqual([0, 3]);
            for (let n = 0; n < 2; n++) p.step();
            expect(p.observation).toEqual([1, 3]);
            expect(p.won).toBeUndefined();
            for (let n = 0; n < 65; n++) p.step();
          }
          if (i === 3) break;
          const b = solids.blocks[order[i]];
          expect(p.down(b.at)).toBe(true);
          p.move(solids.slots.find((s) => s.id === b.id)!.at);
          p.up();
          for (let n = 0; n < 92; n++) p.step();
          if (i === 2 && after < 3) break;
        }
        expect(finish(p)).toEqual([true, false, false]);
      }
    }
  );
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
    water(p, 0);
    for (const b of solids.blocks) {
      p.down(b.at);
      p.move(solids.slots.find((s) => s.id === b.id)!.at);
      p.up();
    }
    for (let k = 0; k < 110; k++) p.step();
    expect(finish(p)).toEqual([true, false, false]);
  });
});
it.each([true, false])('passes water through every shape independently of the solid tests (%s)', (press) => {
  const p = new Solids(solids, kit.assets);
  for (let j = 0; j < 3; j++) water(p, j);
  expect(p.observation).toEqual([3, 3]);
  expect(p.load).toBe(0);
  for (const block of solids.blocks) {
    if (press) {
      p.down(block.at);
      p.up();
      for (let f = 0; f < 55; f++) p.step();
    }
    p.down(block.at);
    p.move(solids.slots.find((s) => s.id === block.id)!.at);
    p.up();
  }
  for (let i = 0; i < 120; i++) p.step();
  expect(finish(p)).toEqual([true, press, true]);
});
describe('Horizontal free surfaces', () => {
  it.each(['bowl', 'flask', 'cylinder', 'bottle', 'stepped', 'cup'])(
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
