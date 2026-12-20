import { Elements, dt } from '../elements';
import { Lab, clamp, near, type Handle, type Point, type Grip, type Level } from './lab';
import { area, fits, profile, type Geometry, type Profile } from './geometry';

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
  readonly entered = [-1, -1, -1];
  readonly where = [-1, -1, -1];
  readonly masses: number[];
  compared = 0;
  constructor(l: SolidsLevel, g: Geometry) {
    super(l, new Elements(1, 1));
    this.pieces = l.blocks.map((b) => profile(g, b.id));
    this.holes = l.slots.map((b) => profile(g, b.id));
    this.masses = this.pieces.map(area);
  }
  get bonus() {
    return this.compared > 0.15;
  }
  get load() {
    const total = this.masses.reduce((a, b) => a + b, 0);
    return this.masses.reduce((sum, m, i) => sum + (this.fall(i) === 1 ? m : 0), 0) / total;
  }
  fall(i: number) {
    const entered = this.entered[i];
    return entered < 0 ? 0 : clamp((this.age - entered) / 0.64) ** 2;
  }
  position(i: number) {
    if (this.grip?.part === i) return this.grip.point;
    const slot = this.level.slots[this.where[i]];
    if (!slot) return this.level.blocks[i].at;
    const bottom = Math.max(...this.pieces[i].map((p) => p.y)) * 1.38;
    const y = this.level.plate.y + (-54 + this.load * 28) * 1.56 - bottom;
    return { x: slot.at.x, y: slot.at.y + (y - slot.at.y) * this.fall(i) };
  }
  get hover() {
    const g = this.grip;
    return !g ? -1 : this.level.slots.findIndex((s) => near(s.at, g.point, 106));
  }
  match(i: number, j: number) {
    return j >= 0 && fits(this.pieces[i], this.holes[j]);
  }
  guide() {
    const i = this.where.indexOf(-1);
    const slot = this.level.slots.find((s) => s.id === this.level.blocks[i]?.id);
    return slot ? [this.position(i), slot.at] : [];
  }
  pick(q: Point): Handle | undefined {
    for (let i = 0; i < 3; i++)
      if (this.where[i] === -1 && near(q, this.position(i), 89)) return [i, this.position(i)];
  }
  drag(g: Grip) {
    g.point = { x: clamp(g.point.x, 65, 959), y: clamp(g.point.y, 113, 682) };
  }
  drop(g: Grip) {
    const i = Number(g.part),
      j = this.hover;
    if (!this.match(i, j)) {
      if (j !== -1) this.compared += 0.2;
      this.reject(g.point, 'gap-' + this.level.blocks[i].id);
      return;
    }
    this.tried.add(i);
    this.where[i] = j;
    this.entered[i] = this.age;
  }
  advance() {
    if (this.grip && this.hover !== -1 && !this.match(Number(this.grip.part), this.hover)) this.compared += dt;
    return this.load === 1;
  }
}
