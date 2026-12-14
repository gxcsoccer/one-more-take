import * as T from 'three';
import { box, brass, group, hoop, oval, spool, trim } from '../../kit/props/workshop';
import { blade, azure, flat, honey, ice, ink, nut, path, red, silver, type Host } from './sculpt';
import { air, drop, foodStamp, splitFood } from './trail';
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
function lowWater(p: Host) {
  const rig = group(p);
  box(rig, 0xa36537, 0, -0.1, 0, 14.43, 13.8, 0.54, 0.55);
  box(rig, 0x154c63, 0, -4.73, 0.4, 14.39, 4.57, 0.4, 0.25);
  for (const s of [-1, 1])
    for (const k of [1, 2]) {
      path(
        rig,
        0xffdfa2,
        [
          [0, 7.31, 0.9],
          [s * k * 1.8, 4.33, 0.98],
          [s * k * 2.2, 1.31 + k * 0.13, 1],
        ],
        0.42
      );
    }
  for (let i = 0; i < 9; i++)
    oval(rig, i % 2 ? 0x69321d : 0x88502b, (i % 3) * 4.53 - 4.82, 3.12 - 2.17 * Math.floor(i / 3), 0.53, 0.49, 0.22, 0.11);
  const drops = [-1, 0, 1].map(() => drop(rig, 1.21));
  return {
    rig,
    pose(t: number) {
      drops.forEach((d, i) => d.position.set(4.21 * (i - 1), -4.61 + 0.36 * Math.cos(t * 5 + i), 1.76));
    },
  };
}

function destinations(p: Host) {
  const rig = group(p);
  spool(rig, 0x73b33c, 0, 0.27, 0, 1.07, 12.18);
  box(rig, azure, 0.43, 0.12, 1, 0.4, 12, 0.3);
  const leaf = blade(rig, 0x8cca3c, 8.73, 2.2);
  leaf.scale.x = -1;
  leaf.position.y = 1.46;
  const bud = group(rig, 0, 6.72, 0);
  for (const s of [-1, 1]) {
    oval(bud, s < 0 ? 0xf78936 : 0xffc243, s * 0.88, 0.14, -0.61, 1.59, 2.58, 1.24).rotation.z = -s * 0.44;
    for (const x of [1.8, 4.7])
      path(
        rig,
        0xffce79,
        [
          [0, -5.38, 0],
          [s * x * 0.77, -6.35, 0],
          [s * x, -8.12 + 0.16 * x, 0.21],
        ],
        0.39
      );
  }
  const tokens = [foodStamp(rig), foodStamp(rig)];
  return {
    rig,
    pose(progress: number) {
      const { join, up, down, leave } = splitFood(progress);
      tokens.forEach((g, i) => {
        g.scale.setScalar(1.29);
        g.position.set(
          -5.29 * (1 - join) + (i ? 0 : -0.51 * join - 2.22 * leave),
          2.19 + (i ? up * 4.58 : -down * 7.56 - leave * 1.66),
          2.62
        );
      });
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
  const toy = group(rig);
  blade(
    toy,
    new T.MeshStandardMaterial({ color: 0x45c56b, metalness: 0.26, roughness: 0.15, side: T.DoubleSide }),
    15.4,
    3.18,
    false
  );
  toy.position.set(-7.56, -2.59, 0.21);
  box(toy, 0x176048, 7.46, 1.41, 1.16, 13, 0.41, 0.36);
  for (const x of [3, 11]) nut(toy, x, 1.41, 1.49, 0.84, silver);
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
  const gas = air(rig);
  const water = drop(rig, 1.46);
  const food = foodStamp(rig);
  return {
    rig,
    pose(f: Frame) {
      const time = f.t - foodAt;
      const lit = f.entry.lit;
      fake.visible = f.entry.crown === 'fan';
      toy.visible = f.entry.crown === 'plastic';
      const real = (green.visible = !fake.visible && !toy.visible);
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
      const breeze = smooth(time, -0.13, 0.83);
      gas.position.set(
        8.28 - 3.63 * breeze - 3.95 * fed,
        lit ? 5.4 - 0.92 * breeze - 4.85 * fed : -5.07 + 0.64 * (1 - breeze),
        3
      );
      gas.scale.setScalar(0.65 + 0.35 * breeze);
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
  const scenes = {
    sealed: barrier(holder, true),
    blocked: barrier(holder, false),
    floppy: bent(holder),
    stranded: lowWater(holder),
  };
  const crown = maker(holder),
    trail = destinations(holder);
  return (f?: Frame) => {
    holder.visible = !!f && f.lens > 0.003;
    if (!holder.visible || !f) return;
    holder.scale.setScalar(0.9 * f.lens);
    for (const [key, scene] of Object.entries(scenes)) {
      scene.rig.visible = key === f.entry.verdict;
      if (scene.rig.visible) scene.pose(f.t);
    }
    trail.rig.visible = f.food > 0.14;
    if (trail.rig.visible) trail.pose(f.food);
    crown.rig.visible = f.lesson === 'crown' && !trail.rig.visible;
    if (crown.rig.visible) crown.pose(f);
  };
}
