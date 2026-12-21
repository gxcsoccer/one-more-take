import { Organ, clamp, dt, ease, mark, type Marks, type Gesture, type Pair, type Point, type Lesson } from '../body';

export interface GulletLevel extends Lesson {
  region: 'gullet';
  origin: Point;
  zoom: number;
  length: number;
  start: number;
  exit: number;
  bands: number[];
}

export class Gullet extends Organ<GulletLevel> {
  distance: number;
  side = false;
  // The ring stays behind the food. Releasing it or turning the body
  // cannot change how far the food has travelled along the tube.
  private grip = 0;
  private from = 0;
  private transition = -1;
  private arrived = -1;
  private best = [0, 0];
  lit: number[] = [];
  private waves: { s: number; at: number }[] = [];
  constructor(
    level: GulletLevel,
    private readonly uprightOnly = false
  ) {
    super(level);
    this.distance = level.start;
  }
  get ring() {
    return this.distance - 57;
  }
  get turning() {
    return this.transition >= 0;
  }
  get turn() {
    return this.turning ? ease((this.age - this.transition) / 1.08) : Number(this.side);
  }
  get angle() {
    return -Math.PI * 0.5 * this.turn;
  }
  get rotator() {
    return Math.sin(this.turn * Math.PI);
  }
  get scale() {
    return this.level.zoom * (1 - 0.12 * this.rotator);
  }
  get visible() {
    return (
      1 -
      ease((this.age - this.transition) / 0.28) *
        (1 - ease((this.age - this.transition - 0.7) / 0.32)) *
        Number(this.turning)
    );
  }
  get sideIndex() {
    return this.side ? 1 : 0;
  }
  marks(): Marks {
    return [
      mark('squeeze', Math.max(...this.best), this.level.bands.length),
      mark('down', this.best[0], 2),
      mark('right', this.best[1], 2),
    ];
  }
  where(s: number, x = 0): Point {
    const a = this.angle,
      y = s - this.level.length / 2,
      k = this.scale;
    return {
      x: this.level.origin.x + (x * Math.cos(a) - y * Math.sin(a)) * k,
      y: this.level.origin.y + (x * Math.sin(a) + y * Math.cos(a)) * k,
    };
  }
  private local(p: Point) {
    const x = (p.x - this.level.origin.x) / this.scale,
      y = (p.y - this.level.origin.y) / this.scale;
    return {
      across: x * Math.cos(this.angle) + y * Math.sin(this.angle),
      s: this.level.length / 2 - x * Math.sin(this.angle) + y * Math.cos(this.angle),
    };
  }
  hint(): Pair[] {
    if (this.turning || this.arrived >= 0) return [];
    return [this.ring, Math.min(this.ring + 160, this.level.exit - 50)].map((s) => {
      const p = this.where(s);
      return [p.x, p.y];
    });
  }
  demo(): Gesture[] {
    return [{ at: 0.42, span: 1.42, points: this.hint() }];
  }
  private squeeze() {
    const last = this.waves.at(-1);
    if (!last || last.at !== this.age) this.waves.push({ s: this.ring, at: this.age });
    else last.s = this.ring;
  }
  tightness(s: number) {
    let pressure = 0;
    for (const w of this.waves) {
      const t = this.age - w.at;
      const d = Math.abs(s - w.s) / 52;
      if (d < 1)
        pressure = Math.max(pressure, (1 - ease(d)) * (1 - ease((t - 0.08) / 0.2)) * ease((t + 0.025) / 0.095));
    }
    return pressure;
  }
  protected press(p: Point) {
    if (this.turning || this.arrived >= 0) return false;
    const { across, s } = this.local(p);
    if (Math.abs(across) > 111 || s > this.ring + 88 || s < this.ring - 116) {
      this.refuse(p, 'squeeze', this.where(this.ring));
      return false;
    }
    this.from = this.distance;
    this.grip = this.ring - s;
    this.squeeze();
    return true;
  }
  protected drag(p: Point) {
    if (this.arrived >= 0) return;
    const { across, s } = this.local(p);
    if (Math.abs(across) > 132) {
      this.refuse(p, 'squeeze', this.where(this.ring));
      this.grip = this.ring - s;
      return;
    }
    // Backtracking the finger never pulls a swallowed bite back up.
    this.distance = clamp(s + this.grip + 57, this.distance, this.level.exit);
    const lit = this.level.bands.filter((k) => k > this.from && k <= this.distance);
    if (lit.length > this.best[this.sideIndex]) {
      this.lit = lit;
      this.best[this.sideIndex] = lit.length;
    }
    this.squeeze();
    if (this.distance >= this.level.exit) this.arrived = this.age;
  }
  protected release(cancel: boolean) {
    if (!cancel && this.from === this.distance && this.arrived < 0)
      this.refuse(this.where(this.ring), 'squeeze', this.where(Math.min(this.ring + 124, this.level.exit)));
  }
  protected advance() {
    while (this.waves.length && this.age - this.waves[0].at > 0.28 + dt) this.waves.shift();
    if (this.finger) this.squeeze();
    if (this.held) {
      if (this.turning) this.transition += dt;
      return;
    }
    if (this.turning) {
      if (!this.side && this.age - this.transition >= 0.46) {
        this.side = true;
        this.lit = [];
        this.distance = this.level.start;
        this.arrived = -1;
      }
      if (this.age - this.transition >= 1.08) this.transition = -1;
    } else if (this.arrived >= 0 && this.age - this.arrived >= 0.46) {
      if (this.side || this.uprightOnly) this.finish();
      else this.transition = this.age;
    }
  }
}
