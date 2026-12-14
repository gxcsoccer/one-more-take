import * as T from 'three';
import { box, brass, group, hoop, oval, spool, trim } from '../../kit/props/workshop';
import { blade, azure, flat, honey, ice, ink, nut, path, red, silver, type Host } from './sculpt';
import { air, drop, foodStamp, splitFood } from './trail';
import { front, lensAt } from './layout';
import { smooth, type Frame } from './model';

function barrier(p: Host, atRoot: boolean, plate = false) {
  const rig = group(p);
  if (atRoot) {
    if (plate) {
      box(rig, red, 0, 4.57, 0, 7.36, 5.7, 4.81, 0.48);
      box(rig, brass, 0, 1.76, 0, 14.33, 1.67, 5.88, 0.38);
      box(rig, ink, 0, 0.17, 0, 15.26, 1.92, 6.32, 0.57);
      for (const s of [-1, 1]) {
        spool(rig, silver, s * 5.27, 3.26, 0, 0.68, 2.82);
        nut(rig, s * 5.27, 0.23, 3.25, 0.74);
      }
    } else {
      spool(rig, silver, 0, 5.69, 0, 0.87, 4.38);
      spool(rig, red, 0, 2.29, 0, 6.3, 4.11, 0.28);
      spool(rig, 0x93202b, 0, 0.21, 0, 6.62, 0.97);
      box(rig, silver, 0, -0.54, 0, 14.69, 1.04, 4.9, 0.36);
    }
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
      const lit = f.entry.lit;
      fake.visible = f.entry.crown === 'fan';
      toy.visible = f.entry.crown === 'plastic';
      green.visible = !fake.visible && !toy.visible;
      blind.visible = !lit;
      const u = f.arrive,
        v = f.bounce;
      const arc = Math.sin(v * Math.PI);
      const fold = 1 - f.absorb;
      for (let i = 0; i < 3; i++) {
        const k = lit ? u : 0.23;
        shafts[i].position.set(-4.88 + i * 1.24 + 3.74 * k - 5.09 * v, 5.4 - 6.62 * k + 5.68 * v, 2.61);
        shafts[i].rotation.z = 0.42 + v * 3.51;
        shafts[i].scale.setScalar(lit ? fold : 1);
      }
      water.position.set(-4.51 + u * 3.72 - 4.11 * v, -6.33 + u * 5.04 + 3.49 * arc - 4.47 * v * v, 3.11);
      water.scale.setScalar(1.51 * fold);
      gas.position.set(6.31 - 5.38 * u + 4.52 * v, lit ? 4.54 - 5.12 * u + 4.89 * arc : -5.77 + 3.61 * u, 3.21);
      gas.scale.setScalar(fold * (0.93 - 0.15 * u));
      const spread = smooth(f.food, 0, 0.11);
      food.visible = f.entry.madeFood && spread > 0;
      food.scale.setScalar(2.05 * Math.max(0.001, spread));
      food.position.set(0.37, 0.26, 4.11);
    },
  };
}

export function magnifier(world: Host) {
  const holder = group(world);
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
    bolt: barrier(holder, true, true),
    blocked: barrier(holder, false),
    floppy: bent(holder),
    stranded: lowWater(holder),
  };
  const oxygen = air(holder, 'O₂');
  const crown = maker(holder),
    trail = destinations(holder);
  return (f?: Frame) => {
    holder.visible = !!f && f.lens > 0.003;
    if (!holder.visible || !f) return;
    const at = lensAt(f);
    holder.position.copy(front(at.x, at.y, 30));
    holder.scale.setScalar(0.706 * f.lens);
    for (const [key, scene] of Object.entries(scenes)) {
      scene.rig.visible = key === (f.entry.foot === 'bolt' ? 'bolt' : f.entry.verdict);
      if (scene.rig.visible) scene.pose(f.t);
    }
    trail.rig.visible = f.food > 0.235;
    if (trail.rig.visible) trail.pose(f.food);
    crown.rig.visible = f.lesson === 'crown' && !trail.rig.visible;
    if (crown.rig.visible) crown.pose(f);
    oxygen.visible = f.food > 0.02;
    if (oxygen.visible) {
      const up = smooth(f.food, 0.01, 0.65);
      oxygen.position.set(0.31 + up * 5.79, up * 5.37, 5.23);
      oxygen.scale.setScalar(1.23 * smooth(f.food, 0.02, 0.17));
    }
  };
}
