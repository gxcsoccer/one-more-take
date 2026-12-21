import { describe, expect, it } from 'vitest';
import { DUCK, inShadow, maskArea, maskTop, overlap, segmentHits, shadowMask, type Ellipsoid } from './light';
import { CAT_TOUCH, catShade, duckAt, GRID, lampAt, maskOf, monster as S, read } from '../scenes/01/rules';
import { catPoints } from './cat';

const ball: Ellipsoid[] = [{ c: { x: 0, y: 10, z: 0 }, r: { x: 5, y: 5, z: 5 } }];
const at = (z: number) => ({ x: 0, y: 10, z });
const pose = { x: 0, z: 40, yaw: 0 };

describe('straight-line light', () => {
  it('a segment through a ball hits it, one beside it does not', () => {
    expect(segmentHits({ x: -10, y: 10, z: 0 }, { x: 10, y: 10, z: 0 }, ball[0])).toBe(true);
    expect(segmentHits({ x: -10, y: 16, z: 0 }, { x: 10, y: 16, z: 0 }, ball[0])).toBe(false);
    // The ball is beyond the end of the segment: no hit.
    expect(segmentHits({ x: -30, y: 10, z: 0 }, { x: -10, y: 10, z: 0 }, ball[0])).toBe(false);
  });

  it('shadow of a ball is a disc whose size follows similar triangles', () => {
    // Lamp level with the ball's centre: edge rays are tangent, radius on the wall = D·r/√(L²−r²)
    for (const z of [120, 80, 60]) {
      const fine = { ...GRID, cell: 0.5, cols: GRID.cols * 2, rows: GRID.rows * 2 };
      const L = z - 40, R = (z * 5) / Math.sqrt(L * L - 25);
      expect(maskTop(shadowMask(at(z), ball, pose, fine), fine) - 10).toBeCloseTo(R, 0);
    }
  });

  it('the shadow grows as the lamp comes closer', () => {
    let last = 0;
    for (let z = S.lamp.max; z >= S.lamp.min; z -= 6) {
      const area = maskArea(maskOf({ lampZ: z, duckX: 0 }), GRID);
      expect(area).toBeGreaterThan(last);
      last = area;
    }
  });

  it('the shadow moves further than the object does', () => {
    const tip = (duckX: number) => { const m = maskOf({ lampZ: 60, duckX }); let right = -1; for (let i = 0; i < m.length; i++) if (m[i]) right = Math.max(right, i % GRID.cols); return right; };
    expect(tip(2) - tip(0)).toBeGreaterThanOrEqual(5);
  });

  it('turning the object changes the shape of its shadow', () => {
    const lamp = lampAt(70);
    const side = shadowMask(lamp, DUCK, duckAt(0), GRID), front = shadowMask(lamp, DUCK, { ...duckAt(0), yaw: Math.PI / 2 }, GRID);
    expect(overlap(side, front)).toBeLessThan(0.8);
  });

  it('nothing is in shadow where no part of the object is in the way', () => {
    expect(inShadow(at(80), 40, 40, ball, pose)).toBe(false);
    expect(inShadow(at(80), 0, 10, ball, pose)).toBe(true);
  });
});

it('samples the front of the cat and follows its ledge', () => {
  expect(catPoints().length).toBeGreaterThan(60);
  for (const p of catPoints()) expect(p.z).toBeGreaterThan(1.9);
  expect(catShade({ lampZ: 61.5, duckX: -1.5 })).toBeGreaterThan(.2);
  let slivers = 0, clipped = 0;
  for (const target of S.waves[2].targets) {
    for (let lampZ = 50; lampZ <= 94; lampZ += 2) for (let duckX = -22; duckX <= 22; duckX++) {
      const pose = { lampZ, duckX };
      const shade = catShade(pose, target.catX);
      expect(read(pose, target).cat).toBe(shade >= CAT_TOUCH);
      if (shade > 0 && shade < CAT_TOUCH) slivers++;
      if (shade >= CAT_TOUCH && shade < .4) clipped++;
    }
  }
  expect(slivers).toBeGreaterThan(0);
  expect(clipped).toBeGreaterThan(20);
});
