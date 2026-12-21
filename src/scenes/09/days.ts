import { along, dt, flowSpeed, smooth, sprout, tip, type Level, type Plant } from '../../sim/grow';

import { daylight, Exposure, larder, nightPrice } from './exposure';
export { daylight, exposure, larder, nightPrice } from './exposure';
import { summer } from './noon';
import { NightMeter } from './meter';
import { morning, type Cutting } from './continuity';
export type Day = 1 | 2 | 3;
export const portrait = { x: 20, y: -177 };
// Draw and test the same lower edge, through the chin. The outer
// seeds may hang below it. The day-one sides allow a 44-unit face.
export const firstFrame = { halfWidth: 88, halfHeight: 72, lift: 34 };
export const moonFrame = { halfWidth: 179, halfHeight: 112.5, lift: 16.5 };
export const chin = 17;
export const firstMark = { x: portrait.x, y: portrait.y - firstFrame.lift };
export const pinch = 46;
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
    // Keep the first light-to-lift lesson within one short hand pass
    // plus the trip up the leaf. Only a lit, supplied blade can pay
    // for the lift. The second morning has its own slower clock.
    p.level.secondsPerSeed = 0.22;
    p.leaves[0].length = 92;
    p.leaves.push({ ...p.leaves[0], side: -1, joint: along(p.shoots[0].path, 42), length: 138, made: 0.17 });
    return p;
  }
  if (!saved) throw new Error('Missing plant from the previous day');
  morning(p, saved);
  if (day === 3) summer(p);
  else {
    // A first portrait earned on the small pocket alone must still
    // have an intake at dawn. The cleared spring lasts through sunset.
    if (p.water.some((w) => w.spring && w.route)) p.water[1].stock = 0;
    else if (p.water[1].route) p.water[1].spring = true;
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
  readonly meter = new NightMeter();
  sky = 0;
  rig = 0;
  private run?: { from: number; at: number };
  private risen?: number;
  get moonAge() {
    return this.rig - (this.risen ?? this.rig);
  }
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
  // For the lunar portrait stop the lift as soon as the face is safely
  // inside. Continuing to the ceiling would spend six of the eight seeds
  // and turn even a perfect day into a guaranteed miss.
  get nightStop() {
    return this.lowerEdge + chin + 12.5;
  }
  fits(p: Plant) {
    return -tip(p.shoots[0].path).y >= this.lowerEdge + chin;
  }
  // A full target must still work after the demonstrated lift. Divide
  // the available food between the portrait and the *remaining* stem,
  // without charging either until the real pull or shutter. Once in
  // frame each whole seed corresponds to exactly one camera socket.
  balance(p: Plant, store = p.store) {
    const climb = this.fits(p) ? 0 : Math.max(0, this.nightStop + tip(p.shoots[0].path).y) * p.level.stemCost;
    return Math.min(nightPrice, (nightPrice * store) / (nightPrice + climb));
  }
  canReach(p: Plant) {
    const gap = this.lowerEdge + chin + tip(p.shoots[0].path).y;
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
  update(seconds: number, full: boolean) {
    // Only the carriage hurries. Hold it under a finger as before and
    // leave the clip, Grow and the twelve-second exposure on real time.
    if (!full) this.run = undefined;
    else if (!this.afterDark) this.run ??= { from: this.sky, at: this.rig };
    this.rig += seconds;
    const end = daylight + 2;
    this.sky = Math.min(end, this.sky + seconds);
    if (this.run && !this.moonUp) {
      const { from, at } = this.run;
      // Cover the long bright stretch first. Ease into the last few
      // marks so that dusk and the moon coming down remain visible.
      const left = Math.max(0, 1 - (this.rig - at) / 2.75);
      this.sky = Math.max(this.sky, end - (end - from) * left ** 1.7);
    }
    if (this.moonUp) this.risen ??= this.rig;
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

export const handleDay = (day: number): Day => (day === 2 ? 2 : day === 3 ? 3 : 1);
