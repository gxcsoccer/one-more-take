import { Elements, M, ambient } from '../elements';
import { Lab, GridLab, clamp, rect, near, type Point, type Level, type Handle, type Grip } from './lab';

export interface SourceLevel extends Level {
  kind: 'sources';
  blocks: [Point, Point];
  temp: number;
  blanket: Point;
}
export interface CupLevel extends Level {
  kind: 'cups';
  cups: Point[];
  items: { id: 'copper-block' | 'nail'; w: number; h: number; temp: number; at: Point }[];
  cold: number;
  mark: [number, number];
}
export interface MixLevel extends Level {
  kind: 'mix';
  cold: number;
  feeds: { temp: number; valve: Point }[];
  mark: [number, number];
}

// Identical sealed columns share the same plate temperature. The glass
// stays in contact with both samples. The blanket adds thermal resistance
// between one sleeve and the plate, never a source of heat or cold.
export class Sources extends Lab<SourceLevel> {
  readonly sleeves = [new Elements(16, 19, M.Vacuum), new Elements(16, 19, M.Vacuum)];
  wrapped = -1;
  readonly melted = [0, 0];
  readonly pitch = 136 / 16;
  private initialIce = 1;
  constructor(level: SourceLevel) {
    super(level);
    this.reset();
  }
  private reset() {
    this.wrapped = -1;
    this.started = false;
    this.observedSites.clear();
    for (const f of this.sleeves) {
      f.fill({ x: 0, y: 0, w: 16, h: 16 }, M.Ice, 0);
      f.fill({ x: 0, y: 16, w: 16, h: 1 }, M.Glass, 0);
      f.fill({ x: 0, y: 17, w: 16, h: 1 }, M.Room);
      f.fill({ x: 0, y: 18, w: 16, h: 1 }, M.Vacuum);
    }
    this.melted.fill(0);
  }
  protected get startOnDrag() {
    return false;
  }
  get bonus() {
    return this.comparison[0] >= this.comparison[1];
  }
  get comparison(): [number, number] {
    const remaining = this.wrapped < 0 ? 0 : (1 - this.melted[this.wrapped]) / this.initialIce;
    return [Math.round(100 * remaining), 75];
  }
  guide() {
    return this.wrapped < 0 ? [this.level.blanket] : this.observedSites.size < 2 ? [this.dial] : [];
  }
  get probeSites() {
    return this.wrapped < 0 ? [] : this.level.blocks.map(({ x, y }) => ({ x, y: y + 35 }));
  }
  get mat() {
    return this.follow('cloth', this.level.blanket);
  }
  pick(p: Point): Handle | undefined {
    if (this.wrapped < 0 && rect(p, this.level.blanket, 217, 131)) return ['cloth', this.level.blanket];
  }
  drag(g: Grip) {
    g.point = { x: clamp(g.point.x, 93, 931), y: clamp(g.point.y, 108, 702) };
  }
  drop(g: Grip) {
    const i = this.level.blocks.findIndex((q) => rect(g.point, q, 255, 247));
    if (!g.lifted || i < 0) {
      this.reject(g.touch, 'ice');
      return;
    }
    this.wrapped = i;
    this.initialIce = 1 - this.melted[i];
    this.started = true;
    for (let j = 0; j < 2; j++) {
      const f = this.sleeves[j];
      if (j === i) f.fill({ x: 0, y: 17, w: 16, h: 1 }, M.Blanket);
      f.fill({ x: 0, y: j === i ? 18 : 17, w: 16, h: 1 }, M.Plate, this.level.temp);
    }
  }
  interfaceAt(j: number, col: number) {
    const f = this.sleeves[j];
    let depth = 0;
    for (let row = 0; row < 16; row++) depth += f.solid(f.at(col, row));
    return this.level.blocks[j].y - 68 + depth * this.pitch;
  }
  reading() {
    for (const [j, q] of this.level.blocks.entries()) {
      if (rect(this.probe, q, 136, 136)) {
        const col = clamp(Math.floor(8 + (this.probe.x - q.x) / this.pitch), 0, 15);
        const row = clamp(Math.floor(8 + (this.probe.y - q.y) / this.pitch), 0, 15);
        const f = this.sleeves[j];
        return f.temperature[f.at(col, row)];
      }
      if (rect(this.probe, { x: q.x, y: q.y + 89 }, 197, 41)) return this.started ? this.level.temp : ambient;
    }
    return ambient;
  }
  protected idleStep() {
    this.advance();
  }
  advance() {
    if (this.won) return true;
    for (let j = 0; j < 2; j++) {
      const f = this.sleeves[j];
      f.step();
      let solid = 0;
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) solid += f.solid(f.at(x, y));
      this.melted[j] = 1 - solid / 256;
    }
    if (this.melted.every((f) => f >= 1) && !this.grip) this.reset();
    return this.wrapped >= 0 && this.melted[1 - this.wrapped] === 1 && this.melted[this.wrapped] < 1;
  }
}

function average(f: Elements, x: number, y: number, w: number, h: number) {
  let n = 0;
  for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) n += f.temperature[f.at(i, j)];
  return n / (w * h);
}

