import * as T from 'three';
import { point } from '../../../kit/props/bathroom';
import { contactShadow } from '../../../kit/props/track';
import { box, brass, glow, group, hoop, oval, put, spool } from '../../../kit/props/workshop';
import { front, project } from './frame';
import { smooth, type Frame, type Point } from './model';
import { heatLine } from './sources';

// A heavy, chisel-cut bath toy. The stone and its scale belong to the same take.
export function stoneDuck(world: T.Group, water: T.Object3D) {
  const root = group(world), stand = group(root), duck = group(root);
  const home = front({ x: 189, y: 260 }, 18);
  stand.position.copy(home);
  const h = home.y;
  for (const side of [-1, 1]) {
    spool(stand, 0x163f46, side * 5.4, -h / 2, 0, .65, h);
    spool(stand, brass, side * 5.4, .75 - h, 0, .91, 1.48);
    box(stand, brass, side * 5.4, -1.5, 0, 1.83, 1.68, 5.23, .28);
  }
  const shadow = group(stand, 0, -h, 0);
  contactShadow(shadow, 23, 14, 0);
  box(stand, 0x16404c, 0, -.95, 0, 18.26, 1.9, 10.81, .39);
  box(stand, brass, 0, -.16, 0, 18.44, .32, 11.12, .12);
  const granite = new T.MeshStandardMaterial({ color: 0xa2acb4, roughness: .94, flatShading: true });
  const bone = new T.MeshStandardMaterial({ color: 0xc8cbd0, roughness: .91, flatShading: true });
  const trim = new T.MeshStandardMaterial({ color: 0x647887, roughness: .83, flatShading: true });
  const cut = new T.IcosahedronGeometry(1, 1);
  function chip(mat: T.Material, x: number, y: number, z: number, w: number, h: number, d: number) {
    const mesh = put(duck, new T.Mesh(cut, mat), x, y, z);
    mesh.scale.set(w, h, d);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
  chip(granite, -.7, 3.3, 0, 6.79, 3.55, 4.21);
  chip(granite, -5.87, 4.4, 0, 2.99, 1.34, 2.85).rotation.z = -.81;
  chip(bone, -1.48, 3.65, 3.16, 4.03, 1.97, 1.8).rotation.z = -.28;
  for (let i = 0; i < 3; i++) {
    chip(trim, -2.51 + i * .98, 3.85 - i * .29, 4.87, .21, .86, .13).rotation.z = -.72;
  }
  chip(granite, 2.36, 7.59, 0, 4.16, 3.95, 3.9);
  chip(bone, 1.38, 10.95, .1, 1.63, .94, 1.34).rotation.z = -.59;
  chip(trim, 2.21, 10.91, .12, .79, .84, 1.22);
  chip(trim, 5.66, 6.98, .96, 2.68, .93, 2.44).rotation.z = -.13;
  chip(bone, 5.83, 7.21, 1.18, 2.73, .67, 2.55);
  oval(duck, 0xe0e1d1, 3.61, 8.67, 3.15, 1.15, 1.14, .94);
  oval(duck, 0x162635, 3.89, 8.52, 3.78, .66, .79, .58);
  oval(duck, 0xffefc5, 4.02, 8.86, 4.19, .21, .21, .18);
  for (let i = 0; i < 12; i++) {
    const a = i * .5236;
    chip(i % 2 ? trim : bone, 2.36 + 2.81 * Math.cos(a), 7.67 + 2.29 * Math.sin(a), 2.74, .16, .09, .13);
  }
  const peak = group(duck, 0, 11.7, 0), cheek = group(duck, 2.3, 6.95, 2.8);
  const entry = group(water, -10.31, -2.83, .37);
  const source = group(water, 2.89, .71, -3.32);
  const path = heatLine(root);
  const sparks = [0, 1, 2].map(() => glow(root, 0xffa933, 0, 0, 0, 3.34));
  const arrow = group(root);
  const flare = new T.MeshBasicMaterial({ color: 0xffda49, toneMapped: false });
  for (const sign of [-1, 1]) {
    box(arrow, 0xc5570c, -.63, sign * .48, 0, 1.82, .67, .14, .09).rotation.z = -sign * .68;
    box(arrow, flare, -.63, sign * .48, .15, 1.76, .36, .17, .06).rotation.z = -sign * .68;
  }
  const wave = hoop(root, 0xd1ffff, 0, 0, 0, 1, .067);
  wave.rotation.x = Math.PI / 2;
  function draw(t: number, at?: T.Vector3, held?: Point, f?: Pick<Frame, 'stone'>, pulse = 0) {
    duck.scale.setScalar(1 + .094 * pulse);
    granite.emissive.setHex(0xffbc53);
    granite.emissiveIntensity = .57 * pulse;
    const s = f?.stone, u = s?.flight ?? 0;
    const spot = point(entry);
    duck.position.copy(at ?? home).lerp(spot, u);
    duck.position.y += Math.sin(u * Math.PI) * 11.2;
    duck.rotation.set(0, -.53 + u * .23, -.22 * Math.sin(u * Math.PI));
    if (held) {
      duck.position.copy(front(held, 61));
      duck.position.y -= 5.17;
      duck.rotation.z = Math.sin(t * 6) * .07;
    }
    const splash = u === 1 && s ? s.elapsed * 4 : 0;
    duck.position.y -= Math.sin(Math.PI * smooth(splash)) * 1.54;
    wave.visible = splash > 0 && splash < 1;
    wave.position.copy(spot).y += 2.89;
    wave.scale.set(4.77 + splash * 4.13, 3.32 + splash * 2.56, 1);

    // The travelling light reverses on a hotter stone. Stop the instant
    // the two readings meet, even during a replay or a skipped shot.
    const progress = s?.direction ? s.elapsed * 3 % 1 : 0;
    const a = front(project(point(source)), 39), b = front(project(point(cheek)), 39);
    const [from, to] = s?.direction === -1 ? [b, a] : [a, b];
    path(progress, from, to);
    arrow.visible = progress > .02;
    arrow.position.copy(from).lerp(to, progress);
    arrow.position.z += .19;
    arrow.rotation.z = Math.atan2(to.y - from.y, to.x - from.x);
    sparks.forEach((spark, i) => {
      const q = progress - i * .14;
      spark.visible = q > 0;
      spark.position.copy(from).lerp(to, q);
      spark.material.opacity = .67 - i * .18;
    });
    const top = project(point(peak)), foot = project(point(duck));
    const grip = { x: foot.x, y: (foot.y + top.y) / 2 };
    return { prop: 'stone' as const, at: grip, top, foot, w: 178, h: Math.max(113, foot.y - top.y) };
  }
  return { root, stand, home: project(home), draw };
}
