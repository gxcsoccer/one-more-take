/**
 * Shadow Monster. The lamp and the duck control a live shadow. Cover the glowing
 * window without letting the shadow rest on a sleeper or on the cat.
 */
import { DUCK, hidden, shadowMask, type Grid, type Pose, type Vec3 } from '../../sim/light';
import { CAT, catPoints } from '../../sim/cat';

/** Lamp position along the track and duck position along the rail. */
export interface Pair { lampZ: number; duckX: number }
/** A window, as [column, storey]. */
export type Win = readonly [number, number];

export type Band = readonly [low: number, high: number];
export interface Target {
  windows: Win[];
  cast: number[];
  sleepers: Win[];
  /** The x of the ledge, in the gap between two window columns. */
  catX?: number;
  band?: Band;
  blind?: boolean;
}
export interface Wave {
  id: 'big' | 'hush' | 'cat' | 'dark';
  targets: Target[];
}

/** Share of a window the shadow must cover to scare whoever is in it. */
export const SCARE = 0.7;
/** Share of a window in shadow that disturbs a sleeper. */
export const WAKE = 0.25;
/** Seconds the shadow must stay on a neighbour to scare them, and on a sleeper to wake them. */
export const HOLD = { scare: 0.55, wake: 1.1 };

const short: Band = [20, 24], tall: Band = [26, 36];
const waves: Wave[] = [
  { id: 'big', targets: [
    { windows: [[3, 1]], cast: [1], sleepers: [] },
    { windows: [[5, 1]], cast: [4], sleepers: [] },
    { windows: [[2, 2]], cast: [1], sleepers: [] },
    { windows: [[4, 3]], cast: [4], sleepers: [] },
  ] },
  { id: 'hush', targets: [
    { windows: [[5, 1]], cast: [2], sleepers: [], band: short },
    { windows: [[3, 2]], cast: [3], sleepers: [[5, 0], [5, 3]], band: tall },
    { windows: [[1, 1]], cast: [2], sleepers: [[2, 0], [1, 2]], band: short },
    { windows: [[4, 2]], cast: [3], sleepers: [[0, 0], [6, 3]], band: tall },
  ] },
  { id: 'cat', targets: [
    { windows: [[2, 0], [3, 0]], cast: [4, 6], sleepers: [[3, 2]], catX: 18, band: short },
    { windows: [[3, 0], [3, 2]], cast: [6, 3], sleepers: [[0, 2]], catX: 30, band: tall },
    { windows: [[1, 0], [2, 0]], cast: [5, 4], sleepers: [[2, 2]], catX: 6, band: short },
    { windows: [[2, 0], [4, 2]], cast: [5, 3], sleepers: [[6, 1]], catX: -30, band: tall },
  ] },
  // One last lit take. The narrower low marks prevent even non-consecutive
  // reuse of the same distance on all three short targets.
  { id: 'dark', targets: [
    { windows: [[3, 1]], cast: [1], sleepers: [], band: [19.5, 21.5] },
    { windows: [[4, 2]], cast: [2], sleepers: [], band: tall, blind: true },
    { windows: [[1, 1]], cast: [6], sleepers: [], band: [21.6, 25], blind: true },
    { windows: [[3, 2]], cast: [1], sleepers: [], band: tall, blind: true },
    { windows: [[5, 1]], cast: [2], sleepers: [], band: short, blind: true },
  ] },
];

// Chef, glasses, bear, magician, drummer, fan. Each window has its own part.
const actors = [...new Set(waves.flatMap(w => w.targets.flatMap(t => t.cast)))].sort();

/** Every earlier target in this wave was a hit. Neither a miss nor a reload
 * can advance the joke. Reserve a complete substitute for a missing actor
 * throughout this wave, using the original unnumbered pair as a last resort. */
function castFor(wave: Wave, index: number, available = actors) {
  const roles = [...new Set(wave.targets.flatMap(t => t.cast))];
  const spare = available.filter(id => !roles.includes(id));
  const cast = new Map(roles.map(id => [id, available.includes(id) ? id : spare.shift() ?? 0]));
  return wave.targets[index].cast.map(id => ({
    actor: cast.get(id)!,
    repeat: wave.targets.slice(0, index).some(t => t.cast.includes(id)),
  }));
}

const key = (w: Win) => `${w[0]}:${w[1]}`;
/**
 * Every window somebody lives behind in this game. The stage builds one neighbour for each, going
 * along the columns and up each one, so the list is kept in that order and an index here is the
 * stage's index.
 */
const occupied = waves.flatMap(w => w.targets.flatMap(t => [...t.windows, ...t.sleepers]));
const homes = [...new Map(occupied.map(w => [key(w), w])).values()].sort((a, b) => a[0] - b[0] || a[1] - b[1]);