// Every cup starts with exactly 120 equal amounts. Keep the isolated
// calorimeter closed when an object comes in. It contacts the water,
// not a new heat source set to its initial temperature.
export class Cups extends Lab<CupLevel> {
  readonly slots = [-1, -1];
  readonly vessels = [new Elements(12, 22, M.Vacuum), new Elements(12, 22, M.Vacuum)];
  readonly dropped = [-1, -1];
  readonly initial: number[];
  constructor(l: CupLevel) {
    super(l);
    this.initial = l.items.map((a) => a.temp);
    for (const f of this.vessels) f.fill({ x: 0, y: 12, w: 12, h: 10 }, M.Water, l.cold);
  }
  get bonus() {
    return this.tried.size === 2;
  }
  guide() {
    const item = this.level.items.findIndex((_, i) => !this.tried.has(i));
    if (item < 0) return [];
    return [this.level.items[item].at, this.level.cups[this.slots.indexOf(-1)]];
  }
  item(i: number) {
    if (this.grip?.part === i && this.grip.lifted) return this.grip.point;
    const j = this.slots.indexOf(i);
    return j < 0 ? this.level.items[i].at : this.level.cups[j];
  }
  objectHeat(i: number) {
    const j = this.slots.indexOf(i),
      a = this.level.items[i];
    return j < 0 ? a.temp : average(this.vessels[j], 0, 12 - a.h, a.w, a.h);
  }
  water(i: number) {
    return average(this.vessels[i], 0, 12, 12, 10);
  }
  pick(q: Point): Handle | undefined {
    for (let i = 0; i < 2; i++) if (!this.tried.has(i) && rect(q, this.item(i), 184, 118)) return [i, this.item(i)];
  }
  drag(g: Grip) {
    g.point = { x: clamp(g.point.x, 75, 949), y: clamp(g.point.y, 125, 678) };
  }
  drop(g: Grip) {
    if (!g.lifted) {
      this.reject(g.start, 'cup');
      return;
    }
    if (typeof g.part !== 'number') return;
    const i = g.part,
      j = this.level.cups.findIndex(
        (p, k) => this.slots[k] === -1 && rect(g.point, { x: p.x, y: p.y - 21 }, 237, 251)
      );
    if (j < 0) {
      this.reject(g.point, 'cup');
      return;
    }
    this.slots[j] = i;
    this.tried.add(i);
    this.dropped[j] = this.age;
    const a = this.level.items[i];
    this.vessels[j].fill({ x: 0, y: 12 - a.h, w: a.w, h: a.h }, M.Metal, a.temp);
  }
  advance() {
    let goal = false;
    const [lo, hi] = this.level.mark;
    for (let j = 0; j < 2; j++) {
      const i = this.slots[j];
      if (i !== -1 && this.age - this.dropped[j] >= 0.24) this.vessels[j].step();
      const t = this.water(j);
      this.record(j, t);
      if (
        i !== -1 &&
        t >= lo &&
        t <= hi &&
        Math.abs(t - this.objectHeat(i)) < 0.4 &&
        this.age - this.dropped[j] > 3.6
      )
        goal = true;
    }
    return goal;
  }
}

export class Mixing extends GridLab<MixLevel> {
  active = -1;
  since = 0;
  paused = false;
  constructor(l: MixLevel) {
    super(l, new Elements(40, 6, M.Water));
    this.field.fill({ x: 0, y: 0, w: 40, h: 6 }, M.Water, l.cold);
  }
  get bonus() {
    return this.tried.size >= 2;
  }
  get hintIcon() {
    return 'gate';
  }
  guide() {
    const i = this.level.feeds.findIndex((_, i) => i !== this.active && !this.tried.has(i));
    return [this.level.feeds[i < 0 ? 0 : i].valve];
  }
  water(i: number) {
    return average(this.field, i * 20, 0, 20, 6);
  }
  pick(p: Point): Handle | undefined {
    if (near(p, { x: 426.5, y: 516 }, 65) && this.gate === 1) return ['gate', { x: 426.5, y: 516 }];
    const i = this.level.feeds.findIndex((a) => rect(p, a.valve, 156, 130));
    if (i !== -1) return [i, this.level.feeds[i].valve];
  }
  drag(_g: Grip) {}
  drop(g: Grip) {
    if (!near(g.point, g.from, 86)) {
      this.reject(g.point, 'gate');
      return;
    }
    if (g.part === 'gate') {
      this.paused = !this.paused;
      return;
    }
    if (typeof g.part !== 'number') return;
    this.paused = false;
    this.started = true;
    this.active = g.part;
    this.since = this.age;
    const temp = this.level.feeds[this.active].temp;
    this.field.fill({ x: 0, y: 0, w: 20, h: 6 }, M.Water, temp);
    this.field.fill({ x: 20, y: 0, w: 20, h: 6 }, M.Water, this.level.cold);
    this.runs[0] = [temp];
    this.runs[1] = [this.level.cold];
    this.counts.fill(0);
  }
  get gap() {
    return Math.abs(this.water(1) - this.water(0));
  }
  get gate() {
    return this.active < 0 ? 0 : clamp((this.age - this.since) / 0.35);
  }
  advance() {
    if (this.active < 0 || this.gate < 1) return false;
    if (!this.paused) this.field.step();
    const hot = this.water(0),
      cold = this.water(1);
    this.record(0, hot);
    this.record(1, cold);
    if (this.age - this.since > 1) this.tried.add(this.active);
    const [a, b] = this.level.mark;
    return this.gap < 0.45 && hot <= b && cold >= a;
  }
}
