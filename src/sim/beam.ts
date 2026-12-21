export type Point = { x: number; y: number };
export interface Bounds {
  left: number;
  right: number;
  bottom: number;
  top: number;
}

export function bounded(p: Point, b: Bounds) {
  return { x: Math.min(b.right, Math.max(b.left, p.x)), y: Math.min(b.top, Math.max(b.bottom, p.y)) };
}

export const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);

export function inBeam(source: Point, aim: Point, object: Point, halfAngle: number) {
  const dot = (object.x - source.x) * (aim.x - source.x) + (object.y - source.y) * (aim.y - source.y);
  return dot / ((distance(source, aim) || 1) * (distance(source, object) || 1)) >= Math.cos(halfAngle);
}
