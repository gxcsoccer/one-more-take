import * as T from 'three';
import { box, brass, group, hoop, oval, spool, trim } from '../../kit/props/workshop';
import { all, parts, type Frame, type Part } from './model';
import { azure, blade, honey, ink, nut, path, red, rim, silver, type Host } from './sculpt';

// Height of the mechanical sockets, in the local frame of the double.
export const bottom = 10.6,
  length = 15,
  shoulder = bottom + length;
export const span = (id?: Part, pale = 0) => (id === 'short' ? 8.22 + 1.08 * pale : length);
export const depth = (id: Part) => (id === 'shallow' ? 0.43 : 1);
export const breadth = (id: Part) => (id === 'small' ? 0.64 : 1);
export const baseY = { foot: bottom - 4.8, trunk: bottom + length / 2, crown: shoulder };

function foot(parent: Host, id: Part) {
  const p = group(parent, 0, 4.8 * (1 - depth(id)));
  p.scale.y = depth(id);
  spool(p, 0x23695b, 0, 4.27, 0, 1.68, 1.28);
  rim(p, 4.76, 1.7, 0.29, brass);
  if (id === 'skate') {
    box(p, 0xef5e31, 0, 1.62, 0, 12.2, 3.04, 5.56, 0.78);
    box(p, brass, 0, 0.03, 0, 13.63, 0.72, 6.15, 0.33);
    for (const sign of [-1, 1]) {
      const wheel = group(p, sign * 4.14, -1.87, 2.12);
      hoop(wheel, ink, 0, 0, 0, 1.59, 0.66);
      spool(wheel, 0x2687b6, 0, 0, 0, 1.44, 0.88).rotation.x = Math.PI / 2;
      nut(wheel, 0, 0, 0.57, 0.75);
    }
  } else if (id === 'cup') {
    spool(p, silver, 0, 2, 0, 0.78, 4.6);
    spool(p, red, 0, 0.43, 0, 2.22, 2.9, 0.6);
    rim(p, 0.9, 1.97, 0.25, 0xf87449);
    spool(p, red, 0, -1.72, 0, 5.9, 3, 0.37);
    rim(p, -3.1, 5.84, 0.45, 0x761922);
    const plate = spool(p, silver, 0, -3.77, 0, 6.56, 0.62);
    plate.scale.z *= 0.69;
    nut(p, 0, 0.36, 1.96, 0.64);
  } else if (id === 'sponge') {
    box(p, 0xffc533, 0, -0.38, 0, 12.9, 7.8, 4.8, 1.45);
    for (let i = 0; i < 5; i++)
      for (let j = 0; j < 3; j++) {
        const u = (i * 17 + j * 7) % 11;
        const r = 0.34 + 0.043 * u;
        oval(p, 0xd3831b, i * 2.41 - 5.05 + u * 0.066, j * 2.16 - 2.61 + Math.sin(u) * 0.37, 2.37, r, r * 0.82, 0.13);
      }
    rim(p, 3.51, 1.51, 0.29, 0x88602d);
  } else {
    for (const s of [-1, 1])
      for (let i = 0; i < 3; i++) {
        const u = (i + 1) * 2.13;
        const line = [
          [0, 3.72, 0],
          [s * u * 0.45, 1.95 - i * 0.4, 0.47],
          [s * u * 0.73, -0.43, 0.14],
          [s * u, -3.42 + i * 0.44, 0.45],
          [s * (u + 0.3), -4.23 + i * 0.61, 0.3],
        ];
        path(p, i === 0 ? 0xffe49d : 0xf9c972, line, 0.44 - i * 0.065);
        for (const k of [-1, 1]) {
          const x = s * u * 0.73,
            y = -0.43;
          path(
            p,
            0xffdc94,
            [
              [x, y, 0.13],
              [x + k * 1.14, y - 0.94, 0.6],
              [x + k * 1.31, y - 1.94, 0.54],
            ],
            0.16
          );
        }
      }
    path(
      p,
      0xeab260,
      [
        [0, 3.91, 0],
        [-0.31, 0.3, 0.38],
        [0.34, -2.17, 0.41],
        [0.15, -4.1, 0.51],
      ],
      0.62
    );
  }
}

// A bent hose keeps a constant arc length. The water and the crown attach
// to the same tangent as the corrugations all the way through the fall.
export function along(u: number, fall: number, bean: boolean, height = length) {
  const a = fall * 2.18;
  const x = a < 0.0001 ? 0 : (height * (1 - Math.cos(u * a))) / a;
  const y = a < 0.0001 ? u * height : (height * Math.sin(u * a)) / a;
  const bend = bean ? 0.9 * Math.sin(Math.PI * u) * (1 - fall) : 0;
  return { x: x + bend, y: bottom + y, angle: -u * a };
}
function trunk(p: Host, id: Part) {
  const hose = id === 'hose',
    green = id === 'stem' || id === 'short';
  const n = hose ? 16 : 12;
  const height = span(id);
  const core = green ? 0x57bb48 : hose ? 0xe95b34 : silver;
  const segments = Array.from({ length: n }, (_, i) => {
    const g = group(p);
    spool(g, core, 0, 0, 0, green ? 1.31 : 1.46, height / n + 0.32);
    if (hose) rim(g, 0.02, 1.43, 0.25, 0x972b1e);
    if (green) oval(g, 0x9ed842, -0.66, 0, 1.065, 0.14, (height / n) * 0.75, 0.105);
    if (i === 0 || i === n - 1) {
      spool(g, green ? 0x287242 : ink, 0, 0, 0, 1.98, 1.46);
      rim(g, i ? -0.57 : 0.57, 1.91, 0.22, trim);
    } else if (!green && !hose && (i === 2 || i === n - 3)) {
      spool(g, silver, 0, 0, 0, 2.17, 1.65);
      nut(g, 0, 0, 2.11, 0.4);
    }
    return g;
  });
  if (!green && !hose)
    for (const s of [-1, 1]) {
      box(segments[n / 2], silver, s * 1.43, 0, 0, 0.32, 4.4, 1.32);
    }
  if (green) {
    const nub = group(segments[4], -1, 0.38, 0);
    spool(nub, 0x78b633, -0.74, 0.5, 0, 0.52, 1.9, 0.57).rotation.z = 0.86;
    rim(segments[7], 0.11, 1.31, 0.18, 0x438733);
  }
  return (fall: number, bean: boolean) => {
    for (let i = 0; i < n; i++) {
      const a = along(i / n, fall, bean, height),
        b = along((i + 1) / n, fall, bean, height);
      const q = segments[i];
      q.position.set((a.x + b.x) * 0.5, (a.y + b.y) * 0.5 - bottom - height / 2, 0);
      q.rotation.z = -Math.atan2(b.x - a.x, b.y - a.y);
    }
  };
}

