import { Organ } from '../body';

export const crossing = 0.16;
export interface Particle {
  pass?: { at: number; entered: boolean };
}

// The glass depicts a straight section of wall. A brush or squeeze
// selects one particle. Count it only when it reaches the blood.
export class Intestine extends Organ {
  readonly particles: Particle[];
  private emptying = -1;
  count = 0;
  constructor(
    readonly water: boolean,
    readonly total: number
  ) {
    super();
    this.particles = Array.from({ length: total }, () => ({}));
  }
  get ending() {
    return this.emptying >= 0;
  }
  get available() {
    return this.particles.filter((q) => !q.pass);
  }
  draw(q: Particle) {
    if (this.ending || q.pass || !this.particles.includes(q)) return false;
    q.pass = { at: this.age, entered: false };
    return true;
  }
  // A reversed squeeze can take the same drop back. A grain that
  // crossed the small intestine always stays on the blood side.
  returnWater(q: Particle) {
    if (!this.water || !q.pass || this.ending || !this.particles.includes(q)) return false;
    if (q.pass.entered) this.count--;
    q.pass = undefined;
    return true;
  }
  leave() {
    if (this.ending || (this.water ? !this.count : this.count !== this.total)) return false;
    this.emptying = this.age;
    return true;
  }
  protected advance() {
    for (const q of this.particles) {
      if (!q.pass || q.pass.entered || this.age - q.pass.at < crossing - 1e-8) continue;
      q.pass.entered = true;
      this.count++;
    }
    if (this.ending && this.age - this.emptying >= 1.66) this.finish();
  }
}
