import { answers, monster as S, read, type Pair, type Target } from './monster';
import { duckTravel, lampTravel } from './monster-view';

const xy = (p: Pair) => [duckTravel(p.duckX, S.duck.z), lampTravel(p.lampZ)] as const;

/**
 * Maximise distance to the nearest failing pose in grip pixels. The closest
 * failure is on the outside rim of the 1 cm grid of answers. Track stops
 * count as edges too, even when an answer runs right up to one.
 */
export function centre(target: Target): Pair {
  const clean = answers(target);
  const key = (x: number, z: number) => x + z * 100;
  const ok = new Set(clean.map(p => key(p.duckX, p.lampZ)));
  const rim = new Set<number>();
  for (const p of clean) {
    const k = key(p.duckX, p.lampZ);
    for (const n of [k - 1, k + 1, k - 100, k + 100]) if (!ok.has(n)) rim.add(n);
  }
  const edges = [...rim].map(k => {
    const lampZ = Math.round(k / 100);
    return xy({ lampZ, duckX: k - lampZ * 100 });
  });
  let best = clean[0], margin = -1;
  for (const p of clean) {
    const [x, y] = xy(p);
    let d = Math.min(x - duckTravel(S.duck.min, S.duck.z), duckTravel(S.duck.max, S.duck.z) - x,
      y - lampTravel(S.lamp.min), lampTravel(S.lamp.max) - y) ** 2;
    for (const [u, v] of edges) d = Math.min(d, (x - u) ** 2 + (y - v) ** 2);
    if (d > margin) { best = p; margin = d; }
  }
  return best;
}

/** At this exact duck position, look for the nearest working stretch of
 * track. A sideways miss comes first if no lamp adjustment could fix it. */
export function hint(p: Pair, target: Target) {
  let nearest: number | undefined;
  for (let z = S.lamp.min; z <= S.lamp.max; z += 0.125) {
    if (nearest !== undefined && Math.abs(z - p.lampZ) >= Math.abs(nearest - p.lampZ)) continue;
    if (read({ lampZ: z, duckX: p.duckX }, target).clean) nearest = z;
  }
  if (nearest === undefined) return p.duckX < centre(target).duckX ? 'right' : 'left';
  return nearest < p.lampZ ? 'closer' : 'further';
}