function gildedFan(p: Host) {
  for (let i = 0; i < 9; i++) {
    const t = i / 8;
    const rib = group(p);
    rib.rotation.z = -0.4 + t * 1.12;
    const scale = 0.89 + 0.12 * Math.sin(t * Math.PI);
    oval(rib, i % 2 ? brass : honey, 5.7 * scale, 0, -0.2 * i, 5.4 * scale, 0.91, 0.36);
    oval(rib, trim, 8.69 * scale, 0, -0.2 * i + 0.34, 0.32, 0.32, 0.15);
  }
}
function crown(p: Host, id: Part) {
  const golden = id === 'fan',
    plastic = id === 'plastic';
  const material = new T.MeshStandardMaterial({ color: 0x45c56b, metalness: 0.26, roughness: 0.15, side: T.DoubleSide });
  const leaves = [-1, 1].map(s => {
    const g = group(p, 0.65 * s, 0, 0);
    g.scale.x = s * breadth(id);
    if (golden) gildedFan(g);
    else if (plastic) {
      blade(g, material, 11.32, 3.05, false);
      box(g, 0x206750, 4.75, 1.25, 1.04, 8.6, 0.31, 0.42, 0.12);
      for (const x of [3, 7.5]) nut(g, x, 1.25, 1.26, 0.5, silver);
      oval(g, 0xd6fff0, 5.38, 3.37, 0.75, 2.18, 0.23, 0.29).rotation.z = 0.085;
    } else blade(g, s < 0 ? 0x46b139 : 0x85c42f, 11.32, 3.05);
    const extra = blade(g, 0x48a343, 7.49, 2.33);
    extra.rotation.z = -0.54;
    extra.position.z = -0.87;
    return { s, g, extra };
  });
  const painted: { mat: T.MeshStandardMaterial; color: T.Color }[] = [];
  if (!golden && !plastic)
    p.traverse(el => {
      if (el instanceof T.Mesh && el.material instanceof T.MeshStandardMaterial && el.material.side === T.DoubleSide)
        painted.push({ mat: el.material, color: el.material.color.clone() });
    });
  const cream = new T.Color(0xd9cf75);
  const base = spool(p, 0x295c4d, 0, 0, 0, 2.07, 2.69);
  base.rotation.x = 0.12;
  rim(p, -1.1, 2.09, 0.23, trim);
  nut(p, 0, 0, 2.02, 1.01, brass);
  return (t: number, dry: number, bean: boolean, wind: number, pale: number) => {
    for (const a of painted) a.mat.color.copy(a.color).lerp(cream, pale * 0.95);
    for (const { g, s, extra } of leaves) {
      extra.visible = bean && !golden && !plastic;
      g.rotation.z =
        s * ((golden ? 0.03 : plastic ? 0.11 : 0.13) - dry * 1.04 + Math.sin(3.5 * t + s * 1.42) * 0.029) +
        wind * Math.sin(21 * t + s) * (bean && id === 'leaves' ? 0.48 : 0.19);
      g.rotation.y = s * 0.11;
      g.scale.y = (bean ? 0.86 : 1) * breadth(id);
    }
  };
}

export function stock(world: Host, ids: Part[] = all) {
  return ids.map(id => {
    const root = group(world),
      site = parts[id];
    if (site === 'foot') foot(root, id);
    const bend = site === 'trunk' ? trunk(root, id) : undefined;
    const leaf = site === 'crown' ? crown(root, id) : undefined;
    const wet = id === 'sponge' ? group(root) : undefined;
    if (wet)
      for (let i = 0; i < 5; i++) {
        oval(wet, azure, (i - 2) * 2.21, -3.4 + (i % 2) * 1.12, 2.55, 0.46, 0.51, 0.16);
      }
    const stub = group(root);
    if (site === 'trunk') {
      hoop(stub, brass, 0, 0, 0, 1.54, 0.27).rotation.x = Math.PI / 2;
      stub.visible = id === 'steel';
    }
    return {
      id,
      root,
      site,
      pose(t: number, bean: boolean, f?: Frame) {
        if (wet) wet.visible = !!f && f.t > 0.22;
        bend?.(f?.fall ?? 0, bean);
        leaf?.(t, f?.dry ?? 0, bean, f?.wind ?? 0, f?.pale ?? 0);
      },
    };
  });
}
