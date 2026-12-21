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
const head = 1080;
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
  readonly redive = { x: 166, y: 534 };
  readonly tap = { x: 304, y: 137 };
  readonly nozzle = { x: 450, y: 164 };
  readonly incoming: Drop[] = [];
  pouring = false;
  reservoir: number;
  filledAt = -1;
  private settling = false;
  dockedAt = -1;
  funnelAt = -1;
  ventAt = -1;
  landedAt = -1;
  entry = [-1, -1];
  spill = 0;
  sample = 0;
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
    this.reservoir = l.sample;
    this.equilibrium(false);
  }
  get bonus() {
    return this.docked && this.comparison[0] >= this.comparison[1];
  }
  get comparison(): [number, number] {
    return [Math.floor((100 * this.air) / this.capacity), 90];
  }
  get blend() {
    return this.funnel ? 1 : this.docked ? smooth((this.age - this.dockedAt - 0.76) / 1.04) : 0;
  }
  get blocked() {
    return this.sample > 0 && !this.open;
  }
  get canVent() {
    return this.filledAt >= 0 && this.age - this.filledAt >= 0.26 && this.sample > 0;
  }
  get inputWater() {
    return this.incoming.reduce((a, d) => a + d.amount, 0);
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
  // The boat sits in a level sling. Each cord goes straight up to
  // the sloping wall or roof, even when a corner hits the seabed.
  get cords() {
    const boat = this.boat;
    const shell = this.inside.map((q) => this.local(q));
    return [-1, 1].map((sign) => {
      const x = boat.x + sign * 67;
      const foot = boat.y - 4;
      let hook = foot;
      for (let i = 1; i < shell.length; i++) {
        const a = shell[i - 1],
          b = shell[i];
        if (x < Math.min(a.x, b.x) || x > Math.max(a.x, b.x) || a.x === b.x) continue;
        hook = Math.min(hook, mix(a.y, b.y, (x - a.x) / (b.x - a.x)));
      }
      return { x, hook, foot };
    });
  }
  get corner() {
    if (this.tilt === 0 || this.wet || this.docked) return undefined;
    const low = this.sides[this.tilt > 0 ? 1 : 0];
    return low.y >= this.level.landing.y - 1 ? low : undefined;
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
    if (this.funnel) return !this.pouring ? [this.tap] : this.canVent && !this.open ? [this.vent] : [];
    if (this.docked || this.wet) return [];
    const start = this.local({ x: 0, y: -317 });
    const d = -this.tilt;
    return [start, { x: start.x + d * 224 + Math.sign(d) * 18, y: start.y + this.level.landing.y - this.centre.y }];
  }
  pick(p: Point): Handle | undefined {
    if (this.funnel) {
      if (near(p, this.redive, 89)) return ['redive', this.redive];
      if (!this.pouring && (near(p, this.tap, 76) || rect(p, { x: 199, y: 147 }, 173, 136))) return ['tap', p];
      if (this.canVent && near(p, this.vent, 72)) return ['vent', p];
      if (!this.open) this.reject(p, this.pouring ? 'hatch' : 'funnel');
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
    this.depth = clamp(g.point.y, this.level.outside - 21, this.level.landing.y);
    this.centre = { x: this.level.landing.x, y: this.safeDepth() };
  }
  private safeDepth() {
    // A vertical push can reach the bottom at full pressure. The lower
    // lip of a tilted bell, not its centre, stops at the landing.
    const room = this.level.landing.y - this.lip * Math.abs(Math.sin(this.tilt));
    return Math.min(this.depth, room);
  }
  drop(g: Grip) {
    if (g.part === 'redive') {
      if (!near(g.touch, this.redive, 90)) return;
      // Start a new trial of the same two apparatus. Keep discoveries.
      this.dockedAt = this.funnelAt = this.ventAt = this.landedAt = this.filledAt = -1;
      this.centre = { ...this.level.start };
      this.depth = this.centre.y;
      this.air = this.capacity;
      this.tilt = this.spill = this.sample = this.volume = 0;
      this.bubbles.length = this.incoming.length = this.escaped.length = this.stream.length = 0;
      this.entry = [-1, -1];
      this.pouring = false;
      this.reservoir = this.level.sample;
      this.equilibrium(false);
      return;
    }
    if (g.part === 'tap') {
      if (near(g.point, g.start, 68)) this.pouring = true;
      return;
    }
    if (g.part === 'vent') {
      if (this.canVent && near(g.point, this.vent, 85)) {
        if (this.open) {
          if (this.volume + this.transit > 0.5) this.observedSites.add(1);
          this.ventAt = -1;
        } else this.ventAt = this.age;
      } else this.reject(g.point, 'hatch');
      return;
    }
    if (this.wet) return;
    this.settling = g.lifted && this.tilt === 0;
    if (this.corner) this.reject(this.corner, 'landing');
    else if (!this.settling || !near(this.centre, this.level.landing, 24)) this.demonstrate();
    if (!g.lifted) this.reject(g.start, 'landing');
  }
  private release(n: number, from: Point) {
    this.air -= n;
    this.spill += n;
    while (this.spill > this.capacity * 0.011) {
      this.spill -= this.capacity * 0.011;
      this.observedSites.add(0);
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
      this.air = Math.min(this.capacity, content(sea));
      if (this.air >= this.capacity - 1e-6) this.spill = 0;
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
    if (this.pouring && this.reservoir > 0) {
      const amount = Math.min(this.reservoir, dt * 144);
      this.reservoir -= amount;
      this.incoming.push({ from: this.nozzle, start: this.age, amount });
    }
    if (this.incoming.length) {
      const line = this.stopper.y + (this.funnelLine - 50) * this.funnelScale;
      while (this.incoming.length && dropY(this.incoming[0], this.age) >= line)
        this.sample += this.incoming.shift()!.amount;
      if (!this.incoming.length && !this.reservoir) this.filledAt = this.age;
    }
    const amount = this.open ? Math.min(this.sample, dt * (44 + 25 * Math.sqrt(this.sample / this.level.sample))) : 0;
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
        t < 1.65 ? mix(this.centre.y, sea - 21, 0.107) : mix(sea - 21, this.level.start.y, smooth((t - 1.65) / 0.84));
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
    const keel = this.boat.y + 39;
    if (this.line <= keel) {
      this.wetAt = this.age;
      this.reject(this.boat, 'paper-boat');
    } else if (this.settling && !this.holding && near(this.centre, this.level.landing, 24)) {
      this.centre = { ...this.level.landing };
      this.tilt = 0;
      this.equilibrium(false);
      this.dockedAt = this.age;
    }
    return false;
  }
}
