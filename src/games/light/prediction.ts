import { dot, arc, glow, type Brush } from '../../kit/sprites';
import type { Run, Symbol } from '../../sim/light/run';
import { distance, type Point } from '../../sim/beam';
import { mark, question } from './badges';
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

export function experiment(c: Brush, p: Run<unknown>, pressed: number, pulse: number) {
  if (p.locked) return;
  const revealed = p.answeredAt !== undefined;
  const since = p.age - (p.answeredAt ?? p.age);
  if (revealed && (since > 1.22 || !p.demonstrated)) return;
  c.save();
  c.lineCap = c.lineJoin = 'round';
  const mint = '#9df8df',
    cream = '#fff1bd',
    coral = '#ff9980';
  if (revealed) c.globalAlpha *= Math.min(1, (1.22 - since) / 0.22);
  const hint = p.asking && (pulse < 0.75 || p.idle >= 6);
  if (hint) {
    const f = reduced.matches ? 0.5 : Math.sin(p.age * 6) ** 2;
    const r = new Path2D();
    r.roundRect(512 - 391, y - 66, 782, 132, 66);
    stroke(c, r, '#ffdb88', 2 + 4 * f);
  }
  {
    const { cause, choices, key, silhouette } = p.prediction,
      n = choices.length;
    const x = place(n, 0).x - 178;
    c.save();
    c.translate(x, y);
    dot(c, '#0f273bf5', 0, 0, 46);
    arc(c, 0, 0, 46, '#7498a6', 1.8);
    if (silhouette) {
      // This is the only view of the future shape until a card is chosen.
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
      const answer = revealed && i === key;
      const tone = answer ? mint : chosen ? (revealed ? coral : '#ffde85') : cream;
      if (answer || chosen || down) glow(c, a.x, y, 94, answer ? '120,255,206' : '255,211,113', answer ? 0.8 : 0.39);
      const radius = down ? 43 : answer ? 53 : 49;
      dot(c, answer ? '#215753' : chosen ? '#153541' : '#0c2033e8', a.x, y, radius);
      c.save();
      if (!chosen && !answer) c.setLineDash([6, 6]);
      arc(c, a.x, y, radius, tone, answer ? 6 : chosen ? 4 : 2);
      c.restore();
      if (s === 'left' || s === 'right') {
        // Each arrow belongs to the dark image on the screen.
        c.save();
        c.translate(a.x, y);
        const screen = new Path2D();
        screen.roundRect(-25, -30, 50, 34, 4);
        c.fillStyle = '#ffedba';
        c.fill(screen);
        c.fillStyle = '#1f2b3b';
        c.fill(new Path2D('M-9 4V-21L-5 -25H6L10 -21V4Z'));
        token(c, s, 0, 21, 1.5, tone);
        c.restore();
      } else token(c, s, a.x, y, down ? 1.7 : 2, tone);
      if (answer || (chosen && revealed)) {
        c.save();
        c.translate(a.x + 37, y + 29);
        dot(c, tone, 0, 0, 16);
        stroke(c, new Path2D(answer ? 'M-7 0L-1 6L8 -6' : 'M-6 6L6 -6M-6 -6L6 6'), '#102338', 3.5);
        c.restore();
      }
    });
  }
  c.restore();
}
