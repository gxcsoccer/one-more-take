import { box, brass, group, hoop, oval, spool, trim } from '../../kit/props/workshop';
import { all, parts, type Frame, type Part } from './model';
import { azure, blade, honey, ink, nut, path, red, rim, silver, type Host } from './sculpt';

// Height of the mechanical sockets, in the local frame of the double.
export const bottom = 10.6,
  length = 15,
  shoulder = bottom + length;
export const baseY = { foot: bottom - 4.8, trunk: bottom + length / 2, crown: shoulder };

function foot(p: Host, id: Part) {
  spool(p, 0x23695b, 0, 4.27, 0, 1.68, 1.28);
  rim(p, 4.76, 1.7, 0.29, brass);
  if (id === 'cup') {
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
export function along(u: number, fall: number, bean: boolean) {
  const a = fall * 2.18;
  const x = a < 0.0001 ? 0 : (length * (1 - Math.cos(u * a))) / a;
  const y = a < 0.0001 ? u * length : (length * Math.sin(u * a)) / a;
  const bend = bean ? 0.9 * Math.sin(Math.PI * u) * (1 - fall) : 0;
  return { x: x + bend, y: bottom + y, angle: -u * a };
}
function trunk(p: Host, id: Part) {
  const hose = id === 'hose',
    green = id === 'stem';
  const n = hose ? 16 : 12;
  const core = green ? 0x57bb48 : hose ? 0xe95b34 : silver;
  const segments = Array.from({ length: n }, (_, i) => {
    const g = group(p);
    spool(g, core, 0, 0, 0, green ? 1.31 : 1.46, length / n + 0.32);
    if (hose) rim(g, 0.02, 1.43, 0.25, 0x972b1e);
    if (green) oval(g, 0x9ed842, -0.66, 0, 1.065, 0.14, (length / n) * 0.75, 0.105);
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
      const a = along(i / n, fall, bean),
        b = along((i + 1) / n, fall, bean);
      const q = segments[i];
      q.position.set((a.x + b.x) * 0.5, (a.y + b.y) * 0.5 - baseY.trunk, 0);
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
  const golden = id === 'fan';
  const leaves = [-1, 1].map(s => {
    const g = group(p, 0.65 * s, 0, 0);
    g.scale.x = s;
    if (golden) gildedFan(g);
    else blade(g, s < 0 ? 0x46b139 : 0x85c42f, 11.32, 3.05);
    const extra = blade(g, 0x48a343, 7.49, 2.33);
    extra.rotation.z = -0.54;
    extra.position.z = -0.87;
    return { s, g, extra };
  });
  if (id === 'shade') {
    const hood = group(p, 0, 1.15, -0.43);
    hood.name = 'Blackout';
    for (const s of [-1, 1]) {
      const half = group(hood, s * 8.25, 5.12, 0.4);
      half.rotation.z = s * 0.074;
      box(half, 0x201d32, 0, 0, 0, 10.12, 0.88, 7.23, 0.38);
      for (let i = -2; i <= 2; i++) {
        box(half, i % 2 ? 0x463653 : 0x241e35, i * 1.99, -0.64, 3.53, 2.02, 1.5, 0.5, 0.18);
        oval(half, 0x342342, i * 1.99, -1.37, 3.53, 1.02, 0.64, 0.3);
      }
      box(half, brass, 0, 0.32, 3.7, 10.19, 0.41, 0.35);
      path(
        hood,
        ink,
        [
          [s, 0, -1],
          [s * 3.53, 4.4, -1],
          [s * 7, 5.32, -1],
        ],
        0.22
      );
    }
  }
  const base = spool(p, 0x295c4d, 0, 0, 0, 2.07, 2.69);
  base.rotation.x = 0.12;
  rim(p, -1.1, 2.09, 0.23, trim);
  nut(p, 0, 0, 2.02, 1.01, brass);
  return (t: number, dry: number, bean: boolean, wind: number) => {
    for (const { g, s, extra } of leaves) {
      extra.visible = bean && !golden;
      g.rotation.z =
        s * ((golden ? 0.03 : id === 'shade' ? -0.09 : 0.13) - dry * 1.04 + Math.sin(3.5 * t + s * 1.42) * 0.029) +
        wind * Math.sin(21 * t + s) * 0.19;
      g.rotation.y = s * 0.11;
      g.scale.y = bean ? 0.86 : 1;
    }
  };
}

export function stock(world: Host) {
  return all.map(id => {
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
      hood: root.getObjectByName('Blackout'),
      pose(t: number, bean: boolean, f?: Frame) {
        if (wet) wet.visible = !!f && f.t > 0.22;
        bend?.(f?.fall ?? 0, bean);
        leaf?.(t, f?.dry ?? 0, bean, f?.wind ?? 0);
      },
    };
  });
}
