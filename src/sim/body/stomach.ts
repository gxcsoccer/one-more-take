import {
  Organ,
  clamp,
  dt,
  ease,
  mark,
  distance,
  type Marks,
  type Point,
  type Lesson,
  type Pair,
  type Gesture,
} from '../body';
import { local, toWorld } from './digest';

const turn = 2 * Math.PI;
export interface StomachLevel extends Lesson {
  region: 'stomach';
  origin: Point;
  zoom: number;
  axis: Point;
  radius: number;
  turns: number;
  pockets: number[];
}
export class Stomach extends Organ<StomachLevel> {
  // Positive angles stir clockwise in the atlas. Keep the angular range
  // covered in a stroke so tiny back-and-forth scrubs cannot fill the meter.
  private low = 0;
  private high = 0;
  private angle = 0;
  private clockwise = 0;
  private anticlockwise = 0;
  readonly sectors = 24;
  readonly swept = new Set<number>();
  private laps = 0;
  flow = 0;
  strain = 0;
  drained = -1;
  readonly dissolved = new Set<number>();
  get progress() {
    return clamp((this.laps + this.swept.size / (this.sectors - 2)) / this.level.turns);
  }
  get smooth() {
    return this.progress >= 1;
  }
  get pouring() {
    return this.drained < 0 ? 0 : this.age - this.drained;
  }
  get opening() {
    return ease(this.pouring / 0.16) * (1 - ease((this.pouring - 1.67) / 0.22));
  }
  get out() {
    return ease((this.pouring - 0.18) / 1.4);
  }
  marks(): Marks {
    return [
      mark('juice', this.dissolved.size, this.level.pockets.length),
      mark('clockwise', (this.clockwise * this.sectors) / turn + 0.001, this.sectors - 2),
      mark('anticlockwise', (this.anticlockwise * this.sectors) / turn + 0.001, this.sectors - 2),
    ];
  }
  orbit(theta: number, r = 1): Point {
    const { axis, radius } = this.level;
    return { x: axis.x + Math.cos(theta) * radius * r, y: axis.y + Math.sin(theta) * radius * r };
  }
  pocket(i: number) {
    return this.orbit(this.level.pockets[i] + 0.21 * this.flow, 0.86);
  }
  hint(): Pair[] {
    if (this.smooth) return [];
    return Array.from({ length: 25 }, (_, i) => {
      const { x, y } = toWorld(this.level, this.orbit((i / 24) * turn));
      return [x, y];
    });
  }
  demo(): Gesture[] {
    return [{ at: 0.47, span: 1.67, points: this.hint() }];
  }
  protected press(p: Point) {
    if (this.smooth) return false;
    const q = local(this.level, p),
      centre = this.level.axis;
    if (distance(q, centre) > this.level.radius * 2.03) {
      this.refuse(p, 'juice', toWorld(this.level, this.orbit(0)));
      return false;
    }
    this.low = this.high = this.angle = 0;
    return true;
  }
  protected drag(p: Point, last: Point) {
    if (this.smooth) return;
    const { axis, radius, pockets, turns } = this.level;
    const a = local(this.level, last),
      b = local(this.level, p);
    const ax = a.x - axis.x,
      ay = a.y - axis.y,
      bx = b.x - axis.x,
      by = b.y - axis.y;
    const r0 = distance(a, axis) / radius,
      r1 = distance(b, axis) / radius;
    const d = Math.atan2(ax * by - bx * ay, ax * bx + ay * by);
    if (Math.min(r0, r1) < 0.29 || Math.max(r0, r1) > 2.03 || Math.abs(d) > 1.95) {
      this.low = this.high = this.angle = 0;
      return;
    }
    if (Math.abs(d) < 1e-6) return;
    this.angle += d;
    this.high = Math.max(this.high, this.angle);
    this.low = Math.min(this.low, this.angle);
    // Measure a turn from a preceding extreme in the same uninterrupted
    // stroke. A reversal can earn the other direction but scrubbing cannot.
    this.clockwise = Math.max(this.clockwise, this.angle - this.low);
    this.anticlockwise = Math.max(this.anticlockwise, this.high - this.angle);
    // Cross sectors of the bowl, rather than accumulating path length.
    // Leave two sectors of tolerance for an imperfect circle or a lift.
    const phase = (Math.atan2(ay, ax) / turn) * this.sectors;
    const from = Math.floor(phase),
      to = Math.floor(phase + (d / turn) * this.sectors);
    for (let j = from; j !== to; j += Math.sign(d)) {
      const index = (j + (d > 0 ? 1 : 0) + this.sectors) % this.sectors;
      this.swept.add(index);
      if (this.swept.size >= this.sectors - 2) {
        this.swept.clear();
        if (++this.laps === turns) break;
      }
    }
    for (let i = 0; i < pockets.length; i++) {
      const q = this.pocket(i);
      const dx = b.x - a.x,
        dy = b.y - a.y;
      const u = clamp(((q.x - a.x) * dx + (q.y - a.y) * dy) / (dx * dx + dy * dy));
      if (distance(q, { x: a.x + u * dx, y: a.y + u * dy }) < 34) this.dissolved.add(i);
    }
    this.flow += d;
    this.strain = clamp(this.strain + Math.abs(d) * 1.7);
  }
  protected release(cancel: boolean) {
    if (!cancel && !this.smooth && this.high - this.low < 0.46)
      this.refuse(this.finger!, 'juice', toWorld(this.level, this.orbit(0)));
  }
  protected advance() {
    this.strain *= Math.exp(-dt * 4);
    if (!this.smooth) return;
    if (this.drained < 0) {
      if (!this.held) this.drained = this.age;
    } else if (this.pouring >= 2.18) this.finish();
  }
}
