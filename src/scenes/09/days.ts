import {
  along,
  dt,
  flowSpeed,
  release,
  smooth,
  sprout,
  step,
  tip,
  wetHeight,
  type Level,
  type Plant,
} from '../../sim/grow';

import { Exposure, larder } from './exposure';
export { exposure, larder, nightPrice } from './exposure';
import { matchedProngs, summer } from './noon';
import { morning, type Cutting } from './continuity';
export type Day = 1 | 2 | 3;
export const portrait = { x: 20, y: -177 };
// Measure the face down to the chin inside the ring of seeds. The
// outer seeds can cross the lower bracket without hiding the smile.
// The stem cannot overshoot the other edges, even on a diagonal pull.
export const moonFrame = { halfHeight: 117, inset: 26, lift: 12 };
export const pinch = 46;
export const daylight = 60;
const evening = 12;
export const hotClay = { x: -123, y: 35, rx: 29, ry: 16 };

function greenhouse(day: Day): Level {
  const hot = day === 3;
  return {
    id: 9,
    scale: 1,
    day: day === 2 ? daylight : 86400,
    night: day === 2 ? evening : 0,
    light: 'low',
    wall: { x: day === 2 ? 83 : 63, y: -228 },
    water: hot
      ? [
          { x: -128, y: 82, rx: 32, ry: 24, seconds: 17, spring: false },
          { x: 103, y: 44, rx: 28, ry: 17, seconds: 15, spring: false },
          { x: -61, y: 133, rx: 33, ry: 21, seconds: 40, spring: true },
          { x: 126, y: 128, rx: 34, ry: 24, seconds: 36, spring: false },
        ]
      : [
          { x: -128, y: 82, rx: 32, ry: 24, seconds: 17, spring: true },
          { x: 34, y: 43, rx: 20, ry: 15, seconds: 40, spring: false },
          { x: 126, y: 128, rx: 34, ry: 24, seconds: 36, spring: true },
        ],
    rocks: [
      { x: -74, y: 66, rx: 22, ry: 19 },
      { x: 62, y: 99, rx: 26, ry: 19 },
    ],
    // Keep Grow live beyond the camera height so the plant can still
    // perform after a take.
    goals: [{ x: portrait.x, y: day === 1 ? -228 : -470 }],
    starter: true,
    curlRoots: true,
    gust: 0,
    store: day === 1 ? 28 : 48,
    stemCost: day === 2 ? 0.347 : 0.348,
    leaf: 'heart',
  };
}

// Only the first day starts from the nursery. Later mornings reuse the
// photographed wood. Rebuild the water routes against the day's wells.
export function plantOnSet(day: Day, saved?: Cutting) {
  const p = sprout(greenhouse(day));
  p.started = true;
  if (day === 1) {
    p.leaves[0].length = 92;
    p.leaves.push({ ...p.leaves[0], side: -1, joint: along(p.shoots[0].path, 42), length: 138, made: 0.17 });
    return p;
  }
  if (!saved) throw new Error('Missing plant from the previous day');
  morning(p, saved);
  if (day === 3) summer(p);
  else {
    p.water[1].stock = 0;
    p.store = p.reserve = 0;
    for (const leaf of p.leaves) {
      leaf.wet = true;
      leaf.droop = 0;
      leaf.shade = 1;
    }
  }
  return p;
}

