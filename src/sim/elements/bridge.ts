import { Elements, M, ambient, dt, type Box } from '../elements';

export interface Point {
  x: number;
  y: number;
}
export type Bar = { material: typeof M.Metal | typeof M.Wood; rack: Point };
export interface BridgeLevel {
  kind: 'bridge';
  id: number;
  objectives: string[];
  flame: Box;
  hot: number;
  slot: Box;
  bars: Bar[];
  ice: Box;
  cold: number;
  key: Point;
  probe: Point;
  par: number;
}
export const cell = 6.4;
export const centre = (b: Box) => ({ x: cell * (b.x + b.w / 2), y: cell * (b.y + b.h / 2) });
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export type Stars = [boolean, boolean, boolean];
export const near = (p: Point, q: Point, r: number) => Math.hypot(p.x - q.x, p.y - q.y) <= r;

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
type Grip = { part: number | 'probe'; start: Point; from: Point; point: Point; lifted: boolean };

export class Bridge {
  readonly field = new Elements();
  readonly racks: Box[];
  readonly held: number[] = [];
  readonly tried = new Set<number>();
  readonly probe: Point;
  readonly runs: number[][];
  readonly counts: number[];
  // Per-material elapsed contact time gives the two traces a common
  // starting point. Time on the bench is not a probe sample.
  readonly surface: Float64Array;
  liquid = 0;
  wetAt = -1;
  grip?: Grip;
  bar = -1;
  age = 0;
  idle = 0;
  elapsed = 0;
  started = false;
  won?: { stars: Stars; at: number };
  solid = 1;
  locked = 1;
  hint = 0;
  constructor(readonly level: BridgeLevel) {
    const { flame, hot, ice, cold, slot, probe, bars } = level;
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
    this.racks = bars.map((b) => {
      const r = { ...slot, x: Math.round(b.rack.x / cell - slot.w / 2), y: Math.round(b.rack.y / cell - slot.h / 2) };
      f.fill(r, b.material);
      return r;
    });
    this.probe = { ...probe };
    this.runs = bars.map(() => []);
    this.counts = bars.map(() => 0);
    this.surface = new Float64Array(ice.w).fill(ice.y + ice.h);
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
  get dial() {
    return { x: this.probe.x + 139 * Math.sin(0.31), y: this.probe.y - 139 * Math.cos(0.31) };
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
    if (Math.hypot((x - 196) / 67, (y - 312) / 104) < 1) return this.level.hot;
    return f.temperature[f.at(col, row)];
  }
  down(p: Point) {
    if (this.won || this.grip) return false;
    this.idle = 0;
    const dial = this.dial;
    if (
      near(p, dial, 52) ||
      near(p, this.probe, 22) ||
      near(p, { x: (dial.x + this.probe.x) / 2, y: (dial.y + this.probe.y) / 2 }, 34)
    ) {
      const from = { ...this.probe };
      this.grip = { part: 'probe', start: p, from, point: from, lifted: false };
      return true;
    }
    for (let i = 0; i < this.racks.length; i++) {
      const from = this.position(i);
      if (Math.abs(p.x - from.x) <= 224 && Math.abs(p.y - from.y) <= 39) {
        this.grip = { part: i, start: p, from, point: from, lifted: false };
        return true;
      }
    }
    this.hint = this.age + 0.58;
    return false;
  }
  move(p: Point) {
    const g = this.grip;
    if (!g || this.won) return;
    this.idle = 0;
    if (!g.lifted && near(p, g.start, 5)) return;
    g.lifted = true;
    this.started = true;
    const x = g.from.x + p.x - g.start.x,
      y = g.from.y + p.y - g.start.y;
    if (g.part === 'probe') {
      this.probe.x = clamp(x, 18, 929);
      this.probe.y = clamp(y, 190, 739);
      return;
    }
    g.point = { x: clamp(x, 207, 816), y: clamp(y, 144, 733) };
    const c = centre(this.level.slot);
    const resting = this.bar === g.part;
    if (Math.abs(x - c.x) < (resting ? 164 : 136) && Math.abs(y - c.y) < (resting ? 63 : 36)) this.seat(g.part);
    else if (resting) this.seat(-1);
  }
  up(cancel = false) {
    const g = this.grip;
    if (!g) return;
    if (!cancel && g.lifted && g.part !== 'probe') {
      const c = centre(this.level.slot);
      if (Math.abs(g.point.x - c.x) < 192 && Math.abs(g.point.y - c.y) < 88) this.seat(g.part);
      else this.hint = this.age + 0.6;
    }
    this.grip = undefined;
  }
  stars(): Stars {
    return [this.locked === 0, this.tried.size === this.racks.length, this.elapsed <= this.level.par];
  }
  get settled() {
    if (!this.won) return false;
    const t = this.age - this.won.at;
    return t > 2.2 && (this.solid < 0.0001 || t > 8);
  }
  step() {
    this.age += dt;
    if (this.settled) return;
    if (!this.grip) this.idle += dt;
    if (!this.started) return;
    if (!this.won) this.elapsed += dt;
    this.field.step();
    if (this.bar >= 0 && ++this.counts[this.bar] % 8 === 0) {
      const trace = this.runs[this.bar];
      trace.push(this.reading());
      if (trace.length > 180) trace.shift();
    }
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
    if (liquid > 0 && this.wetAt < 0) this.wetAt = this.age;
    if (this.won) return;
    let locks = 0;
    for (let i = 0; i < this.held.length; i++) if (f.material[this.held[i]] === M.Ice) locks++;
    this.locked = locks / this.held.length;
    if (!locks) {
      this.won = { stars: this.stars(), at: this.age };
      this.grip = undefined;
    }
  }
}
