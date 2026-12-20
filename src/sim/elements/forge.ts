import { M, ambient, type Box } from '../elements';
import { IceLab, type IceLevel } from './bridge';
import { cell, centre, rect, near, type Point, type Grip, type Handle } from './lab';

export interface ForgeLevel extends IceLevel {
  kind: 'forge';
  line: Box;
  obstacle?: Box;
  stock: number;
  statue?: Box;
  mats: Point[];
}

export class Forge extends IceLab<ForgeLevel> {
  readonly strokes: Point[][] = [];
  private path?: Point[];
  private last?: Point;
  stock: number;
  damaged = false;
  waxHeat = ambient;
  shield = -1; // direct contact, two mats, or lifted into air
  readonly from: Point;
  readonly to: Point;
  readonly matBox: Box;
  readonly racks: Box[];
  private hot = false;
  private cool = false;
  stop?: Point;
  constructor(level: ForgeLevel) {
    super(level);
    const { line, obstacle, statue, stock } = level,
      f = this.field;
    this.stock = stock;
    const l = line.x,
      r = l + line.w - 1;
    this.from = { x: (l + 1.5) * cell, y: centre(line).y };
    this.to = { x: (r - 0.5) * cell, y: this.from.y };
    this.matBox = { x: 57, y: line.y - 5, w: 30, h: 5 };
    this.racks = level.mats.map((p, i) => {
      const b = { ...this.matBox, x: Math.round(p.x / cell) - 15, y: Math.round(p.y / cell) - 2 };
      f.fill(b, i ? M.Plastic : M.Rubber);
      return b;
    });
    if (obstacle) {
      f.fill(obstacle, M.Stone);
      f.fill({ ...line, w: 3 }, M.Metal);
      f.fill({ ...line, x: r - 2, w: 3 }, M.Metal);
    } else if (statue) {
      f.fill(line, M.Metal);
      f.fill(statue, M.Wax, 18);
      this.strokes.push([this.from, this.to]);
    }
  }
  get bonus() {
    return this.level.statue ? !this.damaged : this.hot && this.cool;
  }
  get observed() {
    return [this.hot, this.cool];
  }
  get waxBase() {
    const a = centre(this.matBox);
    return { x: a.x, y: this.matBox.y * cell + (this.shield < 0 ? 32 : 0) };
  }
  get target() {
    return centre(this.matBox);
  }
  mat(i: number) {
    if (this.grip?.part === i && this.grip.lifted) return this.grip.point;
    return i === this.shield ? this.target : this.level.mats[i];
  }
  get hintIcon() {
    return this.level.statue ? 'rubber-mat' : this.stock ? 'copper-cell' : 'replay';
  }
  guide() {
    if (this.level.statue) return [this.level.mats[0], this.target];
    if (!this.stock || (this.strokes.length && this.idle > 10 && this.temperatureAt(this.to) > 29)) {
      const point = this.hot ? this.to : this.from;
      return [this.dial, { x: point.x + 42, y: point.y - 132 }];
    }
    return [this.from, { x: 301, y: this.from.y }, { x: 364, y: this.from.y + 62 }];
  }
  private temperatureAt(p: Point) {
    const f = this.field;
    return f.temperature[f.at(Math.floor(p.x / cell), Math.floor(p.y / cell))];
  }
  reading() {
    const a = this.level.burner,
      q = this.probe;
    if (rect(q, { x: a.x, y: a.y - 58 }, 100, 125)) return this.level.hot * (1 + this.boost * 0.24);
    return super.reading();
  }
  pick(p: Point): Handle | undefined {
    if (this.level.statue) {
      for (let i = 0; i < 2; i++) if (rect(p, this.mat(i), 212, 62)) return [i, this.mat(i)];
      const base = this.waxBase;
      if (rect(p, { x: base.x, y: base.y - 64 }, 162, 150)) return ['lift', base];
      return;
    }
    if (rect(p, { x: 512, y: 644 }, 400, 85)) return ['pen', p];
    if (p.y > 116 && p.y < 571 && p.x > 125 && p.x < 818) return ['draw', p];
  }
  protected press(g: Grip) {
    this.path = undefined;
    this.last = undefined;
    if (g.part === 'draw') {
      this.started = true;
      this.ink(g.point);
    }
  }
  private stamp(p: Point) {
    const { line, obstacle: b } = this.level;
    if (!b) return;
    const x = p.x / cell,
      y = p.y / cell;
    const blocked =
      x < line.x - 1 ||
      x > line.x + line.w ||
      y < 21 ||
      y > 86 ||
      (x > b.x - 3 && x < b.x + b.w + 3 && y > b.y - 3 && y < b.y + b.h + 3);
    if (blocked) {
      this.reject(p, 'stone-block');
      if (this.path) {
        this.stop = this.path.at(-1);
      }
      this.path = undefined;
      return;
    }
    const f = this.field,
      paint: number[] = [];
    for (let cy = Math.floor(y - 3); cy <= y + 3; cy++)
      for (let cx = Math.floor(x - 3); cx <= x + 3; cx++) {
        if (cx < line.x || cx >= line.x + line.w || (cx + 0.5 - x) ** 2 + (cy + 0.5 - y) ** 2 > 9.4) continue;
        const i = f.at(cx, cy);
        if (f.material[i] === M.Room) paint.push(i);
      }
    if (paint.length > this.stock) {
      this.stock = 0;
      this.reject(p, 'replay');
      this.path = undefined;
      return;
    }
    if (!this.path) {
      this.path = [];
      this.strokes.push(this.path);
    }
    if (this.path.length && !paint.length && near(p, this.path.at(-1)!, 2)) return;
    this.path.push(p);
    for (const i of paint) f.put(i, M.Metal);
    this.stock -= paint.length;
  }
  private ink(to: Point) {
    if (!this.stock) {
      this.reject(to, 'replay');
      return;
    }
    const from = this.last ?? to;
    const n = Math.max(1, Math.ceil(Math.hypot(from.x - to.x, from.y - to.y) / 3.1));
    for (let j = 1; j <= n && this.stock > 0; j++)
      this.stamp({ x: from.x + ((to.x - from.x) * j) / n, y: from.y + ((to.y - from.y) * j) / n });
    this.last = to;
  }
  private swap(i: number) {
    const r = this.racks[i],
      b = this.matBox,
      f = this.field;
    for (let y = 0; y < b.h; y++)
      for (let x = 0; x < b.w; x++) f.swap(f.at(b.x + x, b.y + y), f.at(r.x + x, r.y + y));
  }
  protect(i: number) {
    const b = this.level.statue;
    if (!b || this.damaged || this.shield === i) return;
    if (this.shield === 0 || this.shield === 1) this.swap(this.shield);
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
    if (i === 0 || i === 1) this.swap(i);
    if (i >= 0) this.tried.add(i);
  }
  drag(g: Grip) {
    if (g.part === 'draw' || g.part === 'pen') this.ink(g.point);
    else if (g.part === 'lift') {
      if (g.point.y < this.level.line.y * cell - 20) this.protect(2);
      else if (g.point.y > this.level.line.y * cell - 10) this.protect(-1);
    } else if (typeof g.part === 'number' && this.shield === g.part && !rect(g.point, this.target, 314, 103))
      this.protect(-1);
  }
  drop(g: Grip) {
    if (g.part === 'pen' && !g.lifted) this.reject(g.start, 'copper-cell');
    if (g.part === 'lift' && !g.lifted) this.reject(g.start, 'wax-figure');
    if (typeof g.part !== 'number') return;
    if (this.damaged) {
      this.reject(g.point, 'replay');
      return;
    }
    if (g.lifted && rect(g.point, this.target, 353, 190)) this.protect(g.part);
    else this.reject(g.point, 'wax-figure');
  }
  advance() {
    const done = super.advance();
    const statue = this.level.statue,
      f = this.field;
    if (statue) {
      const base = statue.y + statue.h - 1 - (this.shield < 0 ? 0 : 5);
      let temp = -Infinity;
      for (let x = statue.x; x < statue.x + statue.w; x++) {
        const i = f.at(x, base);
        temp = Math.max(f.temperature[i], temp);
        if (f.material[i] === M.Melt || f.solid(i) < 0.999) this.damaged = true;
      }
      this.waxHeat = temp;
    } else {
      const p = this.probe;
      const v = this.reading();
      if (near(this.from, p, 56) && v > 60) this.hot = true;
      if (near(this.to, p, 56) && v < 51) this.cool = true;
    }
    return done;
  }
}
