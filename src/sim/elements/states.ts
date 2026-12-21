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
  readonly floatLimit = 35;
  readonly dryAt = 0.04;
  readonly crackAt = -16;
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
  get hintIcon() {
    return this.stage === 2 ? 'cold-plate' : this.linked ? 'flame-1' : 'copper-cell';
  }
  guide() {
    if (this.failed || this.ready) return [this.proceed];
    if (this.stage < 2 && !this.linked) return [this.link, this.level.dock];
    if (this.stage === 2) {
      if (this.contact && !this.insulated) return [this.mat, this.level.seat];
      return this.mounted ? [this.mount] : [this.loose, this.mount];
    }
    return [this.spark];
  }
  pick(p: Point): Handle | undefined {
    if (this.ready || this.failed) return near(p, this.proceed, 69) ? ['next', this.proceed] : undefined;
    if (this.stage === 2) {
      if (rect(p, this.plate, 338, 98)) return ['cold', this.plate];
      if (rect(p, this.mat, this.wrapped ? 95 : 223, this.wrapped ? 232 : 103)) return ['mat', this.mat];
    }
    if (rect(p, this.link, 455, 96)) return ['bar', this.link];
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
    if (this.failed) {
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
    const bath = ambient + ((this.stage === 0 ? 66 : 213) - ambient) * (0.26 + 0.74 * this.boost);
    for (let i = 0; i < f.size; i++) f.expose(i, 0.84);
    this.batch.expose(0, 0.34);
    if (fire) {
      this.fired = true;
      for (let y = 0; y < f.height; y++) f.exchange(f.at(0, y), bath, conductance(M.Metal, M.Flame) * 0.18);
    }
    f.step();
    // The steam remains in the return tube. The rod touches the
    // liquid portion until the boiler runs dry.
    const material = this.ice > 0 ? M.Ice : M.Water;
    const edge = !this.contact ? M.Air : this.insulated ? M.Rubber : M.Metal;
    const rate = conductance(edge, material) * 0.12;
    for (let y = 0; y < f.height; y++) {
      const i = f.at(f.width - 1, y);
      const flow = (f.temperature[i] - this.reading()) * rate * dt;
      f.heat(i, -flow);
      this.batch.heat(0, flow / mass);
    }
    if (this.cooling) {
      this.chilled = true;
      // Pressing the movable plate extracts energy through the base.
      // Condensation precedes cooling the water, then freezing it.
      this.batch.exchange(0, -32, conductance(material, M.Freezer) * 0.0042);
    }
    if (this.contact && (fire || this.cooling) && Math.abs(f.temperature[f.width - 1] - this.reading()) > 5)
      this.observedSites.add(this.insulated ? 1 : 0);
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
    this.transfer();
    const steam = Math.max(0, (this.vapour - before) / dt);
    this.power += (steam * 190 - this.power) * dt * 4;
    this.angle += this.power * dt;
    this.failed =
      this.stage === 0
        ? this.reading() >= this.floatLimit
        : this.stage === 1
          ? this.water <= this.dryAt
          : this.reading() <= this.crackAt;
    if (!this.failed && this.enough && !this.firing && !this.cooling && !this.grip) {
      this.ready = true;
      if (this.stage === 1) this.saved = this.comparison[0];
    }
    return this.ready && this.stage === 2;
  }
}
