import type { Stroke } from '../../kit/input';
import type { Point } from '../../sim/beam';
import { clamps, travel, type Fitting, type Rig } from './rules';
import type { buildSet } from './set';

type Set = Awaited<ReturnType<typeof buildSet>>;

export function grip(set: Set, x: number, y: number, fit: Fitting, rig: Rig,
  move: (at: number) => void, turn: () => void): Stroke | undefined {
  const h = innerHeight, w = innerWidth;
  const { lamp, dial, cutout, trolley, screen } = set.grips;
  const { a, b } = set.area();
  const near = (p: Point, dx: number, dy: number) =>
    Math.abs(p.x - x) <= Math.max(26, h * dx) && Math.abs(p.y - y) <= Math.max(26, h * dy);
  const knob = near(dial, .061, .056) || near(cutout, .052, .059);
  const part = fit.move;
  if (part === 'trolley' && !knob && !near(trolley, .16, .068) &&
    !(Math.abs(x - trolley.x) <= Math.max(24, h * .043) && y >= cutout.y && y <= trolley.y)) return;
  if (part === 'lamp' && !near(lamp, .211, .179)) return;
  if (part === 'screen' && !near(screen, .16, .092) &&
    !(x > a.x - 18 && x < b.x + 18 && y > a.y - 18 && y < b.y + 18)) return;

  const start = rig[part], [lo, hi] = clamps[part];
  let gesture: 'slide' | 'flip' | undefined;
  return {
    move(dx, dy) {
      if (!gesture && Math.hypot(dx, dy) >= 6) {
        gesture = knob && part === 'trolley' && Math.abs(dy) > Math.abs(dx) * 1.5 ? 'flip' : 'slide';
      }
      if (gesture === 'slide') move(start + dx * (hi - lo) / travel(w, h));
    },
    release() { if (knob && part === 'trolley' && gesture !== 'slide') turn(); },
  };
}
