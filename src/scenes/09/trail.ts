import * as T from 'three';
import { canvasTexture } from '../../kit/assets';
import { glow, group, hoop, oval, put, spool, plaque } from '../../kit/props/workshop';
import { foodAt, ramp, smooth, type Frame } from './model';
import { along, bottom, span, depth, breadth } from './parts';
import { amber, azure, flat, ice, path, type Host } from './sculpt';

export function drop(p: Host, size = 1) {
  const g = group(p);
  oval(g, flat(0x00499e), 0, 0, 0, 0.89, 1.05, 0.41);
  oval(g, azure, 0, 0, 0.18, 0.71, 0.9, 0.43);
  oval(g, azure, 0, 0.53, 0.16, 0.48, 0.78, 0.36);
  oval(g, ice, -0.23, 0.23, 0.57, 0.18, 0.29, 0.11);
  g.scale.setScalar(size);
  return g;
}
export function foodStamp(p: Host) {
  const g = group(p);
  for (const [i, m] of [flat(0x78321c), amber, flat(0xffe588)].entries()) {
    const r = 1.36 - i * 0.22;
    const plate = put(g, new T.Mesh(new T.CylinderGeometry(r, r, 0.22, 6), m), 0, 0, i * 0.23);
    plate.rotation.x = Math.PI * 0.5;
  }
  oval(g, flat(0xec6a0c), 0, 0, 0.61, 0.36, 0.58, 0.12).rotation.z = -0.66;
  return g;
}

const labels = new Map<string, T.CanvasTexture>();
export function air(p: Host, formula: 'CO₂' | 'O₂' = 'CO₂') {
  const g = group(p);
  oval(g, flat(formula === 'O₂' ? 0x4e449d : 0x276777), 0, 0, 0, 2.49, 1.7, 0.36);
  hoop(g, flat(0x9ceeef), 0, 0, 0.12, 1.73, 0.114).scale.x = 1.43;
  const gasLabel =
    labels.get(formula) ??
    canvasTexture(192, 112, ctx => {
      ctx.font = '900 76px system-ui';
      ctx.textAlign = 'center';
      ctx.fillStyle = 'white';
      ctx.fillText(formula, 96, 79);
    });
  labels.set(formula, gasLabel);
  plaque(g, 0, 0, 0.49, 5.27, 3.05, gasLabel);
  oval(g, ice, -1.43, 0.89, 0.3, 0.35, 0.15, 0.14).rotation.z = 0.45;
  return g;
}

