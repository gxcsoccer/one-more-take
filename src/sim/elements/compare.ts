import { Heat } from './heat';
import { Field, Elements, M, ambient, dt } from '../elements';
import { Lab, GridLab, clamp, smooth, mix, rect, near, type Point, type Level, type Handle, type Grip } from './lab';

export interface SourceLevel extends Level {
  kind: 'sources';
  blocks: [Point, Point];
  heaters: [Point & { temp: number }, Point & { temp: number }];
  blanket: Point;
  foil: Point;
}
export interface CupLevel extends Level {
  kind: 'cups';
  cup: Point;
  tap: Point;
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

// Both stands see the same heat source. A sleeve sits between one
// glass base and its source. Removing it takes its energy with it.
export class Sources extends Lab<SourceLevel> {
  readonly sleeves = [new Elements(16, 19, M.Vacuum), new Elements(16, 19, M.Vacuum)];
  readonly melted = [0, 0];
  readonly pitch = 136 / 16;
  readonly restart = { x: 512, y: 387 };
  private storage = new Elements(16, 3, M.Vacuum);
  private run = 0;
  wrapped = -1;
  foil = false;
  constructor(level: SourceLevel) {
    super(level);
    this.prepare();
  }
  private prepare() {
    for (const f of this.sleeves) {
      f.fill({ x: 0, y: 0, w: 16, h: 16 }, M.Ice, 0);
      f.fill({ x: 0, y: 16, w: 16, h: 1 }, M.Glass, 0);
      f.fill({ x: 0, y: 17, w: 16, h: 1 }, M.Room);
      f.fill({ x: 0, y: 18, w: 16, h: 1 }, M.Vacuum);
    }
    this.storage.fill({ x: 0, y: 0, w: 16, h: 1 }, M.Blanket);
    this.storage.fill({ x: 0, y: 2, w: 16, h: 1 }, M.Metal);
    this.melted.fill(0);
    this.wrapped = -1;
    this.foil = this.started = false;
    this.boost = 0;
  }
  protected get startOnDrag() {
    return false;
  }
  get complete() {
    return this.started && this.melted[1] === 1 && this.retained >= 1;
  }
  get failed() {
    return this.melted[0] === 1 || (this.melted[1] === 1 && !this.complete);
  }
  get retained() {
    return Math.floor(100 * (1 - this.melted[0]) + 1e-7);
  }
  get comparison(): [number, number] {
    return [this.retained, 75];
  }
  get bonus() {
    return this.started && this.retained >= this.comparison[1];
  }
  get source() {
    if (!this.grip || this.complete || this.failed) return -1;
    return this.level.heaters.findIndex((q, i) => this.grip!.part === 'heat' + i && near(this.grip!.touch, q, 77));
  }
  get firing() {
    return this.source >= 0;
  }
  get temperature() {
    const h = this.level.heaters[this.source];
    return h ? ambient + (h.temp - ambient) * (0.36 + 0.64 * this.boost) : ambient;
  }
  sample(j: number) {
    const f = this.sleeves[j];
    // Keep the badge on the remaining solid. Only label the liquid
    // once its last sliver of ice has actually gone.
    let low = Infinity;
    for (let i = 0; i < 256; i++) low = Math.min(low, f.temperature[i]);
    return this.melted[j] < 1 ? low : average(f, 0, 0, 16, 16);
  }
  guide() {
    if (this.failed) return [this.restart];
    if (this.wrapped !== 0) return [this.mat(false), this.level.blocks[0]];
    return [this.level.heaters[1]];
  }
  mat(foil: boolean) {
    const rest =
      this.wrapped >= 0 && this.foil === foil
        ? this.level.blocks[this.wrapped]
        : foil
          ? this.level.foil
          : this.level.blanket;
    return this.follow(foil ? 'foil' : 'cloth', rest);
  }
  pick(p: Point): Handle | undefined {
    if (this.complete) return;
    if (this.failed) {
      if (near(p, this.restart, 80)) return ['retry', this.restart];
      this.reject(this.restart, 'replay');
      return;
    }
    const i = this.level.heaters.findIndex((q) => near(p, q, 73));
    if (i >= 0) return ['heat' + i, this.level.heaters[i]];
    for (const foil of [false, true]) {
      const at = this.mat(foil);
      if (rect(p, at, 228, this.wrapped >= 0 && foil === this.foil ? 202 : 135)) return [foil ? 'foil' : 'cloth', at];
    }
  }
  protected press(g: Grip) {
    if (String(g.part).startsWith('heat')) {
      this.run = 0;
      this.started = true;
    }
  }
  drag(g: Grip) {
    g.point = { x: clamp(g.point.x, 93, 931), y: clamp(g.point.y, 108, 702) };
  }
  drop(g: Grip) {
    if (g.part === 'retry') {
      if (!g.lifted) this.prepare();
      return;
    }
    if ((g.part !== 'cloth' && g.part !== 'foil') || this.failed || this.complete) return;
    const i = this.level.blocks.findIndex((q) => rect(g.point, q, 255, 247));
    if (!g.lifted) {
      this.reject(g.touch, 'ice');
      return;
    }
    const foil = g.part === 'foil';
    if (i < 0 && (this.wrapped < 0 || foil !== this.foil)) {
      this.reject(g.touch, 'ice');
      return;
    }
    if (this.wrapped >= 0) this.transfer(this.wrapped, this.foil, false);
    this.wrapped = i;
    this.foil = foil;
    if (i >= 0) this.transfer(i, foil, true);
  }
  private transfer(j: number, foil: boolean, inward: boolean) {
    const f = this.sleeves[j],
      s = this.storage,
      material = foil ? M.Metal : M.Blanket;
    f.fill({ x: 0, y: 18, w: 16, h: 1 }, M.Vacuum);
    for (let x = 0; x < 16; x++) {
      const a = s.at(x, foil ? 2 : 0),
        b = f.at(x, 17);
      if (inward) {
        f.assign(b, material, s.amount[a], s.energy[a]);
        s.put(a, M.Vacuum);
      } else {
        s.assign(a, material, f.amount[b], f.energy[b]);
        f.put(b, M.Room);
      }
    }
  }
  interfaceAt(j: number, col: number) {
    const f = this.sleeves[j];
    let depth = 0;
    for (let row = 0; row < 16; row++) depth += f.solid(f.at(col, row));
    return this.level.blocks[j].y - 68 + depth * this.pitch;
  }
  protected idleStep() {
    this.advance();
  }
  advance() {
    if (this.complete) return true;
    if (this.failed) return false;
    const k = this.source,
      temp = this.temperature;
    if (k >= 0) {
      this.run += dt;
      if (this.run >= 0.48) this.observedSites.add(k);
    } else this.run = 0;
    for (let j = 0; j < 2; j++) {
      const f = this.sleeves[j];
      f.fill(
        { x: 0, y: this.wrapped === j ? 18 : 17, w: 16, h: 1 },
        k < 0 ? M.Room : k === 0 ? M.Sun : M.Plate,
        temp
      );
      f.step();
      let solid = 0;
      for (let i = 0; i < 256; i++) solid += f.solid(i);
      this.melted[j] = 1 - solid / 256;
    }
    for (let i = 0; i < this.storage.size; i++) this.storage.expose(i, 2);
    return this.complete;
  }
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
  private inspection?: { id: number; at: number };
  constructor(l: CupLevel) {
    super(l);
    this.resetWater();
  }
  private resetWater() {
    this.sample.fill({ x: 0, y: 0, w: 12, h: 26 }, M.Vacuum);
    this.sample.fill({ x: 0, y: 12, w: 12, h: 10 }, M.Water, this.level.cold);
    this.dose = this.inlet = 0;
    this.chosen = -1;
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
      Math.abs(this.water - this.objectHeat(this.chosen)) < 0.2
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
    return (this.ready && !this.inBand) || (this.chosen < 0 && this.dose > 0);
  }
  guide() {
    if (this.chosen >= 0) {
      if (!this.ready || this.inBand) return [];
      return [this.result > this.level.mark[1] && this.reserve ? this.level.tap : this.restart];
    }
    if (this.observedSites.size < 2)
      return [this.dial, this.level.items.find((_, i) => !this.observedSites.has(i))!.at];
    return [this.level.cup];
  }
  get probeSites() {
    return this.chosen < 0 ? this.level.items.map((a) => a.at) : [];
  }
  protected get probeRadius() {
    return 51;
  }
  protected catchesProbe(q: Point) {
    // On a sampled object, pick up the metal by its centre. The
    // thermometer can still be moved by its dial or stem.
    if ((this.reserve && near(q, this.level.tap, 46)) || (this.canRetry && near(q, this.restart, 43))) return false;
    if (this.probeSites.some((pt, i) => this.observedSites.has(i) && near(pt, q, 38))) return false;
    return super.catchesProbe(q);
  }
  private get measuring() {
    return this.probeSites.findIndex((q) => near(q, this.probe, 2));
  }
  protected observe(id: number) {
    if (this.inspection?.id !== id) this.inspection = { id, at: this.age };
  }
  private readProbe() {
    if (!this.inspection) return;
    const { id, at } = this.inspection;
    if (this.measuring !== id || this.grip?.part !== 'probe') this.inspection = undefined;
    else if (this.age - at >= 0.16) this.observedSites.add(id);
  }
  up(cancel = false) {
    if (this.grip?.part === 'probe') {
      const i = this.measuring;
      if (!cancel && this.grip.lifted && i >= 0) this.observedSites.add(i);
      this.inspection = undefined;
    }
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
    if (i !== this.chosen || !this.letGo) return this.follow(i, this.level.items[i].at);
    const u = this.fall;
    return { x: mix(this.letGo.x, this.level.cup.x, smooth(u)), y: mix(this.letGo.y, this.base - 59, u * u) };
  }
  get surface() {
    const a = this.level.items[this.chosen],
      mass = a ? a.w * a.h : 0;
    const lifted = a
      ? clamp((this.item(this.chosen).y - (this.base - 1.8 * (14 + (121 * this.volume) / 260)) + 20) / 66)
      : 0;
    return this.base - 1.8 * (14 + (121 * (this.volume + mass * lifted)) / 260) * (1 - this.draining);
  }
  objectHeat(i: number) {
    const a = this.level.items[i];
    return i === this.chosen && this.touched ? average(this.sample, 0, 12 - a.h, a.w, a.h) : a.temp;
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
    if (this.reserve && near(q, this.level.tap, 67)) return ['tap', this.level.tap];
    if (this.chosen >= 0) return;
    for (const [i, a] of this.level.items.entries()) {
      if (!rect(q, a.at, 204, 126)) continue;
      if (!this.observedSites.has(i)) {
        this.reject(q, 'probe');
        return;
      }
      return [i, a.at];
    }
  }
  protected press(g: Grip) {
    if (g.part === 'tap') this.started = true;
  }
  drag(g: Grip) {
    if (typeof g.part !== 'number') return;
    g.point = { x: clamp(g.point.x, 80, 944), y: clamp(g.point.y, 108, this.base - 59) };
  }
  drop(g: Grip) {
    if (g.part === 'retry') {
      if (!g.lifted && this.canRetry) this.drainAt = this.age;
      return;
    }
    if (typeof g.part !== 'number') return;
    if (!g.lifted || !rect(g.point, this.level.cup, 252, 272)) {
      this.reject(g.touch, 'cup');
      return;
    }
    this.started = true;
    this.releasedAt = this.age;
    this.letGo = { ...g.point };
    this.chosen = g.part;
  }
  protected idleStep() {
    this.readProbe();
  }
  advance() {
    if (this.won) return true;
    this.readProbe();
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
      this.sample.fill({ x: 0, y: 12 - a.h, w: a.w, h: a.h }, M.Metal, a.temp);
      this.touched = true;
    }
    if (this.touched) this.heat.step();
    return this.ready && this.inBand;
  }
}

