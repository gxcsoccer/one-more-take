import * as T from 'three';
import { stockroom, studioLight } from '../../kit/props/rig';
import { contactShadow } from '../../kit/props/track';
import { box, brass, group, oval, put, trim } from '../../kit/props/workshop';
import type { Stage } from '../../kit/stage';
import { bud, director, star } from './cast';
import { front, pocket } from './layout';
import { mounted, type Board, type Frame, type Part, type Point } from './model';
import { along, baseY, stock } from './parts';
import { azure, ink, nut } from './sculpt';
import { magnifier } from './lens';
import { waterline } from './trail';
import { curtain, dayLamp, windMachine } from './weather';

export interface Drag {
  prop: Part;
  at: Point;
  hood?: boolean;
}
function growBox(world: T.Group) {
  const pot = group(world);
  contactShadow(pot, 32, 17, 0);
  box(pot, ink, 0, 0.69, 0.1, 24, 1.3, 9.3, 0.48);
  box(pot, brass, 0, 1.33, 0.2, 23, 0.45, 8.18, 0.21);
  box(pot, 0x8e432a, 0, 5.63, -2.14, 22.3, 9.6, 6.05, 0.72);
  box(pot, 0x432622, 0, 5.79, 0.74, 20.61, 8.66, 0.59, 0.32);
  for (let i = 0; i < 32; i++) {
    const s = 1 - (i % 2) * 2;
    oval(pot, i % 2 ? 0x643725 : 0x7e4730, s * ((i * 2.73) % 9.51), 1.96 + ((i * 7.38) % 7.64), 1, 0.55, 0.31, 0.18);
  }
  const trimRail = group(pot);
  box(trimRail, 0xb54b2e, 0, 10.26, -1.2, 23.04, 1.5, 6.28, 0.44);
  box(trimRail, brass, 0, 11.08, -1.26, 22.5, 0.29, 6.42, 0.15);
  for (const s of [-1, 1]) {
    box(pot, 0xb54925, s * 10.31, 5.86, 2, 1.48, 9.36, 4.72, 0.4);
    box(pot, brass, s * 10.15, 5.81, 4.47, 0.33, 8.84, 0.32);
    nut(pot, s * 10.18, 9.62, 4.66, 0.45);
    nut(pot, s * 10.18, 1.89, 4.66, 0.45);
    for (let j = 0; j < 3; j++) {
      const d = group(pot, s * (6.92 + j * 0.62), 3.06 + j * 1.62, 2.46);
      oval(d, azure, 0, 0, 0, 0.48, 0.59, 0.36);
      oval(d, azure, 0, 0.33, 0, 0.34, 0.55, 0.24);
    }
  }
}
function partsTray(world: T.Group) {
  const tray = group(world);
  const point = front(512, 588, 59);
  tray.position.copy(point);
  tray.scale.setScalar(0.8033);
  box(tray, 0x4c2319, 0, -0.64, -3.42, 99.73, 13.02, 2.81, 1.03);
  box(tray, 0x144345, 0, -0.31, -2.12, 98.84, 12.62, 0.71, 0.61);
  for (const s of [-1, 1]) {
    box(tray, brass, 0, s * 6 - 0.32, -1.55, 98.28, 0.24, 0.38, 0.12);
    for (const y of [-5, 4]) nut(tray, s * 48.2, y, -1.45, 0.34);
  }
  const shelves = Array.from({ length: 9 }, () => {
    const v = group(tray);
    box(v, 0x0c262e, 0, 0.35, -1.76, 9.86, 10.84, 0.44, 0.65);
    return v;
  });
  return (b: Board) =>
    shelves.forEach((s, i) => {
      s.visible = i < b.tray.length;
      if (s.visible) {
        s.position.x = (pocket(b, i).x - 512) / 10;
        s.scale.x = b.level === 4 ? 1 : 2.29;
      }
    });
}

function lighting(stage: Stage) {
  studioLight(stage, 0.38);
  stage.grade(0xb88a64, 0.5, 1.16, { strength: 0.064, radius: 0.38, threshold: 1.02 });
  const world = stage.scene;
  world.add(new T.HemisphereLight(0xfff0db, 0x7c4542, 0.74));
  const light = put(world, new T.DirectionalLight(0xffe6bb, 1.99), -32, 69, 82);
  put(world, light.target, 0, 18, 1);
  light.castShadow = true;
  light.shadow.mapSize.setScalar(stage.shadowSize);
  Object.assign(light.shadow.camera, { left: -62, right: 62, top: 49, bottom: -49, near: 4, far: 232 });
  light.shadow.camera.updateProjectionMatrix();
  Object.assign(light.shadow, { bias: -0.00021, normalBias: 0.037, radius: 2 });
  put(world, new T.DirectionalLight(0x8adef7, 1.82), 16, 52, -41);
  put(world, new T.DirectionalLight(0xffebcf, 0.52), 21, 17, 58);
}

