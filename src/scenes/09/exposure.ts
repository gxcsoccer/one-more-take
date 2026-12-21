import { clamp, smooth, type Plant } from '../../sim/grow';

export const daylight = 60;
export const exposure = 12;
export const nightPrice = 4;
export const interval = exposure / nightPrice;
export const larder = 8;

const firstDebit = 0.58;
const journey = 1.34;
const lastArrival = firstDebit + (nightPrice - 1) * interval + journey;

// A fraction of a seed can buy a fraction of its three seconds, but
// only a whole one can light a socket. A paid seed takes time to land.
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
  get arriving() {
    if (!this.staging || !this.spent || this.shortAt !== Infinity) return;
    const slot = this.spent - 1;
    const fraction = (this.pose - firstDebit - slot * interval) / journey;
    if (fraction >= 1) return;
    return { source: this.lastSlot, slot, fraction: clamp(fraction) };
  }
  get litSockets() {
    return this.spent - (this.arriving ? 1 : 0);
  }
  get paper() {
    if (this.litSockets < nightPrice) return 0;
    return this.staging ? smooth((this.pose - lastArrival) / (exposure - lastArrival)) : 1;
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
      // Spend a whole kernel before the small remainder. In a 4.04
      // balance the fourth socket is the first visible donor.
      this.lastSlot = Math.max(0, Math.floor(p.store + 1e-6) - 1);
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
      const due = firstDebit + this.spent * interval;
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
