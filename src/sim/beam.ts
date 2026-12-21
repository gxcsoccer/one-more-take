import type { Vec3 } from './light';

export type Point = { x: number; y: number };
export interface Bounds { left: number; right: number; bottom: number; top: number }

export function bounded(p: Point, b: Bounds) {
  return { x: Math.min(b.right, Math.max(b.left, p.x)), y: Math.min(b.top, Math.max(b.bottom, p.y)) };
}

export const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);
const dot = (a: Vec3, b: Vec3) => a.x * b.x + a.y * b.y + a.z * b.z;

export function direction(a: Vec3, b: Vec3) {
  const x = b.x - a.x, y = b.y - a.y, z = b.z - a.z;
  const length = Math.hypot(x, y, z) || 1;
  return { x: x / length, y: y / length, z: z / length };
}

/** At the mirror the normal bisects the rays towards the lamp and the image point. */
export function mirrorNormal(source: Vec3, mirror: Vec3, goal: Vec3) {
  const a = direction(mirror, source), b = direction(mirror, goal);
  return direction({ x: 0, y: 0, z: 0 }, { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z });
}

export function reflect(incident: Vec3, normal: Vec3) {
  const k = 2 * dot(incident, normal);
  return { x: incident.x - k * normal.x, y: incident.y - k * normal.y, z: incident.z - k * normal.z };
}

/** Where a ray from a lamp first meets an opaque vertical flag at x. */
export function intercept(a: Vec3, b: Vec3, flag: { x: number; height: number; near: number; far: number }) {
  if (a.x === b.x) return;
  const t = (flag.x - a.x) / (b.x - a.x);
  const y = a.y + (b.y - a.y) * t, z = a.z + (b.z - a.z) * t;
  if (t > 0 && t < 1 && y >= 0 && y <= flag.height && z >= flag.near && z <= flag.far)
    return { x: flag.x, y, z };
}

/** The same angular aperture goes to the spot light and the light meter. */
export function inBeam(source: Vec3 | Point, aim: Vec3 | Point, object: Vec3 | Point, halfAngle: number) {
  if ('z' in source && 'z' in aim && 'z' in object)
    return dot(direction(source, aim), direction(source, object)) >= Math.cos(halfAngle);
  // Light uses the same aperture on a flat board.
  const planar = (object.x - source.x) * (aim.x - source.x) + (object.y - source.y) * (aim.y - source.y);
  return planar / ((distance(source, aim) || 1) * (distance(source, object) || 1)) >= Math.cos(halfAngle);
}
