import { Elements, M, ambient } from '../elements';
import { Lab, GridLab, clamp, rect, near, type Point, type Level, type Handle, type Grip } from './lab';

export interface SourceLevel extends Level {
  kind: 'sources';
  blocks: [Point, Point];
  temp: number;
  blanket: Point;
  foil: Point;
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
  join: Point;
  tanks: [Point, Point];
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
  foil = false;
  readonly melted = [0, 0];
  readonly pitch = 136 / 16;
  private initialIce = 1;
  constructor(level: SourceLevel) {
    super(level);

    for (const f of this.sleeves) {
      f.fill({ x: 0, y: 0, w: 16, h: 16 }, M.Ice, 0);
      f.fill({ x: 0, y: 16, w: 16, h: 1 }, M.Glass, 0);
      f.fill({ x: 0, y: 17, w: 16, h: 1 }, M.Room);
      f.fill({ x: 0, y: 18, w: 16, h: 1 }, M.Vacuum);
    }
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
    return this.wrapped < 0
      ? []
      : [
          ...this.level.blocks.map(({ x, y }) => ({ x, y: y + 35 })),
          ...this.level.blocks.map(({ x, y }) => ({ x, y: y + 91 })),
        ];
  }
  get observation(): [number, number] {
    return [Math.min(2, this.observedSites.size), 2];
  }
  protected observe(id: number) {
    if (this.started) this.compareReading(id, this.reading());
  }
  mat(foil: boolean) {
    return foil ? this.follow('foil', this.level.foil) : this.follow('cloth', this.level.blanket);
  }
  pick(p: Point): Handle | undefined {
    if (this.wrapped >= 0) return;
    if (rect(p, this.level.blanket, 217, 131)) return ['cloth', this.level.blanket];
    if (rect(p, this.level.foil, 217, 131)) return ['foil', this.level.foil];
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
    if (this.melted[i] >= 1) {
      this.reject(g.touch, 'replay');
      return;
    }
    this.wrapped = i;
    this.foil = g.part === 'foil';
    this.initialIce = 1 - this.melted[i];
    this.started = true;
    for (let j = 0; j < 2; j++) {
      const f = this.sleeves[j];
      if (j === i) f.fill({ x: 0, y: 17, w: 16, h: 1 }, this.foil ? M.Metal : M.Blanket);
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
    if (this.melted[0] < 1) this.advance();
  }
  get complete() {
    return this.wrapped >= 0 && this.melted[1 - this.wrapped] >= 1;
  }
  advance() {
    // Stop both plates when the control has melted. A held finger may
    // delay the result, but cannot change the measured difference.
    if (this.complete) return true;
    for (let j = 0; j < 2; j++) {
      const f = this.sleeves[j];
      f.step();
      let solid = 0;
      for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) solid += f.solid(f.at(x, y));
      this.melted[j] = 1 - solid / 256;
    }
    return this.complete;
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
  readonly slots = this.level.cups.map(() => -1);
  readonly vessels = this.level.cups.map(() => new Elements(12, 22, M.Vacuum));
  readonly dropped = this.level.cups.map(() => -1);
  chosen = -1;
  missed = false;
  constructor(l: CupLevel) {
    super(l);
    for (const f of this.vessels) f.fill({ x: 0, y: 12, w: 12, h: 10 }, M.Water, l.cold);
  }
  get bonus() {
    return this.chosen >= 0 && this.inside(this.chosen) && !this.missed;
  }
  get observation(): [number, number] {
    return [this.observedSites.size, this.slots.length];
  }
  get gauges() {
    return this.level.cups
      .map((_, i) => this.meter(i))
      .filter((g) => this.slots[g.id] >= 0 && this.age - this.dropped[g.id] > 0.24);
  }
  meter(id: number) {
    return { x: this.level.cups[id].x + 81, y: 343, id };
  }
  get ready() {
    return this.slots.every(
      (i, j) => i >= 0 && this.age - this.dropped[j] > 0.6 && Math.abs(this.objectHeat(i) - this.water(j)) < 0.4
    );
  }
  private inside(j: number) {
    const [lo, hi] = this.level.mark,
      t = this.water(j);
    return t >= lo && t <= hi;
  }
  guide() {
    const item = this.level.items.findIndex((_, i) => !this.tried.has(i));
    if (item >= 0) return [this.level.items[item].at, this.level.cups[this.slots.indexOf(-1)]];
    return this.gauges.filter((g) => !this.observedSites.has(g.id));
  }
  item(i: number) {
    const j = this.slots.indexOf(i);
    return this.follow(i, j < 0 ? this.level.items[i].at : this.level.cups[j]);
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
    for (const [i, a] of this.level.items.entries())
      if (!this.tried.has(i) && rect(q, a.at, 206, 138)) return [i, a.at];
    const cup = this.level.cups.find((p, j) => this.slots[j] !== -1 && rect(q, p, 215, 210));
    if (cup) return ['choose', cup];
  }
  drag(g: Grip) {
    g.point = { x: clamp(g.point.x, 75, 949), y: clamp(g.point.y, 125, 678) };
  }
  drop(g: Grip) {
    if (g.part === 'choose') {
      const j = this.level.cups.findIndex((p) => near(p, g.from, 1));
      if (!this.ready || !rect(g.touch, g.from, 225, 225)) {
        this.reject(g.touch, this.slots.includes(-1) ? 'cup' : 'probe');
        return;
      }
      this.chosen = j;
      if (!this.inside(j)) {
        this.missed = true;
        this.reject(g.touch, 'target-band');
      }
      return;
    }
    if (typeof g.part !== 'number') return;
    const i = g.part,
      j = this.level.cups.findIndex(
        (p, k) => this.slots[k] === -1 && rect(g.point, { x: p.x, y: p.y - 21 }, 237, 251)
      );
    if (!g.lifted || j < 0) {
      this.reject(g.touch, 'cup');
      return;
    }
    this.slots[j] = i;
    this.tried.add(i);
    this.dropped[j] = this.age;
    const a = this.level.items[i];
    this.vessels[j].fill({ x: 0, y: 12 - a.h, w: a.w, h: a.h }, M.Metal, a.temp);
  }
  advance() {
    for (const [j, i] of this.slots.entries())
      if (i !== -1 && this.age - this.dropped[j] >= 0.24) this.vessels[j].step();
    return this.chosen >= 0 && this.inside(this.chosen);
  }
}

export class Mixing extends GridLab<MixLevel> {
  active = -1;
  private since = 0;
  private joinedAt = -1;
  private drainUntil = 0;
  private previous: [number, number] = [0, 0];
  private missed = false;
  constructor(l: MixLevel) {
    super(l, new Elements(40, 6, M.Water));
    this.field.fill({ x: 0, y: 0, w: 40, h: 6 }, M.Water, l.cold);
  }
  get bonus() {
    return !this.missed && this.finished && this.inBand;
  }
  get hintIcon() {
    return 'gate';
  }
  guide() {
    if (this.active < 0 || this.finished)
      return this.level.feeds.filter((_, i) => !this.tried.has(i)).map((f) => f.valve);
    if (!this.joined) return [this.level.join];
    return this.gauges.filter((g) => !this.observedSites.has(g.id));
  }
  get gauges() {
    return this.level.tanks.map((_, i) => this.meter(i)).filter((g) => this.depth(g.id) === 1);
  }
  protected observe(id: number) {
    if (this.opening >= 1 && this.gap >= 3) this.compareReading(id, this.water(id));
  }
  meter(id: number) {
    return { x: this.level.tanks[id].x + (id === 0 ? -117 : 117), y: 354, id };
  }
  depth(id: number) {
    return this.draining || (id === 1 && !this.missed ? 1 : this.pour);
  }
  get draining() {
    return clamp((this.drainUntil - this.age) / 0.64);
  }
  get pour() {
    return this.active < 0 ? 0 : clamp((this.age - this.since) / 1.02);
  }
  get joined() {
    return this.joinedAt >= 0;
  }
  get opening() {
    return this.joined ? clamp((this.age - this.joinedAt) / 0.32) : 0;
  }
  water(i: number) {
    return this.draining > 0 ? this.previous[i] : average(this.field, i * 20, 0, 20, 6);
  }
  get gap() {
    return Math.abs(this.water(0) - this.water(1));
  }
  get finished() {
    return this.joined && this.gap < 0.45;
  }
  get inBand() {
    const [lo, hi] = this.level.mark;
    return this.water(1) >= lo && this.water(0) <= hi;
  }
  pick(p: Point): Handle | undefined {
    if (near(p, this.level.join, 72)) return ['gate', this.level.join];
    const i = this.level.feeds.findIndex((a) => rect(p, a.valve, 165, 138));
    if (i !== -1) return [i, this.level.feeds[i].valve];
  }
  drag(_g: Grip) {}
  drop(g: Grip) {
    if (!near(g.touch, g.from, 103)) {
      this.reject(g.touch);
      return;
    }
    if (g.part === 'gate') {
      if (this.joined || this.pour < 1) {
        this.reject(g.touch, this.joined ? 'gate-open' : 'tank');
        return;
      }
      this.joinedAt = this.age;
      this.tried.add(this.active);
      return;
    }
    if (typeof g.part !== 'number') return;
    if (this.active >= 0 && !this.finished) {
      this.reject(g.touch, this.joined ? 'probe' : 'gate');
      return;
    }
    if (this.active >= 0) {
      this.previous = [this.water(0), this.water(1)];
      this.drainUntil = this.age + 0.64;
      this.missed = true;
      this.observedSites.clear();
    }
    this.active = g.part;
    this.since = Math.max(this.age, this.drainUntil);
    this.joinedAt = -1;
    this.started = true;
    this.field.fill({ x: 0, y: 0, w: 20, h: 6 }, M.Water, this.level.feeds[this.active].temp);
    this.field.fill({ x: 20, y: 0, w: 20, h: 6 }, M.Water, this.level.cold);
  }
  advance() {
    if (!this.joined || this.opening < 1) return false;
    // A counterflow swaps a small equal volume in each direction.
    // These are identical masses of liquid water, both far from a phase change.
    const f = this.field;
    f.step();
    for (let y = 0; y < f.height; y++)
      for (let x = 0; x < 20; x++) {
        const i = f.at(x, y),
          j = f.at(39 - x, y);
        const q = (f.temperature[i] - f.temperature[j]) * 0.0031;
        f.heat(i, -q);
        f.heat(j, q);
      }
    return this.finished && this.inBand;
  }
}
