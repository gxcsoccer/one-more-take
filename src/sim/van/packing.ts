import { pour, tiltFor } from '../measure';
import { clamp, fits, rotate, type Point, type Profile } from './geometry';
import { airG, airML, bootG, empty, pressedML, rainG, rainML } from './units';
export { bootG, bootML, empty, jugG, limit, rainG, rainML } from './units';

export type Boot = 'red' | 'copper';
export type Bay = 0 | 1;
export const dt = 1 / 60;
const massOfRain = (ml: number) => (ml * rainG) / rainML;
const box = (l: number, b: number, r: number, t: number): Profile => [
  { x: l, y: b },
  { x: r, y: b },
  { x: r, y: t },
  { x: l, y: t },
];

// An L is the union of two convex profiles, with its own heel datum.
// A turn is rigid, even when the boot stops half way out of the slot.
const sole = box(-5.88, -6.36, 5.58, -2.19),
  shaft = box(-5.88, -2.19, 1.1, 6.2);
const lower = box(-6.18, -6.99, 6.2, -1.78),
  upper = box(-6.42, -6.99, 1.98, 6.9);
// Connect the same contact corners used by the fit test for the two
// chalk outlines. Both are drawn about the heel pin, at the van scale.
export const bootOutline = [sole[0], sole[1], sole[2], shaft[1], shaft[2], shaft[3]];
export const slotOutline = [lower[0], lower[1], lower[2], { x: upper[1].x, y: lower[2].y }, upper[2], upper[3]];
export function bootFits(turn: number) {
  const angle = (turn * Math.PI) / 2;
  const turnPiece = (q: Point) => rotate(q, angle);
  return fits(sole.map(turnPiece), lower, 0) && fits(shaft.map(turnPiece), upper, 0);
}

class Vessel {
  readonly capacity: number;
  constructor(
    readonly width: number,
    readonly depth: number,
    readonly height: number
  ) {
    // Keep integer markings exact for repeating depths such as 20/9 cm.
    this.capacity = Math.round(width * depth * height * 1e6) / 1e6;
  }
}
// Equal widths and heights can hide different internal depths.
export type Tanks = readonly [Vessel, Vessel];
export const tanks: Tanks = [new Vessel(6.25, 2.5, 12.8), new Vessel(15, 26 / 9, 6)];
export const cherry: Tanks = [new Vessel(6.25, 3.75, 12.8), new Vessel(15, 20 / 9, 6)];
// Both tanks on the last van have compression lids. Only the larger
// one has enough space for all the rain.
// Reverse the second van's capacities on every deal. The tickets still
// change order, but repeating the last pour cannot pass the planning shot.
export const lidded: Tanks = [new Vessel(6.25, 3, 12.8), new Vessel(15, 10 / 3, 6)];

// The glass in the van has a calibrated 24 cm² cross section.
export const cylinder = { radius: Math.sqrt(1 / Math.sin(Math.PI / 24)), height: 13.881, area: 24 };
const firstDrop = tiltFor(rainML, cylinder);
type Drop = { amount: number; start: number; from: Point; acceleration: number };
const dropY = (d: Drop, age: number) => d.from.y + d.acceleration * (age - d.start) ** 2 * 0.5;
export type Target = Bay | 'duck';
export class Rain {
  amount = rainML;
  received = 0;
  spilled = 0;
  stream: Drop[] = [];
  time = 0;
  tilt = 0;
  constructor(
    readonly target: Target,
    readonly set: Tanks = tanks
  ) {}
  get capacity() {
    return this.target === 'duck' ? 0 : this.set[this.target].capacity;
  }
  get total() {
    return this.amount + this.received + this.spilled + this.stream.reduce((s, d) => s + d.amount, 0);
  }
  get finished() {
    return this.amount <= 0 && !this.stream.length;
  }
  tipOver(fraction: number) {
    if (!this.finished) return;
    this.spilled = Math.max(this.spilled, rainML * clamp(fraction));
    this.received = Math.max(0, rainML - this.spilled);
  }
  // The cap receives the excess rather than deleting it from the take.
  tick() {
    this.time += dt;
    const opening = clamp((this.time - 0.32) / 0.76);
    const angle = firstDrop * opening + (Math.PI / 2 - firstDrop) * clamp((this.time - 1.08) / 1.84);
    const excess = pour(angle, this.amount, cylinder).poured;
    if (excess > 1e-7) {
      const amount = Math.min(excess, 93 * dt);
      this.amount -= amount;
      if (this.amount < 1e-6) this.amount = 0;
      const height = 100;
      const acceleration = (2 * height) / (0.056 + 0.051 * clamp(height / 525)) ** 2;
      this.stream.push({ amount, from: { x: 0, y: 0 }, start: this.time, acceleration });
    }
    this.tilt = Math.min(angle, tiltFor(this.amount, cylinder));
    while (this.stream.length && dropY(this.stream[0], this.time) >= 100) {
      const d = this.stream.shift()!;
      const fits = Math.max(0, Math.min(d.amount, this.capacity - this.received));
      this.received += fits;
      this.spilled += d.amount - fits;
    }
  }
}

