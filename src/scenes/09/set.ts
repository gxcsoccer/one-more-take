import * as T from 'three';
import { stockroom, studioLight } from '../../kit/props/rig';
import { contactShadow } from '../../kit/props/track';
import { box, brass, group, hoop, oval, put, trim } from '../../kit/props/workshop';
import type { Stage } from '../../kit/stage';
import { bud, director, star } from './cast';
import { careSet } from './care-set';
import { verdictAt, type CareFrame } from './care';
import { arrival, front, pocket, spacing, type Drag, type SetUp, type Item } from './layout';
import { mounted, smooth, setup, take, storm, type Frame, type Part } from './model';
import { along, baseY, stock, bottom, span } from './parts';
import { azure, ink, nut } from './sculpt';
import { magnifier } from './lens';
import { waterline } from './trail';
import { awning, curtain, dayLamp, roofSet, windMachine } from './weather';

// Wheels tie the littlest winning double to the following setup.
function trolley(world: T.Group) {
  const cart = group(world);
  box(cart, ink, 0, 2.75, 0, 23, 1.03, 8.92, 0.42);
  box(cart, brass, 0, 3.41, 0, 22, 0.38, 8.33, 0.18);
  const wheels = [-1, 1].map(s => {
    const wheel = group(cart, s * 7.51, 1.48, 4.26);
    hoop(wheel, ink, 0, 0, 0, 1.19, 0.38);
    nut(wheel, 0, 0, 0, 0.79);
    return wheel;
  });
  return {
    cart,
    roll: (x: number) => {
      cart.position.x = x;
      for (const w of wheels) w.rotation.z = -x * 0.61;
    },
  };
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
  const damp = group(pot);
  box(damp, 0x144761, 0, 1.03, 1.54, 19.56, 2.12, 0.44, 0.19);
  for (let j = 0; j < 42; j++) {
    const y = 0.16 + ((j * 0.711) % 1.71);
    oval(damp, j % 3 ? 0x23435a : 0x356172, -9 + ((j * 7.466) % 18), y, 1.8, 0.57, 0.085, 0.13);
  }
  box(damp, azure, 0, 2.05, 1.88, 19.53, 0.19, 0.26, 0.08);
  const cracks = group(pot);
  box(cracks, 0x9c5d32, 0, 6.72, 1.57, 19.56, 5.68, 0.4, 0.11);
  for (const side of [-1, 1])
    for (let j = 0; j < 4; ++j) {
      box(cracks, 0x643716, side * (7.81 - j * 1.06), 8.37 - j * 0.94, 1.86, 1.87, 0.19, 0.13).rotation.z =
        side * (j % 2 ? 0.91 : -0.11);
    }
  const drops = group(pot);
  const trimRail = group(pot);
  box(trimRail, 0xb54b2e, 0, 10.26, -1.2, 23.04, 1.5, 6.28, 0.44);
  box(trimRail, brass, 0, 11.08, -1.26, 22.5, 0.29, 6.42, 0.15);
  for (const s of [-1, 1]) {
    box(pot, 0xb54925, s * 10.31, 5.86, 2, 1.48, 9.36, 4.72, 0.4);
    box(pot, brass, s * 10.15, 5.81, 4.47, 0.33, 8.84, 0.32);
    nut(pot, s * 10.18, 9.62, 4.66, 0.45);
    nut(pot, s * 10.18, 1.89, 4.66, 0.45);
    for (let j = 0; j < 3; j++) {
      const d = group(drops, s * (6.92 + j * 0.62), 3.06 + j * 1.62, 2.46);
      oval(d, azure, 0, 0, 0, 0.48, 0.59, 0.36);
      oval(d, azure, 0, 0.33, 0, 0.34, 0.55, 0.24);
    }
  }
  const { cart, roll } = trolley(world);
  const shallow = group(cart);
  box(shallow, 0xaa4d2a, 0, 7.44, -1.44, 22, 6.96, 6.49, 0.48);
  box(shallow, 0x113f5c, 0, 7.62, 1.84, 20.21, 5.97, 0.56, 0.3);
  box(shallow, brass, 0, 4.62, 2.12, 21, 0.62, 2.41, 0.26);
  box(shallow, 0x583323, 0, 9.39, 2.22, 20, 2.47, 0.71, 0.12);
  for (let i = 0; i < 28; i++)
    oval(shallow, i % 2 ? 0x674020 : 0x985a2d, 9.48 - ((i * 4.32) % 19), 9.11 + Math.sin(i) * 0.72, 2.6, 0.67, 0.33, 0.26);
  for (const s of [-1, 1]) {
    box(shallow, 0xab421a, 10.51 * s, 7.72, 2.44, 1.12, 6.63, 4.27, 0.27);
    nut(shallow, 10.51 * s, 9.77, 4.76, 0.41);
    for (let i = 0; i < 3; i++) oval(shallow, azure, s * (6.89 + 0.78 * i), 5.73 + i * 0.86, 2.6, 0.41, 0.58, 0.26);
  }
  contactShadow(cart, 32, 15, 0);
  return (n: number, x: number, travel = 1) => {
    const extend = n === 5 ? smooth(travel, 0.51, 0.98) : n === 4 ? 0 : 1;
    cart.visible = extend < 1;
    cart.scale.y = 1 - extend;
    shallow.visible = extend === 0;
    pot.visible = n !== 7 && extend > 0;
    // As the dolly rolls away, the deeper soil tray rises around the
    // same short roots. Its lip stays at the stem socket throughout.
    pot.scale.y = 0.64 + 0.36 * extend;
    pot.position.set(x, 11 * (1 - pot.scale.y), 0);
    roll(x);
    const dry = n === 6;
    drops.visible = !dry;
    cracks.visible = dry;
    damp.position.y = 1.52;
    damp.scale.y = dry ? 1 : 3.15;
  };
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
  const shelves = Array.from({ length: 6 }, () => {
    const v = group(tray);
    box(v, 0x0c262e, 0, 0.35, -1.76, 9.86, 10.84, 0.44, 0.65);
    return v;
  });
  const bars = [-1, 1].map(() => box(tray, brass, 0, -0.12, -1.22, 0.29, 11.64, 0.25));
  return (b: SetUp, hide: boolean) => {
    tray.visible = !hide;
    if (hide) return;
    bars.forEach((bar, i) => {
      bar.visible = b.tray.length === 6 || (i === 0 && b.level === 4);
      bar.position.x = b.tray.length === 6 ? (i === 0 ? -1 : 1) * 16.42 : 0;
    });
    shelves.forEach((s, i) => {
      s.visible = i < b.tray.length;
      if (s.visible) {
        s.position.x = (pocket(b, i).x - 512) / 10;
        s.scale.x = Math.min(2.29, (spacing(b) - 9) / 99);
      }
    });
  };
}

