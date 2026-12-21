import { refill } from './measure';
import type { Loading } from './load';
import { rainML, type Boot, type Target } from '../../sim/van/packing';
import { clamp } from '../../sim/van/geometry';

// A retake uses the same boot, bag and tank the child picked. A spill
// needs fresh rain, a faulty tare needs an empty platform and a reload.
export class Retake {
  private readonly start: number;
  readonly boot: Boot;
  private readonly tank: Target;
  private drained = false;
  private filling = false;
  private cleared = false;
  private pressed = false;
  constructor(
    private readonly c: Loading,
    readonly cause: 'barrier' | 'spill'
  ) {
    this.start = c.time;
    this.boot = c.boot!;
    this.tank = c.pouring!.target;
  }
  get age() {
    return this.c.time - this.start;
  }
  get weighing() {
    return this.cause === 'barrier';
  }
  step() {
    const c = this.c,
      t = this.age;
    if (this.weighing && t > 0.62) c.shut = false;
    if (!this.drained && t >= (this.weighing ? 1.26 : 0.08)) {
      c.drain();
      this.drained = true;
    }
    if (this.weighing) {
      if (!this.cleared && t >= 1.49) {
        c.boot = undefined;
        c.air = 'table';
        c.locked = false;
        c.wind.press(0);
        c.sound('hop', 1.1);
        this.cleared = true;
      }
      if (this.cleared && !c.loaded && t >= 2.94 && !this.pressed) {
        // Release the previous offset, then show the empty van before
        // the driver actually presses the zero button.
        c.zero = false;
        if (t >= 4.83) {
          c.tare();
          this.pressed = true;
        }
      }
    }
    const reload = this.weighing ? 8.04 : refill.end + 0.31;
    if (t < reload || c.returning) return;
    if (!this.filling) {
      c.boot = this.boot;
      c.read = rainML;
      c.pour(this.tank);
      this.filling = true;
    }
    if (this.weighing) {
      if (c.air === 'table') c.air = 'out';
      c.wind.press(clamp((t - reload - 0.68) / 1.41));
      if (!c.locked && t > reload + 2.15) {
        c.locked = true;
        c.pressAt = c.time;
        c.sound('clap', 1.28);
        c.stow();
      }
    }
    if (c.wet && c.locked && t >= reload + 4.79) {
      c.retake = undefined;
      c.last = c.time;
    }
  }
}
