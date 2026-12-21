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
const capacity = 5;
const travel = 48;

// One cell per fixed-volume ball. Both start with a gram of air and the
// same shell. The pump adds air to the left ball, never to the beam.
export class Balance extends GridLab<BalanceLevel> {
  angle = 0;
  omega = 0;
  stroke = 0;
  private sent = false;
  private stiff = false;
  private heaviest = 0;
  blockedAt = -Infinity;
  get resistance() {
    return this.full && (this.grip?.part === 'pump' || this.age - this.blockedAt < 0.75);
  }
  pulse = -1;
  open = false;
  nextVent = 0;
  settledAt = -1;
  readonly pans: number[];
  constructor(l: BalanceLevel) {
    super(l, new Elements(2, 1, M.Air));
    this.pans = l.weights.map(() => -1);
  }
  get extra() {
    return this.field.amount[0] - 1;
  }
  get balanced() {
    return this.full && this.pans.includes(1) && this.load(0) === this.load(1);
  }
  get comparison(): [number, number] {
    return [this.heaviest, capacity];
  }
  get bonus() {
    return this.balanced && this.heaviest <= capacity;
  }
  get full() {
    return this.extra >= capacity;
  }
  get firmness() {
    return this.extra / capacity;
  }
  get ballHeight() {
    return 0.85;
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
  private installed(j: number) {
    return this.grip?.part === j && this.grip.lifted ? -1 : this.pans[j];
  }
  load(i: number) {
    return (
      this.level.shell +
      this.field.amount[i] +
      this.pans.reduce((acc, _, j) => acc + (this.installed(j) === i ? this.level.weights[j].g : 0), 0)
    );
  }
  ball(i: number) {
    return {
      x: this.joint(i).x - (this.pans.some((_, j) => this.installed(j) === i) ? 31 : 0),
      y: this.floor(i) - 58 * (i === 0 ? this.ballHeight : 0.85),
    };
  }
  get valve() {
    const b = this.ball(0);
    return { x: b.x - 10, y: b.y - 49 * this.ballHeight };
  }
  weight(i: number) {
    const n = this.pans[i];
    if (n < 0) return this.follow(i, this.level.weights[i].at);
    // Up to two weights on each tray. Keep both handles exposed and
    // set the heavier one below, irrespective of the order of placement.
    const upper = this.pans.some((_, j) => j > i && this.installed(j) === n);
    return this.follow(i, { x: this.joint(n).x + 63, y: this.floor(n) - (upper ? 77 : 0) });
  }
  guide() {
    if (this.open || this.balanced) return [];
    if (!this.full) return [this.pump, { x: this.pump.x, y: this.pump.y + travel }];
    const i = this.pans.findIndex((n) => n < 0);
    if (i < 0) return [];
    const p = this.weight(i);
    return [{ x: p.x, y: p.y - 28 }];
  }
  pick(p: Point): Handle | undefined {
    let hit = -1,
      gap = 57;
    for (let i = 0; i < this.pans.length; i++) {
      const q = this.weight(i);
      const d = Math.hypot(p.x - q.x, p.y - q.y + 32);
      if (d < gap) {
        hit = i;
        gap = d;
      }
    }
    if (hit >= 0) return [hit, this.weight(hit)];
    if (near(p, this.valve, 55) || near(p, this.ball(0), 64)) {
      if (this.extra) return ['vent', p];
      this.reject(p, 'pump');
      return;
    }
    if (rect(p, { x: this.pump.x, y: this.pump.y + 55 }, 155, 202)) {
      return ['pump', this.pump];
    }
    this.reject(p, this.extra ? 'weight' : 'pump');
  }
  press(g: Grip) {
    if (g.part === 'pump') {
      this.stiff = this.full;
      if (this.stiff) this.blockedAt = this.age;
      this.sent = false;
      this.open = false;
    }
  }
  private add(n: number) {
    this.field.put(0, M.Air, ambient, 1 + clamp(this.extra + n, 0, capacity));
  }
  drag(g: Grip) {
    if (g.part !== 'pump') return;
    const depth = clamp(g.point.y - g.from.y, 0, travel);
    this.stroke = this.stiff ? depth * 0.08 : depth;
    if (this.stiff) this.blockedAt = this.age;
    // One downstroke moves one charge through the check valve. Even
    // reversing direction several times cannot add a second gram.
    if (!this.stiff && !this.sent && depth >= 0.81 * travel) {
      this.add(1);
      this.sent = true;
      this.pulse = this.age;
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
    } else if (i === 'pump') {
      if (!this.sent && !this.stiff) this.reject(g.start, 'pump');
      if (this.stiff) this.blockedAt = this.age;
    } else if (typeof i === 'number') {
      if (!g.lifted) {
        this.reject(g.start, 'pan');
        return;
      }
      for (let j = 0; j < 2; j++) {
        const q = { x: this.joint(j).x, y: this.floor(j) };
        if (!rect(g.point, q, 310, 229)) continue;
        if (this.pans.filter((n, k) => n === j && k !== i).length >= 2) {
          this.reject(g.touch, 'weight');
          return;
        }
        this.pans[i] = j;
        this.recordWeights();
        return;
      }
      this.pans[i] = -1;
      if (!near(g.point, this.level.weights[i].at, 109)) this.reject(g.point, 'pan');
      this.demonstrate();
    }
  }
  private recordWeights() {
    if (!this.full || this.open) return;
    const added = this.pans.reduce(
      (sum, n, i) => sum + (n === 1 ? 1 : n === 0 ? -1 : 0) * this.level.weights[i].g,
      0
    );
    this.heaviest = Math.max(this.heaviest, added);
  }
  advance() {
    if (this.won) return true;
    if (!this.holding) this.recordWeights();
    if (this.grip?.part !== 'pump') this.stroke = Math.max(0, this.stroke - dt * 233);
    if (this.open && this.age >= this.nextVent) {
      this.add(-1);
      // The next fill starts a fresh weighing. Never remove a child's
      // weights when air leaves the ball.
      this.heaviest = 0;
      this.observedSites.add(1);
      this.nextVent = this.age + 0.42;
      if (!this.extra) {
        this.open = false;
        this.demonstrate();
      }
    }
    // The central pivot has a weak centring spring. A damped torque
    // integration keeps quick strokes and reversals continuous.
    const delta = this.load(1) - this.load(0);
    this.omega += (6.7 * delta * Math.cos(this.angle) - 79 * this.angle - 13 * this.omega) * dt;
    this.angle = clamp(this.angle + this.omega * dt, -0.35, 0.35);
    if (Math.abs(this.angle) >= 0.35) this.omega = 0;
    if (!this.holding && this.pans.includes(0) && delta < 0 && this.angle < -0.055) this.observedSites.add(0);
    // Equal empty balls are the starting observation, not the target.
    if (!this.balanced || this.holding || this.open || Math.abs(this.angle) > 0.012 || Math.abs(this.omega) > 0.052) {
      this.settledAt = -1;
    } else if (this.settledAt < 0) this.settledAt = this.age;
    return this.settledAt >= 0 && this.age - this.settledAt > 0.84;
  }
}
