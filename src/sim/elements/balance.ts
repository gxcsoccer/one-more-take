import { Elements, M, ambient, dt } from '../elements';
import { rotate } from './geometry';
import { GridLab, near, rect, clamp, type Level, type Handle, type Grip, type Point } from './lab';

export interface BalanceLevel extends Level {
  kind: 'balance';
  axle: Point;
  pump: Point;
  shell: number;
  weights: { g: number; at: Point }[];
}
const capacity = 4;

// One cell per flexible ball. Both start with a gram of air and the
// same shell. The pump adds air to the left ball, never to the beam.
export class Balance extends GridLab<BalanceLevel> {
  angle = 0;
  omega = 0;
  stroke = 0;
  high = 0;
  open = false;
  nextVent = 0;
  seen = false;
  settledAt = -1;
  readonly pans: number[];
  constructor(l: BalanceLevel) {
    super(l, new Elements(2, 1, M.Air));
    this.pans = l.weights.map(() => -1);
  }
  get extra() {
    return this.field.amount[0] - 1;
  }
  get bonus() {
    return this.tried.has(1);
  }
  get pump() {
    return { x: this.level.pump.x, y: this.level.pump.y - 196 + this.stroke };
  }
  joint(i: number) {
    const a = rotate({ x: i === 0 ? -244 : 244, y: 0 }, this.angle);
    return { x: this.level.axle.x + a.x, y: this.level.axle.y + a.y };
  }
  floor(i: number) {
    return this.joint(i).y + 135;
  }
  load(i: number) {
    return (
      this.level.shell +
      this.field.amount[i] +
      this.pans.reduce((acc, n, j) => acc + (n === i ? this.level.weights[j].g : 0), 0)
    );
  }
  ball(i: number) {
    return { x: this.joint(i).x - (this.pans.includes(i) ? 31 : 0), y: this.floor(i) - 49 };
  }
  get valve() {
    const b = this.ball(0);
    return { x: b.x - 10, y: b.y - (this.extra >= 2 ? 42 : 5) };
  }
  weight(i: number) {
    if (this.grip?.part === i && this.grip.lifted) return this.grip.point;
    const n = this.pans[i];
    if (n < 0) return this.level.weights[i].at;
    return { x: this.joint(n).x + 63, y: this.floor(n) };
  }
  guide() {
    if (!this.extra) return [this.pump, { x: this.pump.x, y: this.pump.y + 72 }];
    if (this.open) return [];
    const i = this.level.weights.findIndex((w) => w.g === this.extra);
    if (i < 0 || this.pans[i] === 1) return [this.valve];
    const q = this.weight(i);
    return [
      { x: q.x, y: q.y - 35 },
      { x: this.joint(1).x + 63, y: this.floor(1) - 38 },
    ];
  }
  pick(p: Point): Handle | undefined {
    for (let i = 0; i < this.pans.length; i++) {
      const q = this.weight(i);
      if (rect(p, { x: q.x, y: q.y - 32 }, 84, 111)) return [i, q];
    }
    if (near(p, this.valve, 55) || near(p, this.ball(0), 64)) {
      if (this.extra) return ['vent', p];
      this.reject(p, 'pump');
      return;
    }
    if (rect(p, { x: this.pump.x, y: this.pump.y + 55 }, 155, 202)) {
      if (this.extra >= capacity) {
        this.reject(p, 'hatch');
        return;
      }
      return ['pump', this.pump];
    }
    this.reject(p, this.extra ? 'weight' : 'pump');
  }
  press(g: Grip) {
    if (g.part === 'pump') {
      this.high = 0;
      this.open = false;
    }
  }
  private add(n: number) {
    this.field.put(0, M.Air, ambient, 1 + clamp(this.extra + n, 0, capacity));
  }
  drag(g: Grip) {
    if (typeof g.part === 'number') {
      this.pans[g.part] = -1;
      return;
    }
    if (g.part !== 'pump') return;
    const depth = clamp(g.point.y - g.from.y, 0, 72);
    this.stroke = depth;
    const units = Math.round(depth / 18);
    if (units > this.high) {
      this.add(units - this.high);
      this.high = units;
      this.tried.add(0);
    }
  }
  drop(g: Grip) {
    const i = g.part;
    if (i === 'vent') {
      if (!near(g.point, g.start, 65)) {
        this.reject(g.point, 'hatch');
        return;
      }
      this.open = !this.open;
      this.nextVent = this.age + 0.22;
      this.tried.add(2);
    } else if (i === 'pump') {
      if (!this.high) this.reject(g.start, 'pump');
      else this.demonstrate();
    } else if (typeof i === 'number') {
      if (!g.lifted) {
        this.reject(g.start, 'pan');
        return;
      }
      for (let j = 0; j < 2; j++) {
        const q = { x: this.joint(j).x, y: this.floor(j) };
        if (!rect(g.point, q, 310, 229)) continue;
        const prev = this.pans.indexOf(j);
        if (prev >= 0) this.pans[prev] = -1;
        this.pans[i] = j;
        this.tried.add(1);
        return;
      }
      if (!near(g.point, this.level.weights[i].at, 109)) this.reject(g.point, 'pan');
    }
  }
  advance() {
    if (this.won) return true;
    if (this.grip?.part !== 'pump') this.stroke = Math.max(0, this.stroke - dt * 233);
    if (this.open && this.age >= this.nextVent) {
      this.add(-1);
      this.nextVent = this.age + 0.42;
      if (!this.extra) this.open = false;
    }
    // The central pivot has a weak centring spring. A damped torque
    // integration keeps quick strokes and reversals continuous.
    const delta = this.load(1) - this.load(0);
    this.omega += (6.7 * delta * Math.cos(this.angle) - 79 * this.angle - 13 * this.omega) * dt;
    this.angle = clamp(this.angle + this.omega * dt, -0.35, 0.35);
    if (Math.abs(this.angle) >= 0.35) this.omega = 0;
    if (this.extra > 0 && (this.angle < -0.048 || (delta === 0 && this.pans.includes(1)))) this.seen = true;
    if (
      !this.seen ||
      this.grip ||
      this.open ||
      delta !== 0 ||
      Math.abs(this.angle) > 0.012 ||
      Math.abs(this.omega) > 0.052
    ) {
      this.settledAt = -1;
    } else if (this.settledAt < 0) this.settledAt = this.age;
    return this.settledAt >= 0 && this.age - this.settledAt > 0.84;
  }
}
