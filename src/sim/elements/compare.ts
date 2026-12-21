import { Elements, M, ambient, dt } from '../elements';
import { GridLab, clamp, smooth, near, type Point, type Level, type Handle, type Grip } from './lab';
export { Sources, type SourceLevel } from './sources';
export { Cups, type CupLevel } from './calorimeter';
export interface MixLevel extends Level {
  kind: 'mix';
  join: Point;
  tanks: [Point, Point];
  cold: number;
  feeds: { temp: number; valve: Point }[];
  mark: [number, number];
}

// Two tanks start with their gate shut. An inlet transfers
// measured units of water from its own finite supply. Only a held
// gate permits exchange across the common wall.
export class Mixing extends GridLab<MixLevel> {
  readonly capacity = 120;
  readonly minimum = 60;
  private levelling = 0;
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
    return this.canJoin && !this.tried.has(-1) ? [this.level.join] : [];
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
  get canJoin() {
    return !this.draining && !this.refill && this.amounts.every((n) => n >= this.minimum);
  }
  get active() {
    const i = this.grip?.part;
    return typeof i === 'number' &&
      !this.finished &&
      !this.draining &&
      this.taken[i] < this.capacity &&
      this.amounts[0] < this.capacity &&
      near(this.grip!.touch, this.level.feeds[i].valve, 91)
      ? i
      : -1;
  }
  get joined() {
    return this.grip?.part === 'gate' && near(this.grip.touch, this.level.join, 85) && this.canJoin && !this.finished;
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
    const [a, b] = this.amounts;
    const t = Math.round((10 * (a * this.water(0) + b * this.water(1))) / Math.max(1, a + b)) / 10;
    return this.canJoin && t >= this.level.mark[0] && t <= this.level.mark[1];
  }
  pick(p: Point): Handle | undefined {
    if (this.draining) return;
    if (near(p, this.drain, 60) && this.amounts[0] > 0) return ['drain', this.drain];
    if (near(p, this.level.join, 70)) {
      if (this.canJoin && !this.finished) return ['gate', this.level.join];
      this.reject(p, this.finished ? 'replay' : 'tank');
      return;
    }
    const i = this.level.feeds.findIndex((a) => near(p, a.valve, 68));
    if (i >= 0) {
      if (this.finished && this.inBand) {
        this.reject(p, 'replay');
        return;
      }
      if (this.taken[i] >= this.capacity && !this.finished) {
        this.reject(p, 'tank');
        return;
      }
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
    if (g.part === 'gate') this.tried.add(-1);
    if (typeof g.part === 'number' && this.finished && !this.inBand) this.empty();
  }
  drag(_g: Grip) {}
  drop(g: Grip) {
    if (g.part === 'drain' && !g.lifted) this.empty();
  }
  private empty() {
    this.tried.clear();
    this.levelling = 0;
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
    while (this.remainder >= 1 && this.taken[i] < this.capacity && this.amounts[0] < this.capacity) {
      this.remainder--;
      this.field.put(this.index(0, this.amounts[0]++), M.Water, this.level.feeds[i].temp);
      this.taken[i]++;
    }
    if (this.taken[i] >= 15) this.observedSites.add(i);
    if (this.amounts[0] === start) return;
    // Incoming flow stirs only this tank. Equalise the new cells
    // with its contents before the child opens the sluice.
    this.behind = this.water(0);
    this.stir(0, this.behind);
  }
  get incoming() {
    return this.behind;
  }
  // One cell is 1 ml. Until the gate opens only room air connects
  // the two sides; the empty cells at the top have no heat capacity.
  protected idleStep() {
    for (let j = 0; j < 2; j++)
      for (let n = 0; n < this.amounts[j]; n++) this.field.exchange(this.index(j, n), ambient, 0.0013);
  }
  private stir(j: number, t: number) {
    for (let n = 0; n < this.amounts[j]; n++) {
      const i = this.index(j, n);
      this.field.heat(i, t - this.field.temperature[i]);
    }
  }
  private mix() {
    // Water first runs from the higher surface into the empty space.
    // Moving a cell transfers both its mass and its stored heat.
    const from = this.amounts[0] > this.amounts[1] ? 0 : 1,
      to = 1 - from;
    this.levelling += (32 + 45 * this.boost) * dt;
    while (this.levelling >= 1 && this.amounts[from] - this.amounts[to] > 1) {
      this.field.swap(this.index(from, --this.amounts[from]), this.index(to, this.amounts[to]++));
      this.levelling--;
    }
    const [a, b] = this.amounts,
      x = this.water(0),
      y = this.water(1);
    const level = Math.abs(a - b) <= 1;
    if (level) this.levelling = 0;
    if (Math.abs(x - y) < 0.12 && level) {
      const t = (x * a + y * b) / (a + b);
      this.stir(0, t);
      this.stir(1, t);
      this.finished = true;
      return;
    }
    // Counterflow through the neck exchanges the same energy in
    // both directions. Its temperature effect depends on each mass.
    const q = (x - y) * ((a * b) / (a + b)) * (1 - Math.exp(-dt * (1.03 + 1.48 * this.boost)));
    this.stir(0, x - q / a);
    this.stir(1, y + q / b);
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
    if (this.joined) this.mix();
    else if (!this.finished && !this.refill && this.active < 0) this.idleStep();
    return this.finished && this.inBand;
  }
}
