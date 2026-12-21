import type { Stage } from '../../kit/stage';
import type { Point } from './hands';
import { closeUpEnd, type Crossing } from './crossing';
import { view } from './lighting';
import { clamp, ease, lerp } from './pose';
import { bank, chest, deck, edge, landing, post, width, z } from './walk';
import type { wings } from './wings';

// Dolly in on the actual wet patch, jammed collar or folded bellows.
// Don't move the camera while a child is carrying a token.
export function focus(stage: Stage, g: Crossing) {
  const { phase, age: t, fault, failureAge: a } = g;
  const right =
    phase === 'pool' || phase === 'ice'
      ? 0
      : phase === 'walk'
        ? ease((t - 1.22) / 1.54)
        : phase === 'reset'
          ? 1 - ease((t - 0.65) / 2.1)
          : 1;
  const high =
    phase === 'air' ? ease(t / 1.19) : phase === 'leap' || phase === 'bow' || phase === 'reset' ? right : 0;
  const zoom = ease((a - 0.76) / 0.46) * ease((closeUpEnd - a) / 0.43);
  const metal = fault === 'jam',
    low = fault === 'low';
  const x = metal ? 27 : low ? landing + 2 : bank + width / 2 - 1.3;
  const y = metal ? 15.3 : low ? 10.1 : 8.47;
  stage.reframe((aspect) => {
    const base = view(aspect);
    const width = lerp(86 + high * 6, metal ? 37 : 42, zoom);
    const height = lerp(62.4 + high * 7.8, metal ? 33 : 35.6, zoom);
    return {
      ...base,
      width: Math.max(width, height * aspect),
      height: Math.max(height, width / aspect),
      centreX: lerp(10.8 * right, x, zoom),
      centreY: lerp(8.35 + 2.05 * right + 2.78 * high, y, zoom),
    };
  });
}

export function marks(stage: Stage, rig: Awaited<ReturnType<typeof wings>>, g: Crossing) {
  const point = (x: number, y: number, d = z) => stage.toClient(x, y, d);
  const unit = point(1, 0).x - point(0, 0).x;
  const pool = point(bank + width / 2, deck, z);
  const piston = point(post, 22.6, z + 3.48);
  const air = point(landing, 6.65, z + 5.12);
  const duck = point(edge, deck + 8);
  const part = g.part,
    target = part === 4 ? piston : part === 2 ? air : pool;
  const cold = rig.cold,
    heat = rig.hot;
  const at = (q: Point, r: number, h = r) =>
    Math.abs(q.x - target.x) <= Math.max(32, r * unit) &&
    q.y >= target.y - Math.max(32, h * unit) &&
    q.y <= target.y + Math.max(32, (h + (part === 3 ? 5.6 : 0)) * unit);
  const span = point(bank + width, deck).x - point(bank, deck).x;
  return {
    unit,
    cold,
    heat,
    pool,
    piston,
    air,
    target,
    duck,
    pack: part === 3 ? { x: pool.x + span * (g.contact - 0.5), y: pool.y } : target,
    onDuck: (p: Point) =>
      Math.abs(p.x - duck.x) < Math.max(32, 9.8 * unit) && Math.abs(p.y - duck.y) < Math.max(32, 8.6 * unit),
    clap: rig.clap,
    source: g.need === 1 ? heat : cold,
    parts: [piston, point(-45, 0), air, pool, piston],
    crown: point(chest, 9.4, z + 10),
    plate: point(bank + width / 2, 7.3, z + 6.82),
    lock: point(chest + 6.39, 18.6, z + 7.1),
    over: (p: Point) =>
      part === 3 ? at(p, 11, 4.57) : part === 4 ? at(p, 5.2, 8.19) : part === 2 ? at(p, 5.76, 5.69) : false,
    spot: (p: Point) => clamp(0.5 + (p.x - pool.x) / span),
  };
}
export type Marks = ReturnType<typeof marks>;
