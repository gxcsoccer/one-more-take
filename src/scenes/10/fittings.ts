import * as T from 'three';
import { joint, v } from './props';
import type { Meal } from './meal';

function metal() {
  return new T.MeshStandardMaterial({ color: 0xffbf55, metalness: 0.44, roughness: 0.31 });
}

// The same brass mouth opens on the bag and in the working close-up.
export function outlet(parent: T.Object3D, at: T.Vector3, size: number) {
  const root = joint(parent, at);
  const lip = new T.Mesh(new T.TorusGeometry(0.92, 0.17, 10, 32), metal());
  const hole = new T.Mesh(new T.CircleGeometry(0.87, 32), new T.MeshBasicMaterial({ color: 0x561d2c }));
  root.add(lip, hole);
  return (m: Meal, t: number) => {
    root.visible = m.part === 'stomach';
    if (!root.visible) return;
    const open = m.stomach.smooth ? 1 + 0.075 * Math.cos(t * 6) : 0.29;
    root.scale.set(size * (0.72 + 0.28 * open), size * open, size);
    root.rotation.z = -0.19;
    hole.visible = m.hold === 0;
    lip.material.emissive.setHex(m.stomach.smooth ? 0x99500a : 0x180600);
  };
}

// Spring-loaded pipettes are attached to the rim of the prop. A brass
// plunger drives the green fluid, so it cannot be mistaken for an organ.
export function droppers(parent: T.Object3D, x: number, y: number, z: number, size: number, centre = 0) {
  const rubber = new T.MeshStandardMaterial({ color: 0x0d7774, roughness: 0.44 });
  const brass = metal();
  const fluid = new T.MeshStandardMaterial({ color: 0xcce54a, roughness: 0.22, emissive: 0x314300 });
  const ends = [-1, 1].map((side) => {
    const root = joint(parent, v(centre + side * x, y, z));
    root.rotation.z = -side * 0.64;
    root.scale.setScalar(size);
    const cylinder = (top: number, bottom: number, h: number, y: number, m: T.Material) => {
      const part = new T.Mesh(new T.CylinderGeometry(top, bottom, h, 18), m);
      part.position.y = y;
      root.add(part);
      return part;
    };
    cylinder(0.43, 0.16, 0.62, -0.74, brass);
    cylinder(0.57, 0.57, 0.19, -0.36, brass);
    cylinder(0.43, 0.43, 1.28, 0.32, fluid);
    cylinder(0.57, 0.57, 0.19, 0.99, brass);
    const piston = cylinder(0.17, 0.17, 0.82, 1.39, brass);
    const cap = cylinder(0.64, 0.65, 0.38, 1.8, rubber);
    return { root, cap, piston };
  });
  return (visible: boolean, force: number) => {
    for (const { root, cap, piston } of ends) {
      root.visible = visible;
      cap.position.y = 1.8 - 0.48 * force;
      piston.position.y = 1.39 - 0.48 * force;
    }
  };
}
