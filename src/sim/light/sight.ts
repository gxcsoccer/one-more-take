import { bounded, distance, inBeam, type Point } from '../beam';
import { clamp } from './optics';
import { Run, dt, type Plan } from './run';

export interface Rect extends Point {
  w: number;
  h: number;
}
export type Tool = 'lamp' | 'gate' | 'shield';
export interface Room {
  lamp: Point;
  eye: Point;
  gate: Point & { scale: number };
  shield?: Rect;
  photo?: Point;
  sweep?: number;
}
export interface Subject extends Point {
  kind: 'vessel' | 'sphere' | 'bulb' | 'display';
}
export interface Route {
  tools: Tool[];
  start: Room;
  targets: Subject[];
  demo: Point[];
}
export interface SightLevel extends Plan<Route> {
  sight: true;
}
export const isEmitter = (q: Subject) => q.kind === 'bulb' || q.kind === 'display';
export const angle = (r: Room) => ((r.photo ? -30 : -46) * Math.PI) / 180 + (r.sweep ?? 0);
export const half = (r: Room) => (r.photo ? (57 * Math.PI) / 180 : (36 * Math.PI) / 180);
export const photoRadius = 36;
const reach = 1420;
const polar = (a: Point, theta: number, length = 1) => ({
  x: a.x + Math.cos(theta) * length,
  y: a.y + Math.sin(theta) * length,
});
const point = (p: Point) => ({ ...p, z: 0 });
const door = [
  [-207, -291, 140, 291],
  [67, -291, 140, 291],
  [-67, -291, 134, 94],
];

export function walls(r: Room) {
  const { x, y, scale: k } = r.gate;
  const out = door.map(([u, v, w, h]) => ({ x: x + u * k, y: y + v * k, w: w * k, h: h * k }));
  if (r.shield) out.push(r.shield);
  return out;
}

// The first hit on the closed segment, with parallel and grazing rays
// handled explicitly. Gate jambs and the lintel are separate solids.
export function fraction(a: Point, b: Point, box: Rect, pad = 0) {
  let lo = 0,
    hi = 1;
  for (const axis of ['x', 'y'] as const) {
    const step = b[axis] - a[axis],
      start = box[axis] - pad - a[axis],
      end = start + (axis === 'x' ? box.w : box.h) + 2 * pad;
    if (Math.abs(step) < 1e-10) {
      if (start > 0 || end < 0) return Infinity;
      continue;
    }
    const u = start / step,
      v = end / step;
    lo = Math.max(lo, Math.min(u, v));
    hi = Math.min(hi, Math.max(u, v));
    if (hi < lo) return Infinity;
  }
  return lo;
}
export function stop(a: Point, b: Point, blocks: Rect[], pad = 0) {
  let t = Infinity;
  for (const box of blocks) t = Math.min(t, fraction(a, b, box, pad));
  if (t <= 1) return { x: a.x + t * (b.x - a.x), y: a.y + t * (b.y - a.y) };
}
export function lineOfSight(r: Room, q: Subject, blocks = walls(r), pad = 0) {
  const l = r.lamp;
  const self = isEmitter(q);
  const inCone =
    self || inBeam(point(l), point(polar(l, angle(r))), point(q), half(r) - Math.atan2(pad, distance(l, q)));
  const incoming = self || !inCone ? undefined : stop(l, q, blocks, pad);
  const reflected = stop(q, r.eye, blocks, pad);
  const lit = inCone && !incoming;
  return { lit, seen: lit && !reflected, self, incoming, reflected };
}

// The visible region changes only at a corner or the two beam limits.
// Cast just to either side of each corner to keep the jambs sharp.
export function lightPolygon(r: Room, blocks = walls(r)) {
  const l = r.lamp,
    left = angle(r) - half(r),
    right = angle(r) + half(r),
    angles = [left, right];
  for (const b of blocks)
    for (const x of [b.x, b.x + b.w])
      for (const y of [b.y, b.y + b.h]) {
        const a = Math.atan2(y - l.y, x - l.x);
        for (const d of [-1e-6, 0, 1e-6]) if (a + d > left && a + d < right) angles.push(a + d);
      }
  // A wide cone needs intermediate rays to put its far chord off stage.
  for (let a = left + 0.35; a < right; a += 0.35) angles.push(a);
  return [
    l,
    ...angles
      .sort((a, b) => a - b)
      .map((a) => {
        const end = polar(l, a, reach);
        return stop(l, end, blocks) ?? end;
      }),
  ];
}

