import * as T from 'three';
import { canvasTexture } from '../../kit/assets';
import { between, hook, mount, type stockroom } from '../../kit/props/rig';
import { contactShadow } from '../../kit/props/track';
import { box, brass, glow, group, hoop, oval, plaque, put, spool, trim } from '../../kit/props/workshop';
import { observe, planDays, dayLength } from './care';
import { careSet } from './care-set';
import { star } from './cast';

import { ramp, smooth, windowed } from './model';
import { orderings, pairs, spotlights, drinks } from './questions';
import { azure, flat, ink, type Host } from './sculpt';
import { air, drop, foodStamp } from './trail';

type Stock = Awaited<ReturnType<typeof stockroom>>;

// Small photographed markers on the live models, including language
// changes while a take is playing. The number of inscriptions is finite.
export function marker(p: Host, x: number, y: number, z: number, width = 5.1, height = 4.5) {
  const g = group(p, x, y, z);
  box(g, brass, 0, 0, 0, width, height, 0.6, 0.58);
  box(g, ink, 0, 0, 0.36, width - 0.44, height - 0.44, 0.23, 0.31);
  const aspect = width / height;
  const map = canvasTexture(Math.round(128 * aspect), 128, () => {});
  const ctx = (map.image as HTMLCanvasElement).getContext('2d')!;
  const title = plaque(g, 0, 0, 0.55, width - 0.25, height - 0.25, map);
  title.renderOrder = 4;
  let value = '';
  function write(s: string) {
    if (s === value) return;
    const w = ctx.canvas.width;
    ctx.clearRect(0, 0, w, 128);
    ctx.fillStyle = '#fff6c8';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 93px system-ui, sans-serif';
    ctx.fillText(s, w / 2, 65, w - 16);
    map.needsUpdate = true;
    value = s;
  }
  return { g, write };
}

export function beanDemo(host: Host, hist: Stock) {
  const scene = group(host);
  const pot = hist('plant-pot'),
    bean = hist('plant-bean'),
    roots = hist('plant-roots');
  const plant = group(scene);
  plant.add(pot);
  contactShadow(scene, 30, 17, 0);
  mount(hook(pot, 'RootSeat'), roots, 'Seat');
  mount(hook(pot, 'Bench'), bean, 'Pot');
  hook(pot, 'Watered').visible = true;
  hook(pot, 'Moisture').scale.y = 4.8;
  const get = (g: T.Group, id: string) => between(plant, hook(g, id));
  const focus = { P: get(bean, 'SunLeafMid'), Q: get(bean, 'FocusStem'), R: get(roots, 'FocusRoot') };
  const soil = get(pot, 'Soil');
  const elbow = get(bean, 'SunLeaf');
  // Missing props get a schematic in the same coordinate system.
  if (!bean.getObjectByName('Stem')) {
    spool(plant, 0x4ba043, 0, 20, 0, 0.83, 20);
    for (const s of [-1, 1]) oval(plant, 0x80be4b, s * 7, 20, 0, 6, 2.6, 1.5);
    focus.P.set(-7, 20, 0);
    focus.Q.set(0, 15, 0);
    elbow.set(0, 20, 0);
  }
  if (!pot.getObjectByName('Earth')) {
    box(plant, 0x8a4129, 0, 5, 0, 18, 10, 8, 0.9);
    soil.set(0, 10, 0);
    focus.R.set(0, 5, 5);
    for (const s of [-1, 1]) box(plant, trim, s * 2, 5, 4.2, 0.52, 9, 0.7).rotation.z = s * 0.43;
  }
  const marks = { P: [-18, 24], Q: [11, 16.21], R: [-13, 6] };
  const labels = (Object.keys(focus) as (keyof typeof focus)[]).map(key => {
    const at = focus[key],
      [x, y] = marks[key];
    const label = marker(plant, x, y, 9.4);
    label.write(key);
    const bar = group(plant, x, y, 9.12);
    const len = Math.hypot(at.x - x, at.y - y) - 0.22;
    bar.rotation.z = Math.atan2(at.y - y, at.x - x);
    box(bar, trim, len / 2, 0, 0, len, 0.19, 0.23);
    oval(bar, flat(0xfff4bf), len, 0, 0, 0.51, 0.51, 0.46);
    const ring = hoop(plant, flat(0xffdc62), at.x, at.y, 10.2, key === 'Q' ? 2.33 : 3.34, 0.24);
    return { key, ring, label };
  });
  const nodes = [new T.Vector3(-4.74, 2.84, 7.25), focus.R, soil, focus.Q, elbow, focus.P].map(
    p => new T.Vector3(p.x, p.y, 8.2)
  );
  const line = new T.CatmullRomCurve3(nodes);
  const route = put(plant, new T.Mesh(new T.TubeGeometry(line, 80, 0.24, 7, false), azure), 0, 0, 0);
  const beads = Array.from({ length: 6 }, () => drop(plant, 1.06));
  const gold = foodStamp(plant);
  const shine = glow(plant, 0xffde3c, focus.P.x, focus.P.y, 8, 11);
  const wind = Array.from({ length: 9 }, (_, i) => box(plant, 0xf6f4c3, 0, 17 + i * 1.3, 1.42, 3 + (i % 3), 0.14, 0.22));
  const arrow = group(plant, 2.5, 13, 3);
  box(arrow, trim, 0, 0, 0, 0.5, 5, 0.36);
  for (const s of [-1, 1]) box(arrow, trim, s * 0.63, 2.29, 0, 0.47, 2.27, 0.36).rotation.z = s * 0.71;
  const anchor = [-1, 1].map(s => hoop(plant, flat(0xffef94), s * 3.91, 3.84, 8.7, 1.46, 0.19));
  plant.scale.setScalar(1.24);
  function pose(id: string, choice: number, t: number) {
    const support = id === 'plant-support',
      moving = choice >= 0;
    const keys = (support ? pairs : orderings)[choice] ?? '';
    const step = Math.min(keys.length - 1, Math.floor(t / 1.48));
    const focusOn = keys[step];
    const final = t >= keys.length * 1.48 - 0.26;
    const wobble = moving && support ? windowed(t, 0.13, 2.23, 0.44) : 0;
    bean.rotation.z = -0.11 * wobble * Math.sin(t * 6);
    labels.forEach(({ key, ring, label }) => {
      const picked = key === focusOn;
      const paired = final && choice === 0 && keys.includes(key);
      ring.visible = moving && (picked || paired);
      ring.scale.setScalar(1 + 0.085 * Math.cos(t * 8));
      label.g.scale.setScalar(picked ? 1.14 : 1);
    });
    wind.forEach((v, i) => {
      v.visible = wobble > 0.02;
      v.position.x = -21 + ((t * 0.94 + i * 0.34) % 1) * 16;
      v.scale.x = (2 + (i % 3)) * wobble;
    });
    arrow.visible = support && moving && step === 1;
    arrow.position.y = 15.11 + 0.54 * Math.sin(6 * t);
    for (const v of anchor) v.visible = support && moving && (step === 0 || final);
    // The player's camera can miss the action. The water never follows
    // a wrong route just because that camera was selected.
    const advance = !moving || support ? 0 : ramp(t, 0.14, 3.69);
    route.visible = advance > 0;
    route.geometry.setDrawRange(0, Math.floor(advance * 80) * 42);
    beads.forEach((v, i) => {
      const u = advance - i * 0.177;
      v.visible = u >= 0 && advance > 0;
      if (v.visible) v.position.copy(line.getPointAt(u));
    });
    const start = smooth(advance, 0.88, 1);
    shine.material.opacity = start * 0.63;
    gold.visible = start > 0;
    gold.position.set(focus.P.x, focus.P.y, 9.87);
    gold.scale.setScalar(1.41 * start);
    return { focus: focusOn, advance };
  }
  return { scene, pose };
}

