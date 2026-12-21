import { nightPrice } from './exposure';
import type { CloseUp } from './take';

// Count only complete seeds. Use the same tolerance as the last debit
// in Exposure.take, including a fractional last segment of the stem.
export function fullSeeds(balance: number) {
  return Math.min(nightPrice, Math.floor(balance + 1e-6));
}
export const warningSeconds = 3.32;
export const printHold = 3;

export class NightMeter {
  private sunset?: number;
  private warning?: number;
  private paper?: number;

  update(c: CloseUp) {
    if (!c.night?.afterDark) return;
    this.sunset ??= c.active;
    if (c.shootable && fullSeeds(c.plant.store) < nightPrice) this.warning ??= c.active;
  }
  covered(c: CloseUp) {
    return (
      c.shootable &&
      fullSeeds(c.plant.store) < nightPrice &&
      (this.warning === undefined || c.active - this.warning < warningSeconds)
    );
  }
  count(c: CloseUp) {
    if (this.sunset === undefined || c.photo !== undefined || c.night?.staging || c.night?.missed) return;
    const age = (c.active - this.sunset) % 15;
    const beat = age / 1.12;
    const slot = beat < nightPrice ? Math.floor(beat) : -1;
    const filled = c.flowerGoal?.filled ?? fullSeeds(c.plant.store);
    const short = filled < nightPrice;
    const covered = this.covered(c);
    return {
      slot,
      filled,
      covered,
      available: slot >= 0 && slot < filled,
      nod: slot < 0 || covered ? 0 : Math.sin(Math.PI * (beat - slot)),
      shake: covered
        ? 0.01 + c.active - (this.warning ?? c.active)
        : short && slot < 0 && age < 8.43
          ? age - nightPrice * 1.12
          : 0,
    };
  }
  // A slow capture must not use up the explanation while the paper
  // is still blank. The failed shot froze its starting balance in bank.
  developed(c: CloseUp) {
    if (c.night?.missed) this.paper ??= c.active;
  }
  receipt(c: CloseUp) {
    if (this.paper === undefined || !c.night?.missed) return;
    const age = c.active - this.paper;
    const filled = fullSeeds(c.night.bank);
    return { age, filled, shown: filled, retry: age >= printHold };
  }
}
