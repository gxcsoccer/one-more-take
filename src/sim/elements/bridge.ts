import { M, ambient, type Box } from '../elements';
import { Lab, clamp, centre, cell, rect, type Level, type Point, type Grip, type Handle } from './lab';
export interface IceLevel extends Level {
  flame: Box;
  hot: number;
  burner: Point;
  ice: Box;
  cold: number;
  key: Point;
  probe: Point;
}
export type Bar = { material: typeof M.Metal | typeof M.Wood; rack: Point };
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

export abstract class IceLab<L extends IceLevel = IceLevel> extends Lab<L> {
  readonly held: number[] = [];
  readonly surface: Float64Array;
  // Position of the lowest remaining solid in the foreshortened tray.
  sink = 0;
  liquid = 0;
  wetAt = -1;
  solid = 1;
  locked = 1;
  constructor(level: L) {
    super(level);
    const { flame, hot, ice, cold } = level;
    const f = this.field;
    f.fill(flame, M.Flame, hot);
    // A glass rim retains the melt. The bridge replaces its left contact
    // only while a beam is seated. Lifting it closes the rim again.
    f.fill({ x: ice.x - 1, y: ice.y, w: ice.w + 2, h: ice.h + 1 }, M.Glass);
    f.fill(ice, M.Ice, cold);
    for (let y = ice.y; y < ice.y + ice.h; y++)
      for (let x = ice.x; x < ice.x + ice.w; x++) {
        if (onKey({ x: (x + 0.5) * cell, y: (y + 0.5) * cell }, level.key)) this.held.push(f.at(x, y));
      }

    this.surface = new Float64Array(ice.w).fill(ice.y + ice.h);
  }
  get settled() {
    if (!this.won) return false;
    const t = this.age - this.won.at;
    return t > 2.2 && (this.solid < 0.0001 || t > 8);
  }

  advance() {
    const l = this.level;
    this.field.fill(l.flame, M.Flame, l.hot * (1 + this.boost * 0.24));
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
    if (liquid > 0 && this.wetAt < 0) this.wetAt = this.age;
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
    return [this.level.bars[1].rack, centre(this.level.slot)];
  }
  private swap(rack: Box) {
    const a = this.level.slot,
      f = this.field;
    for (let y = 0; y < a.h; y++)
      for (let x = 0; x < a.w; x++) f.swap(f.at(a.x + x, a.y + y), f.at(rack.x + x, rack.y + y));
  }
  // Use the very same cells on the bench and in the gap. Swapping two
  // beams cannot delete heat, create a second beam or reset the ice.
  seat(index: number) {
    if (this.won || index === this.bar || index < -1 || index >= this.racks.length) return;
    if (this.bar >= 0) this.swap(this.racks[this.bar]);
    this.bar = index;
    if (index >= 0) {
      this.swap(this.racks[index]);
      this.tried.add(index);
      if (!this.runs[index].length) this.runs[index].push(this.reading());
      this.started = true;
    }
  }
  box(i: number) {
    return i === this.bar ? this.level.slot : this.racks[i];
  }
  position(i: number): Point {
    if (i === this.bar) return centre(this.level.slot);
    if (this.grip?.part === i && this.grip.lifted) return this.grip.point;
    if (this.bar !== -1) return { x: 512, y: 593 };
    return this.level.bars[i].rack;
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
    if (Math.hypot((x - 196) / 67, (y - 312) / 104) < 1) return this.level.hot * (1 + this.boost * 0.24);
    return f.temperature[f.at(col, row)];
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
    else this.reject(g.point, 'rests');
  }
}