// A sealed bag has eight piston stops. Each stroke reduces volume by
// 20 mL without changing the amount of air. Only a valve moves air.
const unit = 2.5; // mL in one uncompressed cell
const charge = airML / unit;
class AirTank {
  private readonly amount: Float64Array;
  private reverse = false;
  constructor(
    private readonly width: number,
    size: number,
    sent: number
  ) {
    this.amount = new Float64Array(size);
    this.amount[0] = sent;
  }
  get content() {
    return this.amount.reduce((total, n) => total + n, 0);
  }
  get filled() {
    return unit * this.amount.reduce((cells, n) => cells + Number(n > 1e-10), 0);
  }
  vent() {
    const released = this.content;
    this.amount.fill(0);
    return released;
  }
  // At constant temperature, two neighbouring cells equalise pressure
  // by sharing their contents. Alternate the sweep on each fixed step.
  private share(i: number, j: number) {
    const mean = (this.amount[i] + this.amount[j]) / 2;
    this.amount[i] = this.amount[j] = mean;
  }
  step() {
    const w = this.width,
      dx = this.reverse ? -1 : 1;
    for (let row = 0; row < this.amount.length; row += w) {
      for (let x = 0, i = row + (this.reverse ? w - 1 : 0); x < w; x++, i += dx) {
        if (x + 1 < w) this.share(i, i + dx);
        if (i + w < this.amount.length) this.share(i, i + w);
      }
    }
    this.reverse = !this.reverse;
  }
}
export class Wind {
  private strokes = 0;
  private bag = charge;
  private recharging = false;
  box?: AirTank;
  get volume() {
    return this.box || this.recharging ? Math.round(this.bag * unit) : airML - this.compression * (airML - pressedML);
  }
  get compression() {
    return this.strokes / 8;
  }
  get content() {
    return this.bag;
  }
  get grams() {
    return (airG * this.bag) / charge + this.tankG;
  }
  get tankG() {
    return (airG * (this.box?.content ?? 0)) / charge;
  }
  get filled() {
    return this.box?.filled ?? 0;
  }
  pump(f: number) {
    this.box = undefined;
    this.strokes = 0;
    this.recharging = f < 1;
    this.bag = clamp(f) * charge;
  }
  press(fraction: number) {
    if (!this.box && !this.recharging) this.strokes = Math.round(clamp(fraction) * 8);
  }
  pressTo(capacity: number, progress: number) {
    this.press(clamp((airML - capacity) / (airML - pressedML)) * clamp(progress));
  }
  settle() {
    for (let i = 0; i < 3; i++) this.box?.step();
  }
  letOut(bay: Bay, set: Tanks = tanks) {
    if (this.box || this.recharging) return;
    this.press(0);
    const cells = Math.round(set[bay].capacity / unit);
    const width = bay ? cells / 8 : cells % 6 === 0 ? 6 : 5;
    // The hose transfers the whole charge into the closed vessel. Cell
    // count measures the space available, not how much air can enter it.
    const sent = this.bag;
    this.bag = 0;
    this.box = new AirTank(width, cells, sent);
  }
  drawBack() {
    if (!this.box) return 0;
    this.bag += this.box.vent();
    this.box = undefined;
    return this.bag;
  }
  escape() {
    // The hose stays attached while the top is open. Both ends vent.
    if (!this.box) return 0;
    const released = this.bag + this.box.vent();
    this.bag = 0;
    return released;
  }
}

// Balance.load with a single van in place of the two pans. The driver,
// the empty tanks and the fixtures belong to the tare. A carried good
// is off the platform until it rests on the truck.
export function weigh(zero: boolean, boot: Boot | undefined, rain: number, wind?: Wind, glass = 0) {
  const cargo = [boot ? bootG[boot] : 0, massOfRain(rain), wind?.grams ?? 0, glass];
  const gross = empty + cargo.reduce((g, n) => g + n, 0);
  return Math.round(gross - (zero ? empty : 0));
}
