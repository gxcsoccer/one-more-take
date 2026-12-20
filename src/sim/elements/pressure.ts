import { Elements, M, compress, dt, ambient } from '../elements';
import { flow } from './fluids';
import { GridLab, near, rect, clamp, type Level, type Grip, type Point, type Handle } from './lab';

export interface PressureLevel extends Level {
  kind: 'pressure';
  chambers: [number, number, number];
  base: number;
  stroke: number;
}

const w = 8,
  h = 16,
  x = [1, 13, 25];
const port = { x: 9, y: 14, w: 4, h: 2 };
const full = w * h;
const charge = full * 2 + port.w * port.h;
// A single cord runs from one handle, around a travelling pulley on
// the weight, to the other handle. The load moves half the stroke.
export class Pressure extends GridLab<PressureLevel> {
  readonly unit = 290 / h;
  readonly dots = 96;
  readonly tracers = new Float32Array(this.dots);
  readonly opening: Point;
  readonly masses = [charge, 0, 0];
  distributionAt = -1;
  openedAt = -1;
  blockedAt = -1;
  catchAt = -1;
  rows = 0;
  previous = 0;
  returnAt = -1;
  constructor(l: PressureLevel) {
    super(l, new Elements(34, 18, M.Glass));
    const f = this.field;
    f.fill({ x: x[0], y: 1, w, h }, M.Air, ambient, charge / full);
    f.fill({ x: x[1], y: 1, w, h }, M.Vacuum);
    f.fill({ x: x[2], y: 1, w, h }, M.Water);
    this.opening = { x: (l.chambers[0] + l.chambers[1]) / 2, y: l.base - 2 * this.unit };
  }
  get open() {
    return this.openedAt >= 0;
  }
  get ready() {
    return this.distributionAt >= 0;
  }
  get length() {
    return this.unit * this.rows;
  }
  get top() {
    return this.level.base - 290;
  }
  get goal() {
    return this.level.base - (this.level.stroke * this.unit) / 2;
  }
  get load() {
    return { x: (this.level.chambers[1] + this.level.chambers[2]) / 2, y: this.level.base - this.length / 2 };
  }
  get total() {
    return this.masses[0] + this.masses[1] + this.masses[2];
  }
  get bonus() {
    return this.tried.has(2) && this.tried.has(0);
  }
  get latched() {
    return this.catchAt >= 0;
  }
  face(i: number) {
    return this.top + (i === 0 ? this.length : 0);
  }
  handle(i: number) {
    return { x: this.level.chambers[i], y: this.face(i) - 188 };
  }
  density(i: number) {
    return this.masses[i] / (w * (h - (i ? 0 : this.rows)));
  }
  guide() {
    if (!this.open) return [this.opening];
    if (!this.ready || this.latched) return [];
    const i = this.tried.has(2) ? 0 : 2;
    const a = this.handle(i);
    return [a, { x: a.x, y: a.y + this.unit * this.level.stroke }];
  }
  pick(p: Point): Handle | undefined {
    if (!this.open) {
      if (near(p, this.opening, 73)) return ['valve', this.opening];
      this.reject(p, 'hatch');
      return;
    }
    if (!this.ready) {
      this.reject(p, 'gas-speck');
      return;
    }
    if (this.latched) return;
    for (const i of [0, 2]) {
      const a = this.handle(i);
      if (rect(p, { x: a.x, y: a.y + 85 }, 142, 252) || rect(p, { x: a.x, y: this.face(i) - 16 }, 235, 81))
        return [i, a];
    }
    this.reject(p, 'piston');
  }
  press(g: Grip) {
    this.previous = g.part === 0 ? this.rows : 0;
  }
  private push(i: number) {
    if (!compress(this.field, x[i], 1 + (i ? 0 : this.rows), w)) return false;
    this.rows++;
    return true;
  }
  private rise() {
    if (this.rows < 1) return;
    this.field.fill({ x: x[0], y: this.rows, w, h: 1 }, M.Vacuum);
    this.rows--;
  }
  drag(g: Grip) {
    if (typeof g.part !== 'number' || this.latched) return;
    const dy = g.point.y - g.from.y;
    if (dy < 6 && !this.previous) return;
    const i = g.part,
      rows = clamp(this.previous + Math.round(dy / this.unit), 0, this.level.stroke);
    if (rows > 0) this.tried.add(i);
    if (i === 2 && this.rows > 0) {
      this.reject(g.start, 'piston');
      return;
    }
    while (this.rows < rows) {
      if (!this.push(i)) {
        this.blockedAt = this.age;
        this.reject({ x: g.start.x + g.point.x - g.from.x, y: g.start.y + dy }, 'chamber');
        return;
      }
    }
    if (!i) while (this.rows > rows) this.rise();
    if (this.rows === this.level.stroke) this.catchAt = this.age;
  }
  drop(g: Grip) {
    if (g.part === 'valve') {
      if (!near(g.point, this.opening, 78)) {
        this.reject(g.point, 'hatch');
        return;
      }
      this.started = true;
      this.field.fill(port, M.Vacuum);
      this.openedAt = this.age;
    } else if (!g.lifted) this.reject(g.start, 'piston');
  }
  private spread() {
    const f = this.field,
      m = this.masses;
    // Speed up equalisation in the small, isothermal rig. Alternate the
    // direction of each sweep. All three totals come from actual cells.
    for (let k = 0; k < 12; k++) flow(f, !!(f.ticks++ & 1));
    m.fill(0);
    for (let y = 1; y <= h; y++)
      for (let i = 1; i < x[1] + w; i++) {
        const k = f.at(i, y);
        if (f.material[k] === M.Air) m[i < x[0] + w ? 0 : i < x[1] ? 2 : 1] += f.amount[k];
      }
    // Move the same tracers through the pipe as their measured share
    // of gas changes side. 0 and 2 denote the two chambers.
    const a = Math.round((this.dots * m[0]) / this.total),
      b = this.dots - Math.round((this.dots * m[1]) / this.total);
    for (let n = 0; n < this.dots; n++) {
      const target = n < a ? 0 : n >= b ? 2 : 0.75 + (0.5 * (n - a + 0.5)) / (b - a);
      this.tracers[n] += clamp(target - this.tracers[n], -dt * 4.8, dt * 4.8);
    }
    if (!this.ready && this.density(1) > 0.97) {
      this.distributionAt = this.age;
      this.demonstrate();
    }
  }
  advance() {
    if (!this.open || this.won) return !!this.won;
    if (!this.grip && !this.latched && this.rows && this.age >= this.returnAt) {
      this.rise();
      this.returnAt = this.age + 3 * dt;
    }
    this.spread();
    return this.latched && this.age - this.catchAt > 0.83;
  }
}
