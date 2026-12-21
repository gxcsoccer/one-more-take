import { t as label } from '../../i18n';
import * as T from 'three';
import { box, brass, group, hoop, oval, spool } from '../../kit/props/workshop';
import { type Loading, smooth } from './load';
import { v, world } from './props';
import { cup, pack, type Lorry } from './van';
import { wing } from './crew';
import { refill } from './measure';
import { plate } from './signs';

const between = (time: number, rise: number, fall: number, travel: number) =>
  smooth((time - rise) / travel) * (1 - smooth((time - fall) / travel));

// The extra rain comes from the props department. Never collect a
// splash from the floor or the driver's cap back into the measure.
export function service(l: Lorry, c: Loading) {
  const root = l.jug.parent!;
  const can = group(root);
  const blue = 0x105d78;
  spool(can, blue, 0, 0, 0, 3.04, 6.58, 0.86);
  for (const y of [-3.27, 3.27]) spool(can, brass, 0, y, 0, y > 0 ? 2.78 : 3.19, 0.39);
  spool(can, 0x0f3544, 0, 3.51, 0, 2.58, 0.16);
  const handle = hoop(can, brass, -2.57, 0.32, 0, 2.3, 0.46);
  handle.scale.y = 1.17;
  const spout = group(can, 2, 0.25, 0);
  spout.rotation.z = -0.91;
  spool(spout, blue, 0, 2.68, 0, 1.42, 5.36, 0.59);
  spool(spout, brass, 0, 5.31, 0, 1.04, 0.59);
  const mouth = group(spout, 0, 5.63, 0);
  const word = plate(can, v(0, 0, 3.06), 5.91, 2.46, '#fff2c6', '#0d4b5c');
  const drops = Array.from({ length: 26 }, () => oval(root, 0x40c9ef, 0, 0, 0, 0.33, 0.72, 0.34));
  const pump = group(root, pack.x - 9.1, 0, pack.z - 1.2);
  box(pump, 0x124840, 0, 0.43, 0, 8.94, 0.86, 5.43, 0.37);
  const bellows = group(pump, 0, 0.83, 0);
  for (let i = 0; i < 7; i++) {
    const ring = spool(bellows, i % 2 ? 0xb73d21 : 0x6c271b, 0, i * 0.57, 0, 2.27, 0.6, i % 2 ? 0.88 : 1.04);
    ring.scale.x *= 1.45;
  }
  const step = group(pump);
  box(step, brass, 0, 0, 0, 8.75, 0.86, 5.09, 0.41);
  for (let i = -3; i <= 3; i++) box(step, 0x713022, i, 0.46, 0, 0.45, 0.16, 4, 0.06);
  const hose = new T.CatmullRomCurve3([v(0, 0.87, 1.66), v(1, 1.04, 4.89), v(6, 0.72, 4.33), v(7, 1.32, 2.52)]);
  pump.add(new T.Mesh(new T.TubeGeometry(hose, 24, 0.36, 8), new T.MeshStandardMaterial({ color: 0x4e2119 })));
  const duck = l.driver;
  const reach = wing(root);
  const to = (where: T.Vector3, f: number, arc: number) => {
    duck.position.lerp(l.truck.worldToLocal(where), f);
    duck.position.y += arc * Math.sin(Math.PI * f);
    duck.rotation.y += (-0.24 - duck.rotation.y) * f;
  };
  let strike = -1;
  return () => {
    const t = c.time - c.pumped;
    const active = c.pumping;
    pump.visible = active;
    if (active) {
      const f = between(t, 0, 2.36, 0.58);
      const k = c.kick;
      pump.scale.setScalar(Math.max(0.001, between(t, 0, 2.71, 0.25)));
      bellows.scale.y = 1 - 0.79 * k;
      step.position.y = 1.21 + 3.77 * bellows.scale.y;
      to(world(step).add(v(-0.37, 0.41, 0)), f, 12.83);
      duck.rotation.z += f * (0.15 - 0.42 * k);
      const n = Math.floor(((t - 0.57) * 3) / 1.79);
      if (k > 0.66 && n >= 0 && n !== strike) {
        c.sound('hiss', 1.06 + n * 0.17);
        c.sound('hit', 0.82 + n * 0.14);
        strike = n;
      }
    } else strike = -1;
    const since = c.time - c.returned;
    const serving = c.returning && c.pouring!.spilled > 0.001 && since >= 0.86;
    can.visible = serving;
    reach(duck);
    for (const d of drops) d.visible = false;
    if (!serving) return;
    const f = between(since, 0.89, refill.end - 0.47, 0.46);
    const tip = between(since, 1.28, refill.start + refill.pour - 0.11, 0.34);
    to(cup.clone().add(v(-14.08, 9.94, -3.86)), f, 6.84);
    can.scale.setScalar(Math.max(0.001, f));
    can.rotation.z = -1.17 * tip;
    can.position.copy(world(duck)).add(v(5.51, 5.55, 2));
    const lip = world(mouth);
    const destination = cup.clone().add(v(0, 15.12, 0));
    can.position.addScaledVector(
      destination
        .clone()
        .add(v(-0.3, 3.97, 0))
        .sub(lip),
      tip
    );
    // Hold the outside of the handle as the can tips about its lip.
    const palm = can.localToWorld(v(-3.72, -1.77, 0.03));
    reach(duck, palm, f);
    const source = world(mouth);
    drops.forEach((m, i) => {
      const u = (since - (refill.start - 0.14) - (i * refill.pour) / drops.length) / 0.28;
      m.visible = u > 0 && u < 1;
      if (m.visible) m.position.copy(source).lerp(destination, u * u);
    });
    word.write(label('van.plate.rain'));
  };
}
