import { Elements, M, ambient, dt } from '../elements';
import { Lab, clamp, rect, near, type Point, type Level, type Handle, type Grip } from './lab';

export interface SourceLevel extends Level {
  kind: 'sources';
  home: Point;
  stations: { x: number; material: typeof M.Flame | typeof M.Plate | typeof M.Sun | typeof M.Mirror; temp: number }[];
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

// A moving 16 × 16 sample. Only the contact below the glass changes.
// The wrapper stores a little heat and cannot create any.
export class Sources extends Lab<SourceLevel> {
  station = -1;
  wrapped = false;
  melted = 0;
  contact = -2;
  tested = 0;
  constructor(l: SourceLevel) {
    super(l, new Elements(16, 20, M.Vacuum));
    const f = this.field;
    f.fill({ x: 0, y: 0, w: 16, h: 16 }, M.Ice, -4);
    f.fill({ x: 0, y: 16, w: 16, h: 1 }, M.Glass, 0);
    f.fill({ x: 0, y: 19, w: 16, h: 1 }, M.Blanket);
  }
  get bonus() {
    return this.tested >= 0.55;
  }
  get channel() {
    return this.wrapped ? 1 : 0;
  }
  get ice() {
    if (this.grip?.part === 'ice' && this.grip.lifted) return this.grip.point;
    return this.station < 0 ? this.level.home : { x: this.level.stations[this.station].x, y: 399 };
  }
  get contactIndex() {
    if (this.grip?.part === 'ice' && this.grip.lifted) {
      const p = this.grip.point;
      return this.level.stations.findIndex((s) => rect(p, { x: s.x, y: 404 }, 155, 108));
    }
    return this.station;
  }
  get hintIcon() {
    return this.wrapped ? 'blanket' : 'ice';
  }
  guide() {
    if (this.wrapped) return [this.ice];
    return [this.ice, { x: this.level.stations[2].x, y: 399 }];
  }
  pick(p: Point): Handle | undefined {
    if (rect(p, this.ice, 164, 158)) return ['ice', this.ice];
    if (rect(p, this.level.blanket, 182, 192)) return ['cloth', this.level.blanket];
  }
  drag(g: Grip) {
    g.point = { x: clamp(g.point.x, 76, 948), y: clamp(g.point.y, 172, 642) };
  }
  wrap(on: boolean) {
    if (this.wrapped === on) return;
    const f = this.field;
    for (let x = 0; x < f.width; x++) f.swap(f.at(x, 16), f.at(x, 19));
    this.wrapped = on;
    this.started = true;
  }
  drop(g: Grip) {
    if (g.part === 'cloth') {
      if (!g.lifted || near(g.point, this.ice, 160)) this.wrap(!this.wrapped);
      else this.reject(g.point, 'ice');
      return;
    }
    if (!g.lifted) {
      if (this.wrapped) this.wrap(false);
      else this.reject(g.start, 'hot-plate');
      return;
    }
    if (rect(g.point, this.level.blanket, 186, 261)) this.wrap(!this.wrapped);
    else {
      const index = this.level.stations.findIndex((s) => rect(g.point, { x: s.x, y: 467 }, 187, 355));
      if (index < 0) {
        this.reject(g.point, 'hot-plate');
        return;
      }
      this.station = index;
      this.tried.add(index);
    }
  }
  // Only the floor is heated. Each column has a solid upper part and
  // a liquid lower part. Use the same cell boundaries for art and probe.
  readonly pitch = 136 / 16;
  interfaceAt(col: number) {
    let depth = 0;
    for (let i = 0; i < 16; i++) depth += this.field.solid(this.field.at(col, i));
    return this.ice.y - 68 + depth * this.pitch;
  }
  reading() {
    const p = this.probe;
    if (rect(p, this.ice, 136, 136)) {
      const col = clamp(Math.floor(8 + (p.x - this.ice.x) / this.pitch), 0, 15);
      const row = clamp(Math.floor(8 + (p.y - this.ice.y) / this.pitch), 0, 15);
      return this.field.temperature[this.field.at(col, row)];
    }
    for (const s of this.level.stations) {
      if (rect(p, { x: s.x, y: 548 }, 173, 128)) return s.temp * (s.material === M.Flame ? 1 + 0.24 * this.boost : 1);
    }
    return ambient;
  }
  advance() {
    if (!this.probeMoved) {
      this.probe.x = Math.min(929, this.ice.x + 43);
      this.probe.y = this.ice.y + 19 + 47 * this.melted;
    }
    const index = this.contactIndex,
      s = this.level.stations[index];
    const f = this.field;
    if (this.contact !== index) {
      f.fill({ x: 0, y: 17, w: 16, h: 1 }, s?.material ?? M.Room, s?.temp ?? ambient);
      this.contact = index;
    }
    if (s?.material === M.Flame) f.fill({ x: 0, y: 17, w: 16, h: 1 }, M.Flame, s.temp * (1 + 0.24 * this.boost));
    if (this.wrapped && s && s.material !== M.Mirror) this.tested += dt;
    f.step();
    let solid = 0;
    for (let i = 0; i < 256; i++) if (f.material[i] === M.Ice) solid += f.solid(i);
    this.melted = 1 - solid / 256;
    return !solid;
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
    super(l, new Elements(1, 1));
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

export class Mixing extends Lab<MixLevel> {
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
