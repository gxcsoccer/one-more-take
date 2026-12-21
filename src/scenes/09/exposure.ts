import { smooth, type Plant } from '../../sim/grow';

export const daylight = 60;
export const exposure = 12;
export const nightPrice = 4;
export const interval = exposure / nightPrice;
export const larder = 8;

// The dial and the puffs follow the same payments in moonlight and in heat.
// A fraction of a seed can buy a fraction of its three seconds. Empty the
// corresponding socket before letting the actor sink.
export class Exposure {
  private lastFrame = 0;
  braked = false;
  // The rail covers the same distance in a minute of active play.
  // Use the kit clock instead of accumulating clipped render deltas.
  advanceTo(active: number, held: boolean) {
    const elapsed = Math.max(0, active - this.lastFrame);
    this.lastFrame = active;
    this.braked = held;
    return elapsed;
  }

  pose = -1;
  spent = 0;
  failedAt = -1;
  missed = false;
  burns = 0;
  lastSlot = -1;
  private shortAt = Infinity;
  get staging() {
    return this.pose >= 0;
  }
  get slump() {
    return this.missed ? 1 : this.failedAt < 0 ? 0 : smooth((this.pose - this.failedAt) / 1.28);
  }
  protected start() {
    this.pose = this.spent = 0;
    this.failedAt = -1;
    this.missed = false;
    this.shortAt = Infinity;
  }
  protected burn(p: Plant) {
    const fuel = Math.min(1, p.store);
    if (fuel > 0) {
      this.lastSlot = Math.max(0, Math.ceil(p.store - 1e-6) - 1);
      this.burns++;
      p.store = Math.max(0, p.store - 1);
    }
    return fuel;
  }
  take(p: Plant, seconds: number) {
    if (!this.staging) return;
    this.pose += seconds;
    while (this.spent < nightPrice && this.shortAt === Infinity) {
      // Count the partial interval from the scheduled debit. Using the
      // next rendered frame here could carry a short last seed past 12s.
      const due = 0.58 + this.spent * interval;
      if (this.pose < due) break;
      const paid = this.burn(p);
      if (paid < 1 - 1e-6) this.shortAt = due + paid * Math.min(interval, exposure - due);
      else this.spent++;
    }
    if (this.pose >= this.shortAt) {
      if (this.failedAt < 0) this.failedAt = this.pose;
      if (this.slump < 1) return;
      this.pose = -1;
      this.missed = true;
      return false;
    }
    if (this.pose < exposure) return;
    this.pose = -1;
    return true;
  }
}
