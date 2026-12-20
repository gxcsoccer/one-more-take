import { dt } from '../elements';
import { smooth, Lab, clamp, near, mix, rect, type Level, type Point, type Grip, type Handle } from './lab';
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
export interface Drop {
  amount: number;
  from: Point;
  start: number;
}
export const gravity = 2300;
export const dropY = (q: Drop, age: number) => q.from.y + gravity * (age - q.start) ** 2 * 0.5;
type Phase = 'pour' | 'short' | 'return' | 'home' | 'fill' | 'stone';
export class Pour extends Lab<PourLevel> {
  readonly dishes: Vessel[];
  readonly cylinder: Vessel;
  readonly stream: Drop[] = [];
  readonly drain: Drop[] = [];
  phase: Phase = 'pour';
  private phaseAt = 0;
  private carried?: Pose;
  private aiming = false;
  private releasedAt = -1;
  private beforeReturn?: Pose;
  private movingAt = -1;
  private drainAt = -1;
  index = 0;
  tilt = 0;
  amount: number;
  received = 0;
  landed = -1;
  tank = 0;
  splashed = -1;
  rockAt = -1;
  private rockFrom?: Point;
  constructor(l: PourLevel, g: Geometry) {
    super(l);
    this.dishes = l.shapes.map((id, i) => new Vessel(g, id, this.relay ? undefined : l.supply[i] * 1.06));
    this.cylinder = new Vessel(g, 'cylinder');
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
    return this.stream.reduce((n, q) => n + q.amount, 0) + this.drain.reduce((n, q) => n + q.amount, 0);
  }
  get total() {
    return this.amount + this.received + this.inFlight + this.tank;
  }
  get bonus() {
    return this.relay
      ? this.tried.size === this.dishes.length
      : this.tried.size === 1 && this.volume === this.level.target;
  }
  get comparison(): [number, number] {
    return this.relay ? [this.tried.size, this.dishes.length] : super.comparison;
  }
  get observation(): [number, number] {
    return [Math.min(2, this.observedSites.size), 2];
  }
  get elapsedPhase() {
    return this.age - this.phaseAt;
  }
  private change(phase: Phase) {
    this.phase = phase;
    this.phaseAt = this.age;
    this.idle = 0;
  }
  get transfer() {
    return this.movingAt < 0 ? 1 : smooth((this.age - this.movingAt) / 0.9);
  }
  get assembled() {
    if (this.phase === 'home') return 1 - smooth(this.elapsedPhase / 0.91);
    if (this.phase === 'return' || this.phase === 'fill') return smooth(this.elapsedPhase / 0.91);
    return this.phase === 'stone' ? 1 : 0;
  }
  get receiver(): Pose {
    const q = this.level.receiver;
    return { x: q.x, y: mix(q.y, 359, this.assembled), angle: 0 };
  }
  get destinationY() {
    return this.receiver.y + this.dest.line(this.received) * this.dest.scale;
  }
  get valve() {
    return { x: this.receiver.x, y: this.receiver.y + 24 };
  }
  get gate() {
    return this.drainAt >= 0;
  }
  get vat(): Pose {
    const t = this.phase === 'stone' ? smooth(this.elapsedPhase / 0.89) : 0;
    return { x: mix(this.receiver.x, 620, t), y: mix(706, 624, t), angle: 0 };
  }
  get basinY() {
    if (this.phase === 'return') return this.pose().y + this.source.scale * this.source.line(this.amount);
    return this.vat.y + this.cylinder.line(this.indicated);
  }
  get rock() {
    if (!this.rockFrom) return this.follow('stone', { x: 279, y: 318 });
    const t = this.age - this.rockAt;
    const to = this.vat;
    const launch = to.y - this.cylinder.height - 50;
    if (t <= 0.32)
      return { x: mix(this.rockFrom.x, to.x, smooth(t / 0.32)), y: mix(this.rockFrom.y, launch, smooth(t / 0.32)) };
    return { x: to.x, y: Math.min(to.y - 36, launch + (gravity * (t - 0.32) ** 2) / 2) };
  }
  get displacement() {
    if (this.rockAt < 0) return 0;
    // Only the submerged fraction displaces water. The rising surface
    // in turn covers more of the stone. Solve their common waterline.
    const y = this.rock.y - this.vat.y;
    let rise = 0;
    for (let j = 0; j < 6; j++) {
      const h = clamp((y + 26 - this.cylinder.line(this.tank + rise)) / 52);
      rise = 20 * smooth(h);
    }
    return rise;
  }
  get indicated() {
    return this.tank + this.displacement;
  }
  get gauges() {
    if (this.relay) {
      if (this.transfer < 1 || this.carried || this.phase !== 'pour' || this.amount <= 0) return [];
      const q = this.home();
      return [{ id: this.index, x: q.x + this.source.width + 76, y: q.y + this.source.line(this.amount) }];
    }
    if (this.phase === 'return' || this.phase === 'home') return [];
    const stone = this.phase === 'stone',
      q = stone ? this.vat : this.receiver;
    return [{ id: stone ? 1 : 0, x: q.x + 132, y: q.y + this.cylinder.line(this.level.target) }];
  }
  home(i = this.index): Pose {
    if (!this.relay && this.dishes.length === 1) return { x: 345, y: 470, angle: 0 };
    const x = this.relay ? 275 : 239;
    const y = this.relay ? 401 + this.dishes[i].height * 0.49 : i === 0 ? 338 : 606;
    return { x, y, angle: 0 };
  }
  get mouth() {
    return { x: this.receiver.x, y: this.receiver.y - this.dest.height };
  }
  get pouring() {
    return this.aiming || this.tilt > 0;
  }
  get pulse() {
    return this.idle > 5 || this.hint > this.age;
  }
  pose(i = this.index): Pose {
    const home = this.home(i);
    if (i !== this.index) return home;
    if (this.phase === 'return' || this.phase === 'home') {
      return { x: mix(home.x, this.receiver.x, this.assembled), y: mix(home.y, 693, this.assembled), angle: 0 };
    }
    if (this.transfer < 1)
      return {
        x: mix(this.receiver.x, home.x, this.transfer),
        y: mix(this.receiver.y, home.y, this.transfer),
        angle: 0,
      };
    if (!this.carried) return home;
    if (this.beforeReturn) {
      const u = smooth((this.age - this.releasedAt) / 0.48);
      return {
        x: mix(this.beforeReturn.x, home.x, u),
        y: mix(this.beforeReturn.y, home.y, u),
        angle: mix(this.beforeReturn.angle, 0, u),
      };
    }
    // Carry at the original grab offset. Only the last few centimetres
    // dock the lip over the receiving vessel and pivot around it.
    const dish = this.source;
    const u = smooth(this.tilt / 0.28);
    const angle = 2.4 * smooth((this.tilt - 0.28) / 0.72);
    const lip = rotate(dish.lip, angle);
    const top = this.mouth.y - 34;
    const verts = dish.outline(angle);
    const handle = rotate(dish.grip, angle);
    const high = top - Math.max(...verts.map((v) => (v.y - lip.y) * dish.scale));
    const low = 86 - Math.min((handle.y - lip.y - 39) * dish.scale, ...verts.map((v) => (v.y - lip.y) * dish.scale));
    const y = clamp(276, low, Math.max(low, high));
    return {
      x: mix(this.carried.x, this.mouth.x - lip.x * dish.scale, u),
      y: mix(this.carried.y, y - lip.y * dish.scale, u),
      angle,
    };
  }
  handle(i = this.index) {
    return transform(this.pose(i), this.dishes[i], this.dishes[i].grip);
  }
  get hintIcon() {
    if (this.phase === 'stone') return 'stone';
    if (this.phase === 'fill') return 'hatch';
    return this.phase === 'short' ? 'volume-mark' : 'jug-grip';
  }
  guide() {
    if (this.phase === 'fill' && !this.gate) return [this.valve];
    if (this.phase === 'stone' && this.rockAt < 0) return [this.rock];
    if (this.phase !== 'pour' || this.pouring || this.transfer < 1) return [];
    return this.relay ? [this.handle(), this.mouth] : [this.mouth];
  }
  pick(p: Point): Handle | undefined {
    if (this.phase === 'stone') {
      if (this.elapsedPhase < 0.89) return;
      if (this.rockAt < 0 && near(p, this.rock, 67)) return ['stone', this.rock];
      return;
    }
    if (this.phase === 'fill') {
      if (!this.gate && this.assembled === 1 && near(p, this.valve, 74)) return ['tap', this.valve];
      return;
    }
    if (this.phase !== 'pour' || this.transfer < 1 || this.pouring || this.beforeReturn || this.amount < 1e-6) return;
    for (let i = 0; i < this.dishes.length; i++) {
      if (i !== this.index && (this.relay || this.received > 0 || this.stream.length)) continue;
      const q = this.home(i),
        d = this.dishes[i];
      if (
        near(p, this.handle(i), 64) ||
        rect(p, { x: q.x, y: q.y - (d.height * d.scale) / 2 }, 2 * d.width * d.scale + 46, d.height * d.scale + 34)
      )
        return [i, q];
    }
  }
  protected press(g: Grip) {
    if (typeof g.part !== 'number') return;
    if (g.part !== this.index) {
      this.index = g.part;
      this.amount = this.volume;
    }
    this.carried = this.home();
  }
  drag(g: Grip) {
    if (typeof g.part !== 'number') return;
    const d = this.source;
    this.carried = {
      x: clamp(g.point.x, Math.max(109, (-d.grip.x + 25) * d.scale), 976 - d.width * d.scale),
      y: clamp(g.point.y, 86 + d.height * d.scale, 715),
      angle: 0,
    };
    const lip = transform(this.carried, d, d.lip),
      rim = this.mouth;
    this.aiming =
      (Math.abs(lip.x - rim.x) < 140 && lip.y < rim.y + 42) ||
      rect(g.touch, rim, 226, 247) ||
      rect(g.point, rim, 240, 314);
  }
  private putBack() {
    this.beforeReturn = this.pose();
    this.releasedAt = this.age;
    this.tilt = 0;
    this.aiming = false;
  }
  protected cancel(g: Grip) {
    if (typeof g.part === 'number') {
      if (g.lifted) this.putBack();
      else this.carried = undefined;
    }
  }
  drop(g: Grip) {
    if (g.part === 'stone') {
      const lip = { x: this.vat.x, y: this.vat.y - this.cylinder.height };
      if (g.lifted && Math.abs(g.point.x - lip.x) < 106 && g.point.y < lip.y + 110) {
        this.rockAt = this.age;
        this.rockFrom = g.point;
      } else this.reject(g.touch, 'cylinder');
      return;
    }
    if (g.part === 'tap') {
      if (near(g.touch, this.valve, 78)) this.drainAt = this.age;
      else this.reject(g.touch);
      return;
    }
    if (!g.lifted) {
      this.carried = undefined;
      if (this.relay) this.observedSites.add(this.index);
      this.hint = this.age + 0.72;
      return;
    }
    if (!this.aiming) {
      if (!this.received && !this.stream.length) this.reject(g.touch, 'volume-mark');
      this.putBack();
    }
  }
  private pour() {
    if (this.beforeReturn && this.age - this.releasedAt >= 0.48) {
      this.beforeReturn = this.carried = undefined;
    }
    if (this.aiming || this.tilt > 0) {
      this.tilt = clamp(this.tilt + dt * (this.aiming ? 1.48 : -3.4));
      const q = this.pose();
      if (this.aiming && q.angle > 0 && this.amount > 0) {
        const excess = this.amount - this.source.holds(q.angle);
        if (excess > 1e-7) {
          const amount = Math.min(excess, (54 + 136 * Math.sqrt(excess / this.volume)) * dt);
          this.amount -= amount;
          const lip = transform(q, this.source, this.source.lip);
          this.stream.push({ amount, from: lip, start: this.age });
        }
      }
      if (this.amount < 1e-6 && !this.holding && this.aiming) this.putBack();
    }
    if (this.stream.length) {
      const y = this.destinationY;
      for (let i = this.stream.length - 1; i >= 0; i--) {
        const d = this.stream[i];
        if (dropY(d, this.age) < y) continue;
        this.received += d.amount;
        this.stream.splice(i, 1);
        this.landed = this.age;
      }
    }
  }
  private decant() {
    if (!this.gate || this.assembled < 1) return;
    const n = Math.min(this.received, 115 * dt);
    this.received -= n;
    if (n > 0) this.drain.push({ amount: n, from: this.valve, start: this.age });
    while (this.drain.length && dropY(this.drain[0], this.age) >= this.basinY) {
      const amount = this.drain.shift()!.amount;
      if (this.phase === 'return') this.amount += amount;
      else this.tank += amount;
      this.splashed = this.age;
    }
    if (this.received > 1e-6 || this.drain.length || this.age - this.splashed < 0.6 || this.holding) return;
    this.drainAt = -1;
    this.change(this.phase === 'return' ? 'home' : 'stone');
  }
  advance() {
    if (this.won) return true;
    if (this.phase === 'stone')
      return this.rockAt >= 0 && this.age - this.rockAt > 2.5 && Math.abs(this.indicated - 200) < 0.01;
    if (this.phase === 'short') {
      if (this.elapsedPhase >= 2.4 && !this.holding) {
        this.change('return');
        this.drainAt = this.age;
      }
      return false;
    }
    if (this.phase === 'home') {
      if (this.assembled === 0 && !this.holding) this.change('pour');
      return false;
    }
    if (this.phase === 'return' || this.phase === 'fill') {
      this.decant();
      return false;
    }
    if (this.movingAt >= 0) {
      if (this.transfer < 1) return false;
      this.movingAt = -1;
      this.idle = 0;
    }
    this.pour();
    if (
      this.amount > 1e-6 ||
      this.stream.length ||
      this.received < this.volume - 1e-6 ||
      this.beforeReturn ||
      this.holding
    )
      return false;
    this.tried.add(this.index);
    if (this.age - this.landed < 0.88) return false;
    if (!this.relay) {
      this.change(Math.abs(this.received - this.level.target) < 0.01 ? 'fill' : 'short');
      return false;
    }
    if (this.index === this.dishes.length - 1) return Math.abs(this.received - this.level.target) < 0.01;
    this.index++;
    this.amount = this.received;
    this.received = 0;
    this.movingAt = this.age;
    return false;
  }
}
