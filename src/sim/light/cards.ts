import type { Point } from '../beam';
import type { Piece } from './optics';

function circle(r: number, start: number, end: number, n: number, h: number) {
  return Array.from({ length: n + 1 }, (_, i) => {
    const k = start + ((end - start) * i) / n;
    return [r * Math.cos(k), h + r * Math.sin(k)];
  });
}

// Profile units and the pivot are shared with the cut-out atlas. The
// brass foot below each mounted shape holds a clear support.
export const shapes = {
  disc: circle(77, 0, 2 * Math.PI, 64, 171).slice(0, -1),
  spire: [
    [-72, 92],
    [-72, 150],
    [-39, 177],
    [0, 254],
    [39, 177],
    [72, 150],
    [72, 92],
  ],
  fork: [
    [-76, 90],
    [-76, 249],
    [-30, 249],
    [-30, 172],
    [28, 172],
    [28, 249],
    [76, 249],
    [76, 90],
  ],
  arch: [
    [-75, 91],
    ...circle(75, Math.PI, 0, 24, 178),
    [75, 91],
    [36, 91],
    ...circle(36, 0, Math.PI, 16, 172),
    [-36, 91],
  ],
};
export type Card = keyof typeof shapes;
export function card(name: Card, d: number, z: number, scale: number, yaw?: number): Piece {
  return { sprite: 'cut-' + name, d, z, scale, outline: shapes[name], opacity: 0.99, yaw };
}

// Projection of a convex solid is the hull of its projected vertices.
// In particular a disc turned 90° still has two sides a finite distance apart.
export function hull(points: Point[]) {
  const ordered = points.slice().sort((a, b) => a.x - b.x || a.y - b.y);
  function chain(list: Point[]) {
    const out: Point[] = [];
    for (const p of list) {
      while (out.length > 1) {
        const b = out[out.length - 1],
          a = out[out.length - 2];
        if ((b.x - a.x) * (p.y - a.y) > (b.y - a.y) * (p.x - a.x)) break;
        out.pop();
      }
      out.push(p);
    }
    out.pop();
    return out;
  }
  return [...chain(ordered), ...chain(ordered.reverse())];
}
export const selection = [card('disc', 355, 0, 0.93), card('spire', 355, 0, 0.71), card('fork', 355, 0, 1.06)];
export const materials = ['opaque', 'frost', 'glass'] as const;
export const densities = [0.99, 0.46, 0.072];
export function materialOf(p: Piece) {
  return materials.findIndex((x) => p.sprite.endsWith('-' + x));
}
export function setMaterial(p: Piece, i: number) {
  p.sprite = p.sprite.split('-')[0] + '-' + materials[i];
  p.opacity = densities[i];
}