export function shedDemo(host: Host, hist: Stock) {
  const scene = group(host);
  const lead = star(scene, hist);
  const studio = careSet(scene);
  const airIn = air(scene);
  const food = [foodStamp(scene), foodStamp(scene)];
  const halo = glow(scene, 0xffcc33, 0, 0, 0, 11.04);
  const blue = drop(scene);
  const head = hoop(scene, flat(0xffd486), 0, 0, 0, 7.11, 0.27);
  const c = planDays();
  c.day = 2;
  c.scheduled.fill(true);
  const takes = [...spotlights, ...drinks, {}].map(aim => {
    c.plan[1] = aim;
    return observe(c)!;
  });
  function pose(id: string, choice: number, t: number) {
    const water = id === 'plant-drink',
      lit = choice === 0 && !water,
      worked = choice === 0 && water;
    const at = choice < 0 ? 8 : choice + (water ? 4 : 0);
    const local = Math.min(t, dayLength - 0.04);
    const f = takes[at].frame(dayLength + local);
    f.dry = water ? 0.28 * (1 - (worked ? smooth(t, 1.21, 3.07) : 0)) : 0;
    f.soak = water ? f.soak : 1;
    f.pale = 0;
    f.drain = !water && choice === 3 ? windowed(local, 1.15, 3.21, 0.46) : 0;
    // The sheet of light and the pour share the anchors of the real
    // star. A lamp on the face doesn't illuminate a lower leaf.
    const a = lead.care(t, f);
    studio.show(c, t, a, f);
    head.visible = !water && choice === 1 && t > 0;
    head.position.copy(a.face);
    head.position.z += 2;
    const u = smooth(t, 0.13, 1.75);
    airIn.visible = !water;
    airIn.position.copy(a.light).add(new T.Vector3(4.8 - 3.9 * u, 7.2 - u * 5.67, 3.9));
    airIn.scale.setScalar(lit ? 1.12 * (1 - smooth(t, 1.52, 1.91)) : 1.12);
    blue.visible = !water && choice >= 0 && t < 1.88;
    blue.position.lerpVectors(new T.Vector3(0, 6, 6.12), new T.Vector3(0, a.light.y, 5.51), smooth(u, 0, 0.57));
    blue.position.lerp(a.light, smooth(u, 0.59, 1));
    blue.position.z += 2.41;
    halo.position.copy(a.light);
    halo.position.z += 2.57;
    halo.material.opacity = lit ? smooth(t, 1.45, 1.96) * 0.62 : 0;
    food.forEach((g, i) => {
      g.visible = lit && t > 1.58;
      const progress = ramp(t, 1.61, 3.81);
      g.position.lerpVectors(a.light, new T.Vector3(0, a.light.y, 4.39), smooth(progress, 0, 0.34));
      const tip = i === 0 ? a.face : new T.Vector3(0, 5.16, 6.65);
      g.position.lerp(tip, smooth(progress, 0.34, 1));
      g.position.z += 3.36;
      g.scale.setScalar(1.23 * smooth(t, 1.58, 1.87));
    });
    return { aim: f.aim, wet: f.soak, food: lit && t > 1.58 };
  }
  return { scene, pose };
}
