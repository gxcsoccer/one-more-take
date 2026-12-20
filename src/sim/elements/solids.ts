import { Lab, clamp, near, mix, smooth, type Handle, type Point, type Grip, type Level } from './lab';
import { area, fits, profile, rotate, type Geometry, type Profile } from './geometry';

type Cut = 'tile' | 'wedge' | 'hex';
export interface SolidsLevel extends Level {
  kind: 'solids';
  blocks: { id: Cut; at: Point }[];
  slots: { id: Cut; at: Point }[];
  plate: Point;
}

export class Solids extends Lab<SolidsLevel> {
  readonly pieces: Profile[];
  readonly holes: Profile[];
  readonly scale = 1.38;
  readonly entered = [-1, -1, -1];
  readonly where = [-1, -1, -1];
  readonly masses: number[];
  readonly pressedAt = [-Infinity, -Infinity, -Infinity];
  readonly missed = new Set<number>();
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
    return [this.where.filter((j, i) => j >= 0 && !this.missed.has(i)).length, this.level.blocks.length];
  }
  get observation(): [number, number] {
    return [this.observedSites.size, this.level.blocks.length];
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
    return !g || !g.lifted ? -1 : this.level.slots.findIndex((s) => near(s.at, g.point, 100));
  }
  match(i: number, j: number) {
    return j >= 0 && fits(this.pieces[i], this.holes[j]);
  }
  guide() {
    const i = this.where.indexOf(-1);
    return i < 0 ? [] : [this.level.blocks[i].at, this.pipe(i)];
  }
  protected press(g: Grip) {
    const i = Number(g.part);
    this.started = true;
    if (!this.observedSites.has(i)) this.pressedAt[i] = this.age;
  }
  pick(q: Point): Handle | undefined {
    for (const [i, b] of this.level.blocks.entries())
      if (this.where[i] === -1 && (near(q, this.position(i), 89) || near(q, this.pipe(i), 51))) return [i, b.at];
  }
  drag(g: Grip) {
    g.point = { x: clamp(g.point.x, 65, 959), y: clamp(g.point.y, 109, 682) };
  }
  drop(g: Grip) {
    const i = Number(g.part),
      j = this.hover;
    if (!g.lifted || near(g.point, this.pipe(i), 61)) {
      if (!this.clearsPipe(i, this.angle(i))) this.observedSites.add(i);
      this.pressedAt[i] = Math.max(this.pressedAt[i], this.age - 0.24);
      return;
    }
    if (!this.match(i, j)) {
      if (j !== -1) this.missed.add(i);
      this.reject(g.point, 'gap-' + this.level.blocks[i].id);
      return;
    }
    this.where[i] = j;
    this.entered[i] = Math.max(this.age, this.pressedAt[i] + 0.76);
  }
  advance() {
    return this.load === 1;
  }
}