export async function build(stage: Stage) {
  const hist = await stockroom(stage, ['blackout-stage', 'plant-stem', 'plant-flower', 'plant-pot', 'plant-roots']);
  lighting(stage);
  const world = group(stage.scene);
  const scenery = curtain(world, hist('blackout-stage'));
  const actor = star(world, hist);
  const fan = windMachine(world),
    sun = dayLamp(world),
    duck = director(world);
  growBox(world);
  const rail = partsTray(world),
    iris = magnifier(world);
  const pivot = group(world, 0, 20, 4.53),
    live = group(pivot, 0, -20);
  const head = bud(live),
    route = waterline(live);
  const gear = stock(world);
  let install: { id: Part; time: number } | undefined;
  const rack = group(world, 0, 0, -1.11);
  for (const s of [-1, 1]) {
    box(rack, ink, s * 3.88, 22.2, -1.29, 0.58, 22.8, 1.09);
    for (const y of [12, 22, 31]) nut(rack, s * 3.88, y, -0.59, 0.44);
  }
  box(rack, trim, 0, 32, -1.22, 8.43, 0.68, 0.79);
  const clip = group(world);
  const skids = [-1, 1].map(s => {
    const skid = group(clip, s * 3, 0, 0);
    box(skid, brass, 0, 0, 0, 6.08, 0.71, 0.66);
    nut(skid, s * 1.8, 0, 0.47, 0.57);
    return skid;
  });
  for (const p of [...gear.map(a => a.root), live])
    p.traverse(el => {
      if (el instanceof T.Mesh) el.castShadow = true;
    });
  function draw(b: Board, time: number, f?: Frame, drag?: Drag, pulse = 0, selected?: Part, hide = 0) {
    const bean = b.level === 4;
    if (f || (install && time - install.time > 0.52)) install = undefined;
    const elapsed = install ? time - install.time : 0;
    const kick = install ? Math.exp(-elapsed * 8) * Math.cos(22 * elapsed) : 0;
    const t = f ? f.t : time;
    const lift = f?.lift ?? 0,
      crash = f?.crash ?? 0,
      fall = f?.fall ?? 0,
      wind = f?.wind ?? 0;
    scenery(t, f);
    actor(t, f, hide);
    sun(t, f);
    fan(t, f);
    duck(t, f);
    rail(b);
    rack.visible = !f && (!b.fit.crown || !b.fit.trunk || !b.fit.foot);
    clip.visible = rack.visible;
    clip.position.set(0, 26.7, 1);
    skids.forEach(s => (s.rotation.z = 0.03 * Math.sin(t * 4)));
    const hit = Math.sin(crash * Math.PI * 3) * Math.exp(-crash * 3);
    pivot.rotation.z = wind * (-0.023 + 0.023 * Math.cos(t * 26)) - 1.41 * lift - 0.27 * crash + hit * 0.41 - 0.041 * kick;
    pivot.position.set(
      14.8 * lift - 1.89 * crash,
      20 + Math.sin(lift * Math.PI) * 8.44 - 11 * crash + 4.32 * hit,
      4.53 + 11 * lift
    );
    pivot.scale.set(1 - hit * 0.19, 1 + hit * 0.22, 1);
    const tip = along(1, fall, bean);
    head.g.position.set(tip.x, tip.y, 0);
    head.g.rotation.z = tip.angle + kick * 0.23;
    head.pose(t, bean, f);
    route(bean, f);
    iris(f);
    for (const part of gear) {
      const { id, root, site } = part;
      const i = b.tray.indexOf(id);
      const held = drag?.prop === id && !drag.hood;
      const hood = part.hood;
      if (hood) {
        if (drag?.hood) {
          if (hood.parent !== world) world.add(hood);
          hood.position.copy(front(drag.at.x, drag.at.y + 40, 88));
          hood.scale.setScalar(0.68);
        } else if (hood.parent !== root) {
          root.add(hood);
          hood.position.set(0, 1.15, -0.43);
          hood.scale.setScalar(1);
        }
      }
      const attached = mounted(b, id) && !held;
      root.visible = attached || i >= 0 || held;
      if (!root.visible) continue;
      if (root.parent !== (attached ? live : world)) (attached ? live : world).add(root);
      root.rotation.set(0, 0, 0);
      if (attached) {
        root.scale.setScalar(1 + (install?.id === id ? 0.145 * kick : 0));
        if (site === 'crown') {
          root.position.set(tip.x, tip.y, 0);
          root.rotation.z = tip.angle;
        } else root.position.set(0, baseY[site], 0);
      } else {
        const { x, y } = held ? drag.at : pocket(b, i);
        const z = held ? 88 : 65;
        const cell = b.level === 4 ? 0.38 : 0.81;
        const factor = site === 'trunk' ? 0.49 : site === 'foot' ? Math.min(cell * 1.52, 0.8) : cell;
        const lift = held ? 0 : selected === id ? 13 : pulse * 7;
        const center = site === 'crown' && id === 'shade' ? 1.47 : 0;
        root.position.copy(front(x, y - lift + center * factor * 10, z));
        root.scale.setScalar((held ? 0.93 : factor * (1 + lift * 0.009)) * (1 - z / 300));
        root.rotation.y = held ? 0.13 : -0.056;
        root.rotation.z = held ? -0.08 : site === 'trunk' ? -0.18 : 0;
      }
      part.pose(t, bean, attached ? f : undefined);
    }
  }
  stage.art.ready = true;
  function faultPoint(f: Frame) {
    const slot = f.entry.fault;
    if (!slot) return;
    const part = gear.find(a => a.id === f.entry[slot])!;
    const point = new T.Vector3(0, 0, 1.3);
    if (slot === 'crown') point.set(-7, part.id === 'shade' ? 5.5 : 1.86, 2);
    if (part.id === 'hose') {
      const p = along(0.52, f.fall, f.entry.level === 4);
      point.set(p.x, p.y - baseY.trunk, 2.14);
    }
    if (slot === 'foot' && part.id === 'cup') point.y = -1.83;
    const w = part.root.localToWorld(point);
    return stage.toClient(w.x, w.y, w.z);
  }
  return {
    draw,
    faultPoint,
    clickIn(id: Part, time: number) {
      install = { id, time };
    },
  };
}
