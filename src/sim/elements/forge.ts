import { Conductor, span } from './conductor';
import { M, ambient, dt, type Box } from '../elements';
import { IceLab, type IceLevel } from './bridge';
import { cell, centre, rect, near, clamp, type Point, type Grip, type Handle } from './lab';
import { Rod } from './rod';
export interface ForgeLevel extends IceLevel {
  kind: 'forge';
  line: Box;
  obstacle?: Box;
  stock: number;
  reference?: number;
  fuel?: number;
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
  readonly safe = 29;
  readonly threshold = 40;
  private coolingFrom?: number;
  private cooled = false;
  private side = 0;
  fuel = 1;
  beam?: Conductor;
  control?: Conductor;
  elapsed = 0;
  arrival?: number;
  otherArrival?: number;
  private beginRace() {
    this.beam = this.rod?.connect();
    this.control = this.rod ? new Conductor(this.level.reference!) : undefined;
    this.arrival = this.otherArrival = undefined;
    this.boost = this.elapsed = 0;
    this.fuel = 1;
    this.started = false;
    this.resetIce();
  }
  protected conduct(flame: number | undefined, bath: number) {
    const f = this.field,
      l = this.level;
    if (!this.beam) {
      // Even the disconnected right pad is touching the ice.
      let q = 0;
      for (let x = l.line.x + l.line.w - 3; x < l.line.x + l.line.w; x++)
        for (let y = l.line.y; y < l.line.y + l.line.h; y++) {
          const i = f.at(x, y),
            before = f.energy[i];
          f.exchange(i, bath, 2.3);
          q += before - f.energy[i];
        }
      return q;
    }
    const heat = this.beam.step(flame, bath, this.boost);
    if (this.rod && this.control) {
      this.rod.project(this.beam);
      // The same input on a second, standard length of copper.
      this.control.step(flame, 0, this.boost);
      if (this.started && !this.unlocked) {
        this.elapsed += dt;
        if (flame !== undefined) this.fuel = Math.max(0, this.fuel - dt / this.level.fuel!);
        if (this.beam.tip >= this.threshold) {
          this.arrival ??= Math.round(this.elapsed * 100);
          this.observedSites.add(this.side);
        }
        if (this.control.tip >= this.threshold) this.otherArrival ??= Math.round(this.elapsed * 100);
      }
    } else if (l.statue) {
      const b = l.statue,
        top = b.y - (this.shield < 0 ? 0 : 5),
        size = b.w * b.h;
      const i = f.at(b.x, top);
      // The thin mat is a series resistance. A light wax shell
      // exchanges heat with that contact and with the surrounding air.
      const mass = size * f.amount[i];
      const contact = this.shield === 0 ? 0.054 : this.shield === 1 ? 0.29 : 0.49;
      const q = this.beam.contact((b.x - l.line.x) / l.line.w, f.temperature[i], mass, contact);
      const air = (ambient - f.temperature[i]) * mass * dt * 0.44;
      for (let y = top; y < top + b.h; y++)
        for (let x = b.x; x < b.x + b.w; x++) f.heat(f.at(x, y), (q + air) / size);
      this.waxHeat = f.temperature[i];
      this.beam.straight(f, l.line);
    }
    return heat;
  }
  wipe?: { plan: Rod; at: number };
  get wiping() {
    return this.wipe && this.age - this.wipe.at < 0.48;
  }
  get left() {
    return this.endpoint(this.level.line, false);
  }
  get right() {
    return this.beam?.tip ?? this.endpoint(this.level.line, true);
  }
  get firing() {
    return super.firing && this.fuel > 0 && !this.damaged && !!(this.level.statue || this.rod);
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
  get burnerOn() {
    return super.burnerOn && !this.damaged && this.fuel > 0 && !!this.beam;
  }
  private setCastle() {
    const l = this.level;
    this.beam = new Conductor(l.line.w / span);
    this.beam.straight(this.field, l.line);
    this.field.fill(l.statue!, M.Wax, 18, 0.01);
    this.cooled = false;
    this.coolingFrom = undefined;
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

    this.refusal = undefined;
  }
  get stock() {
    return this.level.stock - (this.rod?.cells.size ?? 0);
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
      : this.arrival !== undefined && this.otherArrival !== undefined && this.arrival < this.otherArrival;
  }
  get comparison(): [number, number] {
    return this.level.statue ? [Math.ceil(this.hottest), this.safe] : [this.arrival ?? 0, this.otherArrival ?? 0];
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
    if (this.damaged || this.started) return [];
    if (this.level.statue && this.shield === -1) return [this.target];
    if (this.level.obstacle && !this.rod) return this.tried.has(0) ? [] : [this.from];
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
      if (this.level.statue || this.rod) {
        if (this.rod && this.fuel <= 0) this.beginRace();
        this.started = true;
      } else this.reject(this.from, 'copper-cell');
    }
    if (g.part === 'draw') {
      this.tried.add(0);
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
      this.field.fill({ ...this.level.line, w: 3 }, M.Metal);
      this.field.fill({ ...this.level.line, w: 3, x: this.level.line.x + this.level.line.w - 3 }, M.Metal);
      this.beginRace();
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
      this.side = (route ?? plan.nearest(middle)).y < middle.y ? 0 : 1;
      this.beginRace();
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
    // Swap under the castle only on release. Each new material is
    // a fresh block of ice and untouched wax. Keep discoveries.
    this.retry();
    if (i < 0) return;
    const f = this.field;
    for (let y = b.y; y < b.y + b.h; y++) for (let x = b.x; x < b.x + b.w; x++) f.swap(f.at(x, y), f.at(x, y - 5));
    this.shield = i;
    this.swapBoxes(this.matBox, this.racks[i]);
  }
  advance() {
    if (this.failedAt !== undefined) {
      if (!this.holding && this.age - this.failedAt > 2.25) this.retry();
      return false;
    }
    const done = super.advance();
    const b = this.level.statue;
    if (this.unlocked) return true;
    if (this.started && (this.right > ambient + 4 || (!done && this.left > ambient + 24))) this.conducted = true;
    if (!b) return done && !!this.rod && this.conducted && this.freeKey();
    const i = this.field.at(b.x, b.y - (this.shield < 0 ? 0 : 5));
    this.hottest = Math.max(this.hottest, this.waxHeat);
    if (!this.firing && this.shield >= 0 && this.started) {
      this.coolingFrom = Math.max(this.coolingFrom ?? 0, this.waxHeat);
      if (this.shield === 1 && this.coolingFrom >= 44 && this.coolingFrom - this.waxHeat >= 2)
        this.observedSites.add(1);
      if (this.shield === 0 && this.coolingFrom >= 25 && this.coolingFrom - this.waxHeat >= 2) this.cooled = true;
    } else if (this.firing) {
      if (this.cooled && this.waxHeat > 25 && this.right > ambient + 4) this.observedSites.add(0);
      this.coolingFrom = undefined;
    }
    if (this.field.solid(i) < 0.95) {
      this.failedAt = this.age;
      this.boost = 0;
      return false;
    }
    return done && this.conducted && this.freeKey();
  }
}
