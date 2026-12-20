import { M, Elements, dt, ambient, type Box } from '../elements';
import { GridLab, clamp, centre, cell, rect, type Level, type Point, type Grip, type Handle } from './lab';
export interface IceLevel extends Level {
  flame: Box;
  hot: number;
  burner: Point;
  ice: Box;
  cold: number;
  key: Point;
  probe: Point;
}
type Bar = { material: typeof M.Metal | typeof M.Wood; rack: Point };
export interface BridgeLevel extends IceLevel {
  kind: 'bridge';
  bars: Bar[];
  slot: Box;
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
    const { flame, hot, ice, cold } = this.level;
    const f = this.field;
    f.fill(flame, M.Flame, hot);
    // A glass rim retains the melt. The bridge replaces its left contact
    // only while a beam is seated. Lifting it closes the rim again.
    f.fill({ x: ice.x - 1, y: ice.y, w: ice.w + 2, h: ice.h + 1 }, M.Glass);
    f.fill(ice, M.Ice, cold);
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
    this.field.fill(l.flame, M.Flame, l.hot * this.flameFactor);
    this.field.step();
    const b = this.level.ice,
      f = this.field;
    let solid = 0,
      liquid = 0;
    // In this upright block the front rises from the hot base. Retain
    // subcell height at the interface instead of snapping to a full row.
    for (let x = 0; x < b.w; x++) {
      let height = 0;
      for (let y = b.y; y < b.y + b.h; y++) {
        const i = f.at(x + b.x, y);
        if (f.material[i] === M.Ice) {
          const fraction = f.solid(i);
          height += fraction * f.amount[i];
          liquid += (1 - fraction) * f.amount[i];
        } else if (f.material[i] === M.Water) liquid += f.amount[i];
      }
      this.surface[x] = b.y + height;
      solid += height;
    }
    this.liquid = liquid / (b.w * b.h);
    this.solid = solid / (b.w * b.h);
    const lip = 200 - 34 * Math.sqrt(this.liquid);
    const foot = ((Math.max(...this.surface) - b.y) / b.h) * 201;
    // As the foot melts the ice rides the water instead of hanging
    // where it first froze. Its rigid silhouette translates as a whole.
    this.sink = Math.max(0, lip + 6 - foot);
    if (this.won) return true;
    let locks = 0;
    for (let i = 0; i < this.held.length; i++) if (f.material[this.held[i]] === M.Ice) locks++;
    this.locked = locks / this.held.length;

