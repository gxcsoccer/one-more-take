import { Vector3 } from 'three';
import { aim, choices, targets, tools, type Care, type Target, type Tool } from './care';
import {
  all,
  fit,
  mounted,
  open,
  parts,
  slots,
  smooth,
  windowed,
  type Frame,
  type Level,
  type Board,
  type Part,
  type Point,
  type Slot,
} from './model';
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

export function lensAt(f: Frame) {
  if (f.lesson === 'foot') return { x: 289, y: 369 };
  if (f.entry.level === 5) return { x: 260, y: 320 };
  return { x: 283, y: f.lesson === 'trunk' || f.entry.trunk === 'short' ? 299 : 251 };
}
export const mark: Record<Slot, Point> = {
  foot: { x: 512, y: 462 },
  trunk: { x: 512, y: 344 },
  crown: { x: 512, y: 242 },
};

const low = { foot: mark.foot, trunk: { x: 512, y: 373 }, crown: { x: 512, y: 287 } };
export const centre = (b: Board) => (b.fit.trunk === 'short' ? low : mark);
export const targetAt: Record<Target, Point> = {
  leaf: { x: 429, y: 328 },
  soil: { x: 512, y: 448 },
  floor: { x: 886, y: 472 },
  face: { x: 514, y: 229 },
  left: { x: 248, y: 343 },
  right: { x: 774, y: 343 },
  off: { x: 903, y: 340 },
};
export const aimAt = (site: Target, tool?: Item) =>
  tool === 'lamp' && site === 'leaf' ? { x: 609, y: 326 } : targetAt[site];
export function seats(b: SetUp, id?: Item): { site: Place; at: Point }[] {
  if (b.level === 7) return (id && isTool(id) ? choices(id) : targets).map(site => ({ site, at: aimAt(site, id) }));
  return slots.filter(site => open(b.level, site)).map(site => ({ site, at: centre(b)[site] }));
}
export function toolAt(tool: Tool, site: Target): Point {
  if (tool === 'screen') return targetAt[site];
  if (tool === 'lamp') return { x: 688, y: site === 'face' ? 218 : site === 'soil' ? 354 : 247 };
  return site === 'soil' ? { x: 393, y: 365 } : site === 'floor' ? { x: 951, y: 419 } : { x: 351, y: 247 };
}
export const spacing = (b: SetUp) => (b.level === 4 ? 218 : b.tray.length === 6 ? 151 : 253);
export function pocket(b: SetUp, i: number) {
  const gap = b.level === 4 ? 60 : b.level >= 5 && b.level <= 6 ? 25 : 0;
  const size = b.level >= 4 && b.level <= 6 ? 2 : 3;
  const offset = Math.floor(i / size) - (b.tray.length / size - 1) / 2;
  return { x: 512 + (i - (b.tray.length - 1) / 2) * spacing(b) + offset * gap, y: 582 };
}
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
    if (p.y < (id === 'screen' ? 105 : 152) || p.y >= 530 || p.x < 0 || p.x > 1024) return;
    if (id === 'screen') return p.x < 467 ? 'left' : p.x > 557 ? 'right' : undefined;
    if (id === 'lamp' && Math.abs(p.x - 903) < 78 && Math.abs(p.y - 340) < 60) return 'off';
    if (id === 'can' && p.y >= 405 && (p.x > 665 || p.x < 355)) return 'floor';
    if (Math.abs(p.x - 512) > 174) return;
    if (p.y >= 389 && Math.abs(p.x - 512) < 127) return 'soil';
    if (p.y < 278 && Math.abs(p.x - 514) < 97) return id === 'lamp' ? 'face' : undefined;
    if (p.y >= 274 && p.y < 393) return 'leaf';
    return;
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

// Frame only the set during a change of location. The camera always
// settles into its original projection before the child can pick up a prop.
export const changeTime = 2.26;
export function arrival(level: Level, t: number) {
  const zoom = windowed(t, 0, changeTime, 0.68);
  const focus =
    level === 4
      ? { x: -32, y: 12, power: 0.21 }
      : level === 5
        ? { x: -2, y: 23, power: 0.55 }
        : { x: 0, y: 7, power: 0.88 };
  const k = 1 / (1 + focus.power * zoom);
  return {
    roll: level === 5 ? smooth(t, 0, 1.28) : level === 6 ? smooth(t, 0, 0.84) : 1,
    lever: smooth(t, 0.21, 1.55),
    sides: smooth(t, 1.96, changeTime),
    zoom,
    view: (aspect: number) => {
      const rest = view(aspect);
      return {
        ...rest,
        width: rest.width * k,
        height: rest.height * k,
        centreX: focus.x * (1 - k),
        centreY: cy + (focus.y - cy) * (1 - k),
      };
    },
  };
}
