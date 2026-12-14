import * as T from 'three';
import { glow, group, hoop, oval, put, spool } from '../../kit/props/workshop';
import { dayAt, foodAt, ramp, smooth, type Frame } from './model';
import { along, bottom, shoulder } from './parts';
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

const deep = flat(0x00388f);
export function waterline(p: Host) {
  const root = group(p);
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
      put(root, new T.Mesh(tube, c), 0, 0, i * 0.38);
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
  const fork = [-1, 1].map(s => ({ s, g: group(root) }));
  for (const { g, s } of fork) {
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
    drop(g, 0.92).position.set(s * 5, 1.69, 1.12);
  }
  const medals = [-1, 1].map(s => ({ s, stamp: foodStamp(root) }));
  const hit = group(root);
  hoop(hit, ice, 0, 0, 0, 1.39, 0.14);
  const aura = glow(hit, 0x4fbcff, 0, 0, 0, 5.6);

  return (bean: boolean, f?: Frame) => {
    root.visible = !!f?.day;
    if (!f || !root.visible) return;
    const { t, fall, water, entry } = f;
    const reach = ramp(water, 0, 0.33),
      high = ramp(water, 0.33, 1);
    const elapsed = t - dayAt;
    const advance = elapsed * 0.61;
    for (const { s, line, tubes, bead, outer } of starts) {
      for (const tube of tubes) tube.setDrawRange(0, Math.round(reach * 32) * 48);
      outer.position.set(s * (8.22 - 2.35 * smooth(elapsed, 0, 0.51)), 2.56 + Math.sin(elapsed * 6) * 0.32, 3.59);
      outer.scale.setScalar(0.78 * f.day);
      bead.visible = reach > 0;
      bead.position.copy(line.getPointAt(Math.min(reach, (advance * 1.18) % 1)));
      bead.position.z += 1;
    }
    pipes.forEach((pipe, i) => {
      const a = i / pipes.length,
        b = (i + 1) / pipes.length;
      pipe.visible = a < high;
      if (!pipe.visible) return;
      const here = along(a, fall, bean),
        there = along(Math.min(b, high), fall, bean);
      pipe.position.set(here.x, here.y, 2.52);
      pipe.rotation.z = -Math.atan2(there.x - here.x, there.y - here.y);
      pipe.scale.y = Math.hypot(there.x - here.x, there.y - here.y);
    });
    drops.forEach((bead, i) => {
      const u = i === 0 ? high : (advance - (i - 1) * 0.31 + 3) % 1;
      bead.visible = high > 0 && u <= high;
      if (!bead.visible) return;
      const pos = along(u, fall, bean);
      bead.position.set(pos.x, pos.y, 3.61);
      bead.rotation.z = pos.angle;
    });
    const top = along(1, fall, bean);
    for (const { g, s } of fork) {
      const go = smooth(elapsed, 2.42, 2.89);
      g.visible = high === 1 && f.entry.crown !== 'fan';
      g.position.set(top.x, top.y, 2.61);
      g.rotation.z = top.angle + 0.12 * s;
      g.scale.setScalar(Math.max(0.001, go));
    }
    hit.visible = !entry.absorbed || reach === 1;
    const point = along(high, fall, bean);
    hit.position.set(entry.absorbed ? point.x : -5.8, entry.absorbed ? point.y : 2.63, 4.36);
    hit.scale.setScalar(1 + 0.21 * Math.sin(t * 8));
    aura.material.opacity = 0.59;
    for (const { s, stamp } of medals) {
      const d = f.food;
      stamp.visible = d > 0;
      if (!stamp.visible) continue;
      const leave = smooth(d, 0, 0.36);
      stamp.scale.setScalar(1.33 * smooth(d, 0, 0.09));
      stamp.position.set(
        (1 - leave) * -5.32 + leave * s * 2.07,
        shoulder + 1.65 * (1 - leave) + (s === 1 ? 5.32 : -20.9) * smooth(d, 0.31, 1),
        4.67
      );
      stamp.rotation.z = Math.sin((t - foodAt) * 4) * 0.19;
    }
  };
}
