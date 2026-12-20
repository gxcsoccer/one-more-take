import { Elements, M, ambient, dt, pressure } from '../elements';
import { GridLab, clamp, near, rect, smooth, type Level, type Handle, type Point, type Grip } from './lab';

export interface ExpandLevel extends Level {
  kind: 'expand';
  deck: Point;
  gap: number;
  plate: Point;
  ring: Point;
  bulb: Point;
  stem: Point;
  flask: Point;
}
export const expanded = (t: number) => 1 + 0.08 * clamp((t - ambient) / 150);
export const ringZoom = 2.96,
  tubeZoom = 1.53,
  flaskZoom = 1.34;
export class Expand extends GridLab<ExpandLevel> {
  readonly bodies = new Elements(4, 1, M.Metal);
  stage = 0;
  attached = false;
  pastMark = false;
  crossed = 0;
  through = 0;
  constructor(l: ExpandLevel) {
    super(l, new Elements(55, 7, M.Metal));
    this.bodies.put(2, M.Water, ambient);
    this.bodies.put(3, M.Air, ambient);
    this.field.fill({ x: 0, y: 6, w: 55, h: 1 }, M.Room);
  }
  get bonus() {
    return this.tried.has(0) && this.tried.has(1);
  }
  get comparison(): [number, number] {
    return [this.tried.size, 2];
  }
  protected observe(id: number) {
    const t = id === 0 ? this.reading() : this.bodies.temperature[id - 1];
    if (t >= ambient + 3) this.compareReading(id, t);
  }
  get observation(): [number, number] {
    return [Math.min(2, this.observedSites.size), 2];
  }
  get ball() {
    const { ring } = this.level;
    const slip = smooth(this.through / 0.88);
    return {
      x: ring.x + 263 * smooth((this.through - 0.24) / 1.22),
      y: ring.y + 199 * Math.min(1, slip * slip * 1.8) - 34 * Math.sin(Math.PI * clamp((this.through - 0.66) / 0.81)),
    };
  }
  get gauges() {
    const { deck, ring, bulb, flask } = this.level;
    if (this.stage === 0) return [{ x: deck.x + 195, y: 223, id: 0 }];
    if (this.stage === 1)
      return [
        { x: ring.x - 270, y: ring.y - 112, id: 1 },
        { x: this.ball.x + 222 - 80 * smooth(this.through), y: this.ball.y - 134, id: 2 },
      ];
    if (this.stage === 2) return this.attached ? [{ x: bulb.x + 187, y: bulb.y - 108, id: 3 }] : [];
    return [{ x: flask.x + 206, y: flask.y - 158, id: 4 }];
  }
  get film() {
    // Air under a light soap film expands at ambient pressure. For a
    // fixed mass, the volume ratio equals the pressure ratio at fixed
    // volume. Solve the spherical cap V = π h (3r² + h²)/6 for height.
    const r = 35;
    const flaskVolumeOverPi = 847960; // Revolve the four sections of the flask profile.
    const increase = flaskVolumeOverPi * Math.max(0, pressure(this.bodies, 3) - 1);
    return 2 * r * Math.sinh(Math.asinh((3 * increase) / r ** 3) / 3);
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
    return 3 + 200 * clamp((this.bodies.temperature[2] - 15) / 80);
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
    if (this.stage === 2) return { x: bulb.x, y: bulb.y + 59 };
    return this.level.flask;
  }
  get joint() {
    return { x: this.level.bulb.x, y: this.level.bulb.y - 32 * tubeZoom };
  }
  get target() {
    return { x: this.joint.x, y: this.joint.y - 112 * tubeZoom };
  }
  get tip() {
    if (this.attached) return this.target;
    return this.follow('stem', this.level.stem);
  }
  reading() {
    if (this.stage === 0) return this.field.temperature[this.field.at(32, 3)];
    return this.bodies.temperature[this.stage === 1 ? (this.pressure === 1 ? 1 : 0) : this.stage];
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
      (this.stage === 2 && near(p, bulb, 73)) ||
      (this.stage === 3 && rect(p, { x: this.level.flask.x, y: this.level.flask.y - 122 }, 229, 240))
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
      this.idle = 0;
    } else this.reject(g.point, 'tube');
  }
  private next() {
    if (this.holding) return;
    this.stage++;
    this.crossed = this.through = 0;
    this.pastMark = false;
    this.idle = 0;
    this.refusal = undefined;
    if (this.stage === 2) this.demonstrate();
  }
  // Each lumped sample has the same exposed perimeter in cell faces.
  // Material and heat capacity determine cooling in the common room.
  private contactBath(i: number, on: boolean, plate: number, contact: number) {
    if (on) this.bodies.exchange(i, plate, contact);
    else this.bodies.expose(i, 32);
  }
  advance() {
    if (this.won) return true;
    const on = this.pressure;
    if (this.stage === 0) {
      const f = this.field;
      const target = on === 0 ? M.Plate : M.Room;
      if (f.material[f.at(12, 6)] !== target) f.fill({ x: 7, y: 6, w: 9, h: 1 }, target, 149);
      f.step();
      if (this.contact || this.crossed) {
        this.crossed += dt;
        if (this.crossed > 2.25) this.next();
      }
    } else if (this.stage === 1) {
      const f = this.bodies;
      this.contactBath(0, on === 0, 175, 0.148);
      this.contactBath(1, on === 1, 175, 0.34);
      if (on >= 0 && f.temperature[on] > 45) this.tried.add(on);
      if (this.free || this.through) {
        this.through += dt;
        if (this.through > 1.9) this.next();
      }
    } else if (this.stage === 2 && this.attached) {
      const hot = on === 0;
      this.contactBath(2, hot, 92, 0.34);
      if (this.column >= 162) this.pastMark = true;
      if (this.pastMark && this.column <= 78) this.next();
    } else if (this.stage === 3) {
      const hot = on === 0;
      this.contactBath(3, hot, 95, 0.295);
      if (this.film >= 84) this.pastMark = true;
      return this.pastMark && this.film <= 16;
    }
    return false;
  }
}
