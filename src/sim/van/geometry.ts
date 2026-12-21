// Rigid profiles and vessel sections from feat/elements (1f52e17).
export interface Point {
  x: number;
  y: number;
}
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));

export type Profile = Point[];
export function rotate(p: Point, angle: number) {
  const c = Math.cos(angle),
    s = Math.sin(angle);
  return { x: p.x * c - p.y * s, y: p.x * s + p.y * c };
}
// The cutouts are convex. Check every incoming vertex against
// every edge normal, in the same units as the printed cutout.
export function fits(piece: Profile, hole: Profile, clearance: number) {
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

export const smooth = (f: number) => {
  const u = clamp(f);
  return u * u * (3 - 2 * u);
};
