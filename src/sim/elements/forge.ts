import { M, ambient, type Box } from '../elements';
import { IceLab, type IceLevel } from './bridge';
import { cell, centre, rect, near, clamp, type Point, type Grip, type Handle } from './lab';
import { Rod } from './rod';
export interface ForgeLevel extends IceLevel {
  kind: 'forge';
  line: Box;
  obstacle?: Box;
  stock: number;
  statue?: Box;
  mats: Point[];
}

export class Forge extends IceLab<ForgeLevel> {
  readonly from: Point;
  readonly to: Point;
  readonly matBox: Box;
  readonly racks: Box[];
  rod?: Rod;
  draft?: Rod;
  shield = -1;
  waxHeat = 18;
  failedAt?: number;
  hottest = 18;
  readonly safe = 40;
  wipe?: { plan: Rod; at: number };
  get wiping() {
    return this.wipe && this.age - this.wipe.at < 0.48;
  }
  get left() {
    return this.endpoint(this.level.line, false);
  }
  get right() {
    return this.endpoint(this.level.line, true);
  }
  get firing() {
    return super.firing && !this.damaged && !!(this.level.statue || this.rod);
  }
  constructor(level: ForgeLevel) {
    super(level);
    const { line, obstacle, statue } = level;
    this.from = { x: (line.x + 1.5) * cell, y: centre(line).y };
    this.to = { x: (line.x + line.w - 1.5) * cell, y: this.from.y };
    this.matBox = { x: statue ? statue.x + statue.w / 2 - 15 : 0, y: line.y - 5, w: 30, h: 5 };
    this.racks = level.mats.map((p) => ({
      ...this.matBox,
      x: Math.round(p.x / cell) - 15,
      y: Math.round(p.y / cell) - 2,
    }));
    if (obstacle) {
      this.field.fill(obstacle, M.Stone);
      this.field.fill({ ...line, w: 3 }, M.Metal);
      this.field.fill({ ...line, x: line.x + line.w - 3, w: 3 }, M.Metal);
    } else this.setCastle();
  }
  private setCastle() {
    const l = this.level;
    this.field.fill(l.line, M.Metal);
    this.field.fill(l.statue!, M.Wax, 18);
    this.racks.forEach((b, i) => this.field.fill(b, i ? M.Metal : M.Cork));
  }
  private retry() {
    const f = this.field;
    f.fill({ x: 0, y: 0, w: f.width, h: f.height }, M.Room);
    this.resetIce();
    this.setCastle();
    this.waxHeat = 18;
    this.shield = -1;
    this.failedAt = undefined;
    this.started = false;
    this.boost = this.idle = 0;
    this.hottest = 18;
    this.demonstrate();
    this.refusal = undefined;
  }
  get stock() {
    return this.level.stock - (this.rod?.cells.size ?? 0);
  }
  get spare() {
    return Math.ceil(this.level.stock / 10);
  }
  get damaged() {
    return this.failedAt !== undefined;
  }
  get slump() {
    return this.failedAt === undefined ? 0 : clamp((this.age - this.failedAt) / 1.35);
  }
  get bonus() {
    return this.level.statue
      ? this.started && !this.damaged && this.hottest <= this.safe
      : !!this.rod && this.stock >= this.spare;
  }
  get comparison(): [number, number] {
    return this.level.statue ? [Math.ceil(this.hottest), this.safe] : [this.rod ? this.stock : 0, this.spare];
  }
  get observation(): [number, number] {
    return [this.observedSites.size, 2];
  }
  get waxBase() {
    return { x: this.target.x, y: this.level.line.y * cell - (this.shield < 0 ? 0 : 32) };
  }
  get target() {
    return centre(this.matBox);
  }
  mat(i: number) {
    return this.follow(i, this.shield === i ? this.target : this.level.mats[i]);
  }
  get hintIcon() {
    return this.level.statue ? 'wax-figure' : 'copper-cell';
  }
  protected onBurner(p: Point, fire: Point) {
    if (this.damaged || (this.level.obstacle && near(p, this.from, 49))) return false;
    return rect(p, { x: fire.x, y: fire.y - 48 }, 112, 161);
  }
  guide() {
    if (this.damaged) return [];
    if (this.level.statue && this.shield === -1) return [this.target];
    if (this.level.obstacle && !this.rod) return [this.from];
    return [this.spark];
  }
  pick(p: Point): Handle | undefined {
    if (this.damaged) return;
    if (this.level.statue) {
      for (let i = 0; i < 2; i++) if (rect(p, this.mat(i), 216, 68)) return [i, this.mat(i)];
      return;
    }
    if (this.rod) {
      if (this.rod.contains(p)) return ['undo', p];
      return;
    }
    if (p.y > 116 && p.y < 571 && p.x > 119 && p.x < 820) return ['draw', p];
  }
  protected press(g: Grip) {
    if (g.part === 'flame') {
      if (this.level.statue || this.rod) this.started = true;
      else this.reject(this.from, 'copper-cell');
    }
    if (g.part === 'draw') {
      this.wipe = undefined;
      this.draft = new Rod(this.field, this.level, g.start, this.from, this.to);
    }
  }
  protected cancel() {
    this.draft = undefined;
  }
  drag(g: Grip) {
    if (g.part === 'draw') this.draft?.add(g.point);
    else if (typeof g.part === 'number') g.point = { x: clamp(g.point.x, 95, 930), y: clamp(g.point.y, 145, 732) };
  }
  drop(g: Grip) {
    if (g.part === 'flame') return;
    if (g.part === 'undo' && this.rod && !g.lifted) {
      for (const i of this.rod.cells) this.field.put(i, M.Room);
      this.wipe = { plan: this.rod, at: this.age };
      this.rod = undefined;
      this.started = false;
      return;
    }
    if (g.part === 'draw' && this.draft) {
      const plan = this.draft;
      this.draft = undefined;
      if (!plan.finish(g.point)) {
        this.wipe = { plan, at: this.age };
        this.reject(
          g.touch,
          plan.cells.size > this.level.stock ? 'copper-cell' : plan.invalid.length ? 'stone-block' : 'key'
        );
        return;
      }
      this.rod = plan;
      for (const i of plan.cells) this.field.put(i, M.Metal);
      const route = plan.points.find(
        (q) => q.x >= this.level.obstacle!.x * cell && q.x <= (this.level.obstacle!.x + this.level.obstacle!.w) * cell
      );
      // A fast stroke can cross the entire rock in a single move.
      const middle = centre(this.level.obstacle!);
      this.observedSites.add((route ?? plan.nearest(middle)).y < middle.y ? 0 : 1);
    } else if (
      this.level.statue &&
      !this.damaged &&
      typeof g.part === 'number' &&
      g.lifted &&
      rect(g.point, this.target, 336, 168)
    )
      this.protect(g.part);
    else this.reject(g.touch);
  }
  protect(i: number) {
    const b = this.level.statue;
    if (!b || this.damaged || this.shield === i) return;
    if (this.shield === 0 || this.shield === 1) this.swapBoxes(this.matBox, this.racks[this.shield]);
    const f = this.field;
    if (this.shield < 0 || i < 0) {
      // Move the same wax cells as a solid. Traverse an overlapping move
      // from its leading edge so no column is copied onto itself.
      for (let j = 0; j < b.h; j++) {
        const y = b.y + (i < 0 ? b.h - 1 - j : j);
        for (let x = b.x; x < b.x + b.w; x++) f.swap(f.at(x, y), f.at(x, y - 5));
      }
    }
    this.shield = i;
    if (i === 0 || i === 1) this.swapBoxes(this.matBox, this.racks[i]);
  }
  advance() {
    if (this.failedAt !== undefined) {
      if (!this.holding && this.age - this.failedAt > 2.25) this.retry();
      return false;
    }
    const done = super.advance();
    const b = this.level.statue;
    if (this.unlocked) return true;
    if (!b) return done && !!this.rod && this.started && this.right > ambient && this.freeKey();
    const f = this.field,
      y = b.y + b.h - 1 - (this.shield < 0 ? 0 : 5);
    let low = 1;
    this.waxHeat = -Infinity;
    for (let x = b.x; x < b.x + b.w; x++) {
      const i = f.at(x, y);
      this.waxHeat = Math.max(this.waxHeat, f.temperature[i]);
      low = Math.min(low, f.solid(i));
    }
    this.hottest = Math.max(this.hottest, this.waxHeat);
    if (
      this.firing &&
      this.shield >= 0 &&
      this.field.temperature[f.at(this.matBox.x + 1, this.matBox.y + 4)] > ambient + 1
    )
      this.observedSites.add(this.shield);
    if (low < 0.95) {
      this.failedAt = this.age;
      this.boost = 0;
      return false;
    }
    return done && this.started && this.right > ambient && this.shield >= 0 && this.freeKey();
  }
}
