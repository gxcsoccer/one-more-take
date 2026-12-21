import {
  Organ,
  clamp,
  dt,
  ease,
  distance,
  mix,
  mark,
  type Marks,
  type Gesture,
  type Lesson,
  type Pair,
  type Point,
} from '../body';

export interface MouthLevel extends Lesson {
  region: 'mouth';
  origin: Point;
  zoom: number;
  bite: Point;
  opening: Point;
  enough: number;
  soft: number;
}
export function toWorld(l: { origin: Point; zoom: number }, p: Point): Point {
  return { x: l.origin.x + l.zoom * p.x, y: l.origin.y + l.zoom * p.y };
}
export function local(l: { origin: Point; zoom: number }, p: Point): Point {
  return { x: (p.x - l.origin.x) / l.zoom, y: (p.y - l.origin.y) / l.zoom };
}

export class Mouth extends Organ<MouthLevel> {
  chews = 0;
  wet = 0;
  lastBite = -10;
  lastRejected = -10;
  swallowing = -1;
  travel = 0;
  private reach = 0;
  private part?: 'jaw' | 'food';
  private start: Point = { x: 0, y: 0 };
  private rubbed = 0;
  private grind = 0;
  private nextBite = false;
  private contacted = false;
  private returning = 0;
  private returnAt = -10;
  get contact() {
    const t = this.age - this.lastBite;
    return t < 0.1 ? ease(t / 0.1) : 1 - ease((t - 0.1) / 0.14);
  }
  get ready() {
    return this.chews >= this.level.enough && this.wet >= this.level.enough - 0.04;
  }
  get handling() {
    return this.part === 'food';
  }
  get amount() {
    return clamp(this.chews / this.level.soft);
  }
  get position() {
    const t = this.travel,
      { bite, opening } = this.level;
    const across = ease((t - 0.65) / 0.35);
    const entering = this.swallowing >= 0 ? ease((this.age - this.swallowing - 0.22) / 0.4) : 0;
    return {
      x: mix(bite.x, opening.x, t) + entering * 7,
      y: mix(bite.y, opening.y, across) - 14 * Math.sin(t * Math.PI) + entering * 150,
    };
  }
  marks(): Marks {
    return [
      mark('saliva', this.wet + 0.04, this.level.soft),
      mark('grind', this.grind, 80),
      mark('swipe', this.reach, 85),
    ];
  }
  demo(): Gesture[] {
    return [
      { at: 0.47, span: 0.15, points: [[511, 523]] },
      { at: 1.06, span: 0.15, points: [[511, 523]] },
      {
        at: 1.72,
        span: 1.24,
        points: [
          [511, 523],
          [612, 528],
          [496, 522],
          [616, 528],
          [521, 523],
        ],
      },
      {
        at: 3.95,
        span: 1.2,
        points: [
          [558, 378],
          [664, 363],
          [783, 377],
          [837, 370],
          [854, 382],
        ],
      },
    ];
  }
  hint(): Pair[] {
    return this.ready
      ? [
          [558, 378],
          [710, 367],
          [808, 372],
          [854, 382],
        ]
      : [
          [513, 524],
          [619, 528],
          [504, 519],
        ];
  }
  private chew() {
    if (this.swallowing >= 0) return;
    if (this.age - this.lastBite < 0.237) {
      this.nextBite = true;
      return;
    }
    this.lastBite = this.age;
    this.contacted = false;
    this.nextBite = false;
  }
  protected press(p: Point) {
    if (this.swallowing >= 0) return false;
    const q = local(this.level, p);
    this.start = q;
    this.rubbed = 0;
    if (
      distance(q, this.position) < (this.ready ? 68 : 87) ||
      (Math.abs(q.x - this.level.bite.x) < 105 && Math.abs(q.y) < 45)
    ) {
      this.part = 'food';
      return true;
    }
    if (q.x >= -232 && q.x <= 168 && q.y >= -174 && q.y <= 201) {
      this.part = 'jaw';
      this.chew();
      return true;
    }
    this.refuse(
      p,
      this.ready ? 'bolus' : 'saliva',
      toWorld(this.level, this.ready ? this.level.bite : { x: -85, y: 110 })
    );
    return false;
  }
  protected drag(p: Point, last: Point) {
    const pos = local(this.level, p);
    const dx = pos.x - this.start.x,
      dy = pos.y - this.start.y;
    if (this.part === 'food') {
      const toThroat = clamp(dx / (this.level.opening.x - this.level.bite.x));
      if (dx < -42 || (Math.abs(dy) > 62 && dx < 38)) {
        this.part = 'jaw';
        this.retract();
        this.chew();
      } else {
        this.travel = this.ready ? toThroat : Math.min(0.47, toThroat * 0.72);
        return;
      }
    }
    if (Math.abs(pos.x) > 260 || Math.abs(pos.y) > 215) return;
    this.rubbed += Math.min(90, distance(p, last) / this.level.zoom);
    this.grind = Math.max(this.grind, this.rubbed);
    if (this.rubbed >= 80) {
      this.rubbed %= 80;
      this.chew();
    }
  }
  private retract() {
    this.returnAt = this.age;
    this.returning = this.travel;
  }
  protected release(cancel: boolean) {
    if (this.part === 'food') {
      if (!cancel && this.ready && this.travel >= 0.49) {
        this.reach = Math.round(100 * this.travel);
        this.swallowing = this.age;
        this.returning = this.travel;
        this.nextBite = false;
      } else {
        if (!cancel) {
          if (this.travel < 0.07 && distance(local(this.level, this.finger!), this.start) < 28) this.chew();
          else {
            this.lastRejected = this.age;
            this.refuse(
              this.finger!,
              this.ready ? 'bolus' : 'saliva',
              toWorld(this.level, this.ready ? this.level.opening : { x: -85, y: 110 })
            );
          }
        }
        this.retract();
      }
    }
    this.part = undefined;
    if (cancel) this.nextBite = false;
  }
  protected advance() {
    const t = this.age - this.lastBite;
    if (!this.contacted && this.lastBite >= 0 && t >= 0.1 - 1e-9) {
      this.contacted = true;
      this.chews++;
    }
    if (this.nextBite && t >= 0.24 - 1e-9) this.chew();
    // Saliva reaches the fragments a little after the closing teeth do.
    this.wet = Math.min(this.level.soft, this.chews, this.wet + dt * 4.8);
    if (this.swallowing >= 0) {
      this.travel = mix(this.returning, 1, ease((this.age - this.swallowing) / 0.25));
      if (this.age - this.swallowing >= 0.64) this.finish();
    } else if (!this.handling) this.travel = this.returning * (1 - ease((this.age - this.returnAt) / 0.32));
  }
}
