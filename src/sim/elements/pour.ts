import { Elements, dt } from '../elements';
import { Lab, clamp, near, mix, rect, type Level, type Point, type Grip, type Handle } from './lab';
import { area, below, surface, profile, rotate, type Geometry, type Profile } from './geometry';

export interface PourLevel extends Level {
  kind: 'pour';
  shapes: string[];
  supply: number[];
  target: number;
  receiver: Point;
  task: 'relay' | 'measure';
}

// At the scale of the artwork the cylinder holds 200 ml. All other
// capacities follow the same conversion from cross-sectional area.
export class Vessel {
  readonly profile: Profile;
  readonly lip: Point;
  readonly capacity: number;
  readonly unit: number;
  readonly scale: number;
  readonly width: number;
  readonly height: number;
  // Mount each end on the local wall at its own height. The two
  // points rarely have the same x coordinate on a sloping profile.
  mounting() {
    const span: Record<string, number[]> = {
      bowl: [-100, -39],
      flask: [-145, -61],
      stepped: [-166, -107],
      bottle: [-127, -44],
    };
    const points = span[this.id] ?? [-this.height * 0.74, -this.height * 0.3];
    return points.map((y) => {
      const wall = below(this.profile, y).filter((q) => Math.abs(q.y - y) < 1e-5);
      return { x: Math.max(...wall.map((q) => q.x)) + 5, y };
    });
  }
  get grip() {
    const [a, b] = this.mounting();
    return { x: -((a.x + b.x) / 2 + 52), y: (a.y + b.y) / 2 };
  }
  constructor(
    kit: Geometry,
    readonly id: string,
    fullAt?: number
  ) {
    this.profile = profile(kit, id);
    const lip = kit[id].lip;
    if (!Array.isArray(lip)) throw RangeError('Missing lip ' + id);
    this.lip = { x: lip[0], y: lip[1] };
    const units = area(profile(kit, 'cylinder')) / 200;
    const pixels = area(this.profile);
    this.scale = fullAt ? Math.sqrt((units * fullAt) / pixels) : 1;
    this.unit = units / (this.scale * this.scale);
    this.capacity = pixels / this.unit;
    this.width = Math.max(...this.profile.map((q) => Math.abs(q.x)));
    this.height = -this.lip.y;
  }
  outline(angle: number) {
    return angle ? this.profile.map((q) => rotate(q, angle)) : this.profile;
  }
  holds(angle: number) {
    const lip = rotate(this.lip, Math.abs(angle));
    return area(below(this.outline(Math.abs(angle)), lip.y)) / this.unit;
  }
  line(amount: number, angle = 0) {
    return surface(this.outline(angle), amount * this.unit);
  }
}
export interface Pose extends Point {
  angle: number;
}
export function transform(pos: Pose, vessel: Vessel, p: Point) {
  const q = rotate(p, pos.angle);
  return { x: pos.x + q.x * vessel.scale, y: pos.y + q.y * vessel.scale };
}
export const smooth = (u: number) => {
  const k = clamp(u);
  return k * k * (3 - 2 * k);
};
export interface Drop {
  amount: number;
  from: Point;
  start: number;
}
export const gravity = 2300;
export const dropY = (q: Drop, age: number) => q.from.y + gravity * (age - q.start) ** 2 * 0.5;
export class Pour extends Lab<PourLevel> {
  readonly dishes: Vessel[];
  readonly cylinder: Vessel;
  readonly basin?: Vessel;
  readonly stream: Drop[] = [];
  readonly drain: Drop[] = [];
  splashed = -1;
  index = 0;
  stage = 0;
  tilt = 0;
  amount: number;
  received = 0;
  landed = -1;
  released = -1;
  velocity = 0;
  meterAt = -1;
  valveAt = -1;
  emptyAt = -1;
  movingAt = -1;
  tank = 0;
  compared = false;
  lastTilt = 0;
  movedAt = -1;
  constructor(l: PourLevel, g: Geometry) {
    super(l, new Elements(1, 1));
    this.dishes = l.shapes.map((id, i) => new Vessel(g, id, this.relay ? undefined : l.supply[i] * 1.06));
    this.cylinder = new Vessel(g, 'cylinder');
    if (!this.relay) this.basin = new Vessel(g, 'basin');
    this.amount = l.supply[0];
  }
  get relay() {
    return this.level.task === 'relay';
  }
  get source() {
    return this.dishes[this.index];
  }
  get dest() {
    return this.relay ? (this.dishes[this.index + 1] ?? this.cylinder) : this.cylinder;
  }
  get volume() {
    return this.relay ? this.level.supply[0] : this.level.supply[this.index];
  }
  get inFlight() {
    return this.stream.reduce((a, q) => a + q.amount, 0) + this.drain.reduce((a, q) => a + q.amount, 0);
  }
  get total() {
    return this.amount + this.received + this.inFlight + this.tank;
  }
  get bonus() {
    return this.relay ? this.compared : this.tried.size >= 2;
  }
  get assembled() {
    return this.meterAt >= 0 ? smooth((this.age - this.meterAt) / 0.81) : 0;
  }
  get transfer() {
    return this.movingAt >= 0 ? smooth((this.age - this.movingAt) / 0.84) : 1;
  }
  get receiver(): Pose {
    return { ...this.level.receiver, y: this.level.receiver.y - this.assembled * 246, angle: 0 };
  }
  get destinationY() {
    return this.receiver.y + this.dest.line(this.received) * this.dest.scale;
  }
  get valve() {
    return { x: this.receiver.x, y: this.receiver.y + 24 };
  }
  get vat(): Pose {
    return { x: this.receiver.x, y: 700, angle: 0 };
  }
  get basinY() {
    return this.vat.y + (this.basin?.line(this.tank) ?? 0);
  }
  get gate() {
    return this.valveAt >= 0;
  }
  get measuring() {
    return this.meterAt >= 0;
  }
  get flying() {
    return this.stream.length > 0;
  }
  home(i = this.index): Pose {
    const x = this.relay ? 275 : 239,
      y = this.relay ? 401 + this.dishes[i].height * 0.49 : i === 0 ? 338 : 606;
    return { x, y, angle: 0 };
  }
  pose(i = this.index): Pose {
    const home = this.home(i),
      dish = this.dishes[i];
    if (i !== this.index) return home;
    const u = clamp(this.tilt);
    const lifted = smooth(u / 0.24);
    const angle = 2.4 * clamp((u - 0.24) / 0.76);
    const lip = rotate(dish.lip, angle);
    const verts = dish.outline(angle);
    const upper = this.level.receiver.y - this.dest.height - 30;
    const high = upper - Math.max(...verts.map((v) => (v.y - lip.y) * dish.scale));
    // Leave space for the handle when the jug rotates past horizontal.
    const grip = rotate(dish.grip, angle);
    const low = 91 - Math.min((grip.y - lip.y - 41) * dish.scale, ...verts.map((v) => (v.y - lip.y) * dish.scale));
    const pourY = clamp(267, low, Math.max(low, high));
    const start = this.level.receiver;
    return {
      x: mix(mix(start.x, home.x, this.transfer), start.x - dish.scale * lip.x, lifted),
      y: mix(mix(start.y, home.y, this.transfer), pourY - dish.scale * lip.y, lifted),
      angle,
    };
  }
  handle(i = this.index) {
    const dish = this.dishes[i];
    return transform(this.pose(i), dish, dish.grip);
  }
  get hintIcon() {
    return this.measuring ? 'hatch' : 'jug-grip';
  }
  guide() {
    if (this.gate || this.flying || this.movingAt >= 0) return [];
    if (this.measuring) return this.assembled < 1 ? [] : [this.valve];
    const i = !this.relay && this.tried.has(0) ? 1 : this.index;
    const start = this.handle(i);
    return [start, { x: start.x + 160, y: start.y - 124 }, { x: start.x + 396, y: Math.max(95, start.y - 288) }];
  }
  pick(p: Point): Handle | undefined {
    if (this.transfer < 1 || this.gate) return;
    if (this.measuring) {
      if (this.assembled >= 1 && near(p, this.valve, 74)) return ['tap', p];
      this.reject(p, 'hatch');
      return;
    }
    for (let i = 0; i < this.dishes.length; i++) {
      if (i !== this.index && (this.relay || this.received > 0 || this.flying || this.tilt > 0)) continue;
      const q = this.pose(i),
        d = this.dishes[i];
      if (
        near(p, this.handle(i), 69) ||
        rect(p, { x: q.x, y: q.y - (d.height * d.scale) / 2 }, 2 * d.width * d.scale + 54, d.height * d.scale + 51)
      )
        return [i, p];
    }
  }
  press(g: Grip) {
    this.lastTilt = this.tilt;
    if (typeof g.part === 'number' && g.part !== this.index) {
      this.index = g.part;
      this.amount = this.volume;
    }
  }
  drag(g: Grip) {
    if (typeof g.part !== 'number') return;
    const dx = g.point.x - g.start.x,
      dy = g.point.y - g.start.y;
    const next = clamp(this.lastTilt + (dx - 1.12 * dy) / 540);
    this.movedAt = this.age;
    this.velocity = clamp((next - this.tilt) * 53, -4, 4);
    this.tilt = next;
  }
  drop(g: Grip) {
    if (g.part === 'tap') {
      if (near(g.point, this.valve, 78)) this.valveAt = this.age;
      else this.reject(g.point, 'hatch');
      return;
    }
    this.released = this.age;
    if (this.amount > 1 && this.received + this.inFlight > 1) this.compared = true;
    if (!this.flying && this.received === 0) this.reject(g.point, 'jug-grip');
  }
  private pour() {
    if (!this.grip) this.tilt = clamp(this.tilt - dt * 2.9);
    if (this.grip && this.age - this.movedAt > 0.05) this.velocity *= 0.78;
    const pose = this.pose();
    if (pose.angle > 0 && this.amount > 0) {
      const excess = this.amount - this.source.holds(pose.angle);
      if (excess > 1e-7) {
        const amount = Math.min(excess, (39 + 117 * Math.sqrt(excess / this.volume)) * dt);
        this.amount -= amount;
        const lip = transform(pose, this.source, this.source.lip);
        this.stream.push({ amount, from: lip, start: this.age });
      }
    }
    if (this.flying) {
      const y = this.destinationY;
      for (let i = this.stream.length - 1; i >= 0; i--) {
        const q = this.stream[i];
        if (dropY(q, this.age) < y) continue;
        this.received += q.amount;
        this.stream.splice(i, 1);
        this.landed = this.age;
      }
    }
  }
  private finish() {
    if (this.assembled < 1 || !this.gate) return false;
    const n = Math.min(this.received, 132 * dt);
    this.received -= n;
    if (n > 0) this.drain.push({ amount: n, from: this.valve, start: this.age });
    if (this.drain.length) {
      const y = this.basinY;
      while (this.drain.length && dropY(this.drain[0], this.age) >= y) {
        this.tank += this.drain.shift()!.amount;
        this.splashed = this.age;
      }
    }
    if (this.received > 1e-6 || this.drain.length) return false;
    if (this.emptyAt < 0) this.emptyAt = this.age;
    if (this.age - this.emptyAt < 0.7) return false;
    if (Math.abs(this.tank - this.level.target) < 0.01) return true;
    // The short fill is visible before the sample returns for a second trial.
    const returned = Math.min(this.tank, 164 * dt);
    this.tank -= returned;
    this.amount += returned;
    if (this.tank < 1e-6) {
      this.meterAt = this.valveAt = this.emptyAt = -1;
      this.demonstrate();
    }
    return false;
  }
  advance() {
    if (this.won) return true;
    if (this.measuring) return this.finish();
    if (this.movingAt >= 0) {
      if (this.transfer < 1) return false;
      this.movingAt = -1;
      this.demonstrate();
    }
    this.pour();
    if (this.amount > 1e-6 || this.flying || this.received < this.volume - 1e-6) return false;
    this.tried.add(this.index);
    if (this.age - this.landed < 0.75) return false;
    this.grip = undefined;
    this.tilt = 0;
    if (!this.relay) {
      this.meterAt = this.age;
      this.demonstrate();
      return false;
    }
    if (this.index === this.dishes.length - 1) return Math.abs(this.received - this.level.target) < 0.01;
    this.index++;
    this.stage++;
    this.amount = this.received;
    this.received = 0;
    this.movingAt = this.age;
    this.released = this.age;
    return false;
  }
}
