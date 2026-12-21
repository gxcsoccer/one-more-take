import { M, dt, ambient, type Box } from '../elements';
import { GridLab, clamp, centre, cell, rect, type Level, type Point, type Grip, type Handle } from './lab';
export interface IceLevel extends Level {
  flame: Box;
  hot: number;
  burner: Point;
  ice: Box;
  cold: number;
  key: Point;
}
type Bar = { material: typeof M.Metal | typeof M.Wood; rack: Point };
export interface BridgeLevel extends IceLevel {
  kind: 'bridge';
  bars: Bar[];
  slot: Box;
  fuel: number;
  save: number;
}

// Ring, shaft and teeth in the same coordinates as the painted key.
export const turn = 0.53;
function onKey(p: Point, key: Point) {
  const dx = p.x - key.x,
    dy = p.y - key.y;
  const x = dx * Math.cos(turn) + dy * Math.sin(turn);
  const y = -dx * Math.sin(turn) + dy * Math.cos(turn);
  return (
    Math.hypot(x + 40, y) < 27 ||
    (x >= -35 && x <= 62 && y >= -7 && y <= 8) ||
    (x >= 18 && x <= 61 && y > 6 && y < 23)
  );
}

export abstract class IceLab<L extends IceLevel = IceLevel> extends GridLab<L> {
  readonly held: number[] = [];
  readonly surface: Float64Array;
  // Position of the lowest remaining solid in the foreshortened tray.
  sink = 0;
  liquid = 0;
  solid = 1;
  locked = 1;
  unlockedAt?: number;
  looseAt?: number;
  // Let the child see the release while still holding the source.
  // The HUD advances only after *all* fingers lift.
  get unlocked() {
    return this.unlockedAt !== undefined;
  }
  get burnerOn() {
    return !this.unlocked && this.boost > 0;
  }
  get firing() {
    return this.grip?.part === 'flame' && !this.unlocked && this.onBurner(this.grip.touch, this.level.burner);
  }
  protected get startOnDrag() {
    return false;
  }
  protected idleStep() {
    this.advance();
  }
  get spark() {
    return { x: this.level.burner.x, y: this.level.burner.y - 45 };
  }
  endpoint(b: Box, right: boolean, inset = 1) {
    const { x, y, w, h } = b;
    return this.field.temperature[this.field.at(x + (right ? w - 1 - inset : inset), y + Math.floor(h / 2))];
  }
  iceTemperature = 0;
  protected freeKey() {
    this.unlockedAt ??= this.age;
    return true;
  }
  constructor(level: L) {
    super(level);
    const { ice } = level;
    const f = this.field;
    for (let y = ice.y; y < ice.y + ice.h; y++)
      for (let x = ice.x; x < ice.x + ice.w; x++) {
        if (onKey({ x: (x + 0.5) * cell, y: (y + 0.5) * cell }, level.key)) this.held.push(f.at(x, y));
      }

    this.surface = new Float64Array(ice.w);
    this.resetIce();
  }
  protected resetIce() {
    const { flame, ice, cold } = this.level;
    const f = this.field;
    this.looseAt = this.unlockedAt = undefined;
    f.fill(flame, M.Room);
    // A glass rim retains the melt. The bridge replaces its left contact
    // only while a beam is seated. Lifting it closes the rim again.
    f.fill({ x: ice.x - 1, y: ice.y, w: ice.w + 2, h: ice.h + 1 }, M.Glass);
    f.fill(ice, M.Ice, cold);
    this.iceTemperature = cold;
    this.surface.fill(ice.y + ice.h);
    this.sink = this.liquid = 0;
    this.solid = this.locked = 1;
  }
  get settled() {
    if (!this.won) return false;
    const t = this.age - this.won.at;
    return t > 2.2 && (this.solid < 0.0001 || t > 8);
  }

