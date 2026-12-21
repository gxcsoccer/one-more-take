import { expect, it } from 'vitest';
import { Mesh, PlaneGeometry, Vector3 } from 'three';
import { rollBlade, rolled } from './roll';

it('holds the joint, bends the tip down and rolls both edges toward the midrib', () => {
  const tip = new Vector3(25.768, -1.61, 0.866);
  let previous = tip.y;
  for (let i = 1; i <= 12; i++) {
    expect(rolled(new Vector3(), i / 12).length()).toBe(0);
    const end = rolled(tip.clone(), i / 12);
    expect(end.y).toBeLessThan(previous);
    previous = end.y;
  }
  const front = rolled(new Vector3(12, 1, 8.4), 1);
  const back = rolled(new Vector3(12, 1, -7.6), 1);
  expect(front.distanceTo(back)).toBeLessThan(6);
  expect(previous).toBeLessThan(-13);
});

it('restores the unrolled geometry without deforming another leaf or replacing GPU attributes', () => {
  const shared = new PlaneGeometry(24, 12, 6, 4).translate(12, 0, 0);
  const leaf = new Mesh(shared);
  const other = new Mesh(shared);
  const roll = rollBlade([leaf]);
  const positions = leaf.geometry.getAttribute('position');
  const normals = leaf.geometry.getAttribute('normal');
  const initial = positions.array.slice();
  const originalNormals = normals.array.slice();
  for (let repeat = 0; repeat < 3; repeat++) {
    roll(0.35);
    roll(1);
    expect(positions.array).not.toEqual(initial);
    expect(other.geometry.getAttribute('position').array).toEqual(initial);
    roll(0);
    expect(leaf.geometry.getAttribute('position')).toBe(positions);
    expect(leaf.geometry.getAttribute('normal')).toBe(normals);
    expect(positions.array).toEqual(initial);
    expect(normals.array).toEqual(originalNormals);
  }
});