// The rail starts at dawn. A slow repair spends actual daylight.
// No part of the long exposure starts until the child calls the camera.
export class NightCall extends Exposure {
  sky = 0;
  rig = 0;
  bend = 0;
  straight = false;
  bank = 0;
  rattled = -10;
  readonly height: number;
  readonly ceiling: number;
  constructor(p: Plant) {
    super();
    const start = -tip(p.shoots[0].path).y;
    // Leave a full blossom of clear space between yesterday's head and
    // the lunar portrait. The longer climb costs the same on every save.
    this.height = start + 222;
    this.ceiling = this.height + 24;
    p.level.stemCost = 5.65 / (this.height - start);
    p.level.secondsPerSeed = 4;
    p.level.newLeafCost = 0.5;
    p.level.protectedFood = 0;
  }
  get lowerEdge() {
    return this.height + moonFrame.lift - moonFrame.halfHeight;
  }
  fits(p: Plant) {
    return -tip(p.shoots[0].path).y >= this.lowerEdge + moonFrame.inset;
  }
  canReach(p: Plant) {
    const gap = this.lowerEdge + moonFrame.inset + tip(p.shoots[0].path).y;
    return p.store >= Math.max(0.07, gap * p.level.stemCost);
  }
  get attached() {
    return this.rig >= 2.96;
  }
  get clock() {
    return this.sky;
  }
  get afterDark() {
    return this.sky >= daylight;
  }
  get moonUp() {
    return this.sky >= daylight + 1.45;
  }
  get dusk() {
    return smooth((this.sky - daylight + 3.7) / 4.6);
  }
  get sunset() {
    return smooth((this.sky - daylight + 7) / 4) * (1 - this.dusk);
  }
  update(seconds: number) {
    this.rig += seconds;
    this.sky = Math.min(daylight + 2, this.sky + seconds);
    if (!this.attached) {
      this.bend = smooth((this.rig - 2.08) / 0.86);
      return;
    }
    this.bend += ((this.straight ? 0 : 1) - this.bend) * (1 - Math.exp(-seconds * 5.5));
  }
  before(p: Plant) {
    p.ticks = Math.floor((this.sky + 1e-8) / dt) - 1;
    if (this.rig < 2.18) for (const w of p.water) if (w.route) w.since = p.age - 3;
    if (this.bend > 0.12)
      for (const w of p.water) {
        if (!w.route || !w.stock) continue;
        const here = Math.min(pinch, ...p.leaves.map((l) => l.joint.s - 0.1));
        w.since = Math.max(w.since, p.age + dt - (tip(w.route).s + here) / flowSpeed);
      }
  }
  after(p: Plant) {
    p.reserve = 0;
    p.store = Math.min(larder, p.store);
    if (!this.staging && !this.missed && !this.spent) this.bank = p.store;
  }
  shutter(p: Plant) {
    if (!this.moonUp || this.staging || this.missed || !this.fits(p)) return;
    this.start();
    this.bank = p.store;
  }
}

// One negative and one positive take, with the same plant, light, camera,
// time of day and water stocks. Open just one of the two recorded routes.
export type Route = 1 | 2;
export function fromNegative(negative: Plant, route: Route) {
  const p = structuredClone(negative);
  p.water.forEach((w, i) => {
    if (i !== route) w.route = undefined;
    w.since = p.age;
  });
  return p;
}
function negativeOf(p: Plant) {
  const copy = structuredClone(p);
  release(copy);
  copy.gold = [];
  copy.income = -1;
  copy.leaves.forEach((l) => {
    l.wet = false;
    l.made = 0;
  });
  return copy;
}
export type Proof = { route: Route; reached: boolean; fed: boolean; seconds: number };
export class MatchCut {
  readonly negative: Plant;
  readonly live: Plant;
  choice?: Route;
  current?: Route;
  queued?: Route;
  // A second pick stays visible on the loupe. Let both measurements
  // finish before running the queued correction on the same negative.
  queue(route: Route) {
    if (this.current) this.queued = route === this.choice ? undefined : route;
  }
  elapsed = 0;
  results: Proof[] = [];
  attempts = 0;
  correct = false;
  missed = false;
  private remaining = 0;
  constructor(p: Plant) {
    this.live = structuredClone(p);
    release(this.live);
    this.negative = matchedProngs(negativeOf(p));
  }
  get choosing() {
    return !this.current && !this.correct;
  }
  choose(route: Route) {
    if (!this.choosing) return;
    this.queued = undefined;
    this.choice = route;
    this.results = [];
    this.attempts++;
    this.missed = false;
    return this.start(route);
  }
  private start(route: Route) {
    this.elapsed = 0;
    this.remaining = 0;
    this.current = route;
    return fromNegative(this.negative, route);
  }
  // The lens runs each exposure for exactly the same 174 fixed steps.
  tick(p: Plant, seconds: number) {
    if (!this.current) return;
    this.elapsed += seconds;
    this.remaining += seconds * 0.66;
    const end = this.negative.ticks + 174;
    while (this.remaining >= dt && p.ticks < end) {
      step(p);
      this.remaining -= dt;
    }
    if (p.ticks < end || this.elapsed < 4.8) return;
    this.results.push({
      route: this.current,
      reached: wetHeight(p) >= p.leaves[0].joint.s,
      fed: p.income >= 0,
      seconds: 174 * dt,
    });
    if (this.results.length === 1) return this.start(this.current === 1 ? 2 : 1);
    this.current = undefined;
    const [a, b] = this.results;
    this.correct = a.reached && a.fed && !b.reached && !b.fed;
    this.missed = !this.correct;
    if (this.correct) this.queued = undefined;
    return structuredClone(this.correct ? this.live : this.negative);
  }
}
export const handleDay = (day: number): Day => (day === 2 ? 2 : day === 3 ? 3 : 1);
