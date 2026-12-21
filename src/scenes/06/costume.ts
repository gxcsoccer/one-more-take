import * as T from 'three';
import { v } from './props';

// Beaten gold with a scalloped edge. The same miniature fits either
// the magician or (in the outtake) the runaway moustache.
export function coronet(parent: T.Object3D) {
  const crown = new T.Group();
  parent.add(crown);
  const gold = new T.MeshStandardMaterial({
    color: 0xffcb43,
    emissive: 0x703200,
    metalness: 0.63,
    roughness: 0.22,
    side: T.DoubleSide,
  });
  const silk = new T.MeshStandardMaterial({ color: 0xd51a33, emissive: 0x5a0011, roughness: 0.43 });
  const stones = new T.MeshPhysicalMaterial({
    color: 0x0fe4e6,
    emissive: 0x063a62,
    metalness: 0.12,
    clearcoat: 1,
    roughness: 0.16,
  });
  const add = (g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) => {
    const o = new T.Mesh(g, m);
    o.castShadow = true;
    o.position.copy(v(x, y, z));
    crown.add(o);
    return o;
  };
  const count = 8,
    angle = (i: number) => (2 * Math.PI * i) / count;
  const points: T.Vector3[] = [];
  const at = (i: number, level: number, r: number) => v(r * Math.sin(angle(i)), level, r * Math.cos(angle(i)));
  const stud = new T.SphereGeometry(0.21, 12, 9),
    gem = new T.OctahedronGeometry(0.39);
  for (let i = 0; i < count; i++) {
    const a = at(i - 0.5, 0.51, 2.06),
      b = at(i + 0.5, 0.51, 2.06),
      c = at(i, 2.39, 2.56);
    points.push(a, b, c);
    add(stud, gold).position.copy(c);
    const jewel = add(gem, stones);
    jewel.position.copy(at(i, 1.07, 2.24));
    jewel.rotation.y = angle(i);
    jewel.scale.set(0.85, 1.13, 0.56);
  }
  const teeth = new T.BufferGeometry().setFromPoints(points);
  teeth.computeVertexNormals();
  add(teeth, gold);
  add(new T.CylinderGeometry(2.06, 1.93, 0.8, 40), silk, 0, 0.2);
  for (const y of [-0.19, 0.62])
    add(new T.TorusGeometry(y < 0 ? 1.98 : 2.09, 0.18, 8, 40), gold, 0, y).rotation.x = Math.PI / 2;
  return crown;
}
