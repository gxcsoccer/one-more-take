import { Vector3 } from 'three';
import { mounted, parts, slots, type Board, type Part, type Point, type Slot } from './model';

const eye = { x: 0, y: 65, z: 300 };
const cy = 12.2;
export const view = (aspect: number) => ({
  pos: eye,
  width: Math.max(102.4, 76.8 * aspect),
  height: Math.max(76.8, 102.4 / aspect),
  centreY: cy,
});
export const scale = () => Math.min(innerWidth / 1024, innerHeight / 768);
export function onBoard(x: number, y: number) {
  return { x: 512 + (x - innerWidth / 2) / scale(), y: 384 + (y - innerHeight / 2) / scale() };
}
export function screen(p: Point) {
  return { x: (p.x - 512) * scale() + innerWidth / 2, y: (p.y - 384) * scale() + innerHeight / 2 };
}
export function front(x: number, y: number, z: number) {
  const k = 1 - z / eye.z;
  return new Vector3(((x - 512) * k) / 10, eye.y + (cy + (384 - y) / 10 - eye.y) * k, z);
}

export const mark: Record<Slot, Point> = {
  foot: { x: 512, y: 462 },
  trunk: { x: 512, y: 344 },
  crown: { x: 512, y: 242 },
};
export const seats = slots.map(site => ({ site, at: mark[site] }));
export const pocket = (b: Board, i: number) => ({
  x: 512 + (i - (b.tray.length - 1) / 2) * (b.level === 4 ? 108 : 253),
  y: 582,
});
export const grips = (b: Board) =>
  b.tray.map((prop, i) => ({ prop, at: mounted(b, prop) ? mark[parts[prop]] : pocket(b, i) }));
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export function seatAt(p: Point) {
  const s = seats.find(
    ({ site, at }) =>
      Math.abs(p.x - at.x) < (site === 'trunk' ? 86 : 133) &&
      p.y >= (site === 'foot' ? 405 : site === 'trunk' ? 293 : 100) &&
      p.y < (site === 'foot' ? 530 : site === 'trunk' ? 405 : 293)
  );
  return s?.site;
}
export function propAt(b: Board, p: Point): Part | undefined {
  const slot = seatAt(p);
  if (slot && b.fit[slot] && b.tray.includes(b.fit[slot]!)) return b.fit[slot];
  if (p.y < 530 || p.y >= 662) return;
  const i = b.tray.findIndex((id, j) => !mounted(b, id) && Math.abs(p.x - pocket(b, j).x) < (b.level === 4 ? 54 : 112));
  return b.tray[i];
}
