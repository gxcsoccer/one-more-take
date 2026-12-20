import { Elements, M, vent } from '../elements';
import { smooth, GridLab, near, rect, clamp, mix, type Level, type Point, type Handle, type Grip } from './lab';
import { Vessel, transform, type Pose } from './pour';
import type { Geometry } from './geometry';

export interface DeliveryLevel extends Level {
  kind: 'delivery';
  supplies: [Point, Point, Point];
  bays: [number, number, number];
  floor: number;
  water: number;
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
const stages = [0.53, 3.45, 0.66],
  fade = 0.17;

export class Delivery extends GridLab<DeliveryLevel> {
  readonly vessels: Vessel[];
  readonly opening: number[];
  readonly docks = [-1, -1, -1];
  readonly leaks: Spill[] = [];
  readonly stoneWidth: number;
  readonly air = 24;
  current = -1;
  bay = -1;
  loadedAt = -1;
  loss = 0;
  released = 0;
  beganLeak = -1;
  escapeOrigin?: Point;
  constructor(l: DeliveryLevel, kit: Geometry) {
    super(l, new Elements(6, 4, M.Air));
    const sizes = kit['sealed-tank'].inside!;
    // The tray is an open V with a flat bed. The tank's port is the
    // only opening and is sealed before the belt starts moving.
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
    this.opening = [222, 2 * this.vessels[1].lip.x, 40];
    this.stoneWidth = kit.stone.w * 0.8 * 2.3;
  }
  readonly inspectedAt = [-1, -1, -1];
  get comparison(): [number, number] {
    return [this.docks.filter((i, j) => i === j && !this.tried.has(i)).length, 3];
  }
  get bonus() {
    return this.comparison[0] === 3;
  }
  get observation(): [number, number] {
    return [this.observedSites.size, 3];
  }
  // Gas cannot wait in an open vessel. Keep it at the loading bay
  // while the dots leave. An empty carrier has no journey to make.
  get escaping() {
    return this.current === GAS && this.bay !== 2;
  }
  get travelling() {
    return this.current >= 0;
  }
  get ride() {
    return this.age - this.loadedAt;
  }
  get phase() {
    if (this.escaping) return 0;
    return clamp((this.ride - stages[0]) / stages[1]);
  }
  get transition() {
    if (!this.travelling || this.escaping) return 0;
    return (
      smooth((this.ride - fade) / (stages[0] - fade)) *
      (1 - smooth((this.ride - stages[0] - stages[1]) / (stages[2] - fade)))
    );
  }
  get parked() {
    if (!this.travelling || this.escaping) return 1;
    const left = stages[0] + stages[1] + stages[2] - this.ride;
    return 1 - smooth(Math.min(left, this.ride) / fade);
  }
  get travelled() {
    return this.phase * track;
  }
  get sealed() {
    return this.bay === 2 && this.ride >= 0.19;
  }
  get retained() {
    if (this.current === GAS) return this.air - this.released;
    if (this.current === WATER) return this.level.water - this.loss;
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
    return this.level.bays.findIndex((x) => rect(p, { x, y: this.level.floor - 89 }, 278, 312));
  }
  guide() {
    if (this.travelling) return [];
    const i = this.docks[2] === WATER ? WATER : [STONE, WATER, GAS].find((i) => this.placed(i) < 0);
    if (i === undefined) return [];
    const q = this.home(i);
    return [this.item(i), { x: q.x, y: q.y - 96 }];
  }
  pick(p: Point): Handle | undefined {
    if (this.travelling) {
      this.reject(p, 'roller');
      return;
    }
    for (const i of [STONE, WATER, GAS]) {
      const q = this.item(i);
      if (this.placed(i) >= 0 && near(p, this.level.supplies[i], 92)) return [i, this.level.supplies[i]];
      if (near(p, q, 107) || (this.placed(i) !== -1 && this.target(p) === this.placed(i))) return [i, q];
    }
    this.reject(p, 'belt');
  }
  drag(g: Grip) {
    g.point = { x: clamp(g.point.x, 74, 950), y: clamp(g.point.y, 78, 704) };
  }
  drop(g: Grip) {
    if (typeof g.part !== 'number') return;
    const i = g.part,
      j = this.target(g.point);
    const from = this.placed(i);
    if (!g.lifted) {
      this.observedSites.add(i);
      this.inspectedAt[i] = this.age;
      this.started = true;
      return;
    }
    if (from >= 0 && j < 0) {
      this.docks[from] = -1;
      this.demonstrate();
      return;
    }
    if (j < 0 || j === from) {
      this.reject(g.point, 'belt');
      return;
    }
    if (i === STONE && this.stoneWidth > this.opening[j]) {
      this.tried.add(i);
      this.reject(g.point, 'stone');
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
    if (this.escaping) return this.home(this.bay);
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
    if (this.ride < 0.19 || this.sealed) return;
    if (this.current === GAS && !this.released) {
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
  advance() {
    if (this.won || !this.travelling) return !!this.won;
    this.escape();
    while (this.leaks.length && this.age - this.leaks[0].start > 0.84) this.leaks.shift();
    const duration = this.escaping ? 1.62 : stages[0] + stages[1] + stages[2];
    if (this.ride < duration || this.holding) return false;
    if (this.successful) this.docks[this.bay] = this.current;
    else {
      this.tried.add(this.current);
      this.reject(this.item(this.current), this.current === GAS ? 'sealed-tank' : 'cup');
    }
    this.current = this.bay = -1;
    this.demonstrate();
    return this.docks.every((i) => i !== -1);
  }
}
