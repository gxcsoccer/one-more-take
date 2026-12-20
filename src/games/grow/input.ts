import { begin, move, release, tip, world, type Plant, type Point } from '../../sim/grow';
import type { WorldInput } from '../../kit/world-input';
import type { demo } from './demo';

export function controls(
  plant: () => Plant,
  guide: () => ReturnType<typeof demo> | undefined,
  activate: () => void
): WorldInput {
  let adjustment: Point = { x: 0, y: 0 };
  return {
    down(pos, v) {
      const p = plant();
      if (p.won) return false;
      const radius = Math.max(48, 48 / v.unit);
      const ghost = guide()?.p;
      let hit = pos;
      if (ghost) {
        const near = (q: Point) => Math.hypot(pos.x - q.x, pos.y - q.y) < radius;
        if (pos.y < 0 && pos.y < tip(p.shoots[0].path).y && ghost.shoots[0].path.some(near))
          hit = world(p, tip(p.shoots[0].path));
        if (pos.y > 0 && pos.y > tip(p.roots[0].path).y && ghost.roots[0].path.some(near)) hit = tip(p.roots[0].path);
      }
      const held = begin(p, hit, radius, pos);
      activate();
      if (!held) return false;
      const snapped = p.drag!.from;
      adjustment = { x: snapped.x - pos.x, y: snapped.y - pos.y };
      return true;
    },
    move(q) {
      move(plant(), { x: q.x + adjustment.x, y: q.y + adjustment.y }, q);
    },
    up() {
      release(plant());
    },
  };
}
