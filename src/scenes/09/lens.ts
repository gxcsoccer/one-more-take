import * as T from 'three';
import { canvasTexture } from '../../kit/assets';
import { box, brass, group, hoop, oval, plaque, spool, trim } from '../../kit/props/workshop';
import { blade, azure, flat, honey, ice, ink, nut, path, red, silver, type Host } from './sculpt';
import { drop, foodStamp } from './trail';
import { front } from './layout';
import { foodAt, ramp, smooth, type Frame } from './model';

function barrier(p: Host, atRoot: boolean) {
  const rig = group(p);
  if (atRoot) {
    spool(rig, silver, 0, 5.69, 0, 0.87, 4.38);
    spool(rig, red, 0, 2.29, 0, 6.3, 4.11, 0.28);
    spool(rig, 0x93202b, 0, 0.21, 0, 6.62, 0.97);
    box(rig, silver, 0, -0.54, 0, 14.69, 1.04, 4.9, 0.36);
    box(rig, 0x664032, 0, -4.04, 0, 13.2, 5.19, 2, 0.66);
    for (let i = 0; i < 14; i++)
      oval(rig, i % 2 ? 0x856246 : 0x492a20, ((i * 3.68) % 12) - 6, -2.39 - (i % 4), 1.12, 0.53, 0.38, 0.17);
  } else {
    spool(rig, silver, 0, 3.85, 0, 2.96, 8);
    for (const y of [0.6, 6.31]) {
      spool(rig, ink, 0, y, 0, 3.66, 1.28);
      nut(rig, 0, y, 3.59, 0.53);
    }
    box(rig, brass, 0, -0.61, 0, 7.1, 1.14, 3, 0.41);
    for (const s of [-1, 1]) {
      path(
        rig,
        0xecbb68,
        [
          [s * 4.73, -7, 0.4],
          [s * 3, -4.67, 0.6],
          [0, -2.28, 1],
        ],
        1.27
      );
      path(
        rig,
        azure,
        [
          [s * 4.73, -7, 1.48],
          [s * 3, -4.67, 1.71],
          [0, -2.28, 2.16],
        ],
        0.58
      );
    }
  }
  const drops = [-1, 0, 1].map(() => drop(rig, 1.27));
  const hit = hoop(rig, ice, 0, -2.84, 4, 1.71, 0.16);
  return {
    rig,
    pose(t: number) {
      for (let i = 0; i < drops.length; i++) {
        const u = (t * 1.35 + i * 0.31) % 1;
        drops[i].position.set((i - 1) * (atRoot ? 4.38 : 3.62 * (1 - u)), -6.83 + 4.32 * Math.min(1, u * 1.44), 3.15);
      }
      hit.scale.setScalar(0.91 + 0.11 * Math.sin(t * 11));
    },
  };
}
function bent(p: Host) {
  const rig = group(p);
  const points = [
    [-5.4, -6, 0.5],
    [-5, 1.24, 0.5],
    [-2.99, 4.41, 0.5],
    [0.83, 5.47, 0.5],
    [4.45, 3.55, 0.5],
    [5.54, -1.5, 0.5],
  ];
  path(rig, red, points, 2.12, 24, 18);
  path(
    rig,
    azure,
    points.map(([x, y]) => [x, y, 2.48]),
    0.84,
    24
  );
  const curve = new T.CatmullRomCurve3(points.map(([x, y]) => new T.Vector3(x, y, 3.52)));
  const beads = [drop(rig, 1.21), drop(rig, 1.21), drop(rig, 1.21)];
  spool(rig, brass, 5.54, -1.29, 0.5, 2.33, 1.6);
  const leaf = blade(rig, 0x62be42, 7.1, 1.81);
  leaf.position.set(5.29, -2.59, 0.65);
  leaf.rotation.z = -2.5;
  return {
    rig,
    pose(t: number) {
      beads.forEach((v, i) => v.position.copy(curve.getPointAt((t * 0.86 + 0.33 * i) % 1)));
    },
  };
}
function maker(p: Host) {
  const rig = group(p);
  const green = blade(rig, 0x64bc3e, 15.4, 3.18);
  green.position.set(-7.56, -3, 0.04);
  green.rotation.z = 0.16;
  const fake = group(rig, -4, -3.2, 0.15);
  for (let i = 0; i < 7; i++) {
    const s = group(fake);
    s.rotation.z = i * 0.22 - 0.13;
    oval(s, i % 2 ? honey : trim, 5, 0, -i * 0.21, 5.16, 1, 0.46);
  }
  const blind = group(rig);
  box(blind, 0x392945, 0, 3.59, 0.5, 15.7, 1.63, 5.12, 0.43);
  box(blind, brass, 0, 4.33, 1, 15.88, 0.26, 5.12);
  for (let i = -3; i <= 3; i++) oval(blind, i % 2 ? 0x382442 : 0x554274, i * 2.21, 2.89, 2.86, 1.12, 0.86, 0.35);
  const light = group(rig, -3.7, 6.92, 0.4);
  const rays = flat(0xffdf47);
  oval(light, rays, 0, 0, 0, 1.76, 1.76, 0.39);
  for (let i = 0; i < 10; i++) {
    const s = group(light);
    s.rotation.z = (Math.PI * i) / 5;
    oval(s, rays, 0, 2.29, 0, 0.17, 0.55, 0.08);
  }
  const shafts = [-1, 0, 1].map(() => oval(rig, rays, 0, 0, 2, 0.18, 1.18, 0.15));
  const gas = group(rig);
  oval(gas, 0x45758a, 0, 0, 0, 2.44, 1.76, 0.45);
  const map = canvasTexture(192, 108, c => {
    c.font = '900 76px system-ui';
    c.textAlign = 'center';
    c.fillStyle = '#ffffff';
    c.fillText('CO₂', 96, 78);
  });
  plaque(gas, 0, 0, 0.51, 5.28, 3.01, map);
  const water = drop(rig, 1.46);
  const food = foodStamp(rig);
  return {
    rig,
    pose(f: Frame) {
      const time = f.t - foodAt;
      const lit = f.entry.lit;
      const real = f.entry.crown !== 'fan';
      green.visible = real;
      fake.visible = !real;
      blind.visible = !lit;
      const move = smooth(time, 0.08, 1.31);
      for (let i = 0; i < 3; i++) {
        const u = lit ? (time * 0.99 + 0.39 * i + 1) % 1 : 0.19;
        shafts[i].position.set(-4.01 + i * 1.23 + u * 2.52, 5.41 - 5.75 * u, 1.25);
        shafts[i].rotation.z = 0.38;
      }
      gas.visible = water.visible = real;
      const fed = f.entry.madeFood ? move : 0;
      water.position.set(-4.24 + fed * 3.3, -6.63 + fed * 4.68, 2.21);
      gas.position.set(4.65 - 3.95 * fed, lit ? 4.48 - 4.85 * fed : -5.07, 3);
      const spread = ramp(time, 1.14, 1.63);
      food.visible = f.entry.madeFood && spread > 0;
      food.scale.setScalar(2.05 * Math.max(0.001, spread));
      food.position.set(0.37, 0.26, 4.11);
    },
  };
}

