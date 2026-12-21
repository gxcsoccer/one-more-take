import * as T from 'three';
import { joint, v } from './props';

// The same dull oat centre is visible in the teeth, the stirred cream
// and the remnant. Only the exposed pale portions release gold.
export function cores(parent: T.Object3D) {
  const oat = new T.MeshStandardMaterial({ color: 0xd4a565, roughness: 0.94 });
  const inside = new T.MeshStandardMaterial({ color: 0x765036, roughness: 0.94 });
  const fleck = new T.MeshStandardMaterial({ color: 0xa97946, roughness: 1 });
  const lump = new T.DodecahedronGeometry(0.76, 0);
  return [-1, 1].map((side) => {
    const piece = joint(parent);
    const crust = new T.Mesh(lump, oat);
    crust.scale.set(1.13, 0.89, 0.67);
    const centre = new T.Mesh(lump, inside);
    centre.position.set(0.09, 0.038, 0.37);
    centre.scale.set(0.79, 0.64, 0.37);
    centre.rotation.z = 0.31;
    piece.add(crust, centre);
    for (let n = 0; n < 3; n++) {
      const flake = new T.Mesh(lump, fleck);
      flake.position.copy(v(Math.cos(n * 2.2) * 0.29, 0.18 * Math.sin(n * 2.2), 0.59));
      flake.scale.set(0.14, 0.096, 0.06);
      flake.rotation.z = side * 0.7;
      piece.add(flake);
    }
    piece.rotation.z = side * 0.39;
    return piece;
  });
}
