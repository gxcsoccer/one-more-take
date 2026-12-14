import * as T from 'three';
import { box, brass, glow, group, hoop, oval, spool, trim } from '../../kit/props/workshop';
import { front, pocket, toolAt, type Drag, type Item } from './layout';
import { tools, verdictAt, type Care, type CareFrame } from './care';
import { ramp, smooth, windowed } from './model';
import { azure, flat, ice, ink, nut, path, red, rim, silver, type Host } from './sculpt';
import { drop } from './trail';

function wateringCan(world: Host) {
  const g = group(world);
  const enamel = new T.MeshStandardMaterial({ color: 0x1197ba, metalness: 0.31, roughness: 0.36 });
  hoop(g, brass, -4.21, 0.49, 0, 2.69, 0.54).scale.x = 0.82;
  hoop(g, enamel, 0, 2.51, 0, 2.61, 0.42);
  spool(g, enamel, 0, 0, 0, 3.81, 5.91, 0.87);
  for (const sign of [-1, 1]) rim(g, sign * 2.75, sign > 0 ? 3.39 : 3.82, 0.23, brass);
  oval(g, ink, 0, 3.02, 0, 3.23, 0.11, 3.23);
  drop(g, 1.26).position.z = 3.65;
  const neck = group(g, 3.2, -1.6, 0);
  neck.rotation.z = -0.84;
  spool(neck, enamel, 0, 3.6, 0, 1, 7.38, 0.64);
  spool(neck, brass, 0, 7.55, 0, 0.71, 1.57, 2.64);
  spool(neck, silver, 0, 8.4, 0, 1.83, 0.32);
  const nozzle = group(neck, 0, 8.64, 0);
  return { g, nozzle };
}
function spotlight(world: Host) {
  const g = group(world);
  spool(g, ink, 0, 0, 0, 3.3, 6.53).rotation.z = Math.PI / 2;
  for (let i = 0; i < 4; i++) spool(g, i % 2 ? red : brass, i * 1.06 - 0.65, 0, 0, 3.38, 0.37).rotation.z = Math.PI / 2;
  spool(g, red, -3.57, 0, 0, 3.37, 2.11, 1.39).rotation.z = Math.PI / 2;
  spool(g, brass, -4.69, 0, 0, 4.61, 0.52).rotation.z = Math.PI / 2;
  oval(g, flat(0xffec7c), -4.93, 0, 0, 0.82, 4.1, 4.1);
  box(g, brass, 0, 0, 3.52, 1.63, 5.14, 0.48, 0.22);
  // One lit cell, facing the crew when the lamp sits in the tray.
  box(g, ink, 0, 0, 3.97, 4.87, 2.45, 0.45, 0.23);
  box(g, trim, 2.41, 0, 4.06, 0.63, 1.26, 0.33);
  box(g, flat(0x9cfa68), 0, 0, 4.27, 3.99, 1.57, 0.29, 0.18);
  const stand = group(world);
  const pole = group(stand);
  spool(pole, silver, 0, 0.5, 0, 0.31, 1);
  spool(stand, ink, 0, 0, 0, 4.29, 0.51);
  return { g, stand, pole };
}
function shield(world: Host) {
  const g = group(world);
  box(g, ink, 0, -17.72, 0, 11.11, 1.19, 7.3, 0.45);
  box(g, brass, 0, -17.18, 0, 9.13, 0.68, 6.8, 0.3);
  const clear = new T.MeshBasicMaterial({ color: 0x5dd7e7, transparent: true, opacity: 0.33, depthWrite: false });
  box(g, clear, 0, 0, 0, 5.6, 32.6, 4.38, 0.45);
  for (const i of [-1, 1]) {
    box(g, brass, 2.89 * i, 0, 0, 0.39, 32.74, 5.27, 0.17);
    box(g, ink, 0, i * 16.59, 0.11, 7.61, 1.32, 6.48, 0.37);
    box(g, 0x9fe7fe, 0.79 * i, -i * 5, 2.31, 0.29, 4.59, 0.26).rotation.z = -0.31;
    nut(g, i * 2.39, -16.59, 3.56, 0.48);
  }
  return g;
}
function windowLight(p: Host) {
  const g = group(p, 12.01, 23.33, -3.69);
  box(g, 0x633a24, 0, 0, -1.73, 16.62, 22.4, 2.14, 0.66);
  box(g, flat(0x8edfe4), 0, 0, -0.61, 15.11, 20.88, 0.32);
  oval(g, flat(0xffea77), 1.33, 3.25, 0.14, 4.83, 4.83, 0.61);
  for (const s of [-1, 1]) {
    oval(g, 0xa6bb62, s * 3.16, -7.83, 0.04, 4.48, 2.51, 0.38);
    box(g, trim, 7.64 * s, 0, 0.34, 0.66, 21.3, 0.82);
    box(g, brass, 0, 10.48 * s, 0.31, 16.12, 0.61, 0.73);
  }
  box(g, trim, 0, -3, 0.52, 15.8, 0.61, 0.81);
  box(g, trim, -3.2, 0, 0.57, 0.58, 21.62, 0.75);
  return g;
}
interface Anchors {
  leaf: T.Vector3;
  tip: T.Vector3;
  soil: T.Vector3;
  light: T.Vector3;
  face: T.Vector3;
}

