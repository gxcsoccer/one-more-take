import { Elements, M, vent, compress, dt } from '../elements';
import { smooth, GridLab, near, rect, clamp, mix, type Level, type Point, type Handle, type Grip } from './lab';
import { Vessel, transform, type Pose } from './pour';
import type { Geometry } from './geometry';

export interface DeliveryLevel extends Level {
  kind: 'delivery';
  supplies: [Point, Point, Point];
  bays: [number, number, number];
  floor: number;
  water: number;
  extra: number;
  gate: Point;
  throat: number;
  spigot: Point;
}
interface Spill {
  source: Point;
  start: number;
  amount: number;
  vx: number;
}
export const STONE = 0,
  WATER = 1,
  GAS = 2;
const laneStart = 145,
  laneEnd = 879;
const track = laneEnd - laneStart;
const stages = [0.61, 1.76, 0.63],
  parkTime = 0.29;

export class Delivery extends GridLab<DeliveryLevel> {
  readonly vessels: Vessel[];
  readonly docks = [-1, -1, -1];
  readonly leaks: Spill[] = [];
  readonly stoneWidth: number;
  readonly air = 24;
  current = -1;
  readonly stoneScale = 1.35;
  trial = -1;
  testAt = -1;
  water: number;
  private compressed = false;
  private accepted = false;
  readonly confirm = { x: 884, y: 593 };
  get complete() {
    return !this.atGate && !this.travelling && this.docks.every((i, j) => i === j);
  }
  get adding() {
    return this.grip?.part === 'add' && near(this.grip.touch, this.level.spigot, 84) && this.water < this.level.extra;
  }
  get sample() {
    return clamp((this.age - this.testAt) / 1.17);
  }
  get atGate() {
    return this.trial >= 0;
  }
  get fitsGate() {
    return this.trial !== STONE || this.stoneWidth <= this.level.throat;
  }
  get testingGas() {
    return this.trial === GAS && this.compressed;
  }
  bay = -1;
  loadedAt = -1;
  loss = 0;
  released = 0;
  beganLeak = -1;
  escapeOrigin?: Point;
  constructor(l: DeliveryLevel, kit: Geometry) {
    super(l, new Elements(6, 4, M.Air));
    const sizes = kit['sealed-tank'].inside!;
    // All three lids are off for loading. The last carrier closes
    // before the first bump.
    const half = sizes[0] / 2,
      top = -sizes[1] - 21;
    const g = {
      ...kit,
      tray: {
        ...kit.tray,
        lip: [111, -64],
        profile: [
          [-111, -64],
          [-84, -9],
          [84, -9],
          [111, -64],
        ],
      },
      'sealed-tank': {
        ...kit['sealed-tank'],
        lip: [0, -162],
        profile: [
          [-half, top],
          [-half, -21],
          [half, -21],
          [half, top],
        ],
      },
    };
    this.vessels = ['tray', 'cup', 'sealed-tank'].map((id) => new Vessel(g, id));
    this.water = l.water;
    this.stoneWidth = kit.stone.w * 0.8 * this.stoneScale;
  }
  get comparison(): [number, number] {
    return [Math.round(this.water), this.level.extra];
  }
  get bonus() {
    return this.water >= this.level.extra && this.placed(WATER) === 1;
  }
  get observation(): [number, number] {
    return [this.observedSites.size, 3];
  }
  get travelling() {
    return this.current >= 0;
  }
  get ride() {
    return this.age - this.loadedAt;
  }
  get phase() {
    return clamp((this.ride - stages[0]) / stages[1]);
  }
  get transition() {
    if (!this.travelling) return 0;
    return (
      smooth((this.ride - parkTime) / (stages[0] - parkTime)) *
      (1 - smooth((this.ride - stages[0] - stages[1]) / (stages[2] - parkTime)))
    );
  }
  get parking() {
    if (!this.travelling) return 0;
    const left = stages[0] + stages[1] + stages[2] - this.ride;
    return smooth(Math.min(left, this.ride) / parkTime);
  }
  get travelled() {
    return this.phase * track;
  }
  get sealed() {
    return this.bay === 2 && this.ride >= 0.19;
  }
  get retained() {
    if (this.current === GAS) return this.air - this.released;
    if (this.current === WATER) return this.water - this.loss;
    return 1;
  }
  get successful() {
    return this.current === GAS ? this.released === 0 : this.current === WATER ? this.loss < 1e-6 : true;
  }
  get active() {
    if (this.grip && typeof this.grip.part === 'number' && this.grip.lifted) return this.grip.part;
    return -1;
  }
  placed(i: number) {
    return this.docks.indexOf(i);
  }
  home(bay: number): Pose {
    return { x: this.level.bays[bay], y: this.level.floor, angle: 0 };
  }
  item(i: number) {
    const j = this.placed(i);
    if (j === -1) return this.level.supplies[i];
    const q = this.home(j);
    return { x: q.x, y: q.y - (j === 0 ? 65 : 87) };
  }
  target(p: Point) {
    if (p.y < 395) return -1;
    const nearest = this.level.bays.reduce(
      (i, x, j) => (Math.abs(p.x - x) < Math.abs(p.x - this.level.bays[i]) ? j : i),
      0
    );
    return rect(p, { x: this.level.bays[nearest], y: this.level.floor - 89 }, 278, 263) ? nearest : -1;
  }
  gateAt(p: Point) {
    return rect(p, this.level.gate, 217, 228);
  }
  guide() {
    if (this.travelling || this.atGate || this.idle < 8) return [];
    if (this.complete) return [this.confirm];
    const i = [STONE, WATER, GAS].find((i) => this.placed(i) < 0);
    return i === undefined ? [] : [this.item(i), { x: this.item(i).x, y: 349 }];
  }
  pick(p: Point): Handle | undefined {
    if (this.travelling || this.atGate) {
      this.reject(p, 'roller');
      return;
    }
    if (this.complete && near(p, this.confirm, 76)) return ['confirm', this.confirm];
    if (near(p, this.level.spigot, 60)) {
      if (this.water < this.level.extra) return ['add', this.level.spigot];
      this.reject(p, 'cup');
      return;
    }
    for (const i of [STONE, WATER, GAS]) {
      const q = this.item(i);
      if (this.placed(i) >= 0 && near(p, this.level.supplies[i], 92)) return [i, this.level.supplies[i]];
      if (near(p, q, 107) || (this.placed(i) !== -1 && this.target(p) === this.placed(i))) return [i, q];
    }
    this.reject(p, 'belt');
  }
  protected press(g: Grip) {
    if (g.part === 'add') {
      this.started = true;
      if (this.water < this.level.extra && this.placed(WATER) >= 0) this.docks[this.placed(WATER)] = -1;
    }
  }
  drag(g: Grip) {
    g.point = { x: clamp(g.point.x, 74, 950), y: clamp(g.point.y, 78, 704) };
  }
  drop(g: Grip) {
    if (g.part === 'confirm') {
      this.accepted = this.complete && near(g.touch, this.confirm, 77);
      return;
    }
    if (typeof g.part !== 'number') return;
    const i = g.part,
      j = this.target(g.point);
    const from = this.placed(i);
    if (!g.lifted) {
      this.hint = this.age + 0.58;
      this.reject(g.point, 'belt');
      return;
    }
    if (this.gateAt(g.point)) {
      // The sample returns to its own tray after a test. All three
      // trials stay available right up to dispatch.
      this.trial = i;
      this.testAt = this.age;
      if (i === GAS) this.field.fill({ x: 0, y: 0, w: 6, h: 4 }, M.Air);
      return;
    }
    if (from >= 0 && j < 0) {
      this.docks[from] = -1;
      return;
    }
    if (j < 0 || j === from) {
      this.reject(g.point, 'belt');
      return;
    }

    if (from >= 0) this.docks[from] = -1;
    // Loading an occupied carrier returns its previous cargo to the rack.
    this.docks[j] = -1;
    this.bay = j;
    this.current = i;
    this.loadedAt = this.age;
    this.loss = this.released = 0;
    this.beganLeak = -1;
    if (i === GAS) this.field.fill({ x: 0, y: 0, w: 6, h: 4 }, M.Air);
  }
  belt(x: number) {
    const u = clamp((x - laneStart) / track);
    return this.level.floor - 77 * Math.sin(2 * Math.PI * u) ** 2;
  }
  pose(): Pose {
    const u = this.transition;
    const x = mix(this.home(this.bay).x, laneStart + this.travelled, u);
    const half = [87, 59, 105][this.bay];
    const slope = Math.atan2(this.belt(x + half) - this.belt(x - half), 2 * half);
    const angle = slope * smooth(this.phase * 14) * smooth((1 - this.phase) * 14);
    // Raise the rigid floor until neither end nor the middle can
    // penetrate the belt. This also handles the crest of each bump.
    let y = Infinity;
    for (let k = -half; k <= half; k += 3) {
      const xx = x + k * Math.cos(angle);
      y = Math.min(y, mix(this.level.floor, this.belt(xx), u) - k * Math.sin(angle));
    }
    return { x, y, angle };
  }
  private escape() {
    const j = this.bay;
    if (this.sealed) return;
    if (this.current === GAS && !this.released && this.ride > 0.47) {
      this.released = vent(this.field, 0);
      const q = this.pose();
      this.escapeOrigin = { x: q.x, y: q.y - 74 };
      this.beganLeak = this.age;
    }
    if (this.current !== WATER) return;
    const d = this.vessels[j],
      q = this.pose();
    const n = this.retained - d.holds(q.angle);
    if (n < 1e-6) return;
    if (this.beganLeak < 0) this.beganLeak = this.age;
    const sign = Math.sign(q.angle);
    const source = transform(q, d, { x: sign * d.lip.x, y: d.lip.y });
    this.loss += n;
    this.leaks.push({ source, start: this.age, amount: n, vx: sign * 72 + track / stages[1] });
  }
  private testGate() {
    if (this.trial === GAS && this.sample >= 0.2 && !this.compressed) {
      // Squeeze all 24 packets into two rows. A solid cannot do this.
      this.compressed = compress(this.field, 0, 0, 6) && compress(this.field, 0, 1, 6);
    }
    if (this.sample >= 0.48 && (this.trial === STONE ? !this.fitsGate : this.trial === WATER || this.testingGas))
      this.observedSites.add(this.trial);
    if (this.sample === 1 && !this.holding) {
      this.trial = -1;
      if (this.compressed) this.field.fill({ x: 0, y: 0, w: 6, h: 4 }, M.Air);
      this.compressed = false;
      this.idle = 0;
    }
  }
  advance() {
    if (this.won) return true;
    if (this.accepted && this.complete) return true;
    if (this.adding) this.water = Math.min(this.level.extra, this.water + 22 * dt);
    if (this.atGate) this.testGate();
    if (!this.travelling) return false;
    this.escape();
    while (this.leaks.length && this.age - this.leaks[0].start > 0.84) this.leaks.shift();
    const duration = stages[0] + stages[1] + stages[2];
    if (this.ride < duration || this.holding) return false;
    if (this.successful) this.docks[this.bay] = this.current;
    this.current = this.bay = -1;
    this.idle = 0;
    return false;
  }
}
