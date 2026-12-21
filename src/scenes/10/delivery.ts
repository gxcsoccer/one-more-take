import * as T from 'three';
import { clamp, ease } from '../../sim/body';
import { bit } from './food';
import { joint, v, type Load } from './props';
import type { Film } from './film';

// A pair of little walking feet under the organ board. Two red branches
// carry the photographed gold from the coils to actual moving limbs.
export function delivery(actor: T.Object3D, load: Load, arm: T.Object3D) {
  const wood = new T.MeshStandardMaterial({ color: 0xeab477, roughness: 0.65 });
  const leather = new T.MeshStandardMaterial({ color: 0x196658, roughness: 0.42 });
  const bolt = new T.MeshStandardMaterial({ color: 0xf0ba61, metalness: 0.39, roughness: 0.32 });
  const legs = [-1, 1].map((side) => {
    const hip = joint(actor, v(side * 5.39, 3.54, 3.93));
    const shin = new T.Mesh(new T.CapsuleGeometry(0.81, 1.64, 5, 12), wood);
    shin.position.y = -1.3;
    const cap = new T.Mesh(new T.SphereGeometry(0.53, 12, 8), bolt);
    cap.position.set(0, -0.25, 0.69);
    const boot = new T.Mesh(new T.SphereGeometry(1, 18, 12), leather);
    boot.scale.set(1.69, 0.84, 1.21);
    boot.position.set(side * 0.52, -2.65, 0.22);
    const cuff = new T.Mesh(new T.CylinderGeometry(0.93, 0.95, 0.53, 16), leather);
    cuff.position.y = -1.91;
    hip.add(boot, shin, cap, cuff);
    return hip;
  });
  const red = new T.MeshStandardMaterial({ color: 0xe64541, emissive: 0x7b1311, roughness: 0.46 });
  const paths = [
    [v(0.39, 10.26, 5.1), v(1.3, 12.83, 5.34), v(6.71, 13.2, 5.55), v(10.42, 13.22, 4.1), v(11.11, 12.11, 2.78)],
    [v(0.39, 10.26, 5.1), v(-1.75, 8.04, 5.34), v(-5.64, 7.21, 5.48), v(-5.39, 3.54, 5.39)],
  ].map((points, i) => {
    const curve = new T.CatmullRomCurve3(points);
    const tube = new T.Mesh(new T.TubeGeometry(curve, 44, 0.245, 8, false), red);
    // The last length is hinged at the sleeve or the hip. It must
    // stay on the limb when the puppet waves.
    const tip = new T.Mesh(new T.CylinderGeometry(0.244, 0.244, 1, 8), red);
    const start = curve.getPoint(1);
    actor.add(tube, tip);
    const dots = Array.from({ length: 3 }, () => bit(actor, load, 'grain'));
    const target = i ? legs[0] : arm;
    return { curve, tube, tip, start, dots, target };
  });
  return (f: Film) => {
    const age = f.deliveryAge;
    const kick = ease((age - 2.22) / 0.34) * (1 - ease((age - 3.14) / 0.48));
    legs[0].rotation.z = -0.36 * kick;
    arm.rotation.z += (1.09 + 0.37 * Math.sin((age - 2.12) * 12.2)) * kick;
    paths.forEach(({ curve, tube, tip, start: jointAt, dots, target }, i) => {
      tube.visible = age > 0.36 && age < 3.76;
      tip.visible = age > 1.13 && age < 3.76;
      if (!tube.visible) {
        for (const b of dots) b.visible = false;
        return;
      }
      const head = ease((age - 0.36) / 0.77),
        tail = ease((age - 3.32) / 0.44);
      const start = Math.floor(tail * 44) * 48;
      tube.geometry.setDrawRange(start, Math.max(0, Math.floor(head * 44) * 48 - start));
      const end = actor.worldToLocal(target.localToWorld(i ? v(0, -2.15, 1.52) : v(0, -4, 2.17)));
      const length = end.distanceTo(jointAt) * ease((age - 1.13) / 0.16);
      const direction = end.clone().sub(jointAt).normalize();
      tip.position.copy(jointAt).addScaledVector(direction, length * 0.5);
      tip.quaternion.setFromUnitVectors(v(0, 1, 0), direction);
      tip.scale.set(1, length, 1);
      dots.forEach((b, j) => {
        const d = clamp((age - 0.58 - i * 0.09 - j * 0.27) / 1.84);
        b.visible = d > 0 && d < 1;
        if (!b.visible) return;
        if (d < 0.78) b.position.copy(curve.getPoint(d / 0.78));
        else b.position.copy(jointAt).lerp(end, (d - 0.78) / 0.22);
        b.position.z += 0.52;
        b.rotation.z = age * 4 + j;
        b.scale.setScalar(0.68 * ease(d / 0.09) * (1 - ease((d - 0.92) / 0.08)));
      });
    });
  };
}

// One air pocket bubbles up along the same route the bolus came down.
export function bubbles(actor: T.Object3D, path: (i: number, d: number) => T.Vector3) {
  const sheen = new T.MeshStandardMaterial({
    color: 0xa8edf8,
    roughness: 0.17,
    transparent: true,
    opacity: 0.49,
    depthWrite: false,
  });
  const rim = new T.MeshBasicMaterial({ color: 0xf1fdff });
  const pockets = Array.from({ length: 4 }, () => {
    const b = joint(actor);
    b.add(new T.Mesh(new T.SphereGeometry(0.79, 18, 10), sheen));
    const edge = new T.Mesh(new T.TorusGeometry(0.71, 0.067, 6, 16, Math.PI * 0.61), rim);
    edge.rotation.z = 0.69;
    edge.position.z = 0.38;
    b.add(edge);
    return b;
  });
  return (f: Film) => {
    pockets.forEach((b, i) => {
      const d = clamp((f.age - 0.27 - i * 0.11) / 1.05);
      b.visible = f.mode === 'flash' && f.waste && d > 0 && d < 1;
      if (!b.visible) return;
      const p =
        d < 0.26 ? path(2, 0.39 * (1 - d / 0.26)) : d < 0.72 ? path(1, (0.72 - d) / 0.46) : path(0, (1 - d) / 0.28);
      b.position.copy(p);
      b.position.z += 1.49;
      b.position.x += Math.sin(d * 14 + i) * 0.39;
      b.scale.setScalar((1.25 - 0.17 * i) * ease(d / 0.21) * (1 - ease((d - 0.87) / 0.13)));
    });
  };
}
