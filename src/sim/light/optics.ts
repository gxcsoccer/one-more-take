import { hull } from './cards';
import type { Point } from '../beam';

export const width = 318,
  height = 400;
export const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(x, b));
export function ease(t: number) {
  const k = clamp(t);
  return k * k * (3 - 2 * k);
}

// d runs towards the screen, z across it, h up from the table. Only the
// renderer knows the oblique view. Shadow coordinates are wall-local (z,h).
export interface Position {
  d: number;
  z: number;
}
export interface Source extends Position {
  h: number;
  size?: number;
}
export interface Piece extends Position {
  outline: number[][];
  opacity: number;
  sprite: string;
  scale: number;
  lift?: number;
  yaw?: number;
}
export interface Frame {
  lamp: Source;
  screen: number;
  pieces: Piece[];
}
export interface Cast {
  shape: Point[];
  shadow: Point[];
  opacity: number;
  blur: number;
  facets?: Point[][];
  rays?: { d: number; through: Point; end: Point }[];
}
export const post = [
  [-29, 0],
  [-29, 202],
  [-21, 215],
  [21, 215],
  [29, 202],
  [29, 0],
];

export function cast({ lamp, screen }: Frame, piece: Piece): Cast {
  const a = piece.d - lamp.d,
    b = screen - piece.d;
  if (a <= 0 || b <= 0) throw new RangeError('The card must stand between lamp and screen');
  const shape = piece.outline.map(([x, y]) => ({
    x: piece.z + x * piece.scale,
    y: y * piece.scale + (piece.lift ?? 0),
  }));
  if (piece.yaw !== undefined) {
    const sine = Math.sin(piece.yaw),
      cosine = Math.cos(piece.yaw);
    const rays = [-4, 4].flatMap((side) =>
      piece.outline.map(([u, v]) => {
        const d = piece.d + piece.scale * (sine * u + cosine * side);
        const through = {
          x: piece.z + piece.scale * (cosine * u - sine * side),
          y: piece.scale * v + (piece.lift ?? 0),
        };
        const k = (screen - lamp.d) / (d - lamp.d);
        return { d, through, end: { x: lamp.z + (through.x - lamp.z) * k, y: lamp.h + (through.y - lamp.h) * k } };
      })
    );
    const points = rays.map((q) => q.end),
      front = points.slice(0, shape.length),
      back = points.slice(shape.length);
    const common = { shape, rays, opacity: piece.opacity, blur: Math.min(5, (1.6 * b) / a) };
    if (piece.sprite === 'cut-disc') return { ...common, shadow: hull(points) };
    // Both faces and all edge strips, including the inside of the fork.
    const facets = [
      front,
      back,
      ...front.map((p, i) => {
        const j = (i + 1) % front.length;
        return [p, front[j], back[j], back[i]];
      }),
    ];
    return { ...common, shadow: front, facets };
  }
  const magnification = (a + b) / a;
  const shadow = shape.map((q) => ({
    x: lamp.z + (q.x - lamp.z) * magnification,
    y: lamp.h + (q.y - lamp.h) * magnification,
  }));
  return { shape, shadow, opacity: piece.opacity, blur: Math.min(5, 1.6 * (magnification - 1)) };
}
export function shadowHeight(c: Cast) {
  return Math.min(height, Math.max(...c.shadow.map((q) => q.y))) - Math.max(0, Math.min(...c.shadow.map((q) => q.y)));
}
export function project(frame: Frame) {
  return frame.pieces.map((piece) => cast(frame, piece));
}

// Sample solid silhouettes only, on the same finite screen as the picture.
// Even-odd scanlines preserve concave cut-outs. Each layer transmits the
// light left by earlier pieces, so two frosted pieces still pass light.
const cell = 2,
  columns = width / cell,
  rows = height / cell;
export const mask = () => new Uint8Array(columns * rows);
export function expose(shapes: Cast[], out = mask()) {
  out.fill(0);
  const hits: number[] = [];
  for (const { shadow, facets, opacity } of shapes)
    for (const p of facets ?? [shadow]) {
      for (let j = 0; j < rows; j++) {
        const y = (j + 0.5) * cell;
        hits.length = 0;
        for (let k = 0; k < p.length; k++) {
          const a = p[k],
            b = p[(k + 1) % p.length];
          if (a.y > y !== b.y > y) hits.push(a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y));
        }
        hits.sort((a, b) => a - b);
        for (let k = 0; k + 1 < hits.length; k += 2) {
          const x0 = Math.max(0, Math.ceil((hits[k] + width / 2) / cell - 0.5));
          const x1 = Math.min(columns, Math.ceil((hits[k + 1] + width / 2) / cell - 0.5));
          for (let i = j * columns + x0; i < j * columns + x1; i++) {
            // Facets are different faces of the same opaque card.
            if (facets) out[i] = Math.round(255 * opacity);
            else out[i] += Math.round((255 - out[i]) * opacity);
          }
        }
      }
    }
  return out;
}
export function match(a: Uint8Array, b: Uint8Array, materials = false) {
  if (!materials) {
    let both = 0,
      either = 0;
    for (let i = 0; i < a.length; i++) {
      if (a[i] && b[i]) both++;
      if (a[i] || b[i]) either++;
    }
    return either ? both / either : 0;
  }
  let shared = 0,
    total = 0;
  for (let i = 0; i < a.length; i++) {
    shared += Math.min(a[i], b[i]);
    total += Math.max(a[i], b[i]);
  }
  return total ? shared / total : 0;
}