// The whole print needs protection, even a narrow sliver at the rim.
export function touches(p: Point, radius: number, poly: Point[]) {
  let inside = false;
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i],
      b = poly[(i + 1) % poly.length],
      dx = b.x - a.x,
      dy = b.y - a.y;
    const t = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1));
    if (Math.hypot(a.x + t * dx - p.x, a.y + t * dy - p.y) <= radius) return true;
    if (a.y > p.y !== b.y > p.y && p.x < a.x + (dx * (p.y - a.y)) / dy) inside = !inside;
  }
  return inside;
}
export function inspect(r: Room, targets: Subject[]) {
  const blocks = walls(r),
    beam = lightPolygon(r, blocks);
  const paths = targets.map((q) => lineOfSight(r, q, blocks));
  const safe = !r.photo || !touches(r.photo, photoRadius, beam);
  const all = paths.every((q) => q.seen);
  const clear =
    all &&
    safe &&
    targets.every((q) => lineOfSight(r, q, blocks, 5).seen) &&
    (!r.photo || !touches(r.photo, photoRadius + 5, beam));
  // The visible face of the floor lamp is itself luminous. Its line is
  // independent of which of the subjects are required for this stage.
  const lampStop = stop(r.lamp, r.eye, blocks);
  return { beam, paths, safe, all, clear, lampStop };
}

export class Sight extends Run<Route> {
  room: Room;
  state: ReturnType<typeof inspect>;
  fade: number[] = [];
  bleached = 0;
  constructor(level: SightLevel) {
    super(level);
    this.room = structuredClone(this.stage.start);
    this.state = inspect(this.room, this.stage.targets);
    this.fade = this.state.paths.map((q) => (q.seen ? 1 : 0));
    this.bleached = this.state.safe ? 0 : 1;
  }
  get matched() {
    return this.state.safe && this.state.all;
  }
  get accuracy() {
    return this.state.clear ? 1 : 0.8;
  }
  handle(tool: Tool): Point {
    const { gate, lamp, shield } = this.room;
    switch (tool) {
      case 'gate':
        return { x: gate.x, y: gate.y - 207 * gate.scale };
      case 'lamp':
        return { ...lamp };
      case 'shield':
        return { x: shield!.x + shield!.w / 2, y: shield!.y + shield!.h / 2 };
    }
  }
  move(tool: Tool, p: Point) {
    if (!this.stage.tools.includes(tool)) return;
    if (tool === 'lamp')
      this.room.lamp = bounded(p, {
        left: 120,
        right: this.room.photo ? 539 : 588,
        bottom: this.room.photo ? 412 : 245 + 145 * clamp((p.x - 300) / 115),
        top: 617,
      });
    else if (tool === 'gate') this.room.gate.x = clamp(p.x, 566, 652);
    else if (tool === 'shield' && this.room.shield) {
      this.room.shield.y = clamp(p.y - this.room.shield.h / 2, 312, 547);
    }
    this.state = inspect(this.room, this.stage.targets);
    this.state.paths.forEach((v, i) => {
      if (!v.seen) this.fade[i] = 0;
    });
    this.check();
  }
  resetDemo() {
    this.room = structuredClone(this.stage.start);
    this.state = inspect(this.room, this.stage.targets);
    this.fade = this.state.paths.map((q) => (q.seen ? 1 : 0));
    this.bleached = this.state.safe ? 0 : 1;
    this.lit = 0;
    this.check();
  }
  protected changeStage() {
    this.resetDemo();
  }
  get comparison(): 'shade' | 'sight' {
    return this.room.photo ? 'shade' : 'sight';
  }
  protected observe() {
    const { paths, safe } = this.state;
    if (this.room.photo) {
      const ball = this.stage.targets.findIndex((t) => t.kind === 'sphere');
      this.notice(!!paths[ball]?.seen, safe && this.bleached === 0);
    } else {
      this.notice(
        paths.some((q) => q.self && q.seen),
        paths.some((q) => !q.self && q.seen)
      );
    }
  }
  protected step() {
    this.bleached = clamp(this.bleached + dt * (this.state.safe ? -1 / 0.32 : 1 / 0.21));
    this.state.paths.forEach((v, i) => {
      this.fade[i] = v.seen ? clamp(this.fade[i] + dt / 0.09) : 0;
    });
  }
}