export function magnifier(world: Host) {
  const holder = group(world);
  holder.position.copy(front(183, 292, 30));
  const ring = group(holder);
  const handle = group(ring);
  handle.rotation.z = -0.89;
  spool(handle, 0x80341b, 0, -16, 0, 1.19, 9.71);
  for (const j of [-19.88, -14.11]) spool(handle, brass, 0, j, 0, 1.36, 0.92);
  const dial = spool(ring, flat(0x10364a), 0, 0, -1.42, 12.43, 0.62);
  dial.rotation.x = Math.PI / 2;
  hoop(ring, brass, 0, 0, 0, 12.94, 1.07);
  hoop(ring, trim, 0, 0, 0.82, 12.12, 0.31);
  for (let i = 0; i < 8; i++) {
    const r = group(ring);
    r.rotation.z = (i * Math.PI) / 4;
    nut(r, 0, 13.08, 1.16, 0.39);
  }
  const scenes = { sealed: barrier(holder, true), blocked: barrier(holder, false), floppy: bent(holder) };
  const crown = maker(holder);
  return (f?: Frame) => {
    holder.visible = !!f && f.lens > 0.003;
    if (!holder.visible || !f) return;
    holder.scale.setScalar(0.9 * f.lens);
    for (const [key, scene] of Object.entries(scenes)) {
      scene.rig.visible = key === f.entry.verdict;
      if (scene.rig.visible) scene.pose(f.t);
    }
    crown.rig.visible = f.lesson === 'crown';
    if (crown.rig.visible) crown.pose(f);
  };
}
