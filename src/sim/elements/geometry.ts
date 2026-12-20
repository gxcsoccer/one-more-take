import { type Point, clamp } from './lab';

export type Profile = Point[];
// The art manifest is also the geometry source. A table can be supplied
// by a test or by the kit loader without loading a single bitmap here.
export type Geometry = Record<
  string,
  { w: number; h: number; profile?: number[][]; lip?: number[] | number; inside?: number[] }
>;
export function profile(g: Geometry, id: string): Profile {
  const shape = g[id]?.profile;
  if (!shape || shape.length < 3) throw RangeError('Missing profile for ' + id);
  return shape.map(([x, y]) => ({ x, y }));
}
export function rotate(p: Point, angle: number) {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  return { x: p.x * c - p.y * s, y: p.x * s + p.y * c };
}
export function area(poly: Profile) {
  let d = 0;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i],
      b = poly[(i + 1) % poly.length];
    d += a.x * b.y - a.y * b.x;
  }
  return Math.abs(d) * 0.5;
}
// All three apertures are convex. Check every incoming vertex against
// every edge normal, in the same units as the printed cutout.
export function fits(piece: Profile, hole: Profile, clearance = 1.5) {
  if (piece.length < 3 || hole.length < 3) return false;
  for (let i = 0; i < hole.length; i++) {
    const a = hole[i],
      b = hole[(i + 1) % hole.length],
      dx = b.x - a.x,
      dy = b.y - a.y;
    for (const q of piece) if (dx * (q.y - a.y) - dy * (q.x - a.x) < -clearance * Math.hypot(dx, dy)) return false;
  }
  return true;
}

// Clip at a horizontal line in world space. Keeping the water on the
// y-positive side works at every orientation, including past vertical.
export function below(poly: Profile, level: number) {
  const result: Profile = [];
  let last = poly[poly.length - 1];
  for (const p of poly) {
    if (last.y < level !== p.y < level) {
      const u = (level - last.y) / (p.y - last.y);
      result.push({ x: last.x + u * (p.x - last.x), y: level });
    }
    if (p.y >= level) result.push(p);
    last = p;
  }
  return result;
}
export function surface(poly: Profile, volume: number) {
  let lo = Infinity,
    hi = -Infinity;
  for (const p of poly) {
    lo = Math.min(lo, p.y);
    hi = Math.max(hi, p.y);
  }
  const target = clamp(volume, 0, area(poly));
  if (!target) return hi;
  for (let n = 0; n < 24; n++) {
    const mid = (lo + hi) * 0.5;
    if (area(below(poly, mid)) > target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) * 0.5;
}
