import { dot, arc, glow, type Brush } from '../../kit/sprites';
import type { Run, Symbol } from '../../sim/light/run';
import { distance, type Point } from '../../sim/beam';
import { eye, mark, question } from './badges';
import { at, path, stroke } from './art';
import { reduced } from './feedback';

const gap = 148,
  y = 770;
function place(n: number, i: number) {
  return { x: 512 + (i - (n - 1) / 2) * gap + 95, y };
}
export function guessAt(p: Run<unknown>, q: Point) {
  if (!p.asking) return -1;
  const { choices } = p.prediction;
  return choices.findIndex((_, i) => distance(q, place(choices.length, i)) <= 72);
}
function token(c: Brush, s: Symbol, x: number, y: number, k: number, ink: string) {
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  mark(c, s, ink);
  c.restore();
}

export function experiment(c: Brush, p: Run<unknown>, pressed: number) {
  if (p.result || p.next) return;
  c.save();
  c.lineCap = c.lineJoin = 'round';
  const mint = '#9df8df',
    cream = '#fff1bd',
    coral = '#ff9980';
  if (!p.started) {
    const { cause, choices, key, silhouette } = p.prediction,
      n = choices.length;
    const x = place(n, 0).x - 178;
    c.save();
    c.translate(x, y);
    dot(c, '#0f273bf5', 0, 0, 46);
    arc(c, 0, 0, 46, '#7498a6', 1.8);
    if (silhouette) {
      // Repeat the actual dotted target on the wall, including its lean.
      const points = silhouette.map((q) => at(0, q.x, q.y));
      const xs = points.map((q) => q.x),
        ys = points.map((q) => q.y);
      const mx = (Math.min(...xs) + Math.max(...xs)) / 2,
        my = (Math.min(...ys) + Math.max(...ys)) / 2;
      const k = 57 / Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
      c.save();
      c.setLineDash([4, 4]);
      stroke(c, path(points.map((q) => ({ x: (q.x - mx) * k, y: (q.y - my) * k }))), cream, 3);
      c.restore();
    } else token(c, cause, 0, -2, 1.84, cream);
    dot(c, '#143446', -42, -25, 19);
    arc(c, -42, -25, 18, cream, 1.8);
    c.save();
    c.translate(-42, -25);
    question(c, cream);
    c.restore();
    stroke(c, new Path2D('M65 0H98M89 -9L98 0L89 9'), cream, 3);
    c.restore();
    choices.forEach((s, i) => {
      const a = place(n, i),
        chosen = p.picked === i,
        down = pressed === i;
      const tone = chosen ? (i === key ? mint : coral) : cream;
      if (chosen || down) glow(c, a.x, y, 91, '255,210,106', 0.45);
      const radius = down ? 43 : 49;
      dot(c, chosen ? '#153541' : '#0c2033e8', a.x, y, radius);
      c.save();
      if (!chosen) c.setLineDash([6, 6]);
      arc(c, a.x, y, radius, tone, chosen ? 4 : 2);
      c.restore();
      token(c, s, a.x, y, down ? 1.7 : 2, tone);
      if (chosen) {
        c.save();
        c.translate(a.x + 37, y + 29);
        dot(c, tone, 0, 0, 16);
        stroke(c, new Path2D(i === key ? 'M-7 0L-1 6L8 -6' : 'M-6 6L6 -6M-6 -6L6 6'), '#102338', 3.5);
        c.restore();
      }
    });
  } else {
    const items = p.comparison;
    const sight = p.level.id >= 7,
      spacing = sight ? 144 : 96;
    const cx = 512 - 0.5 * spacing * items.length - (p.level.id === 8 ? 80 : sight ? 18 : 0);
    const r = new Path2D();
    r.roundRect(cx - (sight ? 55 : 47), y - 39, (sight ? 146 : 94) + items.length * spacing, 78, 39);
    c.fillStyle = '#0d2235dc';
    c.fill(r);
    stroke(c, r, '#78afbb4d', 1.8);
    c.save();
    c.translate(cx, y);
    c.scale(1.6, 1.6);
    eye(c, p.compared ? mint : cream);
    c.restore();
    items.forEach((s, i) => {
      const x = cx + spacing * (i + 1),
        hit = p.observed[i],
        ink = hit ? '#0d3741' : cream;
      if (sight) {
        const pill = new Path2D();
        pill.roundRect(x - 58, y - 30, 116, 60, 30);
        c.fillStyle = hit ? mint : '#10263a';
        c.fill(pill);
        stroke(c, pill, hit ? mint : '#7f99a9', 2);
        if (p.level.id === 7) {
          token(c, 'vessel', x - 23, y, 1.16, ink);
          token(c, s, x + 22, y, 1.23, ink);
        } else {
          token(c, s, x - 21, y, 1.2, ink);
          token(c, i ? 'hidden' : 'seen', x + 22, y, 1.23, ink);
        }
      } else {
        dot(c, hit ? mint : '#10263a', x, y, 30);
        arc(c, x, y, 30, hit ? mint : '#7f99a9', 2);
        token(c, s, x, y, 1.26, ink);
      }
      if (!hit && !reduced.matches && p.idle > 6) {
        const age = (p.age % 1.5) / 1.5;
        c.save();
        c.globalAlpha = 1 - age;
        arc(c, x, y, 31 + 12 * age, cream, 2);
        c.restore();
      }
    });
  }
  c.restore();
}