// Two insulated tanks start with their gate shut. An inlet transfers
// measured units of water from its own finite supply. Only a held
// gate permits exchange across the common wall.
export class Mixing extends GridLab<MixLevel> {
  readonly capacity = 120;
  readonly taken = [0, 0, 0];
  readonly drain = { x: 512, y: 667 };
  readonly amounts = [0, 0];
  private remainder = 0;
  private behind = 0;
  private clearing?: { at: number; volumes: number[] };
  private refilling?: number;
  finished = false;
  constructor(l: MixLevel) {
    super(l, new Elements(40, 6, M.Vacuum));
    this.fillCold(120);
  }
  protected get startOnDrag() {
    return false;
  }
  get comparison(): [number, number] {
    return [this.capacity - this.taken[2], 90];
  }
  get bonus() {
    return this.amounts[0] > 0 && this.comparison[0] >= this.comparison[1];
  }
  get observation(): [number, number] {
    return [this.observedSites.size, this.level.feeds.length];
  }
  get hintIcon() {
    return 'gate';
  }
  guide() {
    if (this.draining) return [];
    if (this.finished) return this.inBand ? [] : [this.drain];
    if (this.full) return [this.level.join];
    return this.level.feeds.filter((_, i) => !this.observedSites.has(i)).map((f) => f.valve);
  }
  get draining() {
    return this.clearing !== undefined;
  }
  get refill() {
    return this.refilling !== undefined;
  }
  get full() {
    return this.amounts.every((v) => v === this.capacity);
  }
  get active() {
    const i = this.grip?.part;
    return typeof i === 'number' &&
      !this.finished &&
      !this.draining &&
      this.amounts[0] < this.capacity &&
      near(this.grip!.touch, this.level.feeds[i].valve, 91)
      ? i
      : -1;
  }
  get joined() {
    return (
      this.grip?.part === 'gate' &&
      near(this.grip.touch, this.level.join, 85) &&
      this.full &&
      !this.draining &&
      !this.finished
    );
  }
  get firing() {
    return this.active >= 0 || this.joined;
  }
  get opening() {
    return this.joined ? 0.26 + 0.74 * this.boost : 0;
  }
  depth(i: number) {
    return this.amounts[i] / this.capacity;
  }
  private index(side: number, n: number) {
    return this.field.at(side * 20 + (n % 20), 5 - Math.floor(n / 20));
  }
  water(i: number) {
    if (!this.amounts[i]) return i ? this.level.cold : ambient;
    let sum = 0;
    for (let n = 0; n < this.amounts[i]; n++) sum += this.field.temperature[this.index(i, n)];
    return sum / this.amounts[i];
  }
  get gap() {
    return Math.abs(this.water(0) - this.water(1));
  }
  get inBand() {
    const t = Math.round(5 * (this.water(0) + this.water(1))) / 10;
    return this.full && t >= this.level.mark[0] && t <= this.level.mark[1];
  }
  pick(p: Point): Handle | undefined {
    if (this.draining) return;
    if (near(p, this.drain, 60) && this.amounts[0] > 0) return ['drain', this.drain];
    if (near(p, this.level.join, 70)) {
      if (this.full && !this.finished) return ['gate', this.level.join];
      this.reject(p, 'tank');
      return;
    }
    const i = this.level.feeds.findIndex((a) => near(p, a.valve, 68));
    if (i >= 0) {
      if (this.amounts[0] === this.capacity && !this.finished) {
        this.reject(p, 'gate-open');
        return;
      }
      return [i, this.level.feeds[i].valve];
    }
  }
  protected press(g: Grip) {
    this.started = true;
    this.boost = this.remainder = 0;
    if (typeof g.part === 'number' && this.finished && !this.inBand) this.empty();
  }
  drag(_g: Grip) {}
  drop(g: Grip) {
    if (g.part === 'drain' && !g.lifted) this.empty();
  }
  private empty() {
    this.clearing = { at: this.age, volumes: this.amounts.slice() };
    this.finished = false;
    this.refilling = undefined;
  }
  private fillCold(until: number) {
    while (this.amounts[1] < until) this.field.put(this.index(1, this.amounts[1]++), M.Water, this.level.cold);
  }
  private pour(i: number) {
    this.remainder += dt * (36 + 22 * this.boost);
    const start = this.amounts[0];
    while (this.remainder >= 1 && this.amounts[0] < this.capacity) {
      this.remainder--;
      this.field.put(this.index(0, this.amounts[0]++), M.Water, this.level.feeds[i].temp);
      this.taken[i]++;
    }
    if (this.taken[i] >= 9) this.observedSites.add(i);
    if (this.amounts[0] === start) return;
    // Incoming flow stirs only this tank. Equalise the new cells
    // with its contents before the child opens the sluice.
    const t = this.water(0);
    for (let n = 0; n < this.amounts[0]; n++) {
      const j = this.index(0, n);
      this.field.heat(j, t - this.field.temperature[j]);
    }
    this.behind = t;
  }
  get incoming() {
    return this.behind;
  }
  advance() {
    if (this.clearing) {
      const left = 1 - smooth((this.age - this.clearing.at) / 0.78);
      for (let j = 0; j < 2; j++) {
        const volume = Math.round(this.clearing.volumes[j] * left);
        while (this.amounts[j] > volume) this.field.put(this.index(j, --this.amounts[j]), M.Vacuum);
      }
      if (!left) {
        this.refilling = this.age;
        this.remainder = 0;
        this.clearing = undefined;
        this.taken.fill(0);
      }
      return false;
    }
    if (this.refilling !== undefined) {
      this.fillCold(Math.round(this.capacity * clamp((this.age - this.refilling) / 0.74)));
      if (this.amounts[1] === this.capacity) this.refilling = undefined;
    }
    if (this.active >= 0) this.pour(this.active);
    if (this.joined) {
      const f = this.field;
      f.step();
      // Equal masses pass each other in the open neck. The return
      // current carries the same mass and the opposite energy change.
      for (let y = 0; y < f.height; y++)
        for (let x = 0; x < 20; x++) {
          const i = f.at(x, y),
            j = f.at(39 - x, y);
          const q = (f.temperature[i] - f.temperature[j]) * (0.002 + 0.006 * this.boost);
          f.heat(i, -q);
          f.heat(j, q);
        }
      if (this.gap < 0.35) {
        const avg = (this.water(0) + this.water(1)) / 2;
        for (let i = 0; i < f.size; i++) f.heat(i, avg - f.temperature[i]);
        this.finished = true;
      }
    }
    return this.finished && this.inBand;
  }
}