export const monster = {
  wall: { x0: -45, x1: 45, height: 52, storeyH: 12, storeys: 4 },
  windows: { cols: [-36, -24, -12, 0, 12, 24, 36], w: 7, h: 8, y0: 7 },
  id: 'monster',
  stars: { slips: 5, first: 3 },
  lamp: { x: 0, y: 4, min: 48, max: 98 },
  duck: { z: 40, min: -30, max: 30 },
  residents: homes.map(w => [w[0], w[1]] as [number, number]),
  waves, actors, castFor,
};

export const GRID: Grid = { x0: monster.wall.x0, y0: 0, cols: monster.wall.x1 - monster.wall.x0, rows: monster.wall.height, cell: 1 };
export const lampAt = (lampZ: number): Vec3 => ({ x: monster.lamp.x, y: monster.lamp.y, z: lampZ });
export const duckAt = (x: number): Pose => ({ x, z: monster.duck.z, yaw: 0 });
export const maskOf = (p: Pair) => shadowMask(lampAt(p.lampZ), DUCK, duckAt(p.duckX), GRID);

const CAT_POINTS = catPoints();

/** Share of the visible cat (body and head) that the duck hides from the lamp. */
export function catShade(s: Pair, seatX = CAT.seat.x): number {
  const lamp = lampAt(s.lampZ), pose = duckAt(s.duckX);
  let n = 0;
  const dx = seatX - CAT.seat.x;
  for (const p of CAT_POINTS) if (hidden(lamp, dx ? { ...p, x: p.x + dx } : p, DUCK, pose)) n++;
  return n / CAT_POINTS.length;
}

/**
 * Does the duck's shadow touch the cat? The rule is the one a child can check by looking: any
 * shadow that can be seen on the cat spoils the take. Under 5% of the cat is a sliver too thin
 * to see on screen, and is let through.
 */
export const CAT_TOUCH = 0.05;

/** Which of the stage's neighbours lives behind this window. */
export const homeIndex = (w: Win) => homes.findIndex(h => key(h) === key(w));

export function winCentre(w: Win): { x: number; y: number } {
  return { x: monster.windows.cols[w[0]], y: monster.windows.y0 + w[1] * monster.wall.storeyH };
}

/** Share of a window's glass that the duck hides from the lamp. */
export function windowShade(p: Pair, w: Win): number {
  const lamp = lampAt(p.lampZ), pose = duckAt(p.duckX), c = winCentre(w), W = monster.windows;
  const nx = 6, ny = 7;
  let n = 0;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const q: Vec3 = { x: c.x - W.w / 2 + ((i + 0.5) / nx) * W.w, y: c.y - W.h / 2 + ((j + 0.5) / ny) * W.h, z: 0.45 };
    if (hidden(lamp, q, DUCK, pose)) n++;
  }
  return n / (nx * ny);
}

/** Where a point on the duck lands on the wall, and how many times bigger the shadow is than the duck. */
export function project(p: Pair, local: Vec3, planeZ = 0): { x: number; y: number; scale: number } {
  const L = lampAt(p.lampZ), q = { x: p.duckX + local.x, y: local.y, z: monster.duck.z + local.z };
  const k = (L.z - planeZ) / (L.z - q.z);
  return { x: L.x + (q.x - L.x) * k, y: L.y + (q.y - L.y) * k, scale: k };
}

/** The gold fleck in the shadow, on the front surface of the strips of card. */
export const eyeZ = 1.3;
export const eyeAt = (p: Pair) => project(p, { x: 5.15, y: 13.05, z: 0 }, eyeZ);

export interface Reading {
  coverage: number[];
  sleepers: number[];
  cat: boolean;
  eye: ReturnType<typeof eyeAt>;
  inBand: boolean;
  clean: boolean;
}

export function read(p: Pair, target: Target): Reading {
  const { windows, sleepers, catX, band } = target;
  const coverage = windows.map(w => windowShade(p, w)), rest = sleepers.map(w => windowShade(p, w));
  const cat = catX !== undefined && catShade(p, catX) >= CAT_TOUCH;
  const eye = eyeAt(p), inBand = !band || (eye.y >= band[0] && eye.y <= band[1]);
  const clean = coverage.every(v => v >= SCARE) && rest.every(v => v < WAKE) && !cat && inBand;
  return { coverage, sleepers: rest, cat, eye, inBand, clean };
}

/** Every clean pose a centimetre apart, with both stops included. */
export function answers(target: Target): Pair[] {
  const out: Pair[] = [];
  for (let lampZ = monster.lamp.min; lampZ <= monster.lamp.max; lampZ++) {
    for (let duckX = monster.duck.min; duckX <= monster.duck.max; duckX++) {
      const p = { lampZ, duckX };
      if (read(p, target).clean) out.push(p);
    }
  }
  return out;
}
