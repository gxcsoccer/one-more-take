import { ease, trace, type Gesture, type Organ, type Point } from '../body';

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
