import { Organ, clamp, dt, ease } from '../body';

// Distance along the upright gullet. The moving ring is always behind
// the food. Relaxing the muscle leaves the food where it was.
export class Gullet extends Organ {
  readonly start = 95;
  readonly exit = 480;
  distance = this.start;
  private arrived = -1;
  private waves: { s: number; at: number }[] = [];

  get progress() {
    return (this.distance - this.start) / (this.exit - this.start);
  }
  contract(delta: number) {
    if (this.arrived >= 0) return;
    this.distance = clamp(this.distance + delta * (this.exit - this.start), this.start, this.exit);
    if (this.progress >= 1 - 1e-8) {
      this.distance = this.exit;
      this.arrived = this.age;
    }
    this.waves.push({ s: this.distance - 57, at: this.age });
  }
  tightness(phase: number) {
    const s = this.start + phase * (this.exit - this.start);
    let pressure = 0;
    for (const w of this.waves) {
      const t = this.age - w.at;
      const d = Math.abs(s - w.s) / 52;
      if (d < 1)
        pressure = Math.max(pressure, (1 - ease(d)) * (1 - ease((t - 0.08) / 0.2)) * ease((t + 0.025) / 0.095));
    }
    return pressure;
  }

  protected advance() {
    while (this.waves.length && this.age - this.waves[0].at > 0.28 + dt) this.waves.shift();
    if (this.arrived >= 0 && this.age - this.arrived >= 0.46) this.finish();
  }
}