    return locks === 0;
  }
}
export class Bridge extends IceLab<BridgeLevel> {
  readonly racks: Box[];
  bar = -1;
  constructor(level: BridgeLevel) {
    super(level);
    const { bars, slot } = level,
      f = this.field;
    this.racks = bars.map((b) => {
      const r = { ...slot, x: Math.round(b.rack.x / cell - slot.w / 2), y: Math.round(b.rack.y / cell - slot.h / 2) };
      f.fill(r, b.material);
      return r;
    });
    // Show the first trial already in progress. Use the same heat solver
    // on one uniform cross section with its two end temperatures fixed.
    const wood = bars.findIndex((b) => b.material === M.Wood);
    this.seat(wood);
    const strip = new Elements(slot.w + 2, 1, M.Wood);
    strip.put(0, M.Flame, level.hot);
    strip.put(slot.w + 1, M.Freezer, level.cold);
    this.runs[wood].length = 0;
    const tip = 1 + Math.floor(this.probe.x / cell) - slot.x;
    for (let i = 0; i < 6 / dt; i++) {
      strip.step();
      this.record(wood, strip.temperature[tip]);
    }
    for (let y = 0; y < slot.h; y++)
      for (let x = 0; x < slot.w; x++) f.put(f.at(x + slot.x, y + slot.y), M.Wood, strip.temperature[x + 1]);
    this.started = false;
  }
  get probeSites() {
    if (this.bar < 0) return [];
    const b = this.level.slot;
    return [b.x + 4, b.x + b.w - 4].map((x) => ({ x: x * cell, y: centre(b).y }));
  }
  protected observe(id: number) {
    if (this.bar < 0) return;
    const { bars, slot } = this.level;
    if (bars[this.bar].material === M.Wood && id === 1) {
      const start = this.field.at(slot.x + 4, slot.y + Math.floor(slot.h / 2));
      if (this.field.temperature[start] > ambient + 20 && this.reading() < ambient) this.tried.add(this.bar);
    }
    this.compareReading(id, this.reading());
  }
  advance() {
    const released = super.advance();
    if (!released || this.level.bars[this.bar]?.material !== M.Metal) return false;
    // A warm room is not evidence of conduction from the flame. Heat
    // must reach the far face of the metal actually touching the ice.
    const b = this.level.slot,
      f = this.field;
    for (let y = b.y; y < b.y + b.h; y++) {
      const i = f.at(b.x + b.w - 1, y);
      if (f.temperature[i] > ambient && f.temperature[i] > f.temperature[i + 1]) return true;
    }
    return false;
  }
  get comparison(): [number, number] {
    return [this.tried.size, this.racks.length];
  }
  get channel() {
    return this.bar;
  }
  get bonus() {
    return this.tried.size === this.racks.length;
  }
  get hintIcon() {
    return this.bar === -1 ? 'wood' : 'probe';
  }
  guide() {
    if (this.bar === 0) return [this.dial];
    return [this.position(0), centre(this.level.slot)];
  }
  // Use the very same cells on the bench and in the gap. Swapping two
  // beams cannot delete heat, create a second beam or reset the ice.
  seat(index: number) {
    if (this.won || index === this.bar || index < -1 || index >= this.racks.length) return;
    if (this.bar >= 0) this.swapBoxes(this.level.slot, this.racks[this.bar]);
    this.bar = index;
    if (index >= 0) {
      this.swapBoxes(this.level.slot, this.racks[index]);
      if (this.level.bars[index].material === M.Metal) this.tried.add(index);
      if (!this.runs[index].length) this.runs[index].push(this.reading());
      this.started = true;
    }
  }
  box(i: number) {
    return i === this.bar ? this.level.slot : this.racks[i];
  }
  position(i: number): Point {
    if (i === this.bar) return centre(this.level.slot);
    return this.follow(i, this.bar !== -1 ? { x: 512, y: 593 } : this.level.bars[i].rack);
  }

  reading() {
    const { x, y } = this.probe,
      f = this.field;
    for (let i = 0; i < this.racks.length; i++) {
      const p = this.position(i);
      const b = this.box(i),
        u = (x - p.x) / cell + b.w / 2,
        v = (y - p.y) / cell + b.h / 2;
      if (u >= -0.3 && u <= b.w + 0.3 && v >= -0.4 && v <= b.h + 0.4) {
        return f.temperature[f.at(b.x + clamp(Math.floor(u), 0, b.w - 1), b.y + clamp(Math.floor(v), 0, b.h - 1))];
      }
    }
    const col = Math.floor(x / cell),
      row = Math.floor(y / cell);
    if (!f.inside(col, row)) return ambient;
    for (const b of this.racks) if (col >= b.x && col < b.x + b.w && row >= b.y && row < b.y + b.h) return ambient;
    // The flame graphic extends above the source's contact face.
    if (Math.hypot((x - 196) / 67, (y - 312) / 104) < 1) return this.level.hot * this.flameFactor;
    return f.temperature[f.at(col, row)];
  }

  pick(p: Point): Handle | undefined {
    for (let i = 0; i < this.racks.length; i++) {
      const from = this.position(i);
      if (rect(p, from, 448, 78)) return [i, from];
    }
  }
  private prior = -1;
  protected press(g: Grip) {
    if (typeof g.part === 'number') this.prior = this.bar;
  }
  protected cancel(g: Grip) {
    if (typeof g.part === 'number') this.seat(this.prior);
  }
  drag(g: Grip) {
    if (typeof g.part !== 'number') return;
    const { x, y } = g.point;
    g.point = { x: clamp(x, 207, 816), y: clamp(y, 144, 733) };
    const c = centre(this.level.slot);
    const resting = this.bar === g.part;
    if (Math.abs(x - c.x) < (resting ? 164 : 136) && Math.abs(y - c.y) < (resting ? 63 : 36)) this.seat(g.part);
    else if (resting) this.seat(-1);
  }

  drop(g: Grip) {
    if (typeof g.part !== 'number') return;
    if (!g.lifted) {
      this.reject(g.start, 'rests');
      return;
    }
    const c = centre(this.level.slot);
    if (Math.abs(g.point.x - c.x) < 192 && Math.abs(g.point.y - c.y) < 88) this.seat(g.part);
    else if (this.prior !== g.part) this.reject(g.point, 'rests');
  }
}