  advance() {
    const l = this.level;
    // Removing the flame removes the reservoir. Stored energy in
    // the bar keeps travelling after the finger lifts.
    if (this.firing) this.field.fill(l.flame, M.Flame, ambient + (l.hot - ambient) * (0.34 + 0.66 * this.boost));
    else this.field.fill(l.flame, M.Room);
    this.field.step();
    const b = this.level.ice,
      f = this.field;
    let solid = 0,
      liquid = 0,
      coldest = Infinity,
      foot = 0;
    // In this upright block the front rises from the hot base. Retain
    // subcell height at the interface instead of snapping to a full row.
    for (let x = 0; x < b.w; x++) {
      let height = 0;
      for (let y = b.y; y < b.y + b.h; y++) {
        const i = f.at(x + b.x, y);
        if (f.material[i] === M.Ice) {
          const fraction = f.solid(i);
          coldest = Math.min(coldest, f.temperature[i]);
          height += fraction * f.amount[i];
          liquid += (1 - fraction) * f.amount[i];
        } else if (f.material[i] === M.Water) liquid += f.amount[i];
      }
      this.surface[x] = b.y + height;
      // The final two columns on either side are the bevel of the
      // sprite, so its visible foot sits inside the simulated rim.
      if (x >= 2 && x < b.w - 2) foot = Math.max(foot, height);
      solid += height;
    }
    this.liquid = liquid / (b.w * b.h);
    this.solid = solid / (b.w * b.h);
    // A central cell can be liquid long before the last ice disappears.
    this.iceTemperature = Number.isFinite(coldest)
      ? coldest
      : f.temperature[f.at(b.x + Math.floor(b.w / 2), b.y + Math.floor(b.h / 2))];
    const lip = 202 - 34 * Math.sqrt(this.liquid);
    // As the foot melts the ice rides the water instead of hanging
    // where it first froze. Its rigid silhouette translates as a whole.
    this.sink = Math.max(0, lip + 10 - (201 * foot) / b.h) * Math.min(1, this.liquid * 10);
    if (this.unlocked) return true;
    let locks = 0;
    for (let i = 0; i < this.held.length; i++) if (f.material[this.held[i]] === M.Ice) locks++;
    this.locked = locks / this.held.length;
    if (!locks) this.looseAt ??= this.age;

    return locks === 0;
  }
}
export class Bridge extends IceLab<BridgeLevel> {
  readonly racks: Box[];
  bar = -1;
  fuel = 1;
  scorch = 0;
  private relight = false;
  constructor(level: BridgeLevel) {
    super(level);
    this.racks = level.bars.map(({ rack }) => ({
      ...level.slot,
      x: Math.round(rack.x / cell - level.slot.w / 2),
      y: Math.round(rack.y / cell - level.slot.h / 2),
    }));
    this.resetBeams(true);
  }
  private resetBeams(first = false) {
    const fitted = this.bar;
    this.seat(-1);
    this.racks.forEach((b, i) => this.field.fill(b, this.level.bars[i].material));
    this.seat(first ? this.level.bars.findIndex((b) => b.material === M.Wood) : fitted);
    this.fuel = 1;
    this.scorch = 0;
    this.relight = false;
  }
  get firing() {
    return super.firing && this.fuel > 0;
  }
  get burnerOn() {
    return super.burnerOn && this.fuel > 0;
  }
  get left() {
    return this.endpoint(this.level.slot, false);
  }
  get right() {
    return this.endpoint(this.level.slot, true);
  }
  get comparison(): [number, number] {
    return [Math.floor(100 * this.fuel), this.level.save];
  }
  get observation(): [number, number] {
    return [this.observedSites.size, this.racks.length];
  }
  get bonus() {
    return this.started && this.comparison[0] >= this.level.save;
  }
  get hintIcon() {
    return this.bar < 0 ? 'rests' : 'flame-0';
  }
  get needsBar() {
    return this.bar < 0 || (this.fuel > 0 && this.bar !== 0 && this.observedSites.has(this.bar));
  }
  guide() {
    if (this.needsBar) return [this.position(0), centre(this.level.slot)];
    return [this.spark];
  }
  protected press(g: Grip) {
    if (g.part !== 'flame') return;
    if (this.relight) {
      this.resetIce();
      this.resetBeams();
      this.boost = 0;
    }
    this.started = true;
  }
  advance() {
    if (this.unlocked) return super.advance();
    const lit = this.firing,
      released = super.advance();
    if (lit) {
      this.fuel = Math.max(0, this.fuel - dt / this.level.fuel);
      if (!this.fuel) this.relight = true;
      if (this.bar >= 0 && this.level.bars[this.bar].material === M.Wood)
        this.scorch = clamp(this.scorch + dt * clamp((this.left - 55) / 110) * 0.48);
      if (this.bar >= 0 && this.left > ambient + 30 && this.right < ambient) this.observedSites.add(this.bar);
    }
    if (!released || this.level.bars[this.bar]?.material !== M.Metal) return false;
    // A warm room is not evidence of conduction from the flame. Heat
    // must reach the far face of the metal actually touching the ice.
    const b = this.level.slot,
      f = this.field;
    for (let y = b.y; y < b.y + b.h; y++) {
      const i = f.at(b.x + b.w - 1, y);
      if (f.temperature[i] > ambient && f.temperature[i] > f.temperature[i + 1]) return this.freeKey();
    }
    return false;
  }
  // Keep each beam's thermal history in its own cells. A drag previews
  // the move. Only release displaces the section already in the slot.
  seat(index: number) {
    if (this.unlocked || index === this.bar || index < -1 || index >= this.racks.length) return;
    if (this.bar >= 0) this.swapBoxes(this.level.slot, this.racks[this.bar]);
    this.bar = index;
    if (index >= 0) this.swapBoxes(this.level.slot, this.racks[index]);
  }
  box(i: number) {
    return i === this.bar ? this.level.slot : this.racks[i];
  }
  position(i: number): Point {
    return this.follow(
      i,
      i === this.bar ? centre(this.level.slot) : this.bar !== -1 ? { x: 512, y: 593 } : this.level.bars[i].rack
    );
  }
  pick(p: Point): Handle | undefined {
    for (let i = 0; i < this.racks.length; i++) {
      const from = this.position(i);
      if (rect(p, from, 448, 78)) return [i, from];
    }
  }
  drag(g: Grip) {
    if (typeof g.part !== 'number') return;
    const { x, y } = g.point;
    g.point = { x: clamp(x, 207, 816), y: clamp(y, 144, 733) };
  }
  drop(g: Grip) {
    if (typeof g.part !== 'number') return;
    if (!g.lifted) {
      this.reject(g.start, 'rests');
      return;
    }
    if (rect(g.point, centre(this.level.slot), 384, 176)) this.seat(g.part);
    else if (this.bar === g.part) this.seat(-1);
    else this.reject(g.point, 'rests');
  }
}
