import * as T from 'three';

// Arch runs along +X. Bend its midrib down on a circular arc, then
// turn the edges in around that rib. Both angles are proportional to
// arc length. Keep the base fixed, even on a blade mirrored by its node.
export function rolled(q: T.Vector3, amount: number) {
  if (amount < 1e-5) return q;
  const bend = (amount * 1.51) / 25.768;
  const roll = (amount * 2.32) / 8.2;
  const z = q.z - q.x * 0.0336;
  const axis = bend * q.x;
  const side = roll * z;
  const lift = (1 - Math.cos(side)) / roll;
  const y = q.y * (1 - amount * 0.46) + lift;
  return q.set(
    Math.sin(axis) * (1 / bend + y),
    (Math.cos(axis) - 1) / bend + y * Math.cos(axis),
    Math.sin(side) / roll + q.x * 0.0336
  );
}

// Only update a moving leaf. The arch, stalk and rim share one pivot.
// Each copy deforms independently and keeps its original rest surface.
export function rollBlade(shapes: T.Mesh[]) {
  const parts = shapes.map((m) => {
    const original = m.geometry;
    const geometry = original.clone();
    m.geometry = geometry;
    const rest = original.getAttribute('position');
    const moving = geometry.getAttribute('position');
    return { geometry, rest, moving, normal: original.getAttribute('normal') };
  });
  const point = new T.Vector3();
  let previous = 0;
  return (amount: number) => {
    if (previous === amount) return;
    previous = amount;
    for (const { geometry, rest, moving, normal } of parts) {
      for (let i = 0; i < rest.count; i++) {
        rolled(point.fromBufferAttribute(rest, i), amount);
        moving.setXYZ(i, point.x, point.y, point.z);
      }
      moving.needsUpdate = true;
      if (amount === 0 && normal) {
        // Preserve the artist's split normals at the seams.
        const target = geometry.getAttribute('normal');
        for (let i = 0; i < normal.count; i++) target.setXYZ(i, normal.getX(i), normal.getY(i), normal.getZ(i));
        target.needsUpdate = true;
      } else geometry.computeVertexNormals();
      geometry.computeBoundingSphere();
    }
  };
}
