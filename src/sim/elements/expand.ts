import { Elements, Field, conductance, M, ambient, dt } from '../elements';
import { ExpansionPair } from './expansion-pair';
import { GridLab, clamp, near, rect, smooth, mix, type Level, type Handle, type Point, type Grip } from './lab';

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
  tubeZoom = 1.53,
  flaskZoom = 1.28;

export class Expand extends GridLab<ExpandLevel> {
  readonly bodies = new Elements(2, 1, M.Metal);
  readonly carrier = new Field(1, 1, M.Metal);
  readonly proceed = { x: 933, y: 433 };
  readonly replay = { x: 135, y: 682 };
  readonly limit = 55;
  stage = 0;
  attached = false;
  pair?: ExpansionPair;
  saved?: number;
  crossed = 0;
  through = 0;
  parked = 0;
  private pending = false;
  private returning = false;
  private parking = false;
  private rest = 0;
  private atRelease = 0;
  constructor(l: ExpandLevel) {
    super(l, new Elements(55, 7, M.Metal));
    this.field.fill({ x: 0, y: 6, w: 55, h: 1 }, M.Room);
  }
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
    if (this.stage === 0) return this.crossed >= 1.42;
    if (this.stage === 1) return this.through >= 1.25;
    return this.pair?.ready ?? false;
  }
  get roll() {
    return smooth((this.crossed - 0.06) / 1.31);
  }
  get ball() {
    const { ring } = this.level;
    const u = smooth(this.parked),
      slip = smooth(this.through / 0.76);
    return {
      x: mix(ring.x + 263 * smooth((this.through - 0.21) / 1.01), this.cooler.x, u),
      y:
        mix(
          ring.y +
            199 * Math.min(1, slip * slip * 1.8) -
            34 * Math.sin(Math.PI * clamp((this.through - 0.56) / 0.65)),
          this.cooler.y - 89,
          u
        ) -
        58 * Math.sin(Math.PI * u),
    };
  }
  get length() {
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
  get pressure() {
    const g = this.grip;
    if (!g || this.ready || this.through || this.crossed || !near(g.start, g.touch, 120)) return -1;
    if (g.part === 'plate') return 0;
    if (g.part === 'ball') return 1;
    return -1;
  }
  protected get firing() {
    return this.pressure >= 0;
  }
  get cooling() {
    return this.grip?.part === 'cool' && near(this.grip.start, this.grip.touch, 114) && !this.ready;
  }
  get cooler() {
    return this.stage === 1 ? { x: 190, y: 555 } : { x: 512, y: 589 };
  }
  get hotPlate() {
    const { plate, ring, bulb } = this.level;
    if (this.stage === 0) return plate;
    if (this.stage === 1) return { x: ring.x, y: ring.y + 60 * ringZoom * this.ringSize + 12 };
    if (this.pair) return { x: 512, y: 447 };
    return { x: bulb.x, y: bulb.y + 59 };
  }
  sample(i: number) {
    return { x: i ? 762 : 262, y: this.stage === 2 ? 512 : 569 };
  }
  question(i: number) {
    return { x: this.sample(i).x + (i ? -97 : 97), y: 187 };
  }
  get joint() {
    return { x: this.level.bulb.x, y: this.level.bulb.y - 32 * tubeZoom };
  }
  get target() {
    return { x: this.joint.x, y: this.joint.y - 112 * tubeZoom };
  }
  get tip() {
    return this.attached ? this.target : this.follow('stem', this.level.stem);
  }
  reading() {
    if (this.stage === 0) {
      // The bar can cool overall while its centre still warms up.
      let t = 0;
      for (let i = 0; i < 330; i++) t += this.field.temperature[i];
      return t / 330;
    }
    if (this.stage === 1) return this.bodies.temperature[this.pressure === 1 ? 1 : 0];
    return this.pair?.samples.temperature[0] ?? ambient;
  }
  get hintIcon() {
    if (this.stage === 2 && !this.attached) return 'tube-stem';
    if (this.pair?.asking) return this.pair.gas ? 'flask' : 'tube';
    return this.pair?.reached ? 'cold-plate' : 'hot-plate';
  }
  guide() {
    if (this.ready) return this.stage < 3 ? [this.proceed] : [];
    if (this.crossed || this.through) return [];
    if (this.stage === 2 && !this.attached) return [this.level.stem];
    if (this.pair?.asking) return [];
    if (this.pair?.reached) return this.tried.has(2) ? [] : [this.cooler];
    if (this.stage === 1) return [];
    return this.tried.has(0) ? [] : [this.hotPlate];
  }
  protected get startOnDrag() {
    return false;
  }
  pick(p: Point): Handle | undefined {
    if (this.stage >= 1 && near(p, this.replay, 57)) return ['replay', this.replay];
    if (this.ready) {
      if (this.stage < 3 && (near(p, this.proceed, 62) || near(p, { x: 512 + (this.stage - 0.5) * 95, y: 689 }, 44)))
        return ['next', p];
      this.reject(p, 'replay');
      return;
    }
    if (this.crossed || this.through) {
      this.reject(p, 'ball');
      return;
    }
    const { deck, ring, bulb, stem } = this.level;
    if (this.stage === 2 && !this.attached) {
      if (rect(p, stem, 151, 376)) return ['stem', stem];
      if (!rect(p, this.hotPlate, 245, 90) && near(p, bulb, 73)) return ['bulb', bulb];
      this.reject(p, 'tube-stem');
      return;
    }
    if (this.pair?.asking) {
      for (let i = 0; i < 2; i++) {
        if (near(p, this.question(i), 63) || rect(p, { x: this.sample(i).x, y: 374 }, 261, 506)) return [i, p];
      }
      this.reject(p, this.hintIcon);
      return;
    }
    if (this.stage > 0 && rect(p, this.cooler, 222, 131)) {
      if (this.pair && this.pair.top <= (this.pair.gas ? 0.01 : 15.51)) {
        this.reject(p, 'hot-plate');
        return;
      }
      return ['cool', this.cooler];
    }
    if (this.stage === 1 && near(p, { x: this.cooler.x, y: this.cooler.y - 89 }, 86)) return ['cool', p];
    if (this.stage === 1 && !this.parked && near(p, ring, 36 * ringZoom)) return ['ball', ring];
    if (
      rect(p, this.hotPlate, 245, 128) ||
      (this.stage === 0 && rect(p, { x: deck.x + 212, y: deck.y }, 452, 92)) ||
      (this.stage === 1 && near(p, ring, 203)) ||
      (this.pair && [0, 1].some((i) => rect(p, { x: this.sample(i).x, y: 408 }, 246, 458)))
    )
      return ['plate', p];
  }
  protected press(g: Grip) {
    if (g.part === 'plate' || g.part === 'ball' || g.part === 'cool') {
      this.started = true;
      if (this.stage === 1 && g.part === 'cool') this.parking = true;
      this.boost = 0;
      this.tried.add(g.part === 'cool' ? 2 : g.part === 'plate' ? 0 : 1);
      this.rest = this.bodies.temperature[g.part === 'plate' ? 1 : 0];
      this.atRelease = this.age;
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
    if (g.part === 'replay') {
      if (!g.lifted) this.restartRing();
      return;
    }
    if (typeof g.part === 'number' && this.pair) {
      if (near(g.start, g.touch, 70)) this.pair.guess = g.part;
      return;
    }
    if (this.stage === 1 && g.part === 'plate' && !this.through) {
      if (this.free) {
        this.saved = Math.round(this.bodies.temperature[1] * 10) / 10;
        this.through = dt;
      } else this.reject(g.touch, this.parked ? 'ring-front' : 'cold-plate');
      return;
    }
    if (this.stage === 1 && g.part === 'ball') this.reject(g.touch, 'cold-plate');
    if (this.pair && this.age - this.atRelease < 0.18 && !this.pair.ready)
      this.reject(g.touch, g.part === 'cool' ? 'cold-plate' : 'hot-plate');
    if (this.attached || this.stage !== 2) return;
    if (
      g.lifted &&
      ((g.part === 'stem' && rect(g.point, this.target, 168, 352)) ||
        (g.part === 'bulb' && rect(g.point, this.level.stem, 155, 410)))
    ) {
      this.attached = true;
      this.pair = new ExpansionPair(false);
      this.idle = 0;
    } else this.reject(g.touch, 'tube-stem');
  }
  private restartRing() {
    this.stage = 0;
    this.parked = 0;
    this.parking = false;
    this.returning = false;
    this.saved = undefined;
    this.pair = undefined;
    this.attached = false;
    this.bodies.put(0, M.Metal);
    this.bodies.put(1, M.Metal);
    this.next();
  }
  private next() {
    this.pending = false;
    this.stage++;
    this.crossed = this.through = this.boost = this.idle = 0;
    this.tried.clear();
    this.refusal = undefined;
    if (this.stage === 3) this.pair = new ExpansionPair(true);
  }
  private touch(f: Field, i: number, g: Field, j: number, area = 1) {
    const q = ((f.temperature[i] - g.temperature[j]) * conductance(M.Metal, M.Metal) * dt * area) / 1500;
    f.heat(i, -q);
    g.heat(j, q);
  }
  protected idleStep() {
    this.advance();
  }
  private ringStep(on: number) {
    const f = this.bodies;
    // The tray moves the ball clear of the ring. Left in contact,
    // the two pieces of metal heat together and jam. Once the bore
    // opens, the ball rolls back. Lingering on the heater lets the
    // ring heat it up again and the clearance can disappear.
    if ((this.parking || this.cooling) && !this.through) {
      this.returning = false;
      this.parked = clamp(this.parked + dt / 0.29);
      if (this.parked === 1) this.parking = false;
    } else if (this.parked && (this.returning || this.through || (this.free && on === 0))) {
      this.returning = true;
      this.parked = clamp(this.parked - dt / (this.through ? 0.28 : 1.28));
    }
    if (on === 0) f.exchange(0, 174, 0.69 * (0.35 + 0.65 * this.boost));
    else f.expose(0, 18);
    if (on === 1) f.exchange(1, 174, 0.53 * (0.35 + 0.65 * this.boost));
    else if (this.cooling && this.parked > 0.85) f.exchange(1, ambient, 2.51);
    else f.expose(1, this.parked ? 4 : 16);
    if (!this.through && !this.parked) this.touch(f, 0, f, 1, 4.3);
    if (on === 0 && !this.parked && !this.free && f.temperature[1] - this.rest >= 9 && f.temperature[0] >= 63)
      this.observedSites.add(0);
    if (on === 1 && f.temperature[1] > 41 && f.temperature[1] > f.temperature[0] + 10) this.observedSites.add(1);
    if (this.through) this.through += dt;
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
    } else if (this.stage === 1) this.ringStep(on);
    else if (this.pair) {
      this.pair.step(on === 0, this.cooling, this.boost);
      return this.stage === 3 && this.ready;
    }
    return false;
  }
}
