import { Elements, M, ambient, dt, type Field } from '../elements';
import { Lab, clamp, near, rect, type Level, type Handle, type Point, type Grip } from './lab';

export interface ExpandLevel extends Level {
  kind: 'expand';
  deck: Point;
  gap: number;
  plate: Point;
  ring: Point;
  bulb: Point;
  stem: Point;
}
export const expanded = (t: number) => 1 + 0.08 * clamp((t - ambient) / 150);
export const ringZoom = 2.96,
  tubeZoom = 1.53;
export const columnHeight = (t: number) => 3 + 200 * clamp((t - 15) / 80);

// A well-mixed body, exchanging heat with a bath through a finite conductance.
function exchange(f: Field, i: number, bath: number, rate: number) {
  f.heat(i, ((bath - f.temperature[i]) * (1 - Math.exp(-rate * dt))) / f.inverse[i]);
}
export class Expand extends Lab<ExpandLevel> {
  readonly bodies = new Elements(3, 1, M.Metal);
  stage = 0;
  attached = false;
  pastMark = false;
  crossed = 0;
  through = 0;
  cooled = false;
  constructor(l: ExpandLevel) {
    super(l, new Elements(55, 7, M.Metal));
    this.bodies.put(2, M.Water, ambient);
    this.field.fill({ x: 0, y: 6, w: 55, h: 1 }, M.Vacuum);
  }
  get channel() {
    return this.stage === 1 ? -1 : 0;
  }
  get bonus() {
    return this.cooled || this.tried.has(2);
  }
  get length() {
    // Each slice expands by its own temperature, with the left end clamped.
    let n = 0;
    for (let i = 0; i < 330; i++) n += expanded(this.field.temperature[i]);
    return (424 * n) / 330;
  }
  get contact() {
    return this.length >= 424 + this.level.gap;
  }
  get ringSize() {
    return expanded(this.bodies.temperature[0]);
  }
  get ballSize() {
    return 0.96 * expanded(this.bodies.temperature[1]);
  }
  get free() {
    return this.ringSize * 36 > this.ballSize * 39;
  }
  get column() {
    return columnHeight(this.bodies.temperature[2]);
  }
  get pressure() {
    if (!this.grip || !near(this.grip.start, this.grip.point, 154)) return -1;
    if (this.grip.part === 'plate') return 0;
    if (this.grip.part === 'ball') return 1;
    return -1;
  }
  get hotPlate() {
    const { plate, ring, bulb } = this.level;
    if (this.stage === 0) return plate;
    if (this.stage === 1) return { x: ring.x, y: ring.y + 60 * ringZoom * this.ringSize + 12 };
    return { x: bulb.x, y: bulb.y + 59 };
  }
  get joint() {
    return { x: this.level.bulb.x, y: this.level.bulb.y - 32 * tubeZoom };
  }
  get target() {
    return { x: this.joint.x, y: this.joint.y - 112 * tubeZoom };
  }
  get tip() {
    if (this.attached) return this.target;
    return this.grip?.part === 'stem' ? this.grip.point : this.level.stem;
  }
  reading() {
    if (this.stage === 0) return this.field.temperature[this.field.at(32, 3)];
    return this.bodies.temperature[this.stage === 1 ? (this.pressure === 1 ? 1 : 0) : 2];
  }
  get hintIcon() {
    return this.stage === 2 && !this.attached ? 'tube-stem' : 'hot-plate';
  }
  guide() {
    if (this.crossed || this.through || this.pastMark) return [];
    if (this.stage === 2 && !this.attached) return [this.level.stem, this.target];
    return [this.hotPlate];
  }
  pick(p: Point): Handle | undefined {
    if (this.crossed || this.through) return;
    const { deck, ring, bulb, stem } = this.level;
    if (this.stage === 2 && !this.attached) {
      if (rect(p, stem, 151, 376)) return ['stem', stem];
      if (near(p, bulb, 82)) return ['bulb', bulb];
      return;
    }
    if (this.stage === 1 && near(p, ring, 36 * ringZoom)) return ['ball', ring];
    if (
      rect(p, this.hotPlate, 245, 128) ||
      (this.stage === 0 && rect(p, { x: deck.x + 212, y: deck.y }, 452, 92)) ||
      (this.stage === 1 && near(p, ring, 203)) ||
      (this.stage === 2 && near(p, bulb, 73))
    )
      return ['plate', p];
  }
  press(g: Grip) {
    if (g.part === 'plate' || g.part === 'ball') this.started = true;
  }
  drag(g: Grip) {
    g.point = { x: clamp(g.point.x, 74, 950), y: clamp(g.point.y, 114, 645) };
  }
  drop(g: Grip) {
    if (this.attached || this.stage !== 2) return;
    if (!g.lifted) {
      this.reject(g.start, 'tube');
      return;
    }
    if (
      (g.part === 'stem' && rect(g.point, this.target, 168, 352)) ||
      (g.part === 'bulb' && rect(g.point, this.level.stem, 155, 410))
    ) {
      this.attached = true;
      this.demonstrate();
    } else this.reject(g.point, 'tube');
  }
  private next() {
    this.stage++;
    this.crossed = this.through = 0;
    this.runs[0] = [];
    this.runs[1] = [];
    this.counts.fill(0);
    this.demonstrate();
  }
  advance() {
    const on = this.pressure;
    if (this.stage === 0) {
      const f = this.field;
      const hot = on === 0 && !this.crossed;
      const target = hot ? M.Plate : M.Vacuum;
      if (f.material[f.at(12, 6)] !== target) f.fill({ x: 7, y: 6, w: 9, h: 1 }, target, 149);
      f.step();
      if (!hot && !this.crossed) for (let i = 0; i < 330; i++) exchange(f, i, ambient, 0.085);
      if (this.contact || this.crossed) {
        this.tried.add(0);
        this.crossed += dt;
        if (this.crossed > 2.25) this.next();
      }
    } else if (this.stage === 1) {
      const f = this.bodies;
      for (let i = 0; i < 2; i++) exchange(f, i, i === on ? 175 : ambient, i === on ? 0.31 : 0.24);
      this.record(0, f.temperature[0]);
      this.record(1, f.temperature[1]);
      if (on === 1 && f.temperature[1] > 45) this.tried.add(2);
      if (this.free || this.through) {
        this.tried.add(1);
        this.through += dt;
        if (this.through > 1.8) this.next();
      }
    } else if (this.attached) {
      const hot = on === 0;
      exchange(this.bodies, 2, hot ? 92 : ambient, hot ? 0.34 : 0.22);
      if (this.column >= 162) this.pastMark = true;
      if (this.column >= 103 && !hot && !this.pastMark) this.cooled = true;
      if (this.pastMark && this.column <= 78) return true;
    }
    return false;
  }
}
