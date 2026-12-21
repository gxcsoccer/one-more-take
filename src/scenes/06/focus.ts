import type { Stage } from '../../kit/stage';
import type { Point } from './hands';
import { closeUpEnd, sites, unlock, type Site, type Crossing } from './crossing';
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
    g.filming && phase === 'unlock'
      ? ease((t - unlock.open) / 1.19)
      : phase === 'air'
        ? g.filming
          ? 1
          : ease(t / 1.19)
        : phase === 'leap' || phase === 'bow' || phase === 'reset'
          ? right
          : 0;
  // An early experiment can be on the other side of the pool. Keep
  // both it and the stranded duck in view so the order is apparent.
  const zoom = (fault === 'order' ? 0.31 : 1) * ease((a - 0.54) / 0.5) * ease((closeUpEnd - a) / 0.48);
  const ring = ease(g.metalView);
  const followPin = phase === 'unlock' ? ease((t - unlock.drop) / 0.64) : 0;
  const metal = fault === 'jam' || (fault === 'order' && g.site === 'piston');
  const low = fault === 'low' || (fault === 'order' && g.site === 'air');
  // Keep the actor's reaction in the same frame as the prop. The pin
  // gets a tighter insert so the gap can be seen before anything drops.
  const x = metal ? 20.58 : low ? 14.63 : bank + width / 2 - (fault === 'wet' ? 1.3 : 5.1);
  const y = metal ? 16.8 : low ? 12.17 : fault === 'wet' ? 8.47 : 14.11;
  stage.reframe((aspect) => {
    const base = view(aspect);
    const span = lerp(lerp(86 + high * 6, metal ? 47.5 : 42, zoom), 24.3, ring);
    const height = lerp(
      lerp(62.4 + high * 7.8, metal ? 37.2 : low ? 43.5 : fault === 'warm' ? 44.2 : 38.8, zoom),
      24.5,
      ring
    );
    return {
      ...base,
      width: Math.max(span, height * aspect),
      height: Math.max(height, span / aspect),
      centreX: lerp(lerp(10.8 * right, x, zoom), post - 3.84, ring),
      centreY: lerp(lerp(8.35 + 2.05 * right + 2.78 * high, y, zoom), 16.1 - 5.94 * followPin, ring),
    };
  });
}

export function marks(stage: Stage, rig: Awaited<ReturnType<typeof wings>>, g: Crossing) {
  const point = (x: number, y: number, d = z) => stage.toClient(x, y, d);
  const unit = point(1, 0).x - point(0, 0).x;
  const pool = point(bank + width / 2, deck, z);
  const piston = point(post, g.phase === 'air' ? 12.46 : 22.6, z + 3.48);
  const air = point(landing, 6.65, z + 5.12);
  const duck = point(edge, deck + 8);
  const positions = { pool, piston, air };
  const target = positions[g.site ?? 'pool'];
  const cold = rig.cold,
    heat = rig.hot;
  // The whole metal pin, including its lower stem, is tappable.
  // On narrow screens choose the nearest target in overlapping hit areas.
  const at = (p: Point) => {
    const choices = g.filming ? sites : g.goal ? [g.goal] : [];
    let closest: Site | undefined;
    let best = Infinity;
    for (const name of choices) {
      const q = positions[name];
      const dx = Math.abs(p.x - q.x),
        dy = p.y - q.y;
      const w = name === 'pool' ? 10.37 : name === 'piston' ? 5.34 : 5.08;
      const top = name === 'pool' ? 4.26 : name === 'piston' ? 8.14 : 5.49;
      const bottom = name === 'air' ? 5.68 : 10.46;
      const d = dx * dx + dy * dy;
      if (
        d < best &&
        dx <= Math.max(24, w * unit) &&
        dy >= -Math.max(24, top * unit) &&
        dy <= Math.max(24, bottom * unit)
      ) {
        closest = name;
        best = d;
      }
    }
    return closest;
  };
  const span = point(bank + width, deck).x - point(bank, deck).x;
  return {
    unit,
    cold,
    heat,
    pool,
    piston,
    collar: point(post, 20, z + 3.48),
    air,
    target,
    duck,
    at,
    pack:
      g.site === 'pool'
        ? { x: pool.x + span * (g.contact - 0.5), y: pool.y }
        : g.site === 'piston'
          ? { x: piston.x - 6.37 * unit * ease(g.metalView), y: piston.y - 3.59 * unit * ease(g.metalView) }
          : target,
    onDuck: (p: Point) =>
      Math.abs(p.x - duck.x) < Math.max(32, 9.8 * unit) && Math.abs(p.y - duck.y) < Math.max(32, 8.6 * unit),
    clap: rig.clap,
    source: g.need === 1 ? heat : cold,
    parts: [piston, point(-45, 0), air, pool, piston],
    crown: point(chest, 9.4, z + 10),
    plate: point(bank + width / 2, 7.3, z + 6.82),
    lock: point(chest + 6.39, 18.6, z + 7.1),
    spot: (p: Point) => clamp(0.5 + (p.x - pool.x) / span),
  };
}
export type Marks = ReturnType<typeof marks>;
