import { Conductor, span } from './conductor';
import { M, type Field } from '../elements';
import { cell, near, mix, type Point } from './lab';
import type { ForgeLevel } from './forge';

// The preview owns only a centreline and cell indices. A drag never
// mutates the temperature field or spends the available copper.
export class Rod {
  readonly cells = new Set<number>();
  readonly points: Point[] = [];
  readonly invalid: Point[][] = [];
  private readonly end: Point;
  private readonly anchored: boolean;
  private sections?: Map<number, number>;
  private gap?: Point[];
  private last: Point;
  constructor(
    private f: Field,
    private level: ForgeLevel,
    start: Point,
    a: Point,
    b: Point
  ) {
    this.anchored = near(start, a, 49) || near(start, b, 49);
    this.end = near(start, a, 49) ? b : a;
    this.last = this.anchored ? (this.end === b ? a : b) : start;
    this.add(this.last);
  }
  contains(q: Point) {
    const x = Math.floor(q.x / cell),
      y = Math.floor(q.y / cell);
    for (let i = x - 1; i <= x + 1; i++)
      for (let j = y - 1; j <= y + 1; j++) if (this.f.inside(i, j) && this.cells.has(this.f.at(i, j))) return true;
    return near(q, this.points[0], 26) || near(q, this.end, 26);
  }
  nearest(p: Point) {
    let distance = Infinity,
      nearest = p;
    for (const i of this.cells) {
      const q = { x: ((i % this.f.width) + 0.5) * cell, y: (Math.floor(i / this.f.width) + 0.5) * cell };
      const d = Math.hypot(p.x - q.x, p.y - q.y);
      if (d < distance) {
        distance = d;
        nearest = q;
      }
    }
    return nearest;
  }
  private sample(p: Point) {
    const x = p.x / cell,
      y = p.y / cell;
    const { line, stock } = this.level;
    let blocked = !this.anchored || x < line.x - 1 || x > line.x + line.w + 1 || y < 21 || y > 86;
    if (!blocked) {
      for (let row = Math.floor(y - 3); row <= y + 3; row++)
        for (let col = Math.floor(x - 3); col <= x + 3; col++) {
          if (col < line.x || col >= line.x + line.w || (col + 0.5 - x) ** 2 + (row + 0.5 - y) ** 2 > 9.4) continue;
          const i = this.f.at(col, row);
          if (this.f.material[i] === M.Stone) blocked = true;
          else if (this.f.material[i] === M.Room) this.cells.add(i);
        }
    }
    if (blocked || this.cells.size > stock) {
      if (!this.gap) this.invalid.push((this.gap = []));
      this.gap.push(p);
    } else this.gap = undefined;
  }
  add(to: Point) {
    if (this.points.length && near(to, this.last, 0.2)) return;
    const from = this.last;
    const steps = Math.max(1, Math.ceil(Math.hypot(from.x - to.x, from.y - to.y) / 3));
    for (let j = 1; j <= steps; j++)
      this.sample({ x: mix(from.x, to.x, j / steps), y: mix(from.y, to.y, j / steps) });
    this.last = to;
    this.points.push(to);
  }
  // A stroke can start at either end, loop or cross itself. Measure
  // distance along connected copper, not the child's finger travel.
  connect() {
    const f = this.f,
      line = this.level.line;
    const into = new Map<number, number>();
    const queue: number[] = [];
    for (let y = line.y; y < line.y + line.h; y++) {
      const i = f.at(line.x, y);
      queue.push(i);
      into.set(i, 0);
    }
    // At most the small copper stock plus the two end pads.
    for (let q = 0; q < queue.length; q++) {
      const i = queue[q],
        d = into.get(i)!;
      for (let x = -1; x <= 1; x++)
        for (let y = -1; y <= 1; y++) {
          const j = i + x + y * f.width;
          const next = d + (x && y ? Math.SQRT2 : 1);
          if (f.material[j] === M.Metal && next < (into.get(j) ?? Infinity)) {
            into.set(j, next);
            queue.push(j);
          }
        }
    }
    const last = into.get(f.at(line.x + line.w - 1, line.y + Math.floor(line.h / 2)))!;
    const beam = new Conductor((last + 1) / span);
    this.sections = new Map();
    for (const [i, d] of into) this.sections.set(i, Math.min(beam.temperatures.length - 1, Math.round(d)));
    return beam;
  }
  project(beam: Conductor) {
    this.sections?.forEach((x, i) => this.f.put(i, M.Metal, beam.temperatures[x], 1 / this.level.line.h));
  }
  finish(at: Point) {
    if (!near(at, this.end, 49)) return false;
    this.add(this.end);
    return this.invalid.length === 0 && this.cells.size > 0;
  }
}