function curtainCall(world: T.Group) {
  const cast = [-1, 1].map(sign => {
    const bean = sign > 0;
    const { cart, roll } = trolley(world);
    cart.scale.setScalar(bean ? 0.79 : 0.71);
    cart.position.z = 1.84;
    const live = group(cart, 0, 3.12, 0);
    const rig = setup(bean ? 4 : 1);
    rig.fit = bean
      ? { foot: 'shallow', trunk: 'short', crown: 'small' }
      : { foot: 'roots', trunk: 'stem', crown: 'leaves' };
    const shot = take(rig)!;
    const s = span(rig.fit.trunk);
    const head = bud(live);
    head.g.position.set(0, bottom + s, 0);
    box(live, 0xb45c34, 0, 5, -2.16, 20.6, 9.65, 3.63, 0.51);
    box(live, brass, 0, 9.59, -1.85, 21.13, 1.38, 3.64, 0.39);
    const parts = stock(live, Object.values(rig.fit));
    for (const part of parts)
      part.root.position.set(0, part.site === 'foot' ? baseY.foot : part.site === 'trunk' ? bottom + s / 2 : bottom + s, 0);
    return (f?: CareFrame) => {
      cart.visible = !!f?.parade;
      if (!cart.visible || !f) return;
      roll(sign * (65 - 42 * f.parade));
      const frame = shot.frame(shot.reactAt + 1.18 * f.curtain);
      head.g.rotation.z = 0.03 * Math.sin(f.t * 5);
      head.pose(f.t, bean, frame);
      parts.forEach(p => p.pose(f.t, bean, frame));
    };
  });
  return (f?: CareFrame) => cast.forEach(show => show(f));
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
  const hist = await stockroom(stage, [
    'blackout-stage',
    'plant-stem',
    'plant-flower',
    'plant-pot',
    'plant-roots',
    'plant-bean',
  ]);
  lighting(stage);
  const studioFloor = group(stage.scene);
  const scenery = curtain(studioFloor, hist('blackout-stage'));
  const world = group(studioFloor);
  const roof = roofSet(world);
  const actor = star(world, hist);
  const fan = windMachine(world),
    sun = dayLamp(world),
    duck = director(world);
  const boxView = growBox(world),
    hood = awning(world),
    studio = careSet(world);
  const finale = curtainCall(world),
    rail = partsTray(world),
    iris = magnifier(world);
  const pivot = group(world, 0, 20, 4.53),
    live = group(pivot, 0, -20);
  const head = bud(live),
    route = waterline(live);
  const gear = stock(world);
  const signing = group(studioFloor);
  const diva = star(signing, hist);
  signing.visible = false;
  let cause: T.Vector3 | undefined;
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
  function draw(
    b: SetUp,
    time: number,
    frame?: Frame | CareFrame,
    drag?: Drag,
    pulse = 0,
    selected?: Item,
    hide = 0,
    change?: ReturnType<typeof arrival>
  ) {
    world.visible = true;
    signing.visible = false;
    const f = frame?.kind === 'double' ? frame : undefined;
    const t = frame?.t ?? time;
    const shot = frame?.kind === 'care' ? frame : undefined;
    const x = -18 * (1 - (change?.roll ?? 1));
    finale(shot);
    scenery(t, f);
    sun(t, f);
    iris(f);
    roof(b.level, t, f);
    rail(b, !!change || !!frame);
    boxView(b.level, x, change?.roll);
    hood(b.level, t, f, change?.roll);
    const liveDay = b.level === 7;
    const show = !liveDay || ((shot?.day ?? b.day) === 3 && (!shot || shot.t < verdictAt));
    fan(
      t,
      frame,
      storm(b.level) || liveDay,
      show,
      b.level === 4 ? change?.lever : undefined,
      liveDay,
      b.level === 4 ? 1 : change?.sides
    );
    duck(
      t,
      frame,
      liveDay,
      b.level === 4 ? change?.lever : undefined,
      b.level === 5 || b.level === 6 ? change?.roll : undefined
    );
    pivot.visible = b.level !== 7;
    if (b.level === 7) {
      rack.visible = clip.visible = false;
      for (const p of gear) p.root.visible = false;
      const anchors = actor.care(t, shot);
      cause = studio.show(b, t, anchors, shot, drag, pulse, selected);
      return;
    }
    studio.hide();
    actor.act(t, f, hide, change?.sides);
    const bean = storm(b.level);
    if (f || (install && time - install.time > 0.52)) install = undefined;
    const elapsed = install ? time - install.time : 0;
    const kick = install ? Math.exp(-elapsed * 8) * Math.cos(22 * elapsed) : 0;
    const lift = f?.lift ?? 0,
      crash = f?.crash ?? 0,
      fall = f?.fall ?? 0,
      wind = f?.wind ?? 0;
    const height = span(b.fit.trunk, f?.pale);
    rack.visible = !f && (!b.fit.crown || !b.fit.trunk || !b.fit.foot);
    clip.visible = rack.visible;
    clip.position.set(0, bottom + height + 1.1, 1);
    rack.scale.y = height / 15;
    rack.position.y = bottom * (1 - rack.scale.y);
    skids.forEach(s => (s.rotation.z = 0.03 * Math.sin(t * 4)));
    const hit = Math.sin(crash * Math.PI * 3) * Math.exp(-crash * 3);
    pivot.rotation.z =
      wind * (storm(b.level) ? 2.11 : 1) * (-0.023 + 0.023 * Math.cos(t * 26)) -
      1.41 * lift -
      0.27 * crash +
      hit * 0.41 -
      0.041 * kick;
    pivot.position.set(
      x + 14.8 * lift - 1.89 * crash,
      20 + Math.sin(lift * Math.PI) * 8.44 - 11 * crash + 4.32 * hit,
      4.53 + 11 * lift
    );
    pivot.scale.set(1 - hit * 0.19, 1 + hit * 0.22, 1);
    const tip = along(1, fall, bean, height);
    head.g.position.set(tip.x, tip.y, 0);
    head.g.rotation.z = tip.angle + kick * 0.23;
    head.pose(t, bean, f);
    route(bean, f);
    for (const part of gear) {
      const { id, root, site } = part;
      const i = b.tray.indexOf(id);
      const held = drag?.prop === id;
      const attached = mounted(b, id) && !held;
      root.visible = attached || (!f && !change && (i >= 0 || held));
      if (!root.visible) continue;
      if (root.parent !== (attached ? live : world)) (attached ? live : world).add(root);
      root.rotation.set(0, 0, 0);
      if (attached) {
        root.scale.setScalar(1 + (install?.id === id ? 0.145 * kick : 0));
        if (site === 'crown') {
          root.position.set(tip.x, tip.y, 0);
          root.rotation.z = tip.angle;
        } else if (site === 'trunk') {
          root.position.set(0, bottom + height / 2, 0);
          root.scale.y *= height / span(id);
        } else root.position.set(0, baseY.foot, 0);
        if (i >= 0) root.scale.multiplyScalar(1 + pulse * 0.08);
      } else {
        const { x, y } = held ? drag.at : pocket(b, i);
        const z = held ? 88 : 65;
        const cell = b.tray.length > 3 ? Math.min(0.81, spacing(b) / 277) : 0.81;
        const factor =
          site === 'trunk' ? (b.level === 2 ? 0.81 : 0.59) : site === 'foot' ? Math.min(cell * 1.52, 0.8) : cell;
        const lift = held ? 0 : selected === id ? 13 : pulse * 12;
        const center = id === 'shallow' ? 2.71 : site === 'trunk' ? -1 : 0;
        root.position.copy(front(x, y - lift + center * factor * 10, z));
        root.scale.setScalar((held ? 0.93 : factor * (1 + lift * 0.009)) * (1 - z / 300));
        root.rotation.y = held ? 0.13 : -0.056;
        root.rotation.z = held ? -0.08 : site === 'trunk' ? (b.level === 2 ? -0.97 : -0.62) : 0;
      }
      part.pose(t, bean, attached ? f : undefined);
    }
  }
  stage.art.ready = true;
  function faultPoint(f: Frame) {
    const slot = f.entry.fault;
    if (!slot) return;
    if (f.entry.verdict === 'covered') return stage.toClient(-6, 23.4, 6.36);
    const pointOn = (object: T.Object3D, x: number, y: number, z: number) => {
      const p = object.localToWorld(new T.Vector3(x, y, z));
      return stage.toClient(p.x, p.y, p.z);
    };
    if (f.entry.verdict === 'toppled' || f.entry.verdict === 'buckled') return pointOn(head.g, 0, 6, 3);
    if (f.entry.verdict === 'sail') return pointOn(gear.find(a => a.id === f.entry.crown)!.root, -8, 1.7, 1);
    const part = gear.find(a => a.id === f.entry[slot])!;
    const point = new T.Vector3(0, 0, 1.3);
    if (slot === 'crown') point.set(-7, 1.86, 2);
    if (part.id === 'shallow') point.y = 2.68;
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
    carePoint: () => cause && stage.toClient(cause.x, cause.y, cause.z),
    hist,
    clear(t: number) {
      world.visible = signing.visible = false;
      scenery(t, undefined, true);
    },
    sign(t: number, writing: number) {
      world.visible = false;
      signing.visible = true;
      scenery(t);
      signing.rotation.z = 0.052 * Math.sin(writing * 9) * Math.sin(writing * Math.PI);
      diva.care(t);
    },
    clickIn(id: Part, time: number) {
      install = { id, time };
    },
  };
}
