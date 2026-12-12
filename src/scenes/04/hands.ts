import type { Stroke } from '../../kit/input';
import { canLift, fetching, type Save } from './progress';
import { band, choices, dose, left, locked, slack, type Vessel } from './rules';
import type { buildSet, Point } from './set';

type Grips = Awaited<ReturnType<typeof buildSet>>['grips'];
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const reach = () => Math.max(34, innerHeight * .062);
export const near = (a: Point, b: Point) => dist(a, b) <= reach();
export function target(at: Point, sockets: Point[]) {
  const distances = sockets.map(p => dist(at, p)), nearest = Math.min(...distances);
  return nearest < Math.max(49, innerHeight * .113) ? distances.indexOf(nearest) : -1;
}
export function hands(s: Save, p: Point, grips: Grips, on: {
  start(v: Vessel): void;
  tilt(n: number): void;
  letGo(cancel: boolean): void;
  drag(p?: Point): void;
  dip(i: number): void;
}): Stroke | undefined {
  if (s.result || locked(s)) return;
  if ((s.done === 1 || fetching(s)) && Math.abs(p.x - grips.probe.x) < reach()
    && Math.abs(p.y - grips.probe.y) < innerHeight * .147) {
    let tip = p;
    const move = (x: number, y: number) => {
      tip = { x: p.x + x, y: p.y + y };
      on.drag(tip);
    };
    return {
      move,
      release() {
        on.drag();
        const i = target(tip, grips.targets);
        if (i >= 0) on.dip(i);
      },
      cancel() { on.drag(); },
    };
  }
  const v = choices(s).find(k => {
    if (!canLift(s, k)) return false;
    const dx = Math.abs(p.x - grips[k].x), dy = Math.abs(p.y - grips[k].y);
    return dx <= reach() * (k === 'bucket' ? 1.55 : 1) && dy <= reach() * (k === 'bucket' ? 1.15 : 1.42);
  });
  if (!v) return;
  const step = band(innerWidth, innerHeight), rest = left(s, v);
  let moving = false;
  return {
    move(_, dy) {
      if (!moving && -dy >= slack) {
        moving = true;
        on.start(v);
      }
      if (moving) on.tilt(dose(-dy, step, rest));
    },
    release() { if (moving) on.letGo(false); },
    cancel() { if (moving) on.letGo(true); },
  };
}
