import { Elements, Field, conductance, M, ambient, dt, pressure } from '../elements';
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

  readonly carrier = new Field(1, 1, M.Metal);
  get proceed() {
    return { x: 909, y: this.stage === 0 ? 512 : 432 };
  }
  readonly limit = 55;
  private pending = false;
  saved?: number;
  get bonus() {
    return this.saved !== undefined && this.saved <= this.limit;
  }
  get comparison(): [number, number] {
    return [this.saved ?? Math.round(this.bodies.temperature[1] * 10) / 10, this.limit];
  }
  get observation(): [number, number] {
    return [this.observedSites.size, 2];
  }
  get ready() {
    if (this.stage === 0) return this.crossed >= 1.77;
    if (this.stage === 1) return this.through >= 1.49;
    return this.pastMark && (this.stage === 2 ? this.column <= 78 : this.film <= 16);
  }
  get roll() {
    return smooth((this.crossed - 0.1) / 1.63);
  }
  get ball() {
    const { ring } = this.level;
    const slip = smooth(this.through / 0.88);
    return {
      x: ring.x + 263 * smooth((this.through - 0.24) / 1.22),
      y: ring.y + 199 * Math.min(1, slip * slip * 1.8) - 34 * Math.sin(Math.PI * clamp((this.through - 0.66) / 0.81)),
    };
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
    const g = this.grip;
    if (!g || this.ready || this.through || !near(g.start, g.touch, 120)) return -1;
    if (g.part === 'plate') return 0;
    if (g.part === 'ball') return 1;
    return -1;
  }
  protected get firing() {
    return this.pressure >= 0;
  }
  get cooling() {
    return this.grip?.part === 'cool' && near(this.grip.touch, this.cooler, 111) && !this.ready;
  }
  get cooler() {
    return this.stage === 1 ? { x: 194, y: 549 } : { x: 761, y: 560 };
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
    if (this.stage === 0) {
      // Only the mean of the *whole* bar determines elongation. The
      // middle may still warm as heat redistributes after release.
      let total = 0;
      for (let i = 0; i < 330; i++) total += this.field.temperature[i];
      return total / 330;
    }
    return this.bodies.temperature[this.stage === 1 ? (this.pressure === 1 ? 1 : 0) : this.stage];
  }
  get hintIcon() {
    return this.stage === 2 && !this.attached ? 'tube-stem' : this.pastMark ? 'cold-plate' : 'hot-plate';
  }
  guide() {
    if (this.ready) return this.stage < 3 ? [this.proceed] : [];
    if (this.crossed || this.through) return [];
    if (this.stage === 2 && !this.attached) return [this.level.stem, this.target];
    if (this.pastMark || (this.stage === 1 && this.bodies.temperature[1] >= this.limit)) return [this.cooler];
    return [this.hotPlate];
  }
  protected get startOnDrag() {
    return false;
  }
  pick(p: Point): Handle | undefined {
    if (this.ready) {
      if (this.stage < 3 && (near(p, this.proceed, 71) || near(p, { x: 512 + (this.stage - 0.5) * 95, y: 689 }, 44)))
        return ['next', p];
      return;
    }
    if (this.crossed || this.through) return;
    const { deck, ring, bulb, stem } = this.level;
    if (this.stage === 2 && !this.attached) {
      if (rect(p, stem, 151, 376)) return ['stem', stem];
      if (rect(p, this.hotPlate, 245, 90)) {
        this.reject(p, 'tube-stem');
        this.demonstrate();
        return;
      }
      if (near(p, bulb, 73)) return ['bulb', bulb];
      this.reject(p, 'tube-stem');
      return;
    }
    if (this.stage > 0 && near(p, this.cooler, 91)) return ['cool', this.cooler];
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
  protected press(g: Grip) {
    if (g.part === 'plate' || g.part === 'ball' || g.part === 'cool') {
      this.started = true;
      this.boost = 0;
    }
  }
  drag(g: Grip) {
    g.point = { x: clamp(g.point.x, 74, 950), y: clamp(g.point.y, 114, 645) };
  }
  drop(g: Grip) {
    if (g.part === 'next') {
      if (!g.lifted) this.pending = true;
      return;
    }
    if (this.stage === 1 && g.part === 'plate' && !this.through) {
      // The ball rests on the ring until the player releases it. A
      // visible gap can close again if the ball gets too hot.
      if (this.free) {
        this.saved = Math.round(this.bodies.temperature[1] * 10) / 10;
        this.through = dt;
      } else this.reject(g.touch, this.bodies.temperature[1] > this.limit ? 'cold-plate' : 'ring-front');
      return;
    }
    if (this.attached || this.stage !== 2) return;
    if (!g.lifted) {
      this.reject(g.start, 'tube-stem');
      return;
    }
    if (
      (g.part === 'stem' && rect(g.point, this.target, 168, 352)) ||
      (g.part === 'bulb' && rect(g.point, this.level.stem, 155, 410))
    ) {
      this.attached = true;
      this.idle = 0;
    } else this.reject(g.point, 'tube-stem');
  }
  private next() {
    this.pending = false;
    this.stage++;
    this.crossed = this.through = this.boost = this.idle = 0;
    this.pastMark = false;
    this.refusal = undefined;
  }
  // A small contact patch shared by two metal surfaces. Both sides
  // receive the same energy change with opposite signs.
  private touch(f: Field, i: number, g: Field, j: number) {
    const q = ((f.temperature[i] - g.temperature[j]) * conductance(M.Metal, M.Metal) * dt) / 1500;
    f.heat(i, -q);
    g.heat(j, q);
  }
  private bath(i: number, hot: boolean, temp: number, rate: number, faces = 32) {
    const f = this.bodies;
    if (hot) f.exchange(i, temp, rate * (0.35 + 0.65 * this.boost));
    else if (this.cooling && f.temperature[i] > ambient) f.exchange(i, ambient, 1.85);
    else f.expose(i, faces);
  }
  protected idleStep() {
    this.advance();
  }
  advance() {
    if (this.won) return true;
    if (this.pending && !this.holding) this.next();
    const on = this.pressure;
    if (this.stage === 0) {
      const f = this.field;
      f.fill({ x: 7, y: 6, w: 9, h: 1 }, on === 0 ? M.Plate : M.Room, ambient + 155 * (0.39 + 0.61 * this.boost));
      f.step();
      if (this.roll < 0.68) this.touch(f, Math.min(54, Math.floor(4 + this.roll * 80)), this.carrier, 0);
      this.carrier.expose(0, 32);
      if (this.contact || this.crossed) this.crossed += dt;
    } else if (this.stage === 1) {
      const f = this.bodies;
      this.bath(0, on === 0, 174, 0.58);
      // The seated sphere exposes only half its area to the room.
      this.bath(1, on === 1, 174, 0.28, this.through ? 32 : 16);
      if (!this.through) this.touch(f, 0, f, 1);
      if (on >= 0 && f.temperature[on] > 30 && this.boost > 0.46) this.observedSites.add(on);
      if (this.through) this.through += dt;
    } else if (this.stage === 2 && this.attached) {
      this.bath(2, on === 0, 92, 0.57);
      if (this.column >= 162) this.pastMark = true;
    } else if (this.stage === 3) {
      this.bath(3, on === 0, 95, 0.45);
      if (this.film >= 84) this.pastMark = true;
      return this.ready;
    }
    return false;
  }
}
