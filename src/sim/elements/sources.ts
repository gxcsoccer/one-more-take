import { Field, M, ambient, dt, fusion } from '../elements';
import { IceTray } from './conductor';
import { Lab, clamp, rect, near, type Point, type Level, type Grip, type Handle } from './lab';
export interface SourceLevel extends Level {
  kind: 'sources';
  blocks: [Point, Point];
  heaters: [Point, Point];
  stove: number;
  blanket: Point;
  foil: Point;
}

// Sunlight reaches the samples from above. In the second experiment
// a pair of plates, heated from below, touch the two glass dishes.
export class Sources extends Lab<SourceLevel> {
  readonly sleeves = [new Field(16, 16), new Field(16, 16)];
  readonly melted = [0, 0];
  readonly plates = [0, 0];
  readonly pitch = 136 / 16;
  readonly restart = { x: 512, y: 364 };
  readonly limit = 58;
  readonly maxWater = 12;
  readonly save = 78;
  private trays: IceTray[] = [];
  private pending = false;
  private placedAt = [0, 0];
  stage = 0;
  wrapped = -1;
  thin = false;
  ready = false;
  failure?: 'ice' | 'water';
  constructor(level: SourceLevel) {
    super(level);
    this.prepare();
  }
  private prepare() {
    this.trays = this.sleeves.map((f) => {
      const box = { x: 0, y: 0, w: 16, h: 16 };
      f.fill(box, M.Ice, 0);
      return new IceTray(f, box);
    });
    this.plates.fill(0);
    this.melted.fill(0);
    this.wrapped = -1;
    this.thin = this.pending = this.ready = this.started = false;
    this.failure = this.refusal = undefined;
    this.boost = this.idle = 0;
    this.tried.clear();
  }
  protected get startOnDrag() {
    return false;
  }
  get failed() {
    return !!this.failure;
  }
  get retained() {
    return Math.round(100 * (1 - this.melted[0]));
  }
  get comparison(): [number, number] {
    return [this.retained, this.save];
  }
  get bonus() {
    return this.stage === 1 && this.started && this.retained >= this.save;
  }
  get control() {
    return this.level.heaters[this.stage];
  }
  get firing() {
    return (
      !this.failed &&
      !this.ready &&
      (this.stage === 1 || this.melted[1] < 1) &&
      this.grip?.part === 'heater' &&
      near(this.grip.touch, this.control, 75)
    );
  }
  sample(j: number) {
    return this.trays[j].temperature;
  }
  guide() {
    if (this.failed || this.ready) return [this.restart];
    if (!this.tried.has(0)) return [this.control];
    return [];
  }
  mat(thin: boolean) {
    const rest =
      this.wrapped >= 0 && this.thin === thin
        ? this.level.blocks[this.wrapped]
        : thin
          ? this.level.foil
          : this.level.blanket;
    return this.follow(thin ? 'thin' : 'cloth', rest);
  }
  pick(p: Point): Handle | undefined {
    if (this.failed || this.ready) {
      if (near(p, this.restart, 78)) return [this.failed || this.stage === 1 ? 'retry' : 'next', this.restart];
      this.reject(p, this.failed ? 'replay' : 'droplet');
      return;
    }
    if (near(p, this.control, 74)) return ['heater', this.control];
    for (const thin of [false, true]) {
      const q = this.mat(thin);
      if (rect(p, q, 226, this.wrapped >= 0 && this.thin === thin ? 278 : 144)) return [thin ? 'thin' : 'cloth', q];
    }
  }
  protected press(g: Grip) {
    if (g.part === 'heater') {
      this.started = true;
      this.tried.add(0);
    }
  }
  drag(g: Grip) {
    g.point = { x: clamp(g.point.x, 96, 928), y: clamp(g.point.y, 115, 708) };
  }
  drop(g: Grip) {
    if (g.part === 'retry' || g.part === 'next') {
      if (!g.lifted) this.pending = true;
      return;
    }
    if ((g.part !== 'cloth' && g.part !== 'thin') || this.failed || this.ready) return;
    const i = this.level.blocks.findIndex((q) => rect(g.point, q, 260, 264));
    const thin = g.part === 'thin';
    if (!g.lifted || (i < 0 && (this.wrapped < 0 || thin !== this.thin))) {
      this.reject(g.touch, 'ice');
      return;
    }
    this.wrapped = i;
    this.thin = thin;
    this.placedAt = this.melted.slice();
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
  private heat(j: number, on: boolean) {
    const cover = this.wrapped === j;
    const power = on ? 0.5 + 0.5 * this.boost : 0;
    if (this.stage === 0) {
      // A clear canopy passes most of the light. The opaque one
      // casts shade, with a small amount of scattered light.
      const light = cover ? (this.thin ? 0.83 : 0.13) : 1;
      return dt * fusion * 0.39 * light * power;
    }
    // Energy per unit mass of water. The two plates have independent
    // temperatures, so disconnecting the stove stops the input without
    // discarding their heat. A wrap changes the contact, never the ice.
    const plate = this.plates[j],
      capacity = 0.26;
    const input = power * (this.level.stove - plate) * 0.62;
    const air = (ambient - plate) * capacity * (plate > ambient ? 0.83 : 0.004);
    const conductance = 0.116 * (cover ? (this.thin ? 1.1 : 0.18) : 1);
    const transfer = (plate - this.sample(j)) * conductance;
    this.plates[j] += ((input + air - transfer) * dt) / capacity;
    return transfer * dt;
  }
  advance() {
    if (this.pending && !this.holding) {
      if (this.ready && this.stage === 0) this.stage = 1;
      this.prepare();
      return false;
    }
    if (this.failed || this.ready) return this.ready && this.stage === 1;
    const on = this.firing;
    for (let j = 0; j < 2; j++) {
      const f = this.sleeves[j];
      this.trays[j].supply(f.size * this.heat(j, on));
      let solid = 0;
      for (let i = 0; i < f.size; i++) solid += f.solid(i);
      this.melted[j] = 1 - solid / f.size;
    }
    // Optional comparisons survive a failed test and a fresh pair.
    // Seeing light pass through glass or heat pass through foil is
    // different from merely placing either item or tapping a source.
    if (
      this.started &&
      this.thin &&
      this.wrapped >= 0 &&
      this.melted.every((m, i) => m - this.placedAt[i] >= 0.18) &&
      on
    )
      this.observedSites.add(this.stage);
    if (this.retained < this.limit) this.failure = 'ice';
    else if (this.stage === 1 && this.sample(1) > this.maxWater) this.failure = 'water';
    else if (this.started && this.melted[1] === 1 && !this.firing) this.ready = true;
    return this.ready && this.stage === 1;
  }
}
