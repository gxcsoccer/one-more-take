import * as T from 'three';
import type { Stage } from '../../kit/stage';
import { v } from './props';

// Built in the same coordinate system as the pins. A glint follows
// samples of the actual curve, including after a resize or camera change.
export function drive(
  stage: Stage,
  points: T.Vector3[],
  material: T.MeshStandardMaterial,
  chain = false,
  parent: T.Object3D = stage.scene
) {
  const path = new T.CatmullRomCurve3(points);
  const length = path.getLength();
  const n = Math.ceil(length / 0.94);
  if (chain) {
    const link = new T.TorusGeometry(0.364, 0.116, 7, 16);
    link.scale(1.78, 1, 1);
    const links = new T.InstancedMesh(link, material, n);
    const pivot = new T.Object3D(),
      axis = v(1, 0, 0);
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) / n;
      path.getPointAt(u, pivot.position);
      pivot.quaternion.setFromUnitVectors(axis, path.getTangentAt(u));
      pivot.rotateX(i % 2 ? 0.21 : 1.49);
      pivot.updateMatrix();
      links.setMatrixAt(i, pivot.matrix);
    }
    links.castShadow = true;
    parent.add(links);
  } else {
    const cable = new T.Mesh(new T.TubeGeometry(path, n * 2, 0.188, 10, false), material);
    cable.castShadow = true;
    parent.add(cable);
  }
  const route = path.getSpacedPoints(68);
  return () => route.map((p) => stage.toClient(p.x, p.y, p.z));
}
