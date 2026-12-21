import { Organ, clamp, dt } from '../body';

const turn = 2 * Math.PI;
export class Stomach extends Organ {
  private readonly sectors = 24;
  private readonly swept = new Set<number>();
  private readonly turns = 2;
  private laps = 0;
  private drained = -1;
  flow = 0;
  strain = 0;
  get progress() {
    return clamp((this.laps + this.swept.size / (this.sectors - 2)) / this.turns);
  }
  get smooth() {
    return this.progress >= 1;
  }
  // The rocker rolls the mixture around the wall. Count distinct
  // sectors swept out on each turn, even across multiple strokes.
  stir(d: number) {
    if (this.smooth || Math.abs(d) < 1e-6) return;
    // The first stroke also wets the sector where it starts.
    if (this.flow === 0) this.swept.add(0);
    const phase = (this.flow / turn) * this.sectors;
    const from = Math.floor(phase),
      to = Math.floor(phase + (d / turn) * this.sectors);
    for (let j = from; j !== to; j += Math.sign(d)) {
      const index = (j + (d > 0 ? 1 : 0) + this.sectors) % this.sectors;
      this.swept.add(index);
      if (this.swept.size >= this.sectors - 2) {
        this.swept.clear();
        if (++this.laps === this.turns) break;
      }
    }

    this.flow += d;
    this.strain = clamp(this.strain + Math.abs(d) * 1.7);
  }
  protected advance() {
    this.strain *= Math.exp(-dt * 4);
    if (!this.smooth) return;
    if (this.drained < 0) this.drained = this.age;
    else if (this.age - this.drained >= 2.18) this.finish();
  }
}
