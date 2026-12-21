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
  const rest = arm.position.clone();
  const red = new T.MeshStandardMaterial({ color: 0xe64541, emissive: 0x951815, roughness: 0.46 });
  const paths = [
    [v(0.39, 10.26, 5.1), v(1.3, 12.83, 5.34), v(6.71, 14.13, 5.55), v(9.82, 16.22, 4.1), v(11.11, 16.21, 2.16)],
    [v(0.39, 10.26, 5.1), v(-1.75, 8.04, 5.34), v(-5.64, 7.21, 5.48), v(-5.39, 3.54, 5.39)],
  ].map((points, i) => {
    const curve = new T.CatmullRomCurve3(points);
    const tube = new T.Mesh(new T.TubeGeometry(curve, 44, 0.38, 8, false), red);
    // The last length is hinged at the sleeve or the hip. It must
    // stay on the limb when the puppet waves.
    const tip = new T.Mesh(new T.CylinderGeometry(0.38, 0.38, 1, 8), red);
    const start = curve.getPoint(1);
    actor.add(tube, tip);
    const dots = Array.from({ length: 4 }, () => bit(actor, load, 'grain'));
    const target = i ? legs[0] : arm;
    return { curve, tube, tip, start, dots, target };
  });
  function draw(f: Film) {
    const age = f.deliveryAge;
    // Wait for the leading lights before the joints respond. The child
    // closes this shot by taking the print, even after a long pause.
    const tail = ease(f.food.flush * 1.5);
    const lift = ease((age - 2.84) / 0.64) * (1 - tail);
    const kick = ease((age - 3.09) / 0.52) * (1 - tail);
    legs[0].rotation.z = -(1.05 + 0.41 * Math.sin((age - 3.2) * 4.5)) * kick;
    const theta = (0.83 + 0.31 * Math.sin((age - 3.16) * 4.12)) * lift;
    // SleeveR's exported origin is the middle of the sleeve. Keep the
    // shoulder fixed as the hand waves.
    arm.position.copy(rest);
    arm.position.x += 4.1 * Math.sin(theta);
    arm.position.y += 4.1 * (1 - Math.cos(theta));
    arm.rotation.z += theta;
    paths.forEach(({ curve, tube, tip, start: jointAt, dots, target }, i) => {
      tube.visible = age > 0.35 && tail < 1;
      tip.visible = tube.visible && age > 1.18;
      if (!tube.visible) {
        for (const b of dots) b.visible = false;
        return;
      }
      const head = ease((age - 0.35) / 0.83);
      const start = Math.floor(tail * 44) * 48;
      tube.geometry.setDrawRange(start, Math.max(0, Math.floor(head * 44) * 48 - start));
      const end = actor.worldToLocal(target.localToWorld(i ? v(-0.13, -1.96, 1.21) : v(0, -4.63, 1.73)));
      const length = end.distanceTo(jointAt) * ease((age - 1.18) / 0.25);
      const direction = end.clone().sub(jointAt).normalize();
      tip.position.copy(jointAt).addScaledVector(direction, length * 0.5);
      tip.quaternion.setFromUnitVectors(v(0, 1, 0), direction);
      tip.scale.set(1 - tail, length, 1 - tail);
      // In the wide shot the food lights both branches of the blood
      // supply. A bigger meal makes a longer train of lights.
      const count = Math.max(1, Math.ceil((f.food.small.count - i) / 2));
      dots.forEach((b, j) => {
        const d = clamp((age - 0.75 - i * 0.25 - j * 0.41) / 2.09);
        b.visible = d > 0 && j < count && (!j || d < 1);
        if (!b.visible) return;
        if (d < 0.74) b.position.copy(curve.getPoint(d / 0.74));
        else b.position.copy(jointAt).lerp(end, (d - 0.74) / 0.26);
        b.position.z += 0.68;
        b.rotation.z = age * 2 + j;
        const pulse = 1.04 + 0.1 * Math.cos(age * 5) - 0.26 * ease((d - 0.85) / 0.15);
        b.scale.setScalar((j ? 0.87 : pulse) * ease(d / 0.09) * (1 - tail));
      });
    });
  }
  return { draw, tips: paths.map(({ dots }) => dots[0]) };
}

// One air pocket bubbles up along the same route the bolus came down.
export function bubbles(actor: T.Object3D, path: (i: number, d: number) => T.Vector3) {
  const sheen = new T.MeshStandardMaterial({
    color: 0x78def9,
    roughness: 0.17,
    transparent: true,
    opacity: 0.68,
    depthWrite: false,
  });
  const rim = new T.MeshBasicMaterial({ color: 0xf1fdff });
  const pockets = Array.from({ length: 4 }, () => {
    const b = joint(actor);
    b.add(new T.Mesh(new T.SphereGeometry(0.79, 18, 10), sheen));
    const edge = new T.Mesh(new T.TorusGeometry(0.71, 0.082, 6, 16, Math.PI * 0.61), rim);
    edge.rotation.z = 0.69;
    edge.position.z = 0.38;
    b.add(edge);
    return b;
  });
  return (f: Film) => {
    pockets.forEach((b, i) => {
      const d = clamp((f.age - 0.24 - i * 0.19) / 2.68);
      b.visible = f.mode === 'flash' && f.waste && d > 0 && d < 1;
      if (!b.visible) return;
      const p =
        d < 0.26 ? path(2, 0.39 * (1 - d / 0.26)) : d < 0.72 ? path(1, (0.72 - d) / 0.46) : path(0, (1 - d) / 0.28);
      b.position.copy(p);
      b.position.z += 1.98;
      b.position.x += Math.sin(d * 14 + i) * 0.39;
      b.scale.setScalar((1.76 - 0.25 * i) * ease(d / 0.21) * (1 - ease((d - 0.87) / 0.13)));
    });
  };
}
