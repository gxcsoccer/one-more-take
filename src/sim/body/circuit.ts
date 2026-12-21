import {
  clamp,
  distance,
  dt,
  ease,
  mark,
  Organ,
  type Gesture,
  type Lesson,
  type Marks,
  type Pair,
  type Point,
} from '../body';

export interface RunLevel extends Lesson {
  region: 'runner';
  circuit: Point;
  scale: number;
  chest: Point;
  heart: Point;
  gut: Point;
  reach: number;
  line: number;
  distance: number;
  reserve: number;
}

export interface Cell {
  air: boolean;
  food: boolean;
  loadedAir: number;
  loadedFood: number;
}

// Fractions of one circuit in the atlas, going from the heart past
// the lungs, the small intestine and finally the working legs.
export const lungs = 5 / 24,
  intestine = 12 / 24,
  muscle = 17 / 24;
export const stroke = 0.42,
  interval = 1.14,
  capacity = 5,
  lungCapacity = 7;
export class Runner extends Organ<RunLevel> {
  chest = 0;
  air = 0;
  food = 4;
  beats = 0;
  pumped = -10;
  breathed = -10;
  delivered = -10;
  lastAir = false;
  lastFood = false;
  oxygen = 0;
  nutrients = 0;
  pace = 0;
  strides = 0;
  distance = 0;
  private timeAbove = 0;
  private pumping = false;
  private maximum = 0;
  private short = 0;
  private deep = 0;
  private hand?: { at: Point; side: number; open: number; moved: boolean };
  private flow = 0;
  private from = 0;
  private rebound = 1;
  readonly cells: Cell[] = Array.from({ length: 8 }, () => ({
    air: false,
    food: false,
    loadedAir: -10,
    loadedFood: -10,
  }));
  get heldLung() {
    return !!this.hand;
  }
  get pulse() {
    return this.age - this.pumped;
  }
  get ready() {
    // The spring can be pressed again during the rebound. Start the
    // next stroke at the current pose rather than dropping a tap.
    return this.pulse >= 0.21 - 1e-8;
  }
  heartScale(reduced = false) {
    const t = this.pulse;
    if (t < 0.11) return this.rebound + (0.88 - this.rebound) * ease(t / 0.11);
    if (reduced) return 0.88 + 0.12 * ease((t - 0.11) / 0.16);
    if (t < 0.21) return 0.88 + 0.1 * ease((t - 0.11) / 0.1);
    if (t < 0.27) return 0.98 - 0.04 * ease((t - 0.21) / 0.06);
    return 0.94 + 0.06 * ease((t - 0.27) / 0.15);
  }
  get pair() {
    return Math.min(this.oxygen, this.nutrients);
  }
  get above() {
    return this.pace >= this.level.line && this.pair > 0;
  }
  get threshold() {
    return mark('pace', this.distance, this.level.distance);
  }
  get fraction() {
    return this.timeAbove / this.level.distance;
  }
  marks(): Marks {
    return [
      mark('pair', this.pair + 1e-8, this.level.reserve, capacity),
      mark('short', this.short, 1),
      mark('deep', this.deep, 1),
    ];
  }
  // All cells move together. A stroke advances one place, including
  // after the hand has lifted. The small rebound is only a visual.
  along(i: number, flow = this.flow) {
    return ((i + 0.5 + flow) / this.cells.length) % 1;
  }
  private circulate(next: number) {
    for (let i = 0; i < this.cells.length; i++) {
      const from = this.along(i),
        to = this.along(i, next);
      const q = this.cells[i];
      if (from < lungs && to >= lungs && this.air >= 1) {
        this.air--;
        q.air = true;
        q.loadedAir = this.age;
      }
      if (from < intestine && to >= intestine && this.food >= 1) {
        this.food--;
        q.food = true;
        q.loadedFood = this.age;
      }
      if (from < muscle && to >= muscle) {
        this.lastAir = q.air;
        this.lastFood = q.food;
        this.delivered = this.age;
        if (q.air) this.oxygen = Math.min(capacity, this.oxygen + 1);
        if (q.food) this.nutrients = Math.min(capacity, this.nutrients + 1);
        q.air = q.food = false;
      }
    }
    this.flow = next;
  }
  demo(): Gesture[] {
    const { chest, heart, reach } = this.level;
    const { x, y } = chest;
    return [
      {
        at: 0.44,
        span: 1.23,
        points: [
          [x + 38, y],
          [x + 38 + 0.74 * reach, y],
          [x + 38 + 0.74 * reach, y],
          [x + 38, y],
        ],
      },
      ...[2.25, 3.36].map((at) => ({ at, span: 0.13, points: [[heart.x, heart.y] as Pair] })),
    ];
  }
  hint(): Pair[] {
    const { heart, chest, reach } = this.level;
    const { x, y } = chest;
    if (this.chest > 0.15)
      return [
        [x + 38 + reach * this.chest, y],
        [x + 38, y],
      ];
    return this.air
      ? [[heart.x, heart.y]]
      : [
          [x + 38, y],
          [x + 38 + 0.83 * reach, y],
          [x + 38, y],
        ];
  }
  protected press(p: Point) {
    if (this.distance >= this.level.distance) return false;
    const { chest, heart } = this.level;
    if (distance(p, heart) < 80) {
      if (!this.ready) {
        this.refuse(p, 'heart', heart);
        return false;
      }
      this.pumping = true;
      return true;
    }
    if (Math.abs(p.x - chest.x) < 208 && Math.abs(p.y - chest.y) < 131) {
      this.hand = { at: p, side: p.x < chest.x ? -1 : 1, open: this.chest, moved: false };
      return true;
    }
    this.refuse(p, this.air ? 'heart' : 'lung-right', this.air ? heart : chest);
    return false;
  }
  protected drag(p: Point) {
    const hand = this.hand;
    if (!hand) return;
    const { at, side, open } = hand;
    const movement = (p.x - at.x) * side;
    this.chest = clamp(open + movement / this.level.reach);
    if (Math.abs(this.chest - open) > 0.1) hand.moved = true;
    if (this.chest > this.maximum) {
      const load = (v: number) => (v < 0.34 ? 0 : Math.floor(v * 5 + 0.14));
      const gain = load(this.chest) - load(this.maximum);
      this.maximum = this.chest;
      if (gain > 0) {
        this.breathed = this.age;
        this.air = Math.min(lungCapacity, this.air + gain);
      }
    }
    // Classify a breath on closing only. Holding, tiny reversals and
    // repeatedly pulling an open chest cannot create fresh oxygen.
    if (this.chest <= 0.14 && this.maximum > 0.14) {
      if (this.maximum >= 0.84) this.deep++;
      else if (this.maximum >= 0.34) this.short++;
      this.maximum = 0;
    }
  }
  protected release(cancel: boolean) {
    if (this.pumping && !cancel) {
      if (distance(this.finger!, this.level.heart) < 91) {
        this.from = this.flow;
        this.rebound = this.heartScale();
        this.beats++;
        this.pumped = this.age;
      } else this.refuse(this.finger!, 'heart', this.level.heart);
    }
    if (this.hand && !cancel && !this.hand.moved) {
      const { side } = this.hand,
        { x, y } = this.level.chest;
      this.refuse(this.finger!, 'lung-right', { x: x + side * (this.chest > 0.5 ? 36 : 162), y });
    }
    this.pumping = false;
    this.hand = undefined;
  }
  protected advance() {
    if (this.distance >= this.level.distance) {
      this.finish();
      return;
    }
    if (this.flow < this.beats) this.circulate(this.from + (this.beats - this.from) * ease(this.pulse / stroke));
    // A supply from digestion is always available eventually. Pumping
    // faster than the intestine can supply still sends empty cells.
    this.food = Math.min(4, this.food + 0.93 * dt);
    const use = Math.min(this.pair, dt * (0.52 + 0.19 * this.pace));
    this.oxygen -= use;
    this.nutrients -= use;
    const speed = clamp(this.pair / 1.45);
    this.pace += (speed - this.pace) * (1 - Math.exp(-dt * (this.pair > 0 ? 2.9 : 4.8)));
    if (this.pace < 1e-4) this.pace = 0;
    this.strides += dt * this.pace * 1.48;
    if (this.above) this.timeAbove += dt;
    this.distance = Math.min(this.level.distance, Math.floor(this.timeAbove + 1e-8));
    if (this.distance >= this.level.distance) this.finish();
  }
}
