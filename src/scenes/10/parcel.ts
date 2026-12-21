import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { clamp, ease } from '../../sim/body';
import type { Film } from './film';
import { joint, v } from './props';

// A sprung pair of rollers grips each stopped section. The wet parcel
// rests between the rollers. Closing that pair feeds the next one.
export function mechanism(actor: T.Object3D, path: (i: number, f: number) => T.Vector3) {
  const brass = new T.MeshStandardMaterial({ color: 0xf4b65e, metalness: 0.51, roughness: 0.29 });
  const walnut = new T.MeshStandardMaterial({ color: 0x763e28, roughness: 0.65 });
  const paper = new T.MeshStandardMaterial({ color: 0xf4c589, roughness: 0.78 });
  const ribbon = new T.MeshStandardMaterial({ color: 0x118c82, roughness: 0.47 });
  const shade = new T.MeshBasicMaterial({ color: 0x25191c });
  const part = (parent: T.Object3D, shape: T.BufferGeometry, mat: T.Material, at: T.Vector3) => {
    const mesh = new T.Mesh(shape, mat);
    mesh.position.copy(at);
    parent.add(mesh);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  };
  const block = (parent: T.Object3D, mat: T.Material, w: number, h: number, d: number, at: T.Vector3, r = 0.084) =>
    part(parent, new RoundedBoxGeometry(w, h, d, 2, r), mat, at);
  const door = joint(actor, v(0.31, 0.68, 4.59));
  block(door, brass, 5.52, 0.32, 3.24, v(), 0.16);
  block(door, shade, 5.12, 0.12, 2.89, v(0, 0.17, 0));
  const flaps = [-1, 1].map((side) => {
    const axle = joint(door, v(side * 2.43, 0.26, 0));
    block(axle, walnut, 2.41, 0.19, 2.73, v(-side * 1.21, 0, 0));
    for (const z of [-0.91, 0.91]) block(axle, brass, 0.52, 0.24, 0.33, v(0, 0.04, z));
    return { axle, side };
  });
  const bundle = joint(door);
  block(bundle, paper, 3.35, 1.81, 2.05, v(), 0.26);
  block(bundle, ribbon, 0.38, 1.87, 2.11, v());
  block(bundle, ribbon, 3.41, 0.29, 2.12, v(), 0.12);
  for (const side of [-1, 1]) {
    const knot = part(bundle, new T.TorusGeometry(0.41, 0.086, 7, 20), ribbon, v(side * 0.45, 1.13, 0.06));
    knot.scale.set(1.26, 0.56, 0.72);
    knot.rotation.z = side * 0.46;
  }
  const pairs = Array.from({ length: 5 }, (_, i) => {
    const x = 0.025 + (0.79 * i) / 5;
    const grip = joint(actor, path(4, x));
    const next = path(4, x + 0.012).sub(grip.position);
    grip.rotation.z = Math.atan2(-next.x, next.y);
    grip.position.z += 0.86;
    const pads = [-1, 1].map((side) => {
      const pad = joint(grip);
      block(pad, brass, 0.52, 1.69, 0.65, v(), 0.25);
      block(pad, ribbon, 0.35, 1.04, 0.44, v(0.18 * side, 0, 0.26), 0.14);
      return { pad, side };
    });
    return { grip, pads };
  });
  return (f: Film) => {
    const m = f.food;
    const thick = m.part === 'large' && !m.ended;
    pairs.forEach(({ grip, pads }, i) => {
      grip.visible = thick && !m.onWayOut;
      if (!grip.visible) return;
      const working = i === m.pressing;
      const pressed = ease((m.fraction * 5 - i) * 1.72);
      const wake = working ? 0.31 * Math.sin(5.67 * f.time) : 0;
      const shrink = 1 - 0.69 * pressed;
      for (const { pad, side } of pads) pad.position.x = side * (1.3 + wake - 0.54 * Math.sin(Math.PI * pressed));
      grip.scale.setScalar(shrink);
    });
    const age = m.ended ? m.since : 0;
    const open = ease((age - 0.41) / 0.39) * (1 - ease((age - 1.41) / 0.49));
    for (const { axle, side } of flaps) axle.rotation.z = side * open * 1.47;
    bundle.visible = m.ended && age < 1.24;
    const fall = clamp((age - 0.71) / 0.52);
    bundle.position.set(0, 1.29 + 0.91 * Math.sin(Math.PI * clamp(age / 0.77)) - 3.74 * fall * fall, 0.13);
    bundle.scale.setScalar(ease(age / 0.26) * (1 - ease((fall - 0.37) / 0.63)));
    bundle.rotation.z = -0.143 * Math.sin(Math.PI * clamp(age / 0.69)) + 0.26 * fall;
  };
}
