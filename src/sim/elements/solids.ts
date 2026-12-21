import { Lab, clamp, near, mix, smooth, type Handle, type Point, type Grip, type Level } from './lab';
import { area, fits, profile, rotate, type Geometry, type Profile } from './geometry';

type Cut = 'tile' | 'wedge' | 'hex';
export interface SolidsLevel extends Level {
  kind: 'solids';
  blocks: { id: Cut; at: Point }[];
  slots: { id: Cut; at: Point }[];
  plate: Point;
  water: Point;
}

export class Solids extends Lab<SolidsLevel> {
  readonly pieces: Profile[];
  readonly holes: Profile[];
  readonly scale = 1.38;
  readonly entered = [-1, -1, -1];
  readonly where = [-1, -1, -1];
  readonly masses: number[];
  readonly pressedAt = [-Infinity, -Infinity, -Infinity];
  private checkedAt = [-Infinity, -Infinity, -Infinity];
  gauge(i: number) {
    const touch = this.grip?.part === i && !this.grip.lifted;
    const t = this.age - this.checkedAt[i];
    return touch ? 1 : 1 - smooth((t - 0.42) / 0.47);
  }
  width(i: number) {
    const x = this.pieces[i].map((q) => q.x);
    return (Math.max(...x) - Math.min(...x)) * this.scale;
  }
  private pouredAt = -Infinity;
  outlet = -1;
  get phase() {
    return (this.age - this.pouredAt) / 1.24;
  }
  get flowing() {
    return this.phase < 1;
  }
  get water() {
    return this.follow('water', this.level.water);
  }
  get ready() {
    return this.observedSites.size > 0 && !this.flowing;
  }
  readonly pipeRadius: number;
  constructor(l: SolidsLevel, g: Geometry) {
    super(l);
    this.pipeRadius = Math.abs(profile(g, 'flask')[0].x);
    this.pieces = l.blocks.map((b) => profile(g, b.id));
    this.holes = l.slots.map((b) => profile(g, b.id));
    this.masses = this.pieces.map(area);
  }
  get bonus() {
    return this.comparison[0] === this.level.blocks.length;
  }
  get comparison(): [number, number] {
    return [this.tried.size, this.level.blocks.length];
  }
  get observation(): [number, number] {
    return [this.observedSites.size, this.level.slots.length];
  }
  get load() {
    const total = this.masses.reduce((a, b) => a + b, 0);
    return this.masses.reduce((sum, m, i) => sum + (this.fall(i) === 1 ? m : 0), 0) / total;
  }
  pipe(i: number) {
    return { x: this.level.blocks[i].at.x, y: 239 };
  }
  clearsPipe(i: number, angle: number) {
    const x = this.pieces[i].map((q) => rotate(q, angle).x * this.scale);
    return Math.max(...x) - Math.min(...x) <= this.pipeRadius * 2;
  }
  squeeze(i: number) {
    const t = this.age - this.pressedAt[i];
    return smooth(t / 0.22) * (1 - smooth((t - 0.38) / 0.28));
  }
  angle(i: number) {
    return this.squeeze(i) * [-0.16, 0.18, -0.19][i];
  }
  fall(i: number) {
    const entered = this.entered[i];
    return entered < 0 ? 0 : clamp((this.age - entered) / 0.64) ** 2;
  }
  position(i: number) {
    const slot = this.level.slots[this.where[i]],
      seat = this.level.blocks[i].at;
    const grip = this.grip?.part === i ? this.grip : undefined;
    const t = this.age - this.pressedAt[i];
    const depth = Math.max(...this.pieces[i].map((q) => rotate(q, this.angle(i)).y)) * this.scale;
    if (!slot || t < 0.76) {
      const touch = this.pipe(i).y - depth;
      const to = grip?.lifted ? grip.point : (slot?.at ?? seat);
      const lifted = smooth((t - 0.38) / 0.38);
      return { x: mix(seat.x, to.x, lifted), y: mix(mix(seat.y, touch, this.squeeze(i)), to.y, lifted) };
    }
    const y = this.level.plate.y + (-54 + this.load * 28) * 1.56 - depth;
    return { x: slot.at.x, y: mix(slot.at.y, y, this.fall(i)) };
  }
  get hover() {
    const g = this.grip;
    return !g || !g.lifted || (typeof g.part === 'number' && this.where[g.part] >= 0)
      ? -1
      : this.level.slots.findIndex((s) => near(s.at, g.point, 100));
  }
  match(i: number, j: number) {
    return j >= 0 && fits(this.pieces[i], this.holes[j]);
  }
  guide() {
    const i = this.where.indexOf(-1);
    if (i < 0) return this.flowing ? [] : [this.water, this.level.slots[1].at];
    if (!this.tried.has(i)) return [this.level.blocks[i].at, this.pipe(i)];
    return [this.level.blocks[i].at];
  }
  protected press(g: Grip) {
    this.started = true;
    if (typeof g.part === 'number' && this.where[g.part] < 0 && !this.tried.has(g.part))
      this.pressedAt[g.part] = this.age;
  }
  pick(q: Point): Handle | undefined {
    if (!this.flowing && near(q, this.water, 64)) return ['water', this.water];
    for (const [i, j] of this.where.entries()) {
      if (j >= 0 && this.fall(i) === 1 && near(q, this.position(i), 84)) return [i, this.position(i)];
    }
    for (const [i, b] of this.level.blocks.entries())
      if (this.where[i] === -1 && (near(q, this.position(i), 89) || near(q, this.pipe(i), 51))) return [i, b.at];
  }
  drag(g: Grip) {
    g.point = { x: clamp(g.point.x, 65, 959), y: clamp(g.point.y, 109, 682) };
  }
  drop(g: Grip) {
    const i = Number(g.part),
      j = this.hover;
    if (g.part === 'water') {
      if (j < 0) {
        this.reject(g.point, 'gap-tile');
        return;
      }
      this.pouredAt = this.age;
      this.outlet = j;
      return;
    }
    if (this.where[i] >= 0) {
      this.tried.add(i);
      this.checkedAt[i] = this.age;
      return;
    }
    if (!g.lifted || near(g.point, this.pipe(i), 61)) {
      this.checkedAt[i] = this.age;
      if (!this.clearsPipe(i, this.angle(i))) this.tried.add(i);
      this.pressedAt[i] = Math.max(this.pressedAt[i], this.age - 0.24);
      return;
    }
    if (!this.match(i, j)) {
      this.reject(g.point, 'gap-' + this.level.blocks[i].id);
      return;
    }
    this.where[i] = j;
    this.entered[i] = Math.max(this.age, this.pressedAt[i] + 0.76);
  }
  advance() {
    if (this.outlet >= 0 && this.phase > 0.32) this.observedSites.add(this.outlet);
    return this.load === 1 && this.ready;
  }
}
