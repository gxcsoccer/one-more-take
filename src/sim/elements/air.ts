import { dt } from '../elements';
import { area, below, rotate, surface, type Geometry, type Profile } from './geometry';
import { smooth, Lab, clamp, mix, near, rect, type Level, type Grip, type Handle, type Point } from './lab';
import { Vessel, dropY, type Drop } from './pour';

export interface AirLevel extends Level {
  kind: 'air';
  outside: number;
  landing: Point;
  start: Point;
  bottle: Point;
  sample: number;
}

interface Bubble {
  origin: Point;
  start: number;
  radius: number;
  speed: number;
}

// Water height in picture units giving one atmosphere of pressure.
// The visual depth is exaggerated so compression is visible in a short dive.
const head = 1750;
// The downward force on the rail cannot seat a full bell. As air escapes,
// the lift falls until both contacts can reach the base.
const seatFraction = 0.935;
export class Air extends Lab<AirLevel> {
  readonly inside: Profile;
  readonly lip: number;
  readonly capacity: number;
  readonly bottle: Vessel;
  readonly bubbles: Bubble[] = [];
  readonly stream: Drop[] = [];
  readonly escaped: number[] = [];
  readonly specks = 42;
  readonly funnelScale = 1.53;
  readonly throat = [
    { x: -85, y: -76 },
    { x: 85, y: -76 },
    { x: 9, y: -10 },
    { x: 9, y: 48 },
    { x: -9, y: 48 },
    { x: -9, y: -10 },
  ];
  get funnelLine() {
    const unit = (this.bottle.unit * this.bottle.scale ** 2) / this.funnelScale ** 2;
    return surface(this.throat, this.sample * unit);
  }
  centre: Point;
  tilt = 0;
  initialTilt = 0;
  depth: number;
  air: number;
  line: number;
  wetAt = -1;
  private soaked = false;
  private settling = false;
  dockedAt = -1;
  funnelAt = -1;
  ventAt = -1;
  landedAt = -1;
  entry = [-1, -1];
  spill = 0;
  sample: number;
  volume = 0;

