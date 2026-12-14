import * as T from 'three';
import { box, brass, glow, group, hoop, oval, spool, trim } from '../../kit/props/workshop';
import { front, pocket, toolAt, type Drag, type Item } from './layout';
import { tools, type Care, type CareFrame } from './care';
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
  nut(g, 0.14, 0.21, 3.84, 0.86);
  const stand = group(world);
  const pole = group(stand);
  spool(pole, silver, 0, 0.5, 0, 0.31, 1);
  spool(stand, ink, 0, 0, 0, 4.29, 0.51);
  return { g, stand, pole };
}
function shield(world: Host) {
  const g = group(world);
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
  const g = group(p, 29.28, 23.33, -0.66);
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
  const rays = group(root);
  const gold = new T.MeshBasicMaterial({
    color: 0xffdd55,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  const shaft = spool(rays, gold, 0.5, 0, 0, 2.05, 1, 1.49);
  shaft.rotation.z = -Math.PI / 2;
  shaft.scale.y = 1;
  const sparks = Array.from({ length: 5 }, (_, i) => oval(rays, flat(0xffeb91), 0, (i - 2) * 0.78, 0, 0.059, 0.14, 0.16));
  const halo = glow(root, 0xffcb22, 0, 0, 0, 8.44);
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
      corner.position.copy(front(512 + 228 * sign, 292 + 191 * vertical, 43));
      box(corner, ice, -sign * 2.79, 0, 0, 5.91, 0.58, 0.25);
      box(corner, ice, 0, vertical * 2.31, 0, 0.58, 5.15, 0.25);
    }
  function show(c: Care, t: number, anchors: Anchors, f?: CareFrame, drag?: Drag, pulse = 0, selected?: Item) {
    root.visible = true;
    const zoom = f?.close ?? 0;
    crop.visible = zoom > 0.21;
    sun.visible = c.day === 1;
    stand.visible = !!c.fit.lamp && drag?.prop !== 'lamp' && zoom < 0.1;
    for (const k of tools) {
      const aim = c.fit[k],
        g = kit[k],
        index = c.tray.indexOf(k);
      const held = drag?.prop === k;
      g.visible = index >= 0 && zoom < 0.1;
      if (!g.visible) continue;
      g.rotation.set(0, 0, 0);
      if (held || !aim) {
        const at = held ? drag.at : pocket(c, index);
        const z = held ? 88 : 65;
        const lift = held ? 0 : selected === k ? 11 : pulse * 11;
        g.position.copy(front(at.x, at.y - lift, z));
        const size = k === 'screen' ? 0.22 : 0.87;
        g.scale.setScalar((1 - z / 300) * (held ? (k === 'screen' ? 0.55 : 1.12) : size * (1 + lift * 0.009)));
        if (k === 'screen') g.scale.x *= 2.54;
        g.rotation.y = k === 'lamp' ? 0.49 : -0.11;
      } else {
        const at = toolAt(k, aim);
        g.position.copy(front(at.x, at.y, 6.74));
        g.scale.setScalar(1);
        if (k === 'screen') g.position.y = 17.44;
        if (k === 'lamp') {
          g.rotation.y = 0.36;
          g.rotation.z = aim === 'leaf' ? 0.13 : 0.06;
          stand.position.set(g.position.x, 0.53, g.position.z);
          pole.scale.y = g.position.y - 0.54;
        }
        if (k === 'can') {
          const target = aim === 'soil' ? anchors.soil : anchors.leaf;
          const tilt = f?.pour ?? 0;
          g.rotation.z = -0.31 - 0.86 * tilt;
          const spout = nozzle.getWorldPosition(new T.Vector3()).sub(g.position);
          g.position.copy(target).sub(spout);
          g.position.y += 6.86 + tilt * 0.21;
          g.position.z += 6.01;
          g.position.y += 0.39;
        }
      }
    }
    const high = c.fit.lamp !== 'soil';
    rays.visible = halo.visible = (sun.visible || stand.visible) && zoom < 0.1;
    if (rays.visible) {
      const target = high ? anchors.light : new T.Vector3(7.29, 6.65, 4.48);
      rays.position.copy(sun.visible ? new T.Vector3(28.57, 26.3, 1.84) : lamp.localToWorld(new T.Vector3(-4.96, 0, 0)));
      const axis = target.clone().sub(rays.position);
      rays.scale.x = axis.length();
      rays.quaternion.setFromUnitVectors(new T.Vector3(1, 0, 0), axis.normalize());
      halo.position.copy(target);
      halo.position.z += 2.91;
      halo.material.opacity = high ? 0.31 : 0.45;
      sparks.forEach((p, i) => (p.position.x = (t * 0.94 + 0.2 * i) % 1));
    }
    const spilling = c.fit.can === 'leaf';
    const spout = nozzle.getWorldPosition(new T.Vector3());
    const touch = spilling ? anchors.leaf : anchors.soil;
    drops.forEach((bead, i) => {
      const age = t - 0.23 - i * 0.125;
      bead.visible = !!f && c.fit.can != null && age >= 0 && age < 0.62;
      if (!bead.visible) return;
      const v = age / 0.62;
      bead.position.lerpVectors(spout, touch, v * v);
      bead.position.x += Math.sin(i * 1.51) * v * 0.42;
      bead.position.z += 1.72 * v;
    });
    slide.forEach((bead, i) => {
      const age = t - 0.79 - i * 0.26;
      bead.visible = !!f && spilling && age >= 0 && age < 1.28;
      if (!bead.visible) return;
      const u = ramp(age, 0, 0.61);
      bead.position.lerpVectors(anchors.leaf, anchors.tip, u);
      bead.position.y += 0.39 + Math.sin(u * Math.PI) * 0.26 - ramp(age, 0.61, 1.28) ** 2 * (anchors.tip.y - 0.11);
      bead.position.z += 1.46;
    });
    puddle.visible = !!f && spilling && t > 1.91 && zoom < 0.11;
    puddle.position.set(anchors.tip.x, 0.34, 1.22);
    puddle.scale.setScalar(smooth(t, 1.91, 2.96));
    shoot.visible = !!f && c.fit.can === 'soil' && t > 0.81 && t < 3.15;
    if (shoot.visible) {
      const v = smooth(t, 1.24, 3.04);
      shoot.scale.setScalar(1.01);
      stem.visible = v < 0.72;
      const rise = smooth(v, 0.36, 1);
      water.position.set(-4.67 * (1 - smooth(v, 0, 0.34)), 8.19 + 12.23 * rise, 7.74 - 5.8 * rise);
      water.scale.setScalar(windowed(t, 1, 3.11, 0.42));
    }
  }
  return {
    show,
    hide: () => {
      root.visible = false;
    },
  };
}
