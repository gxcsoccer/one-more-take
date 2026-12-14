import * as T from 'three';
import { brass, group, hoop, oval, paint, put, spool } from '../../kit/props/workshop';

export type Host = T.Object3D;
export type Finish = number | T.Material;
export const ink = 0x153533,
  cream = 0xffeeb0,
  red = 0xce3720;
export const flat = (color: number) => new T.MeshBasicMaterial({ color, toneMapped: false, side: T.DoubleSide });
export const silver = new T.MeshStandardMaterial({ color: 0xc5d7df, metalness: 0.61, roughness: 0.27 });
export const honey = new T.MeshStandardMaterial({ color: 0xffbf36, metalness: 0.5, roughness: 0.26 });
export const azure = flat(0x12dfff),
  ice = flat(0xf0ffff),
  amber = flat(0xffae19);
export const dark = flat(0x123233);

export function path(p: Host, c: Finish, pts: number[][], r: number, steps = 14, sides = 7) {
  const line = new T.CatmullRomCurve3(pts.map(([x, y, z]) => new T.Vector3(x, y, z)));
  return put(p, new T.Mesh(new T.TubeGeometry(line, steps, r, sides, false), paint(c)), 0, 0, 0);
}

export function nut(p: Host, x: number, y: number, z: number, radius: number, c: Finish = brass) {
  const g = group(p, x, y, z);
  spool(g, c, 0, 0, 0, radius, radius * 0.52).rotation.x = Math.PI / 2;
  oval(g, ink, 0, 0, radius * 0.27, radius * 0.63, radius * 0.105, 0.045).rotation.z = (x + y) * 0.53;
  return g;
}
export function rim(p: Host, y: number, radius: number, thickness: number, color: Finish) {
  const r = hoop(p, color, 0, y, 0, radius, thickness);
  r.rotation.x = Math.PI / 2;
  return r;
}

// Curved, double-sided leaf blade with raised midrib. The hinge is at the petiole.
export function blade(p: Host, tint: number | T.MeshStandardMaterial, w = 10.8, h = 3.15, veins = true) {
  const g = group(p);
  const vertices: number[] = [],
    faces: number[] = [];
  const sample = (a: number, b: number) => {
    const bend = Math.sin(a * Math.PI),
      breadth = Math.pow(bend, 0.71) * (1.2 - 0.43 * a);
    return [a * w, h * (bend * 0.46 + b * breadth), h * (0.32 * bend - 0.65 * b * b * breadth) + 0.025];
  };
  const rows = 12,
    cols = 8;
  for (let i = 0; i <= rows; i++)
    for (let j = 0; j <= cols; j++) {
      const u = i * (cols + 1) + j,
        v = u + cols + 1;
      vertices.push(...sample(i / rows, (j * 2) / cols - 1));
      if (i < rows && j < cols) faces.push(u, v, u + 1, v, v + 1, u + 1);
    }
  const surface = new T.BufferGeometry();
  surface.setAttribute('position', new T.Float32BufferAttribute(vertices, 3));
  surface.setIndex(faces);
  surface.computeVertexNormals();
  const leaf =
    typeof tint === 'number' ? new T.MeshStandardMaterial({ color: tint, side: T.DoubleSide, roughness: 0.54 }) : tint;
  put(g, new T.Mesh(surface, leaf), 0, 0, 0);
  if (veins) {
    path(
      g,
      0xb2e05a,
      Array.from({ length: 9 }, (_, i) => sample(i / 9, 0)),
      0.123
    );
    for (const s of [-1, 1])
      for (const a of [0.15, 0.35, 0.55]) {
        path(g, 0x98d456, [sample(a, 0), sample(a + 0.12, 0.44 * s), sample(a + 0.23, 0.78 * s)], 0.059, 5, 5);
      }
  }
  return g;
}

// An expressive face that can be attached to the living star and to the toy bud.
export function face(p: Host, actor: boolean) {
  const g = group(p);
  const eyes = [-1, 1].map(s => {
    const e = group(g, s * 1.4, 0.41, 0.03);
    oval(e, 0xfff3d6, 0, 0, 0.1, 1.12, 1.33, 0.52);
    const pupil = group(e, 0, 0, 0.5);
    oval(pupil, dark, 0, 0, 0, 0.68, 0.94, 0.31);
    oval(pupil, ice, 0.21, 0.34, 0.31, 0.19, 0.23, 0.08);
    const brow = oval(g, 0x3c2315, s * 1.45, 1.95, 0.22, 1.17, actor ? 0.36 : 0.23, 0.23);
    oval(g, actor ? 0xff6533 : 0xe77337, s * 2.39, -0.89, -0.1, 0.53, 0.33, 0.16);
    return { s, e, pupil, brow };
  });
  const lips = group(g, 0, -1.45, 0.02);
  const smile = path(
    lips,
    0x411d20,
    [
      [-0.96, 0.19, 0],
      [0, -0.22, 0.08],
      [0.96, 0.19, 0],
    ],
    0.18
  );
  const shout = oval(lips, 0x402221, 0, 0, 0.03, 0.65, 0.76, 0.26);
  const tongue = oval(lips, 0xff7854, 0.06, -0.36, 0.27, 0.38, 0.2, 0.07);
  return {
    g,
    pose(t: number, shock: number, sad: number, look: number, proud = 0) {
      const blink = Math.pow(Math.max(0, Math.sin(t * 2.27 + (actor ? 0 : 2.35))), 128);
      for (const { s, e, pupil, brow } of eyes) {
        e.scale.y = Math.max(0.07, 1 + 0.18 * shock - 0.31 * proud - 0.3 * sad - blink * 0.94);
        pupil.position.x = look * 0.33;
        pupil.position.y = 0.16 * proud - 0.27 * sad;
        pupil.scale.setScalar(1 - 0.28 * shock);
        brow.position.y = 1.88 + shock * 0.43 + s * 0.33 * proud;
        brow.rotation.z = s * (0.28 * proud - 0.51 * sad + 0.12);
      }
      shout.visible = tongue.visible = shock > 0.42;
      smile.visible = !shout.visible;
      smile.rotation.z = sad > 0.42 ? Math.PI : -0.11 * proud;
      lips.position.y = -1.38 + 0.13 * sad;
    },
  };
}