  constructor(l: AirLevel, g: Geometry) {
    super(l);
    const { inside, lip } = g['bell-mask'];
    if (!inside || typeof lip !== 'number') throw RangeError('Missing bell interior');
    const [x, y, w, h] = inside;
    this.inside = [
      { x, y: y + h },
      { x: x + 34, y },
      { x: x + w - 34, y },
      { x: x + w, y: y + h },
    ];
    this.lip = lip;
    this.centre = { ...l.start };
    this.depth = l.start.y;
    this.capacity = area(this.inside);
    this.air = this.capacity;
    this.line = this.centre.y;
    this.bottle = new Vessel(g, 'bottle', 430);
    this.sample = l.sample;
    this.equilibrium(false);
  }
  get bonus() {
    return this.docked && !this.soaked;
  }
  get lightEnough() {
    return this.air <= this.capacity * seatFraction;
  }
  get blend() {
    return this.funnel ? 1 : this.docked ? smooth((this.age - this.dockedAt - 0.76) / 1.04) : 0;
  }
  get gauges() {
    if (!this.funnel) return [];
    return [
      { id: 0, x: this.inlet.x, y: this.stopper.y - 137 },
      { id: 1, x: this.stopper.x, y: this.level.bottle.y - 116 },
    ];
  }
  protected gaugeAt(p: Point) {
    if (!this.funnel || near(p, this.vent, 74)) return;
    const [liquid, air] = this.gauges;
    if (rect(p, { x: liquid.x, y: this.stopper.y - 83 }, 267, 214)) return liquid;
    if (rect(p, { x: air.x, y: this.stopper.y + 158 }, 246, 322)) return air;
  }
  get funnel() {
    return this.funnelAt >= 0;
  }
  get open() {
    return this.ventAt >= 0;
  }
  get stopper() {
    const { x, y } = this.level.bottle;
    return { x, y: y - this.bottle.height * this.bottle.scale };
  }
  get vent() {
    return { x: this.stopper.x + 26 + 125, y: this.stopper.y - 169 };
  }
  get inlet() {
    return { x: this.stopper.x - 18, y: this.stopper.y + 17 };
  }
  get waterline() {
    return this.level.bottle.y + this.bottle.scale * this.bottle.line(this.volume);
  }
  get boat() {
    return this.local({ x: 0, y: -178 });
  }
  get high() {
    return this.local({ x: this.tilt > 0 ? -this.lip : this.lip, y: 0 });
  }
  get sides() {
    return [-1, 1].map((i) => this.local({ x: i * this.lip, y: 0 }));
  }
  local(q: Point) {
    const r = rotate(q, this.tilt);
    return { x: r.x + this.centre.x, y: r.y + this.centre.y };
  }
  get wet() {
    return this.wetAt >= 0;
  }
  get docked() {
    return this.dockedAt >= 0;
  }
  get transit() {
    return this.stream.reduce((a, d) => a + d.amount, 0);
  }
  get pressure() {
    return 1 + Math.max(0, this.line - this.level.outside) / head;
  }
  guide() {
    if (this.funnel) return this.open ? [] : [this.vent];
    if (this.docked || this.wet) return [];
    const start = this.local({ x: 0, y: -317 });
    const target = this.lightEnough ? 0 : this.tilt < 0 ? -0.46 : 0.46;
    const d = target - this.tilt;
    return [start, { x: start.x + d * 224 + Math.sign(d) * 18, y: start.y + this.level.landing.y - this.centre.y }];
  }
  pick(p: Point): Handle | undefined {
    if (this.funnel) {
      if (!this.open && (near(p, this.vent, 74) || near(p, { x: this.vent.x, y: this.vent.y + 29 }, 51)))
        return ['vent', p];
      if (!this.open) this.reject(p, 'hatch');
      return;
    }
    if (this.wet || this.docked) return;
    const r = rotate({ x: p.x - this.centre.x, y: p.y - this.centre.y }, -this.tilt);
    if (rect(r, { x: 0, y: -183 }, 366, 452)) return ['cup', this.centre];
    this.reject(p, 'bell-front');
  }
  press() {
    this.settling = false;
    this.initialTilt = this.tilt;
  }
  drag(g: Grip) {
    if (g.part !== 'cup' || this.wet) return;
    const dx = g.point.x - g.from.x;
    // The mouth stays on the guide rail. Pull the crown sideways to tip.
    const direction = Math.sign(dx) * Math.max(0, Math.abs(dx) - 18);
    this.tilt = clamp(this.initialTilt + direction / 224, -1.11, 1.11);
    if (Math.abs(this.tilt) < 0.096) this.tilt = 0;
    this.depth = clamp(g.point.y, this.level.start.y, this.level.landing.y);
    this.centre = { x: this.level.landing.x, y: this.safeDepth() };
  }
  private safeDepth() {
    const lift = 78 * clamp((this.air / this.capacity - seatFraction) / (1 - seatFraction));
    const room = this.level.landing.y - Math.max(lift, this.lip * Math.abs(Math.sin(this.tilt)));
    return Math.min(this.depth, room);
  }
  drop(g: Grip) {
    if (g.part === 'vent') {
      if (near(g.point, this.vent, 85)) {
        this.ventAt = this.age;
      } else this.reject(g.point, 'hatch');
      return;
    }
    if (this.wet) return;
    this.settling = g.lifted && this.tilt === 0 && this.lightEnough;
    if (!this.settling || !near(this.centre, this.level.landing, 24)) this.demonstrate();
    if (!g.lifted) this.reject(g.start, 'landing');
  }
  private release(n: number, from: Point) {
    this.air -= n;
    this.spill += n;
    while (this.spill > this.capacity * 0.011) {
      this.spill -= this.capacity * 0.011;
      const k = this.bubbles.length;
      this.bubbles.push({
        origin: from,
        start: this.age,
        radius: 3 + ((k * 7 + 3) % 12),
        speed: 75 + ((k * 13 + 31) % 52),
      });
    }
  }
  // At constant temperature the amount of air is proportional to pV.
  // Solve for a horizontal interface in the rotated interior. The upper
  // side of the opening is the first point where trapped air can escape.
  private equilibrium(leak: boolean) {
    const sea = this.level.outside,
      high = this.high;
    const poly = this.inside.map((q) => this.local(q));
    const content = (y: number) => (this.capacity - area(below(poly, y))) * (1 + Math.max(0, y - sea) / head);
    if (high.y <= sea) {
      this.air = content(sea);
      this.line = sea;
      return;
    }
    const limit = content(high.y);
    if (leak && this.air > limit + 1e-5) this.release(Math.min(this.air - limit, this.capacity * dt * 0.71), high);
    let lo = Math.min(...poly.map((v) => v.y)),
      hi = Math.max(...poly.map((v) => v.y));
    for (let i = 0; i < 20; i++) {
      const m = (lo + hi) / 2;
      if (content(m) < this.air) lo = m;
      else hi = m;
    }
    this.line = (lo + hi) / 2;
  }
  private fill() {
    if (!this.open) return false;
    const amount = Math.min(this.sample, dt * (39 + 25 * Math.sqrt(this.sample / this.level.sample)));
    if (amount > 0) {
      this.sample -= amount;
      this.stream.push({ from: this.inlet, start: this.age, amount });
    }
    if (this.stream.length) {
      const line = this.waterline;
      while (this.stream.length && dropY(this.stream[0], this.age) >= line) {
        this.volume += this.stream.shift()!.amount;
        this.landedAt = this.age;
        while (this.escaped.length < Math.floor((this.specks * this.volume) / this.bottle.capacity))
          this.escaped.push(this.age);
      }
    }
    return this.volume >= this.level.sample - 1e-6 && this.age - this.landedAt > 0.65;
  }
  advance() {
    if (this.won) return true;
    if (this.funnel) return this.fill();
    const sea = this.level.outside;
    for (let i = this.bubbles.length - 1; i >= 0; i--) {
      const b = this.bubbles[i];
      if (this.age - b.start > (b.origin.y - sea) / b.speed + 0.14) this.bubbles.splice(i, 1);
    }
    if (this.docked) {
      if (this.holding) {
        this.dockedAt += dt;
        return false;
      }
      if (this.blend === 1) {
        this.funnelAt = this.age;
        this.demonstrate();
      }
      return false;
    }
    if (this.wet) {
      if (this.holding) {
        this.wetAt += dt;
        return false;
      }
      const t = this.age - this.wetAt;
      if (t < 0.65) return false;
      this.tilt *= 0.89;
      this.centre.y =
        t < 1.65 ? mix(this.centre.y, sea - 38, 0.107) : mix(sea - 36, this.level.start.y, smooth((t - 1.65) / 0.84));
      if (t >= 2.49) {
        this.wetAt = -1;
        this.centre = { ...this.level.start };
        this.depth = this.level.start.y;
        this.tilt = 0;
        this.demonstrate();
      }
    } else {
      this.centre.y = this.safeDepth();
    }
    this.equilibrium(!this.wet);
    for (const [i, q] of this.sides.entries()) {
      if (q.y < sea) this.entry[i] = -1;
      else if (this.entry[i] < 0) this.entry[i] = this.age;
    }
    if (this.wet) return false;
    const keel = Math.max(...[-53, 53].map((x) => this.local({ x, y: -139 }).y));
    if (this.line <= keel) {
      this.wetAt = this.age;
      this.reject(this.boat, 'paper-boat');
      this.soaked = true;
    } else if (this.settling && !this.holding && near(this.centre, this.level.landing, 24)) {
      this.centre = { ...this.level.landing };
      this.tilt = 0;
      this.equilibrium(false);
      this.dockedAt = this.age;
    }
    return false;
  }
}