export function careSet(world: Host) {
  const root = group(world);
  const { g: can, nozzle } = wateringCan(root),
    { g: lamp, stand, pole } = spotlight(root),
    screen = shield(root);
  const kit = { can, lamp, screen },
    sun = windowLight(root);
  const puddle = group(root);
  oval(puddle, azure, 0, 0, 0, 4.5, 0.21, 2.88);
  oval(puddle, ice, 1, 0.18, 0.8, 1.86, 0.096, 0.43);
  const drops = Array.from({ length: 9 }, (_, i) => drop(root, 0.65 + (i % 2) * 0.18));
  const slide = Array.from({ length: 4 }, () => drop(root, 0.78));
  // The window lights the set from behind. The working lamp is always
  // in front of the plant, on the inside of both screen marks.
  function beam(color: number) {
    const rays = group(root);
    const gold = new T.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.24,
      depthWrite: false,
      blending: T.AdditiveBlending,
    });
    const shaft = spool(rays, gold, 0.5, 0, 0, 1.61, 1, 1.23);
    shaft.rotation.z = -Math.PI / 2;
    const sparks = Array.from({ length: 5 }, (_, i) => oval(rays, flat(0xffeb91), 0, (i - 2) * 0.63, 0, 0.054, 0.14, 0.16));
    const halo = glow(root, 0xffcb22, 0, 0, 0, 8.44);
    return (time: number, start: T.Vector3 | undefined, target: T.Vector3) => {
      rays.visible = halo.visible = !!start;
      if (!start) return;
      rays.position.copy(start);
      const axis = target.clone().sub(start);
      rays.scale.x = axis.length();
      rays.quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), axis.normalize());
      halo.position.copy(target);
      halo.position.z += 2.91;
      halo.material.opacity = 0.39;
      sparks.forEach((p, i) => (p.position.x = (time * 0.94 + 0.2 * i) % 1));
    };
  }
  const sunlight = beam(0xffef82),
    beamLight = beam(0xffcf26);
  const overflow = Array.from({ length: 4 }, () => drop(root, 0.74));
  const floor = front(886, 507, 5.31);
  const shoot = group(root);
  const stem = path(
    shoot,
    azure,
    [
      [-4.67, 10.91, 4.83],
      [-3.9, 8.33, 7.51],
      [0, 7.99, 7.66],
      [0, 11.26, 4.88],
    ],
    0.22
  );
  const water = drop(shoot, 0.88);
  const crop = group(root);
  for (const sign of [-1, 1])
    for (const vertical of [-1, 1]) {
      const corner = group(crop);
      corner.position.copy(front(512 + 228 * sign, 338 + 166 * vertical, 43));
      box(corner, ice, -sign * 2.79, 0, 0, 5.91, 0.58, 0.25);
      box(corner, ice, 0, vertical * 2.31, 0, 0.58, 5.15, 0.25);
    }
  function show(c: Care, t: number, anchors: Anchors, f?: CareFrame, drag?: Drag, pulse = 0, selected?: Item) {
    root.visible = true;
    const zoom = f?.close ?? 0,
      local = f?.local ?? 0;
    const onSet = !f || f.t < verdictAt;
    const day = f?.day ?? c.day,
      plan = f?.aim ?? c.fit;
    const spilling = plan.can === 'leaf',
      missed = plan.can === 'floor';
    const touch = missed ? floor : spilling ? anchors.leaf : anchors.soil;
    const lightTarget =
      plan.lamp === 'face' ? anchors.face : plan.lamp === 'soil' ? new T.Vector3(4.52, 5.61, 5.91) : anchors.light;
    crop.visible = zoom > 0.21;
    sun.visible = day === 1;
    stand.visible = !!plan.lamp && drag?.prop !== 'lamp' && onSet;
    for (const k of tools) {
      const aim = plan[k],
        g = kit[k],
        index = c.tray.indexOf(k);
      const held = drag?.prop === k;
      g.visible = onSet && (!f || !!aim) && (k !== 'can' || local < 2.53);
      if (!g.visible) continue;
      g.rotation.set(0, 0, 0);
      if (held || !aim) {
        const at = held ? drag.at : pocket(c, index);
        const z = held ? 88 : 65;
        const lift = held ? 0 : selected === k ? 11 : pulse * 11;
        g.position.copy(front(at.x, at.y - lift, z));
        const size = k === 'screen' ? 0.22 : 0.82;
        g.scale.setScalar((1 - z / 300) * (held ? (k === 'screen' ? 0.55 : 1.07) : size * (1 + lift * 0.009)));
        if (k === 'screen') g.scale.x *= 2.54;
        g.rotation.y = k === 'lamp' ? 0.49 : -0.11;
      } else {
        const at = toolAt(k, aim);
        g.position.copy(front(at.x, at.y, k === 'lamp' ? 9.62 : 6.74));
        g.scale.setScalar(1 + pulse * 0.045);
        if (k === 'screen') {
          g.position.y = 18.31;
          g.scale.x = 0.74;
          g.rotation.z = f?.note.wind === 'sheltered' ? f.wind * Math.sin(26 * t) * 0.016 : 0;
        }
        if (k === 'lamp') {
          const axis = lightTarget.clone().sub(g.position).normalize();
          g.scale.setScalar(0.8);
          g.quaternion.setFromUnitVectors(new T.Vector3(-1, 0, 0), axis);
          stand.position.set(g.position.x, 0.53, g.position.z);
          pole.scale.y = g.position.y - 0.54;
        }
        if (k === 'can') {
          const tilt = f?.pour ?? 0;
          const k = 0.76 * (1 - smooth(local, 1.96, 2.55));
          g.scale.set(missed ? -k : k, k, k);
          g.rotation.z = (missed ? 1 : -1) * (0.33 + 0.84 * tilt);
          g.position.copy(front(at.x, at.y - 29 * smooth(local, 1.92, 2.54), 11.39));
        }
      }
    }
    sunlight(t, sun.visible ? sun.localToWorld(new T.Vector3(1.33, 3.25, 0.72)) : undefined, anchors.light);
    beamLight(t, stand.visible ? lamp.localToWorld(new T.Vector3(-4.96, 0, 0)) : undefined, lightTarget);
    const spout = nozzle.getWorldPosition(new T.Vector3());
    drops.forEach((bead, i) => {
      const age = local - 0.23 - i * 0.125;
      bead.visible = !!f && !!plan.can && age >= 0 && age < 0.62;
      if (!bead.visible) return;
      const v = age / 0.62;
      bead.position.lerpVectors(spout, touch, v);
      bead.position.y += v * (1 - v) * 3.14;
      bead.position.x += Math.sin(i * 1.51) * v * 0.42;
      bead.position.z += 1.72 * v;
    });
    slide.forEach((bead, i) => {
      const age = local - 0.79 - i * 0.26;
      bead.visible = !!f && spilling && age >= 0 && age < 1.28;
      if (!bead.visible) return;
      const u = ramp(age, 0, 0.61);
      bead.position.lerpVectors(anchors.leaf, anchors.tip, u);
      bead.position.y += 0.39 + Math.sin(u * Math.PI) * 0.26 - ramp(age, 0.61, 1.28) ** 2 * (anchors.tip.y - 0.11);
      bead.position.z += 2.26;
    });
    overflow.forEach((bead, i) => {
      bead.visible = !!f?.drain;
      if (!f || !bead.visible) return;
      const u = (local * 1.53 + i * 0.25) % 1;
      bead.position.set(3 + u * 5.82, 2.27 - u * u * 2.11, 5.96);
      bead.scale.setScalar(f.drain * 0.71);
    });
    const spillAt = missed ? 0.82 : 1.91;
    puddle.visible = !!f && onSet && (spilling || missed || !!f.drain) && local > spillAt;
    puddle.position.set(missed ? floor.x : spilling ? anchors.tip.x : 9.42, 0.34, 2.89);
    puddle.scale.setScalar(smooth(local, spillAt, spillAt + 0.97) * (spilling || missed ? 1 : (f?.drain ?? 0)));
    shoot.visible = !!f && plan.can === 'soil' && local > 0.81 && local < 3.15;
    if (shoot.visible) {
      const v = smooth(local, 1.24, 3.04);
      shoot.scale.setScalar(0.888);
      stem.visible = v < 0.72;
      const rise = smooth(v, 0.36, 1);
      water.position.set(-4.67 * (1 - smooth(v, 0, 0.34)), 8.19 + 12.23 * rise, 7.74 - 5.8 * rise);
      water.scale.setScalar(windowed(local, 1, 3.11, 0.42));
    }
    if (f?.entry.fault === 'screen') return new T.Vector3(-15.11, 21.3, 3.71);
    if (f?.entry.fault === 'lamp') return anchors.light;
    if (puddle.visible) return puddle.localToWorld(new T.Vector3(-2.46, 0, 0));
    return anchors.soil;
  }
  return {
    show,
    hide: () => {
      root.visible = false;
    },
  };
}
