import { ease, trace, type Gesture, type Organ, type Point } from '../../sim/body';
import { arc, type Art, type Brush } from './art';

export class Demonstration {
  readonly moves: Gesture[];
  readonly end: number;
  cursor?: Point;
  contact = false;
  private index = 0;
  constructor(readonly model: Organ) {
    this.moves = model.demo();
    const last = this.moves.at(-1)!;
    this.end = last.at + last.span + 0.86;
  }
  get fade() {
    return 1 - ease((this.model.age - this.end) / 0.52);
  }
  get done() {
    return this.model.age >= this.end + 0.52;
  }
  step() {
    const p = this.model,
      t = p.age;
    const g = this.moves[this.index];
    if (g) {
      if (t >= g.at) {
        const q = trace(g, t);
        this.cursor = q;
        if (!this.contact) {
          p.down(q);
          this.contact = true;
        } else p.move(q);
        if (t >= g.at + g.span) {
          p.up();
          this.contact = false;
          this.index++;
        }
      } else {
        const previous = this.moves[this.index - 1];
        const next = trace(g, t);
        const start = previous ? trace(previous, Infinity) : { x: next.x + 31, y: next.y + 67 };
        const from = previous ? previous.at + previous.span : 0;
        const k = ease((t - from) / (g.at - from));
        this.cursor = {
          x: start.x + (next.x - start.x) * k,
          y: start.y + (next.y - start.y) * k - 24 * Math.sin(k * Math.PI),
        };
      }
    } else this.cursor = undefined;
    p.step();
  }
}

export function guidance(c: Brush, art: Art, p: Organ, guide?: Demonstration) {
  if (guide) {
    if (guide.cursor) {
      const { x, y } = guide.cursor;
      if (guide.contact) arc(c, x, y, 20, '#ffe89f', 2.5);
      art.draw(c, 'hand', x, y, 1, 1, ease(guide.model.age / 0.2) * 0.89 * guide.fade);
    }
    return;
  }
  if (p.won) return;
  if (p.cue) {
    const { where: q, icon, target, at } = p.cue;
    const k = (p.age - at) / 0.86;
    c.save();
    c.globalAlpha = 1 - ease((k - 0.55) / 0.45);
    arc(c, q.x, q.y, 20 + 14 * ease(k), '#ffad7a', 3);
    if (icon && art.assets[icon]) {
      const x = Math.max(33, Math.min(985, q.x + 43)),
        y = Math.max(105, q.y - 45);
      c.beginPath();
      c.arc(x, y, 26, 0, Math.PI * 2);
      c.fillStyle = '#0c2339e0';
      c.fill();
      art.icon(c, icon, x, y, 40);
    }
    if (target) art.draw(c, 'pulse', target.x, target.y, 0.76 + k, 0.76 + k);
    c.restore();
  }
  if (p.held || p.idle < 10) return;
  const points = p.hint();
  if (!points.length) return;
  const t = (p.idle - 10) % 4;
  if (t < 1) art.draw(c, 'pulse', points[0][0], points[0][1], 0.85 + t, 0.85 + t, 1 - t);
  else if (t < 3.1) {
    const q = trace({ at: 1.25, span: 1.46, points }, t);
    art.draw(c, 'hand', q.x, q.y, 1, 1, 0.76 * ease((t - 1) / 0.26) * (1 - ease((t - 2.82) / 0.25)));
  }
}
