import { dot, arc, glow, type Brush } from '../../kit/sprites';
import type { Run, Symbol } from '../../sim/light/run';
import { distance, type Point } from '../../sim/beam';
import { mark, question } from './badges';
import { blossom } from './flower';
import { Sight } from '../../sim/light/sight';
import { at, path, stroke, type Art } from './art';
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

export function experiment(c: Brush, p: Run<unknown>, pressed: number, pulse: number, art: Art) {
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
    if (p instanceof Sight) {
      c.save();
      c.translate(-151, 0);
      dot(c, '#0f273bf5', 0, 0, 43);
      arc(c, 0, 0, 43, '#ffdf89', 2);
      if (p.promptTool === 'lamp') art.draw(c, 'lamp', 7, -6, 0.21);
      else if (p.promptTool === 'gate') art.draw(c, 'doorway', 0, 20, 0.145);
      else art.draw(c, 'partition', 0, 30, 0.2);
      const from = p.handle(p.promptTool),
        to = p.promptPoint;
      c.save();
      c.translate(36, 26);
      c.rotate(Math.atan2(to.y - from.y, to.x - from.x));
      const arrow = new Path2D('M-15 0H15M5 -9L15 0L5 9');
      stroke(c, arrow, '#0d2436', 9);
      stroke(c, arrow, '#ffdf89', 4);
      c.restore();
      stroke(c, new Path2D('M60 0H87M80 -7L87 0L80 7'), cream, 3);
      c.restore();
    }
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
    } else if (cause === 'card-left') {
      art.draw(c, 'post-opaque', 0, 12, 0.19, 0.2);
      token(c, 'left', 0, 25, 1.5, cream);
    } else if (cause === 'vessel') art.draw(c, 'vessel', 0, 32, 0.408);
    else if (cause === 'sphere') art.draw(c, 'sphere', 0, 0, 0.45);
    else if (cause === 'flower') blossom(c, 0);
    else token(c, cause, 0, -2, 1.84, cream);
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
        screen.roundRect(-31, -32, 62, 42, 5);
        c.fillStyle = '#ffedba';
        c.fill(screen);
        stroke(c, screen, '#926747', 2);
        const shadow = new Path2D('M-8 9V-20L-4 -25H6L9 -21V9Z');
        const dx = s === 'left' ? -13 : 13;
        c.save();
        c.translate(-dx, 0);
        c.fillStyle = '#34415942';
        c.fill(shadow);
        c.translate(dx * 2, 0);
        c.fillStyle = '#10243a';
        c.fill(shadow);
        c.restore();
        token(c, s, 0, 26, 1.7, tone);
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