// Both cameras follow the very same split. The descending token goes
// through the stem before it turns into a root, never across empty air.
export function splitFood(progress: number) {
  return {
    join: smooth(progress, 0, 0.25),
    up: smooth(progress, 0.24, 0.76),
    down: ramp(progress, 0.24, 0.83),
    leave: smooth(progress, 0.83, 1),
  };
}
const deep = flat(0x00388f);
export function waterline(p: Host) {
  const root = group(p);
  const intake = group(root);
  const starts = [-1, 1].map(s => {
    const line = new T.CatmullRomCurve3([
      new T.Vector3(s * 5.72, 2.56, 1.31),
      new T.Vector3(s * 4.6, 4.24, 1.5),
      new T.Vector3(s * 3.37, 5.64, 1.7),
      new T.Vector3(s * 1.83, 7.18, 1.91),
      new T.Vector3(0, bottom, 2.33),
    ]);
    const tubes = [deep, azure].map((c, i) => {
      const tube = new T.TubeGeometry(line, 32, 0.6 - 0.22 * i, 8);
      put(intake, new T.Mesh(tube, c), 0, 0, i * 0.38);
      return tube;
    });
    return { s, line, tubes, bead: drop(root), outer: drop(root) };
  });

  // This channel is attached to the moving front of the machine. It stays
  // readable in the wide shot even while the magnifier is elsewhere.
  const pipes = Array.from({ length: 20 }, () => {
    const g = group(root);
    spool(g, deep, 0, 0.5, 0, 0.66, 1.14);
    spool(g, azure, 0, 0.5, 0.39, 0.43, 1.14);
    return g;
  });
  const drops = [1.11, 0.91, 0.87, 0.8].map(n => drop(root, n));
  const fork = [-1, 1].map(s => ({
    s,
    g: group(root),
    bead: drop(root),
    ray: group(root),
    flash: hoop(root, flat(0xffed95), 0, 0, 0, 1.11, 0.18),
  }));
  for (const { g, s, ray } of fork) {
    path(
      g,
      deep,
      [
        [0, 0, 0],
        [s * 2, 0.49, 0.12],
        [s * 5, 1.69, 0.35],
      ],
      0.53
    );
    path(
      g,
      azure,
      [
        [0, 0, 0.36],
        [s * 2, 0.49, 0.48],
        [s * 5, 1.69, 0.7],
      ],
      0.34
    );
    oval(ray, flat(0xffec43), 0, 0, 0, 0.57, 1.62, 0.35);
    oval(ray, ice, 0, 0, 0.32, 0.19, 1.27, 0.11);
  }
  const medals = [-1, 1].map(s => ({ s, stamp: foodStamp(root) }));
  const cargo = Array.from({ length: 9 }, (_, i) =>
    oval(root, i % 2 ? flat(0xffe49c) : flat(0xff9780), 0, 0, 0, 0.249, 0.234, 0.202)
  );
  const bubbles = [air(root), air(root)];
  const track = pipes.map(() => spool(root, flat(0xffb532), 0, 0, 0, 0.175, 1.02));
  const thread = spool(root, flat(0xffb532), 0, 0, 0, 0.18, 1.04);
  const hit = group(root);
  hoop(hit, ice, 0, 0, 0, 1.39, 0.14);
  const aura = glow(hit, 0x4fbcff, 0, 0, 0, 5.6);

  return (bean: boolean, f?: Frame) => {
    root.visible = !!f?.day;
    if (!f || !root.visible) return;
    const { t, fall, water, entry } = f;
    const length = span(entry.trunk, f.pale),
      size = breadth(entry.crown),
      height = depth(entry.foot);
    const low = entry.level === 6 || entry.foot === 'cup';
    const rootY = (y: number) => bottom + (y - bottom) * height;
    intake.position.y = rootY(0);
    intake.scale.y = height;
    const pos = (u: number) => along(u, fall, bean, length);
    const food = splitFood(f.food);
    const reach = ramp(water, 0, 0.33),
      high = ramp(water, 0.33, 1);
    const elapsed = Math.max(0, f.dayTime);
    const advance = elapsed * 0.61;
    for (const { s, line, tubes, bead, outer } of starts) {
      for (const tube of tubes) tube.setDrawRange(0, Math.round(reach * 32) * 48);
      outer.position.set(
        s * (8.22 - 2.35 * smooth(elapsed, 0, 0.51)),
        (low ? 2.56 : rootY(2.56)) + Math.sin(elapsed * 6) * 0.32,
        3.59
      );
      outer.scale.setScalar(0.78 * f.day);
      bead.visible = reach > 0;
      bead.position.copy(line.getPointAt(Math.min(reach, (advance * 1.18) % 1)));
      bead.position.y = rootY(bead.position.y);
      bead.position.z += 1;
    }
    pipes.forEach((pipe, i) => {
      const a = i / pipes.length,
        b = (i + 1) / pipes.length;
      pipe.visible = a < high;
      if (!pipe.visible) return;
      const here = pos(a),
        there = pos(Math.min(b, high));
      pipe.position.set(here.x + food.join * 0.46, here.y, 2.52);
      pipe.rotation.z = -Math.atan2(there.x - here.x, there.y - here.y);
      pipe.scale.y = Math.hypot(there.x - here.x, there.y - here.y);
    });
    track.forEach((tube, i) => {
      const a = i / track.length,
        b = (i + 1) / track.length;
      tube.visible = food.down > 0 && b > 1 - food.down;
      if (!tube.visible) return;
      const v = pos(Math.max(a, 1 - food.down)),
        w = pos(b);
      tube.position.set((w.x + v.x) / 2 - 0.53, (w.y + v.y) / 2, 3.26);
      tube.rotation.z = -Math.atan2(w.x - v.x, w.y - v.y);
      tube.scale.y = Math.hypot(w.y - v.y, w.x - v.x);
    });
    cargo.forEach((speck, i) => {
      const u = (advance * 0.73 + i / 9) % 1;
      speck.visible = u < water;
      if (!speck.visible) return;
      if (u < 0.33) {
        const alongRoot = starts[i % 2].line.getPointAt(u / 0.33);
        speck.position.set(alongRoot.x + 0.16, rootY(alongRoot.y), alongRoot.z + 1.49);
      } else {
        const point = pos((u - 0.33) / 0.67);
        speck.position.set(point.x + 0.22 + food.join * 0.46, point.y, 4.22);
      }
    });
    drops.forEach((bead, i) => {
      const u = i === 0 ? high : (advance - (i - 1) * 0.31 + 3) % 1;
      bead.visible = high > 0 && u <= high;
      if (!bead.visible) return;
      const here = pos(u);
      bead.position.set(here.x + food.join * 0.46, here.y, 3.61);
      bead.scale.setScalar((1 - food.join * 0.42) * (i === 0 ? 1.1 : 0.86));
      bead.rotation.z = here.angle;
    });
    const top = pos(1);
    for (const { g, s, bead, ray, flash } of fork) {
      const go = smooth(elapsed, 2.42, 2.89);
      // Water, a ray and a CO₂ bead meet on the same blade. A fake
      // surface sheds them. A real one takes them in before gold appears.
      g.visible = bead.visible = high === 1 && go > 0;
      g.position.set(top.x, top.y, 2.61);
      g.rotation.z = top.angle + 0.12 * s;
      g.scale.setScalar(Math.max(0.001, go * size * (1 - f.absorb) * (1 - f.bounce)));
      const x = top.x + s * 5.41 * size,
        y = top.y + 1.67 * size;
      const u = f.arrive,
        v = f.bounce,
        fold = 1 - f.absorb;
      const arc = Math.sin(v * Math.PI);
      bead.position.set(
        top.x + (x - top.x) * go + s * (v * 9.21 - 1.18 * (1 - u)),
        top.y + (y - top.y) * go + arc * 2.21 - v * v * 10.43,
        4.42
      );
      bead.scale.setScalar(go * 1.24 * fold * (1 - v * 0.63));
      ray.visible = f.entry.lit && f.light > 0.01 && fold > 0;
      ray.position.set(x + (1 - u) * 7.82 + s * 8.36 * v, y + (1 - u) * 9.78 + v * 9.33, 4.6);
      ray.rotation.z = v * (s * 1.34 + 2.23) - 0.63;
      ray.scale.setScalar(f.light * fold * (1 - v * 0.75));
      const burst = Math.max(f.absorb, v);
      flash.visible = burst > 0 && burst < 0.92;
      flash.position.set(x, y, 4.91);
      flash.scale.setScalar(Math.sin(burst * 3.41) * 2.68);
    }
    hit.visible = (!entry.absorbed || reach === 1) && !f.food;
    const point = pos(high);
    hit.position.set(entry.absorbed ? point.x : -5.8, entry.absorbed ? point.y : 2.63, 4.36);
    hit.scale.setScalar(1 + 0.21 * Math.sin(t * 8));
    aura.material.opacity = 0.59;
    bubbles.forEach((g, i) => {
      const sign = i === 0 ? -1 : 1;
      const u = f.arrive,
        v = f.bounce;
      g.visible = f.light > 0.01 && f.absorb < 1;
      if (!g.visible) return;
      g.position.set(
        top.x + sign * ((1 - u) * 14.91 + u * 5.41 * size + 10.56 * v),
        top.y + 1.67 * size + (entry.lit ? 3.22 : -4.3) * (1 - u) + 3.86 * Math.sin(v * 2.41) - 3.12 * v * v,
        5.65
      );
      g.scale.setScalar(f.light * (1 - 0.37 * u) * (1 - f.absorb) * (1 - v * 0.36));
    });
    thread.visible = food.up > 0;
    thread.position.set(0, top.y + 2.69 * food.up, 3.29);
    thread.scale.y = 5.38 * food.up;
    for (const { s, stamp } of medals) {
      const d = f.food;
      stamp.visible = d > 0;
      if (!stamp.visible) continue;
      const pt = pos(1 - food.down);
      const progress = s === 1 ? food.up : food.down;
      const destination =
        s === 1
          ? { x: 0, y: top.y + 5.12 * food.up }
          : { x: pt.x - 0.53 - food.leave * 3.83, y: pt.y - (bottom - rootY(4.88)) * food.leave };
      stamp.scale.setScalar((0.86 + 0.32 * (1 - Math.sin(progress * Math.PI))) * smooth(d, 0, 0.09));
      stamp.position.set(
        (1 - food.join) * s * 5.41 * size + food.join * destination.x,
        (1 - food.join) * (top.y + 1.67 * size) + food.join * destination.y,
        4.67
      );
      stamp.rotation.z = Math.sin((t - foodAt) * 4) * 0.19;
    }
  };
}
