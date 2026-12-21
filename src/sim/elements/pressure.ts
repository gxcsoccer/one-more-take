import { Elements, M, compress, dt, ambient } from '../elements';
import { flow } from './fluids';
import { GridLab, near, rect, clamp, type Level, type Grip, type Point, type Handle } from './lab';

export interface PressureLevel extends Level {
  kind: 'pressure';
  chambers: [number, number, number];
  base: number;
  stroke: number;
  lift: number;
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
  latched = false;
  rows = 0;
  private previous = 0;
  private strokeAtValve = 0;
  returnAt = -1;
  private mixUntil = -1;
  private rebounding = false;
  private occupied = [full, 0, 0];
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
    return this.level.base - (this.level.lift * this.unit) / 2;
  }
  get highMark() {
    return this.level.base - (this.level.stroke * this.unit) / 2;
  }
  get load() {
    return { x: (this.level.chambers[1] + this.level.chambers[2]) / 2, y: this.level.base - this.length / 2 };
  }
  get total() {
    return this.masses[0] + this.masses[1] + this.masses[2];
  }
  get compressed() {
    return this.open ? this.strokeAtValve : this.rows;
  }
  get bonus() {
    return this.latched && this.compressed === this.level.stroke;
  }
  get comparison(): [number, number] {
    return [this.compressed * 10, this.level.stroke * 10];
  }
  // A row holds 10 ml. Count occupied cells rather than using the
  // original charge: after opening, the neck and second jar count too.
  ml(i: number) {
    if (i === 2) return h * 10;
    if (!this.open) return i === 0 ? (h - this.rows) * 10 : 0;
    return (this.occupied[i] * 10) / w;
  }
  get pipeVolume() {
    return (this.occupied[2] * 10) / w;
  }
  get gasVolume() {
    return this.ml(0) + this.ml(1) + this.pipeVolume;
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
    if (this.open) return [];
    if (this.latched) return [this.opening];
    const a = this.handle(0);
    return [a, { x: a.x, y: a.y + this.unit * (this.level.stroke - this.rows) }];
  }
  pick(p: Point): Handle | undefined {
    if (near(p, this.opening, 68)) {
      if (this.latched && !this.open) return ['valve', this.opening];
      if (!this.open) this.reject(p, 'piston');
      return;
    }
    for (const i of [0, 2]) {
      const a = this.handle(i);
      if (rect(p, { x: a.x, y: a.y + 85 }, 149, 260) || rect(p, { x: a.x, y: this.face(i) - 16 }, 235, 81)) {
        return [i, a];
      }
    }
    this.reject(p, this.latched ? 'hatch' : 'piston');
  }
  press(g: Grip) {
    this.previous = g.part === 0 ? this.rows : 0;
    if (g.part === 2) {
      // The handle meets the incompressible column immediately. A find
      // requires a push as well as contact.
      this.started = true;
      if (!compress(this.field, x[2], 1, w)) this.blockedAt = this.age;
    }
  }
  private push() {
    if (!compress(this.field, x[0], 1 + this.rows, w)) return false;
    this.rows++;
    this.mixUntil = this.age + 0.42;
    return true;
  }
  private rise() {
    if (this.rows < 1) return;
    this.field.fill({ x: x[0], y: this.rows, w, h: 1 }, M.Vacuum);
    this.rows--;
    this.mixUntil = this.age + 0.42;
  }
  drag(g: Grip) {
    if (g.part !== 0) return;
    const rows = clamp(this.previous + Math.round((g.point.y - g.from.y) / this.unit), 0, this.level.stroke);
    if (this.open && rows !== this.rows) this.distributionAt = -1;
    while (this.rows < rows) if (!this.push()) break;
    while (this.rows > rows) this.rise();
  }
  protected cancel(g: Grip) {
    if (g.part !== 0) return;
    this.rebounding = false;
    if (!this.latched || this.open) return;
    while (this.rows > this.previous) this.rise();
    while (this.rows < this.previous) if (!this.push()) break;
  }
  drop(g: Grip) {
    if (g.part === 'valve') {
      if (!near(g.point, this.opening, 78)) {
        this.reject(g.point, 'hatch');
        return;
      }
      this.field.fill(port, M.Vacuum);
      this.strokeAtValve = this.rows;
      this.openedAt = this.age;
      this.returnAt = this.age + 0.08;
      this.rebounding = false;
      this.occupied[0] = w * (h - this.rows);
    } else if (g.part === 2) {
      if (g.point.y - g.from.y >= 22) this.observedSites.add(0);
      this.blockedAt = this.age;
    } else if (g.part === 0) {
      if (this.rows > 0) this.tried.add(0);
      // An early release lets compressed gas push the piston back.
      // At the stop a second touch unlatches it for another trial.
      // Both handles can still be tested as the gas spreads.
      if (this.open) {
        this.rebounding = this.rows - this.previous >= 2;
        return;
      }
      const release = this.latched && (!g.lifted || this.rows < this.previous);
      this.latched = !release && this.rows >= this.level.lift;
      this.rebounding = !this.latched && this.rows >= 2;
      if (this.latched) this.demonstrate();
      else if (!g.lifted && !release) this.reject(g.start, 'piston');
    }
  }
  private spread() {
    const f = this.field,
      m = this.masses;
    // Speed up equalisation in the small, isothermal rig. Alternate the
    // direction of each sweep. All three totals come from actual cells.
    for (let k = 0; k < 12; k++) flow(f, !!(f.ticks++ & 1));
    m.fill(0);
    this.occupied.fill(0);
    for (let y = 1; y <= h; y++)
      for (let i = 1; i < x[1] + w; i++) {
        const k = f.at(i, y);
        if (f.material[k] === M.Air) {
          const part = i < x[0] + w ? 0 : i < x[1] ? 2 : 1;
          m[part] += f.amount[k];
          this.occupied[part]++;
        }
      }
    // Move the same tracers through the pipe as their measured share
    // of gas changes side. 0 and 2 denote the two chambers.
    const a = Math.round((this.dots * m[0]) / this.total),
      b = this.dots - Math.round((this.dots * m[1]) / this.total);
    for (let n = 0; n < this.dots; n++) {
      const target = n < a ? 0 : n >= b ? 2 : 0.75 + (0.5 * (n - a + 0.5)) / (b - a);
      this.tracers[n] += clamp(target - this.tracers[n], -dt * 4.8, dt * 4.8);
    }
    if (
      this.open &&
      !this.rows &&
      !this.ready &&
      this.gasVolume === (charge * 10) / w &&
      Math.abs(this.density(0) - this.density(1)) < 0.04
    )
      this.distributionAt = this.age;
  }
  advance() {
    if (this.won) return true;
    // The travelling load pays out half the piston travel. Do not
    // freeze it at the peak once the stop releases at the valve.
    if (this.grip?.part !== 0 && (!this.latched || this.open) && this.rows && this.age >= this.returnAt) {
      this.rise();
      if (!this.rows && this.rebounding) this.observedSites.add(1);
      this.returnAt = this.age + (this.open ? 5 : 3) * dt;
    }
    if (this.open || this.age < this.mixUntil) this.spread();
    return this.ready && this.age - this.distributionAt > 1.15;
  }
}
