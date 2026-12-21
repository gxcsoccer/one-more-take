import { Elements, M, ambient, dt, fusion, boiling, conductance } from '../elements';
import { GridLab, clamp, rect, near, type Level, type Point, type Grip, type Handle } from './lab';

export interface StatesLevel extends Level {
  kind: 'states';
  burner: Point;
  rack: Point;
  dock: Point;
  shield: Point;
  seat: Point;
  tank: Point;
  mould: Point;
  wheel: Point;
  initial: number;
  boilFraction: number;
}

// In the closed boiler the batch is well mixed. One specific enthalpy
// describes ice, liquid and vapour. The condenser returns the steam to
// the same batch on cooling; moving the dish never refills or resets it.
export class States extends GridLab<StatesLevel> {
  readonly batch = new Elements(1, 1);
  stage = 0;
  linked = false;
  wrapped = false;
  mounted = false;
  power = 0;
  angle = 0;
  movedAt = 0;
  failed = false;
  ready = false;
  private pending = false;
  private fired = false;
  private trial = -1;
  private startHeat = 0;
  private duration = 0;
  // The mould has a spring-loaded base. At full ice the cooling
  // valve closes. Pushing the base farther can still crack the mould.
  compression = 0;
  private chilled = false;
  private saved?: number;
  private checkpoint: () => void;
  constructor(l: StatesLevel) {
    // Thin conducting strip. A small heat capacity relative to the batch
    // lets the child interrupt it without a long coast after release.
    super(l, new Elements(10, 2, M.Metal));
    this.batch.put(0, M.Ice, l.initial);
    this.checkpoint = this.snapshot();
  }
  private snapshot() {
    const f = this.field,
      bar = f.energy.slice(),
      charge = this.batch.energy[0];
    const trace = this.runs[0].slice(),
      clock = this.counts[0],
      every = this.sampleEvery;
    const { linked, wrapped } = this;
    // A retry rewinds just this apparatus, including stored heat and
    // the temperature plot. Only the comparisons survive an attempt.
    return () => {
      this.batch.assign(0, M.Water, 1, charge);
      bar.forEach((e, i) => f.assign(i, M.Metal, 1, e));
      this.linked = linked;
      this.wrapped = wrapped;
      this.mounted = false;
      this.runs[0] = trace.slice();
      this.counts[0] = clock;
      this.sampleEvery = every;
      this.power = this.angle = 0;
      this.failed = false;
      this.fired = this.chilled = false;
      this.compression = 0;
      this.trial = -1;
      this.duration = 0;
      this.ready = false;
      this.movedAt = this.age;
    };
  }
  record(index: number, t: number) {
    // Time on the chart is experiment time. Stop at the end of each
    // trial, including when waiting for the child to choose Next.
    if (this.ready || this.failed || this.won) return;
    super.record(index, t);
    if (this.runs[index].length === 179) {
      this.runs[index] = this.runs[index].filter((_, i) => i % 2 === 0);
      this.sampleEvery *= 2;
    }
  }
  get channel() {
    return 0;
  }
  get bonus() {
    return this.saved !== undefined && this.saved >= this.reserve;
  }
  readonly reserve = 60;
  readonly floatLimit = 65;
  readonly dryAt = 0.04;
  readonly flame = 213;
  readonly travelTime = 1.6;
  get comparison(): [number, number] {
    return [this.saved ?? Math.floor(this.water * 100 + 1e-8), this.reserve];
  }
  get ice() {
    return this.batch.solid(0);
  }
  get vapour() {
    return clamp((this.batch.energy[0] - fusion - 100) / boiling);
  }
  get water() {
    return 1 - this.vapour - this.ice;
  }
  get boiled() {
    return this.vapour >= this.level.boilFraction && this.angle >= Math.PI * 2;
  }
  get enough() {
    if (this.stage === 2) return this.chilled && this.ice === 1;
    return this.fired && (this.stage === 0 ? this.ice === 0 : this.boiled);
  }
  get proceed() {
    return { x: 502, y: 255 };
  }
  get spark() {
    return { x: this.level.burner.x, y: this.level.burner.y - 38 };
  }
  get showBurner() {
    return this.stage < 2;
  }
  protected onBurner(p: Point) {
    if (!this.showBurner || this.failed || this.ready || !near(p, this.spark, 79)) return false;
    if (this.contact) return true;
    this.reject(p, 'copper-cell');
    this.demonstrate();
    return false;
  }
  protected get firing() {
    return !this.failed && this.grip?.part === 'flame' && near(this.grip.touch, this.spark, 96);
  }
  get burnerOn() {
    return this.firing || this.boost > 0.01;
  }
  reading() {
    return this.batch.temperature[0];
  }
  get link() {
    return this.follow('bar', this.linked ? this.level.dock : this.level.rack);
  }
  get mat() {
    return this.follow('mat', this.wrapped ? this.level.seat : this.level.shield);
  }
  get contact() {
    return this.linked && !(this.grip?.part === 'bar' && this.grip.lifted);
  }
  get insulated() {
    return this.wrapped && !(this.grip?.part === 'mat' && this.grip.lifted);
  }
  get mount() {
    const { x, y } = this.level.mould;
    return { x, y: y + 17 };
  }
  get loose() {
    return { x: this.level.mould.x, y: 611 };
  }
  get plate() {
    const q = this.follow('cold', this.mounted ? this.mount : this.loose);
    return rect(q, this.mount, 264, 127) ? this.mount : q;
  }
  get cooling() {
    return !this.failed && this.grip?.part === 'cold' && rect(this.plate, this.mount, 10, 10);
  }
  get onPlate() {
    return (
      this.stage === 2 && !this.failed && !this.ready && (this.grip?.part === 'cold' ? this.cooling : this.mounted)
    );
  }
  get hintIcon() {
    return this.stage === 2 ? 'cold-plate' : this.linked ? 'flame-1' : 'copper-cell';
  }
  guide() {
    if (this.failed || (this.ready && this.stage < 2)) return [this.proceed];
    if (this.ready) return [];
    if (this.stage < 2 && !this.linked) return this.tried.has(1) ? [] : [this.link];
    if (this.stage === 2) return this.tried.has(2) ? [] : [this.loose];
    return this.tried.has(0) ? [] : [this.spark];
  }
  pick(p: Point): Handle | undefined {
    if (this.ready || this.failed) return near(p, this.proceed, 69) ? ['next', this.proceed] : undefined;
    if (this.stage === 2) {
      if (rect(p, this.plate, 338, 98)) return ['cold', this.plate];
      if (rect(p, this.mat, this.wrapped ? 95 : 223, this.wrapped ? 232 : 103)) return ['mat', this.mat];
    }
    if (rect(p, this.link, 455, 96)) return ['bar', this.link];
  }
  protected press(g: Grip) {
    if (g.part === 'bar') this.tried.add(1);
    if (g.part === 'cold') this.tried.add(2);
    if (g.part === 'flame') this.tried.add(0);
  }
  drag(g: Grip) {
    g.point = { x: clamp(g.point.x, 110, 916), y: clamp(g.point.y, 156, 668) };
  }
  drop(g: Grip) {
    if (g.part === 'next') {
      this.pending = near(g.touch, this.proceed, 68);
      return;
    }
    if (g.part === 'cold') {
      this.mounted = this.cooling || this.failed;
      if (!this.mounted) this.reject(g.point, 'cold-plate');
      return;
    }
    if (!g.lifted) {
      this.reject(g.start);
      return;
    }
    if (g.part === 'bar') {
      const fits = rect(g.point, this.level.dock, 338, 160);
      if (!fits && !this.linked) this.reject(g.point, 'copper-cell');
      this.linked = fits;
      if (!fits) this.wrapped = false;
    }
    if (g.part === 'mat') {
      const fits = this.linked && near(g.point, this.level.seat, 146);
      if (!fits && !this.wrapped) this.reject(g.point, 'rubber-mat');
      this.wrapped = fits;
    }
  }
  private next() {
    this.pending = false;
    this.boost = this.idle = 0;
    this.refusal = undefined;
    this.tried.clear();
    if (this.failed || this.stage === 2) {
      this.checkpoint();
      return;
    }
    this.stage++;
    this.movedAt = this.age;
    this.fired = this.ready = false;
    this.checkpoint = this.snapshot();
  }
  private transfer() {
    const f = this.field;
    const mass = 54;
    // Residual stored heat can cross after a release. The flame itself
    // contributes exactly zero outside an active press.
    const fire = this.firing;
    const bath = ambient + (this.flame - ambient) * (0.26 + 0.74 * this.boost);
    for (let i = 0; i < f.size; i++) f.expose(i, 0.84);
    if (this.stage === 2) {
      // The exposed mould and condenser lose heat even on the bench.
      this.batch.exchange(0, ambient, this.vapour > 0 ? 0.48 : 0.068);
    } else this.batch.expose(0, 0.34);
    if (fire) {
      this.fired = true;
      for (let y = 0; y < f.height; y++) f.exchange(f.at(0, y), bath, conductance(M.Metal, M.Flame) * 0.18);
    }
    f.step();
    // The steam remains in the return tube. The rod touches the
    // liquid portion until the boiler runs dry.
    const material = this.ice > 0 ? M.Ice : M.Water;
    const edge = !this.contact ? M.Air : this.insulated ? M.Rubber : M.Metal;
    // The ice rests on the perforated shelf. The water wets
    // the entire contact face once the last piece has melted.
    const rate = conductance(edge, material) * (this.stage === 0 && this.ice > 0 ? 0.032 : 0.12);
    for (let y = 0; y < f.height; y++) {
      const i = f.at(f.width - 1, y);
      const flow = (f.temperature[i] - this.reading()) * rate * dt;
      f.heat(i, -flow);
      this.batch.heat(0, flow / mass);
    }
    if (this.onPlate) {
      this.chilled = true;
      const rate = conductance(material, M.Freezer) * (this.cooling ? 0.0061 : 0.00335);
      this.batch.exchange(0, -32, rate);
      if (this.ice === 1) this.batch.assign(0, M.Ice, 1, 0);
    }
    if (this.stage === 2) this.compareCooling();
  }
  private compareCooling() {
    // Compare the same cooling run with the hot conducting strip
    // still in contact, with an insulating mat, or fully disconnected.
    const movingContact = this.grip?.lifted && this.grip.part !== 'cold';
    const site = this.onPlate && this.contact && !movingContact ? Number(this.insulated) : -1;
    const e = this.batch.energy[0];
    if (site !== this.trial) {
      this.trial = site;
      this.startHeat = e;
      this.duration = 0;
    }
    if (site >= 0) {
      this.duration += dt;
      if (this.duration >= 0.95 && this.startHeat - e > 14) this.observedSites.add(site);
    }
  }
  protected idleStep() {
    this.transfer();
  }
  advance() {
    if (this.won) return true;
    if (this.pending && !this.holding) this.next();
    if (this.failed || this.ready) {
      this.power *= 1 - dt * 4;
      this.angle += this.power * dt;
      return this.ready && this.stage === 2;
    }
    const before = this.vapour;
    if (this.stage === 2 && this.enough) {
      if (this.cooling) this.compression = clamp(this.compression + dt / this.travelTime);
    } else this.transfer();
    const steam = Math.max(0, (this.vapour - before) / dt);
    this.power += (steam * 190 - this.power) * dt * 4;
    this.angle += this.power * dt;
    this.failed =
      this.stage === 0
        ? this.reading() >= this.floatLimit
        : this.stage === 1
          ? this.water <= this.dryAt
          : this.compression >= 1;
    if (!this.failed && this.enough && !this.firing && !this.cooling && !this.grip) {
      this.ready = true;
      if (this.stage === 1) this.saved = this.comparison[0];
    }
    return this.ready && this.stage === 2;
  }
}
