import { between, clamp, distance, point, type Pair, type Point } from '../body';

export interface Sample extends Point {
  s: number;
  dx: number;
  dy: number;
}

// Approximate the cubic control polygons in the art sheet by short
// chords. Arc length, rather than Bézier t, determines transport speed.
export class Track {
  private readonly knots: { s: number; p: Point }[] = [];
  readonly length: number;
  constructor(points: Pair[], origin: Point = { x: 0, y: 0 }, scale = 1) {
    const q = points.map((pair) => {
      const p = point(pair);
      return { x: origin.x + p.x * scale, y: origin.y + p.y * scale };
    });
    let last = q[0],
      s = 0;
    this.knots.push({ s, p: last });
    for (let i = 0; i + 3 < q.length; i += 3) {
      const [a, b, c, d] = q.slice(i, i + 4);
      const n = Math.max(12, Math.ceil((distance(a, b) + distance(b, c) + distance(c, d)) / 4));
      for (let j = 1; j <= n; j++) {
        const t = j / n;
        const ab = between(a, b, t),
          bc = between(b, c, t),
          cd = between(c, d, t);
        const p = between(between(ab, bc, t), between(bc, cd, t), t);
        const step = distance(last, p);
        if (step < 1e-6) continue;
        s += step;
        this.knots.push({ s, p });
        last = p;
      }
    }
    if (this.knots.length < 2) throw new Error('Empty body path');
    this.length = s;
  }
  at(s: number): Sample {
    s = clamp(s, 0, this.length);
    let i = 0,
      j = this.knots.length - 1;
    while (j - i > 1) {
      const mid = (i + j) >> 1;
      if (this.knots[mid].s > s) j = mid;
      else i = mid;
    }
    const a = this.knots[i],
      b = this.knots[j],
      span = b.s - a.s;
    return { ...between(a.p, b.p, (s - a.s) / span), s, dx: (b.p.x - a.p.x) / span, dy: (b.p.y - a.p.y) / span };
  }
  nearest(q: Point, from = 0, to = this.length): Sample {
    let best = Infinity,
      s = 0;
    for (let i = 1; i < this.knots.length; i++) {
      const a = this.knots[i - 1],
        b = this.knots[i];
      if (a.s > to) break;
      if (b.s < from) continue;
      const x = q.x - a.p.x,
        y = q.y - a.p.y,
        u = b.p.x - a.p.x,
        v = b.p.y - a.p.y;
      const k = clamp(
        (x * u + y * v) / (u * u + v * v),
        Math.max(0, (from - a.s) / (b.s - a.s)),
        Math.min(1, (to - a.s) / (b.s - a.s))
      );
      const d = (x - k * u) ** 2 + (y - k * v) ** 2;
      if (d < best) {
        best = d;
        s = a.s + (b.s - a.s) * k;
      }
    }
    return this.at(s);
  }
}
export function offset(q: Sample, amount: number): Point {
  return { x: q.x - q.dy * amount, y: q.y + q.dx * amount };
}
export function along(q: Sample, amount: number): Point {
  return { x: q.x + q.dx * amount, y: q.y + q.dy * amount };
}
