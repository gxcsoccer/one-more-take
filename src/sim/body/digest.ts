import { Organ, clamp, dt, ease } from '../body';

export class Mouth extends Organ {
  readonly soft = 6;
  readonly enough = 4;
  chews = 0;
  wet = 0;
  lastBite = -10;
  swallowing = -1;
  private nextBite = false;
  private contacted = false;

  get contact() {
    const t = this.age - this.lastBite;
    return t < 0.1 ? ease(t / 0.1) : 1 - ease((t - 0.1) / 0.14);
  }
  get ready() {
    return this.chews >= this.enough && this.wet >= this.enough - 0.04;
  }

  get amount() {
    return clamp(this.chews / this.soft);
  }

  chew() {
    if (this.swallowing >= 0 || this.chews >= this.soft) return false;
    // A quick second tap queues exactly one more contact.
    if (this.age - this.lastBite < 0.237) this.nextBite = true;
    else {
      this.lastBite = this.age;
      this.contacted = false;
      this.nextBite = false;
    }
    return true;
  }
  swallow() {
    if (!this.ready || this.swallowing >= 0) return false;
    this.swallowing = this.age;
    this.nextBite = false;
    return true;
  }
  protected advance() {
    const t = this.age - this.lastBite;
    if (!this.contacted && this.lastBite >= 0 && t >= 0.1 - 1e-9) {
      this.contacted = true;
      this.chews++;
    }
    if (this.chews >= this.soft) this.nextBite = false;
    if (this.nextBite && t >= 0.24 - 1e-9) this.chew();
    // Saliva reaches the fragments a little after the closing teeth do.
    this.wet = Math.min(this.soft, this.chews, this.wet + dt * 4.8);

    if (this.swallowing >= 0 && this.age - this.swallowing >= 0.64) this.finish();
  }
}
