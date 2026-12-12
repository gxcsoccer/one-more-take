import { answers, monster as S, read, type Pair, type Target } from './monster';
import { duckTravel, lampTravel } from './monster-view';

const centres = new WeakMap<Target, Pair>();
const xy = (p: Pair) => [duckTravel(p.duckX, S.duck.z), lampTravel(p.lampZ)] as const;

/**
 * Maximise distance to the nearest failing pose in grip pixels. The closest
 * failure is on the outside rim of the 1 cm grid of answers. Track stops
 * count as edges too, even when an answer runs right up to one.
 */
export function centre(target: Target): Pair {
  const cached = centres.get(target);
  if (cached) return { ...cached };
  const clean = answers(target);
  const key = (x: number, z: number) => `${x}:${z}`;
  const ok = new Set(clean.map(p => key(p.duckX, p.lampZ)));
  const rim = new Map<string, Pair>();
  for (const { duckX: x, lampZ: z } of clean) {
    for (const [duckX, lampZ] of [[x - 1, z], [x + 1, z], [x, z - 1], [x, z + 1]]) {
      const k = key(duckX, lampZ);
      if (!ok.has(k)) rim.set(k, { duckX, lampZ });
    }
  }
  const edges = [...rim.values()].map(xy);
  let best = clean[0], margin = -1;
  for (const p of clean) {
    const [x, y] = xy(p);
    let d = Math.min(x - duckTravel(S.duck.min, S.duck.z), duckTravel(S.duck.max, S.duck.z) - x,
      y - lampTravel(S.lamp.min), lampTravel(S.lamp.max) - y) ** 2;
    for (const [u, v] of edges) d = Math.min(d, (x - u) ** 2 + (y - v) ** 2);
    if (d > margin) { best = p; margin = d; }
  }
  centres.set(target, best);
  return { ...best };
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
