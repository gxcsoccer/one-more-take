import * as T from 'three';
import { meshes } from '../../kit/assets';
import { brass, box, glow, group, hoop, oval, put } from '../../kit/props/workshop';
import { along, smooth, world } from '../../sim/grow';
import { pinch } from './days';
import { arch, soil, stem } from './space';
import type { CloseUp } from './take';

export function elbow(c: CloseUp) {
  const path = c.plant.shoots[0].path;
  return arch(stem(world(c.plant, along(path, pinch)), 0.96), 0, c.pose);
}

// The sash holds the fold, the loupe follows the actual water front.
// The two brass frames stay in the soil when the duck asks for a route.
export function focusProps(parent: T.Group, glass: T.Group) {
  const knot = group(parent);
  const velvet = new T.MeshStandardMaterial({ color: 0xdb3322, roughness: 0.67 });
  const silk = new T.MeshStandardMaterial({ color: 0xffb53e, roughness: 0.6, emissive: 0x813301 });
  for (const side of [-1, 1]) {
    const loop = group(knot, side * 1.11, side * 0.43, 0.14);
    loop.rotation.z = side * 0.52;
    const ribbon = hoop(loop, velvet, 0, 0, 0, 0.96, 0.23);
    ribbon.scale.set(1.21, 0.57, 1);
    const stripe = hoop(loop, silk, 0, 0, 0.137, 0.96, 0.05);
    stripe.scale.copy(ribbon.scale);
    const tail = oval(knot, velvet, side * 0.72, -0.74, -0.07, 0.39, 1.19, 0.17);
    tail.rotation.z = side * 0.58;
  }
  oval(knot, brass, 0, 0, 0.18, 0.54, 0.56, 0.4);
  oval(knot, velvet, 0, 0.04, 0.46, 0.4, 0.38, 0.26);
  const seam = glow(knot, 0x4fdfff, 0, -0.96, 0.06, 4.3);
  // A lamplighter reaches in from the wings, pinches the two jaws
  // on the stalk and releases the handle before retreating.
  const hand = group(parent);
  const jacket = new T.MeshStandardMaterial({ color: 0x274c64, roughness: 0.83 });
  const glove = new T.MeshStandardMaterial({ color: 0xffefd0, roughness: 0.61 });
  const sleeve = group(hand, -7.8, 1.3, 0.65);
  sleeve.rotation.z = -0.33;
  oval(sleeve, jacket, -19.4, 0, 0, 21, 2.95, 2.56);
  box(sleeve, 0x803624, -2.1, 0, 0.04, 2.3, 5.57, 4.46, 0.71);
  for (const x of [-3.11, -1.21]) box(sleeve, brass, x, 0, 0.05, 0.23, 5.67, 4.51, 0.09);
  oval(sleeve, brass, -2, 1.16, 2.26, 0.42, 0.46, 0.27);
  oval(sleeve, glove, 0.74, 0.06, 0, 2.84, 2.26, 1.97);
  box(hand, brass, -3.8, 0.02, 0, 4.35, 0.95, 0.91, 0.33);
  for (let i = 0; i < 3; i++)
    oval(hand, glove, -5.51 - i * 0.97, -0.39 - i * 0.04, 1.92, 0.66, 1.37, 0.72).rotation.z = -0.24;
  oval(hand, glove, -5.13, 1.34, 1.75, 1.83, 0.78, 0.93).rotation.z = -0.51;
  const jaws = [-1, 1].map((sign) => {
    const jaw = group(knot, -1.68, 0.03, 0);
    box(jaw, brass, 1.34, sign * 0.93, -0.32, 3.36, 0.55, 1.34, 0.23);
    box(jaw, 0x672b21, 2.59, sign * 0.72, -0.26, 0.68, 0.65, 1.23, 0.16);
    return { jaw, sign };
  });
  hoop(knot, brass, -1.63, 0, 0.39, 0.58, 0.14);
  oval(knot, silk, -1.63, 0, 0.54, 0.41, 0.41, 0.22);
  const lens = group(parent);
  put(lens, glass, 0, -8.57, 0);
  for (const m of meshes(glass)) {
    const mat = m.material as T.MeshStandardMaterial;
    if (mat.name === 'waterGlass' || mat.name === 'streak') {
      mat.transparent = true;
      mat.opacity = mat.name === 'waterGlass' ? 0.13 : 0.45;
      mat.depthWrite = false;
    }
    m.castShadow = false;
  }
  const frown = group(parent);
  oval(frown, brass, 0, 0, 0, 2.28, 2.28, 0.24);
  const amber = new T.MeshBasicMaterial({ color: 0xffc24b, toneMapped: false });
  const ink = new T.MeshBasicMaterial({ color: 0x591f1a, toneMapped: false });
  oval(frown, amber, 0, 0, 0.22, 2.05, 2.05, 0.19);
  for (const x of [-0.69, 0.69]) oval(frown, ink, x, 0.53, 0.43, 0.235, 0.35, 0.1);
  const mouth = new T.QuadraticBezierCurve3(
    new T.Vector3(-0.91, -1.11, 0.47),
    new T.Vector3(0, 0.13, 0.49),
    new T.Vector3(0.91, -1.11, 0.47)
  );
  frown.add(new T.Mesh(new T.TubeGeometry(mouth, 16, 0.156, 7), ink));
  const tick = group(parent);
  oval(tick, brass, 0, 0, 0, 2.28, 2.28, 0.24);
  const green = new T.MeshBasicMaterial({ color: 0x086456, toneMapped: false });
  const ivory = new T.MeshBasicMaterial({ color: 0xfff9cc, toneMapped: false });
  oval(tick, green, 0, 0, 0.22, 2.07, 2.07, 0.19);
  const check = [new T.Vector3(-1.14, 0, 0.48), new T.Vector3(-0.34, -0.84, 0.48), new T.Vector3(1.19, 0.99, 0.48)];
  for (const [i, q] of check.entries()) {
    oval(tick, ivory, q.x, q.y, q.z, 0.24, 0.24, 0.24);
    if (i > 0) tick.add(new T.Mesh(new T.TubeGeometry(new T.LineCurve3(check[i - 1], q), 1, 0.24, 10), ivory));
  }
  const picks = [1, 2].map((index) => {
    const rim = group(parent);
    const edge = hoop(rim, brass, 0, 0, 0, 2.92, 0.112);
    const film = new T.MeshBasicMaterial({ color: 0xfff4af, toneMapped: false });
    const light = hoop(rim, film, 0, 0, 0.08, 2.82, 0.052);
    light.scale.copy(edge.scale);
    for (const a of [0, Math.PI * 0.5, Math.PI, Math.PI * 1.5]) {
      oval(rim, film, Math.cos(a) * 3.06, Math.sin(a) * 3.06, 0.09, 0.29, 0.091, 0.076).rotation.z = a;
    }
    return { rim, index, light };
  });
  return (c: CloseUp, reduced: boolean, inspect?: T.Vector3) => {
    const t = reduced ? 0 : c.time;
    const clampIn = c.night ? smooth((c.night.rig - 1.02) / 1.16) : 0;
    knot.visible = c.elbow > 0.025 || (!!c.night && !c.night.attached && clampIn > 0);
    if (knot.visible) {
      knot.position.copy(elbow(c));
      if (c.night && !c.night.attached) {
        knot.position.x -= 38.4 * (1 - clampIn);
        knot.position.y += 14.7 * (1 - clampIn);
        knot.position.z += 2.1 * (1 - clampIn);
        knot.scale.setScalar(1.23);
      } else knot.scale.setScalar(1.23 * c.elbow);
      const n = c.night!;
      const shake = n.rig - n.rattled;
      knot.rotation.z = -0.19 + 0.086 * Math.cos(t * 4.1) + 0.73 * Math.sin(shake * 32) * Math.exp(-3.25 * shake);
      for (const { jaw, sign } of jaws) jaw.rotation.z = sign * 0.67 * (1 - smooth((n.rig - 2.09) / 0.68));
      seam.material.opacity = 0.56 + 0.36 * Math.cos(t * 4.6);
    }
    hand.visible = !!c.night && c.night.rig > 1.02 && c.night.rig < 3.76;
    if (hand.visible) {
      const withdraw = smooth((c.night!.rig - 2.86) / 0.9);
      hand.position.copy(knot.position);
      hand.position.z += 0.67;
      hand.position.x -= 43 * withdraw;
      hand.position.y += 13 * withdraw;
      hand.rotation.z = -0.14 + 0.25 * withdraw;
    }
    const proof = c.proof;
    const replay = c.testing;
    frown.visible = !!replay && !!proof?.dryChoice;
    if (frown.visible) {
      const dry = c.plant.water[1];
      frown.position.copy(soil(dry, 8.6));
      frown.position.x += dry.x > 0 ? 3.85 : -3.85;
      frown.position.y += 3.72;
    }
    tick.visible = replay && !!proof?.showingWin;
    if (tick.visible) {
      const wet = c.plant.water[2];
      tick.position.copy(soil(wet, 8.6));
      tick.position.x += wet.x > 0 ? 3.85 : -3.85;
      tick.position.y += 3.72;
    }
    lens.visible = !!inspect || !!replay;
    if (lens.visible) {
      let focus = inspect ?? stem({ x: 0, y: -38 }, 3);
      if (!inspect && proof) {
        const w = c.plant.water[proof.showing ?? 2];
        const age = proof.elapsed;
        const p = c.plant;
        const through = stem(world(p, along(p.shoots[0].path, 45)), 3);
        const tip = stem(world(p, p.leaves[0].joint), 3);
        if (proof.choosing) focus = proof.missed ? soil(p.water[1], 1.2) : through;
        else if (w.stock <= 0) {
          const path = p.roots[0].path;
          const distance = path[path.length - 1].s * smooth(age / 1.08);
          focus = soil(along(path, distance), 1.2);
        } else {
          const start = soil(w, 1.1);
          const join = soil({ x: 0, y: 0 }, 1);
          const f = smooth(age / 1.23);
          focus = start
            .lerp(join, f)
            .lerp(through, smooth((age - 1.19) / 0.91))
            .lerp(tip, smooth((age - 2.12) / 1.02));
        }
      }
      const d = (160 - 35) / (160 - focus.z);
      lens.position.set(focus.x * d, 54 + (focus.y - 54) * d, 35);
      lens.rotation.z = -1.19 + 0.051 * Math.cos(t * 3.2);
      lens.scale.setScalar((inspect ? 0.84 : 0.94) * (c.shot >= 0 && !inspect ? 1 - smooth(c.shot / 0.2) : 1));
    }
    for (const { rim, index, light } of picks) {
      rim.visible = c.testing && (proof?.choosing || proof?.showing === index || proof?.queued === index);
      if (!rim.visible) continue;
      rim.position.copy(soil(c.plant.water[index], 0.73));
      const f = 1 + 0.066 * Math.cos(t * 4.3);
      rim.scale.set(f, f * 0.87, 1);
      (light.material as T.MeshBasicMaterial).color.set(
        index === 1 && proof?.dryChoice
          ? 0xff7137
          : proof?.queued === index
            ? 0xff9728
            : proof?.showing
              ? 0x78e6ff
              : 0xfff5af
      );
    }
  };
}
