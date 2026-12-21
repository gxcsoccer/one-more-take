import { Heat } from './heat';
import { Field, M, ambient, dt } from '../elements';
import { Lab, clamp, smooth, mix, rect, near, type Point, type Level, type Handle, type Grip } from './lab';
export interface CupLevel extends Level {
  kind: 'cups';
  cup: Point;
  tap: Point;
  items: { id: 'copper-block' | 'nail'; w: number; h: number; density?: number; temp: number; at: Point }[];
  cold: number;
  mark: [number, number];
}
function average(f: Field, x: number, y: number, w: number, h: number) {
  let n = 0;
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) n += f.temperature[f.at(i, j)];
  return n / (w * h);
}

// One closed calorimeter. Flatten the metal and the stirred water into
// two bodies that share a contact face. Dosing adds actual 12 °C water
// cells. It never replaces the thermal history of the existing sample.
export class Cups extends Lab<CupLevel> {
  readonly sample = new Field(12, 26, M.Vacuum);
  private readonly heat = new Heat(this.sample);
  readonly restart = { x: 269, y: 646 };
  readonly base = 645;
  readonly supply = 48;
  chosen = -1;
  dose = 0;
  private inlet = 0;
  private touched = false;
  private letGo?: Point;
  private releasedAt = 0;
  private drainAt?: number;
  private freshAt = 0;
  private tapAt = 0;
  private releaseTemp = 0;
  readonly measured = new Set<number>();
  readonly trials: (number | undefined)[] = [undefined, undefined, undefined];
  prediction = -1;
  waiting = -1;
  tapHint = -1;
  get warmest() {
    if (this.trials.some((t) => t === undefined)) return -1;
    return this.trials.indexOf(Math.max(...(this.trials as number[])));
  }
  get asking() {
    return this.prediction < 0;
  }
  get poised() {
    return { x: this.level.cup.x, y: 374 };
  }
  mass(i: number) {
    const a = this.level.items[i];
    return a.w * a.h * (a.density ?? 1);
  }
  get probeSites() {
    return this.level.items.map((_, i) => this.item(i));
  }
  get measuring() {
    return this.probeSites.findIndex((q) => near(q, this.probe, 3));
  }
  private airTemp(i: number) {
    // A fine nail loses heat faster than either massive block.
    const rate = i === 0 ? 0.0072 : i === 1 ? 0.00055 : 0.0008;
    return ambient + (this.level.items[i].temp - ambient) * Math.exp(-rate * (this.age - this.freshAt));
  }
  question(i: number) {
    const at = this.level.items[i].at;
    return { x: at.x - 96, y: at.y - 57 };
  }
  private choose(i: number) {
    if (!this.asking) return;
    this.prediction = i;
    if (this.waiting >= 0) this.release(this.waiting, this.poised);
  }
  private release(i: number, point: Point) {
    this.started = true;
    this.waiting = -1;
    this.releasedAt = this.age;
    this.letGo = { ...point };
    this.releaseTemp = this.airTemp(i);
    Object.assign(this.probe, this.level.probe!);
    this.chosen = i;
  }
  constructor(l: CupLevel) {
    super(l);
    this.resetWater();
  }
  private resetWater() {
    this.sample.fill({ x: 0, y: 0, w: 12, h: 26 }, M.Vacuum);
    this.sample.fill({ x: 0, y: 12, w: 12, h: 10 }, M.Water, this.level.cold);
    this.dose = this.inlet = 0;
    this.chosen = this.waiting = -1;
    this.freshAt = this.age;
    this.measured.clear();
    Object.assign(this.probe, this.level.probe!);
    this.letGo = this.drainAt = undefined;
    this.touched = this.started = false;
  }
  protected get startOnDrag() {
    return false;
  }
  get volume() {
    return 120 + this.dose;
  }
  get reserve() {
    return this.supply - this.dose;
  }
  get comparison(): [number, number] {
    return [this.reserve, 24];
  }
  get bonus() {
    return this.chosen >= 0 && this.reserve >= this.comparison[1];
  }
  get observation(): [number, number] {
    return [this.observedSites.size, this.level.items.length];
  }
  get ready() {
    return (
      this.touched &&
      !this.running &&
      this.drainAt === undefined &&
      Math.abs(this.water - this.objectHeat(this.chosen)) < 0.025
    );
  }
  get inBand() {
    return this.result >= this.level.mark[0] && this.result <= this.level.mark[1];
  }
  get result() {
    return Math.round(this.water * 10) / 10;
  }
  get running() {
    return this.grip?.part === 'tap' && near(this.grip.touch, this.level.tap, 83) && this.reserve > 0;
  }
  get draining() {
    return this.drainAt === undefined ? 0 : clamp((this.age - this.drainAt) / 0.68);
  }
  get canRetry() {
    return (
      this.drainAt === undefined &&
      ((this.chosen >= 0 && this.fall === 1) ||
        (this.chosen < 0 && (this.dose > 0 || this.age - this.freshAt > 90 || this.waiting >= 0)))
    );
  }
  guide() {
    if (this.chosen >= 0) return [];
    if (this.asking) return [{ x: 512, y: 133 }];
    if (!this.probeMoved) return [this.dial];
    return [];
  }
  protected catchesProbe(q: Point) {
    if (near(q, this.level.tap, 60) || (this.canRetry && near(q, this.restart, 60))) return false;
    // A seated tip never steals the object under it.
    if (
      this.level.items.some(
        (a, i) => i !== this.chosen && (rect(q, a.at, 206, 120) || (this.asking && near(q, this.question(i), 45)))
      )
    )
      return false;
    return super.catchesProbe(q);
  }
  protected moveProbe(tip: Point) {
    // Project onto the whole thermometer, including the dial. The
    // visible sensing tip docks on whichever sample the child meant.
    const dx = this.dial.x - this.probe.x,
      dy = this.dial.y - this.probe.y;
    for (const target of this.probeSites) {
      const u = clamp(((target.x - tip.x) * dx + (target.y - tip.y) * dy) / (dx * dx + dy * dy));
      if (rect(target, { x: tip.x + u * dx, y: tip.y + u * dy }, 139, 96)) {
        Object.assign(this.probe, target);
        return;
      }
    }
    Object.assign(this.probe, tip);
  }
  up(cancel = false) {
    if (this.grip?.part === 'probe' && !cancel && this.grip.lifted && this.measuring >= 0)
      this.measured.add(this.measuring);
    super.up(cancel);
  }
  reading() {
    for (const [i, a] of this.level.items.entries()) {
      if (rect(this.probe, this.item(i), a.id === 'nail' ? 147 : 136, a.id === 'nail' ? 29 : 74))
        return this.objectHeat(i);
    }
    const { x, y } = this.probe;
    if (Math.abs(x - this.level.cup.x) < 97 && y >= this.surface && y <= this.base) return this.water;
    return ambient;
  }
  get fall() {
    return this.chosen < 0 ? 0 : clamp((this.age - this.releasedAt) / 0.36);
  }
  item(i: number) {
    if (i === this.waiting) return this.poised;
    if (i !== this.chosen || !this.letGo) return this.follow(i, this.level.items[i].at);
    const u = this.fall;
    return { x: mix(this.letGo.x, this.level.cup.x, smooth(u)), y: mix(this.letGo.y, this.base - 59, u * u) };
  }
  get surface() {
    const a = this.level.items[this.chosen],
      mass = a ? this.mass(this.chosen) : 0;
    const lifted = a
      ? clamp((this.item(this.chosen).y - (this.base - 1.8 * (14 + (121 * this.volume) / 260)) + 20) / 66)
      : 0;
    return this.base - 1.8 * (14 + (121 * (this.volume + mass * lifted)) / 260) * (1 - this.draining);
  }
  objectHeat(i: number) {
    const a = this.level.items[i];
    return i !== this.chosen
      ? this.airTemp(i)
      : this.touched
        ? average(this.sample, 0, 12 - a.h, a.w, a.h)
        : this.releaseTemp;
  }
  get water() {
    let t = 0;
    const base = this.sample.at(0, 12);
    for (let i = 0; i < this.volume; i++) t += this.sample.temperature[base + i];
    return t / this.volume;
  }
  pick(q: Point): Handle | undefined {
    if (this.drainAt !== undefined) return;
    if (this.canRetry && near(q, this.restart, 65)) return ['retry', this.restart];
    if (near(q, this.level.tap, 67)) {
      if (this.reserve) return ['tap', this.level.tap];
      this.reject(q, 'droplet');
      return;
    }
    for (const [i, a] of this.level.items.entries()) {
      if (this.asking && near(q, this.question(i), 47)) return ['guess' + i, this.question(i)];
      if (!rect(q, a.at, 204, 126)) continue;
      if (this.chosen >= 0) {
        this.reject(q, 'cup');
        return;
      }
      if (this.waiting >= 0) return ['guess' + i, a.at];
      return [i, a.at];
    }
    if (this.waiting >= 0 && near(q, this.poised, 86)) this.reject(q, 'cup');
  }
  protected press(g: Grip) {
    if (g.part === 'tap') {
      this.started = true;
      this.tapAt = this.age;
    }
  }
  drag(g: Grip) {
    if (typeof g.part !== 'number') return;
    g.point = { x: clamp(g.point.x, 80, 944), y: clamp(g.point.y, 108, this.base - 59) };
  }
  drop(g: Grip) {
    if (g.part === 'retry') {
      if (!g.lifted && this.canRetry) {
        this.started = true;
        this.drainAt = this.age;
      }
      return;
    }
    if (g.part === 'tap') {
      if (this.age - this.tapAt < 0.25 && this.reserve) this.tapHint = this.age + 1.5;
      return;
    }
    if (typeof g.part === 'string') {
      if (g.part.startsWith('guess') && !g.lifted) this.choose(Number(g.part.slice(-1)));
      return;
    }
    if (this.asking && !g.lifted) {
      this.choose(g.part);
      return;
    }
    if (!g.lifted || !rect(g.point, this.level.cup, 252, 282)) {
      this.reject(g.touch, 'cup');
      return;
    }
    if (this.asking) {
      // Allow a drag as the very first action. Park that object at
      // the lip until an explicit prediction lets it fall into water.
      this.waiting = g.part;
      Object.assign(this.probe, this.level.probe!);
      return;
    }
    this.release(g.part, g.point);
  }
  advance() {
    if (this.won) return true;
    if (this.drainAt !== undefined) {
      if (this.draining === 1) this.resetWater();
      return false;
    }
    if (this.running) {
      this.inlet += dt * 36;
      while (this.inlet >= 1 && this.reserve) {
        this.inlet--;
        this.sample.put(this.sample.at(0, 12) + this.volume, M.Water, this.level.cold);
        this.dose++;
      }
    }
    if (this.chosen < 0) return false;
    const i = this.chosen;
    if (!this.touched && this.item(i).y + 19 >= this.surface) {
      const a = this.level.items[i];
      this.sample.fill({ x: 0, y: 12 - a.h, w: a.w, h: a.h }, M.Metal, this.releaseTemp, a.density ?? 1);
      this.touched = true;
    }
    if (this.touched) this.heat.step();
    if (this.ready && !this.dose) {
      this.trials[this.chosen] = this.result;
      this.observedSites.add(this.chosen);
    }
    return this.ready && this.inBand;
  }
}
