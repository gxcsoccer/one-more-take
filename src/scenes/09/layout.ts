import { Vector3 } from 'three';
import { aim, choices, targets, tools, type Care, type Target, type Tool } from './care';
import { all, fit, mounted, open, parts, slots, type Board, type Part, type Point, type Slot } from './model';
export type SetUp = Board | Care;
export type Item = Part | Tool;
export type Place = Slot | Target;
export interface Drag {
  prop: Item;
  at: Point;
}
export const items = [...all, ...tools];
export function isTool(item: Item): item is Tool {
  return tools.some(x => x === item);
}
export const installed = (b: SetUp, id: Item) =>
  b.level === 7 ? isTool(id) && !!b.fit[id] : !isTool(id) && mounted(b, id);
export function placeItem(b: SetUp, id: Item, site?: Place | 'tray') {
  if (site === undefined) return false;
  if (b.level === 7) return isTool(id) && isAim(site) && aim(b, id, site);
  return !isTool(id) && isSlot(site) && fit(b, id, site);
}
const isAim = (s: Place | 'tray'): s is Target | 'tray' => s === 'tray' || targets.some(k => s === k);
const isSlot = (s: Place | 'tray'): s is Slot | 'tray' => s === 'tray' || slots.some(k => s === k);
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

const low = { foot: mark.foot, trunk: { x: 512, y: 373 }, crown: { x: 512, y: 287 } };
export const centre = (b: Board) => (b.fit.trunk === 'short' ? low : mark);
export const targetAt: Record<Target, Point> = {
  leaf: { x: 428, y: 283 },
  soil: { x: 512, y: 425 },
  left: { x: 294, y: 322 },
  right: { x: 700, y: 322 },
};
export function seats(b: SetUp, id?: Item): { site: Place; at: Point }[] {
  if (b.level === 7)
    return (id && isTool(id) ? choices(id) : targets).map(site => ({
      site,
      at: id === 'lamp' && site === 'leaf' ? { x: 621, y: 287 } : targetAt[site],
    }));
  return slots.filter(site => open(b.level, site)).map(site => ({ site, at: centre(b)[site] }));
}
export function toolAt(tool: Tool, site: Target): Point {
  if (tool === 'screen') return targetAt[site];
  if (tool === 'lamp') return { x: 799, y: site === 'soil' ? 426 : 267 };
  return site === 'soil' ? { x: 373, y: 329 } : { x: 331, y: 223 };
}
export const spacing = (b: SetUp) => Math.min(253, 972 / b.tray.length);
export const pocket = (b: SetUp, i: number) => ({ x: 512 + (i - (b.tray.length - 1) / 2) * spacing(b), y: 582 });
export const grips = (b: SetUp) =>
  b.tray.map((prop, i) => ({
    prop,
    at: !installed(b, prop)
      ? pocket(b, i)
      : b.level === 7 && isTool(prop)
        ? toolAt(prop, b.fit[prop]!)
        : centre(b as Board)[parts[prop as Part]],
  }));
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export function seatAt(p: Point, b: SetUp, id?: Item): Place | undefined {
  if (b.level === 7) {
    if (p.y < 95 || p.y >= 530 || p.x < 12 || p.x > 1012) return;
    if (id === 'screen') return p.x < 450 ? 'left' : p.x > 574 ? 'right' : undefined;
    if (Math.abs(p.x - 512) > 192) return;
    return p.y >= 374 ? (Math.abs(p.x - 512) < 136 ? 'soil' : undefined) : 'leaf';
  }
  const split = b.fit.trunk === 'short' ? 331 : 293;
  const slot = p.y >= 414 ? 'foot' : p.y >= split ? 'trunk' : 'crown';
  if (p.y < 100 || p.y >= 530 || Math.abs(p.x - 512) > (slot === 'trunk' ? 91 : 133)) return;
  return slot;
}
export function propAt(b: SetUp, p: Point): Item | undefined {
  if (p.y >= 530 && p.y < 662) {
    const i = b.tray.findIndex(
      (id, j) => (b.level === 7 || !installed(b, id)) && Math.abs(p.x - pocket(b, j).x) < Math.min(spacing(b) * 0.5, 114)
    );
    return b.tray[i];
  }
  if (b.level === 7) {
    return grips(b).find(
      ({ at, prop }) =>
        installed(b, prop) && Math.abs(at.x - p.x) < 53 && Math.abs(at.y - p.y) < (prop === 'screen' ? 150 : 48)
    )?.prop;
  }
  const slot = seatAt(p, b) as Slot | undefined;
  if (slot && b.fit[slot] && b.tray.includes(b.fit[slot]!)) return b.fit[slot];
}
