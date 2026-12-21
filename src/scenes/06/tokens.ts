import * as T from 'three';
import { meshes } from '../../kit/assets';
import type { Direction } from '../../sim/hat';
import { align, node, prop, v, type Load } from './props';

// Keep both tokens on their own sockets. Change only the light on the
// key, never its location or the material on another copy of the prop.
export function button(root: T.Object3D, load: Load, dir: Direction, x: number, z: number, scale: number) {
  const piece = prop(root, load(dir > 0 ? 'heat' : 'chill'), 'Desk', v());
  piece.scale.setScalar(scale);
  align(piece, 'Desk', v(x, 0, z));
  const hit = node(piece, 'Press');
  const key = node(piece, 'Key');
  const colors = meshes(piece).flatMap((mesh) => {
    const copy = (m: T.Material) => m.clone();
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(copy) : copy(mesh.material);
    return [mesh.material]
      .flat()
      .filter((m) => m instanceof T.MeshStandardMaterial)
      .map((m) => ({ m, base: m.color.clone(), light: m.emissiveIntensity }));
  });
  return {
    hit,
    draw(active: boolean, pressed: number) {
      key.position.z = -0.34 * pressed;
      for (const { m, base, light } of colors) {
        m.color.copy(base).multiplyScalar(active ? 1 : 0.065);
        m.emissiveIntensity = active ? light : 0.02;
      }
    },
  };
}
