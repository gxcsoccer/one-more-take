import * as T from 'three';
import { joint, v } from './props';
import type { Meal } from './meal';
import { ease } from '../../sim/body';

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

// Soft rubber bottles with brass collars. The spouts point toward the
// food. Their squeeze and the flight of the green drops share one beat.
export function bulbs(parent: T.Object3D, x: number, y: number, z: number, size: number, centre = 0) {
  const rubber = new T.MeshStandardMaterial({ color: 0xc5d63c, roughness: 0.27, emissive: 0x283100 });
  const brass = metal();
  const ends = [-1, 1].map((side) => {
    const root = joint(parent, v(centre + side * x, y, z));
    root.rotation.z = -side * 0.69;
    root.scale.setScalar(size);
    const bulb = new T.Mesh(new T.SphereGeometry(1, 18, 12), rubber);
    bulb.position.y = 0.61;
    const collar = new T.Mesh(new T.CylinderGeometry(0.46, 0.43, 0.27, 18), brass);
    const nozzle = new T.Mesh(new T.CylinderGeometry(0.31, 0.17, 0.76, 12), rubber);
    collar.position.y = -0.25;
    nozzle.position.y = -0.7;
    root.add(bulb, collar, nozzle);
    return { root, bulb };
  });
  return (visible: boolean, pressure: number) => {
    ends.forEach(({ root, bulb }) => {
      root.visible = visible;
      bulb.scale.set(0.84 - 0.31 * pressure, 1.02 + 0.18 * pressure, 0.78);
    });
  };
}

export function jaws(parent: T.Object3D) {
  const brass = metal();
  const pad = new T.MeshStandardMaterial({ color: 0x138880, roughness: 0.41 });
  const ring = new T.TorusGeometry(0.63, 0.14, 8, 24);
  const face = new T.SphereGeometry(0.58, 14, 10);
  const grips = Array.from({ length: 5 }, (_, i) => {
    const p = joint(parent, v(-5.91 + (7.71 * i) / 5, 2.31, 3.67));
    p.add(new T.Mesh(ring, brass));
    const centre = new T.Mesh(face, pad);
    p.add(centre);
    return { p, centre };
  });
  return (m: Meal, bench: boolean, time: number) => {
    grips.forEach(({ p, centre }, i) => {
      p.visible = m.part === 'large' && !m.onWayOut && !m.ended;
      if (!p.visible) return;
      const d = ease((m.fraction * 5 - i) * 1.5);
      const stroke = Math.sin(Math.PI * d);
      const awake = bench ? Math.sin(time * 4.3 - i * 1.15) : 0;
      p.position.y = 2.31 + stroke * 1.31 + awake * 0.42;
      p.rotation.z = bench ? awake * 0.29 : 0.23 * (1 - d);
      p.scale.setScalar(1 - d * 0.41 + stroke * 0.2);
      centre.scale.y = 0.76 + 0.24 * stroke;
    });
  };
}
