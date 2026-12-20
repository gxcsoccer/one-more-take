import { Elements, M, dt, fusion, boiling, k } from '../elements';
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
  power = 0;
  angle = 0;
  progress = 0;
  movedAt = 0;
  freezer = 0;
  boiled = false;
  constructor(l: StatesLevel) {
    super(l, new Elements(54, 4, M.Metal));
    this.batch.put(0, M.Ice, l.initial);
  }
  record(index: number, t: number) {
    super.record(index, t);
    // Retain both plateaus even if the child pauses at the wheel.
    const data = this.runs[index];
    if (data.length === 179) {
      this.runs[index] = data.filter((_, i) => i % 2 === 0);
      this.sampleEvery *= 2;
    }
  }
  get channel() {
    return 0;
  }
  get bonus() {
    return this.stage === 2 && this.linked && this.insulated;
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
  get burnerOn() {
    return !this.boiled || this.stage !== 1;
  }
  get gauges() {
    const { tank, mould } = this.level;
    if (this.stage === 0) return [{ id: 0, x: tank.x + 146, y: 274 - 58 * this.ice }];
    if (this.stage === 1) return [{ id: 1, x: tank.x + 124, y: tank.y - 107 - 134 * this.water }];
    return [{ id: 2, x: mould.x + 116, y: mould.y - 159 }];
  }
  get observation(): [number, number] {
    return [Math.min(2, this.observedSites.size), 2];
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
  get hintIcon() {
    return this.stage === 2 ? 'rubber-mat' : this.linked ? 'flame-1' : 'copper-cell';
  }
  guide() {
    if (this.stage < 2 && !this.linked) return [this.link, this.level.dock];
    if (this.stage === 2) return this.insulated || !this.linked ? [] : [this.mat, this.level.seat];
    return this.stage === 1 ? [{ x: this.level.burner.x, y: this.level.burner.y - 60 }] : [];
  }
  pick(p: Point): Handle | undefined {
    if (this.stage === 2 && rect(p, this.mat, this.wrapped ? 102 : 248, this.wrapped ? 239 : 107))
      return ['mat', this.mat];
    if (rect(p, this.link, 455, 106)) return ['bar', this.link];
  }
  drag(g: Grip) {
    g.point = { x: clamp(g.point.x, 110, 916), y: clamp(g.point.y, 156, 689) };
  }
  drop(g: Grip) {
    if (!g.lifted) {
      this.reject(g.start);
      return;
    }
    if (g.part === 'bar') {
      const fits = rect(g.point, this.level.dock, 338, 160);
      if (!fits && !this.linked) this.reject(g.point, 'copper-cell');
      this.linked = fits;
    }
    if (g.part === 'mat') {
      const fits = near(g.point, this.level.seat, 148);
      if (!fits && !this.wrapped) this.reject(g.point, 'rubber-mat');
      this.wrapped = fits;
    }
  }
  private next() {
    if (this.holding) return;
    this.stage++;
    this.movedAt = this.age;
    this.progress = 0;
    this.idle = 0;
    this.refusal = undefined;
  }
  private transfer() {
    const f = this.field,
      connected = this.contact;
    const bath =
      this.stage === 1 ? 72 + 232 * this.boost : this.stage === 2 ? 90 + 7 * this.boost : 176 + 54 * this.boost;
    if (connected) {
      for (let row = 0; row < 4; row++) {
        const i = f.at(0, row);
        f.heat(i, (bath - f.temperature[i]) * 0.89);
      }
    }
    f.step();
    // Four edge contacts. A detached rod leaves an air gap. A fitted
    // rubber sleeve reduces the conductance in either direction.
    const rate = !connected ? k[M.Air] : this.insulated ? k[M.Rubber] * 0.25 : 4.5;
    const heatCapacity = 79;
    for (let row = 0; row < 4; row++) {
      const i = f.at(f.width - 1, row);
      const flow = (f.temperature[i] - this.reading()) * rate * dt;
      f.heat(i, -flow);
      this.batch.heat(0, flow / heatCapacity);
    }
    if (this.stage === 2) {
      // The freezer rises into contact only when the child breaks
      // the hot path or fits the sleeve. Keep all the condensed water.
      const isolated = this.wrapped || !this.linked;
      this.freezer = clamp(this.freezer + ((isolated ? 1 : -1) * dt) / 0.5);
      // Condensation also uses the cold walls of the return channel.
      if (this.freezer === 1) this.batch.heat(0, (-38 - this.reading()) * (this.vapour > 0 ? 0.69 : 0.337) * dt);
    }
  }
  advance() {
    if (this.won) return true;
    if (this.stage === 0 && this.progress >= 1.1) {
      this.next();
      return false;
    }
    if (this.boiled && this.stage === 1) {
      // The thermostat holds this same charge at saturation while
      // the child watches the wheel with their finger still down.
      this.power *= 1 - 2 * dt;
      this.angle += this.power * dt;
      this.next();
      return false;
    }
    const before = this.vapour;
    this.transfer();
    const steam = Math.max(0, (this.vapour - before) / dt);
    this.power += (steam * 190 - this.power) * dt * 4;
    this.angle += this.power * dt;
    if (this.stage === 0 && this.ice === 0) {
      this.progress += dt;
      if (this.progress >= 1.1) this.next();
    } else if (this.stage === 1 && this.vapour >= this.level.boilFraction && this.angle >= 2 * Math.PI) {
      this.boiled = true;
      this.next();
    }
    return this.stage === 2 && this.ice === 1;
  }
}
