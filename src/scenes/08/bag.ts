import type { Loading, Role, Grip } from './load';
import type { Bay } from '../../sim/van/packing';
import { airML } from '../../sim/van/units';
import { clamp, smooth } from '../../sim/van/geometry';

// Tabletop compression, the roller and the outlet share a single charge.
export class AirBag {
  private struck = -1;
  private rebound = 0;
  private notch = 0;
  private airToPress = false;
  constructor(private readonly c: Loading) {}
  begin(role: Role) {
    const c = this.c;
    if ((role === 'bag' || role === 'valve') && c.flat) return;
    if (role === 'bag' && !c.breeze && c.air === 'table' && !c.lesson) {
      c.wind.press(0.75);
      this.rebound = c.wind.compression;
    }
    if (role === 'press' && !c.locked && c.air === 'out') {
      c.wind.press(this.notch);
      if (!this.notch) c.samples = [{ ml: c.wind.volume, grams: c.bagGrams }];
    }
  }
  drag(g: Grip, dy: number, span: number) {
    const c = this.c;
    if (g.role === 'bag' && !c.breeze) {
      if (g.pinched && dy < -8) g.pinched = false;
      if (!g.pinched) {
        c.wind.press(0);
        this.rebound = 0;
      }
    }
    if ((g.role === 'press' && !c.locked) || g.pinched) {
      const target =
        g.role === 'press' && c.wind.compression === 1
          ? 1
          : clamp(this.notch + dy / Math.max(24, 0.068 * span), this.notch, 1);
      c.wind.press(target);
      this.rebound = c.wind.compression;
      if (target >= 0.95 && g.role === 'press' && this.struck !== c.time) {
        this.struck = c.time;
        c.sound('hit', 1.29);
      }
    }
  }
  pump(g: Grip) {
    const c = this.c;
    c.pumped = c.time;
    this.airToPress = g.displaced && g.hover === 'shelf';
    c.wind.pump(0);
    this.rebound = 0;
    c.sound('hiss', 1.63);
  }
  release(g: Grip) {
    const c = this.c;
    const { role, hover, at } = g;
    if (c.lesson && role === 'bag') {
      // On this first truck the red minus and the bag share a grip.
      if (!g.displaced || hover === 'shelf') this.slideBag();
      else c.reject('squeeze', at, 'shelf');
      return;
    }
    if (role === 'valve' || role === 'bag') {
      if (c.breeze) {
        this.drawBack();
        return;
      }
      if (role === 'valve') {
        if (c.air === 'table') this.open(c.pouring?.target === 1 ? 0 : 1);
        else if (c.locked) {
          this.notch = 0;
          c.air = 'out';
          c.locked = false;
          this.rebound = 1;
          this.bounce();
        }
        return;
      }
      if (g.pinched || !g.displaced) {
        this.bounce();
        return;
      }
      if (hover === 'shelf') {
        this.slideBag();
      } else if (hover === 'tall' || hover === 'low') {
        const bay = hover === 'low' ? 1 : 0;
        if (bay === c.pouring?.target) c.reject('squeeze', at, 'shelf');
        else this.open(bay);
      } else c.reject('squeeze', at, 'shelf');
      return;
    }
    if (role === 'press') {
      // Three broad clicks cover the eight graduations. A drag can
      // still visit each 20 mL mark and finish from any click.
      if (!g.displaced && !c.locked && c.air === 'out') {
        c.wind.press(this.notch + 3 / 8);
        this.notch = this.rebound = c.wind.compression;
        c.sound('hit', 1.05 + this.notch * 0.28);
        if (this.notch < 1) return;
      }
      if (hover === 'table' && g.displaced && !c.lesson) {
        c.air = 'table';
        this.notch = 0;
        c.locked = false;
        c.trayAt = c.time;
        this.rebound = c.wind.compression;
        this.bounce();
      } else if (c.air === 'in') {
        c.air = 'out';
        c.trayAt = c.time;
        c.sound('grip');
      } else if (c.locked) c.stow();
      else if (
        c.air === 'out' &&
        c.wind.compression >= 0.99 &&
        c.samples[0]?.ml === airML &&
        c.samples[0].grams === c.bagGrams
      ) {
        c.locked = true;
        c.pressAt = c.time;
        c.samples = [c.samples[0], { ml: c.wind.volume, grams: c.bagGrams }];
        c.firstPair ??= c.samples;
        c.sound('clap', 1.27);
      } else {
        this.bounce();
        c.reject('squeeze', at, 'press');
      }
      return;
    }
  }
  private slideBag() {
    const c = this.c;
    c.air = 'out';
    c.locked = false;
    this.notch = 0;
    c.wind.press(0);
    this.rebound = 0;
    c.samples = [{ ml: c.wind.volume, grams: c.bagGrams }];
    c.weightAt = c.trayAt = c.time;
    c.sound('hit', 1.17);
  }
  bounce() {
    const c = this.c;
    c.pressAt = c.time;
    c.sound('hop', 1.48);
  }
  private open(bay: Bay) {
    const c = this.c;
    c.wind.letOut(bay, c.tanks);
    c.breeze = { bay, start: c.time, released: 0 };
    c.sound('hiss', 1.3);
  }
  private drawBack() {
    const c = this.c;
    if (!c.breeze) return;
    c.breeze.back = c.time;
    c.sound('hiss', 1.56);
  }
  tick() {
    const c = this.c;
    if (c.pumping) {
      c.wind.pump(c.pumpStroke);
      if (this.airToPress && c.time - c.pumped > 2.42) {
        this.airToPress = false;
        this.slideBag();
      }
    }
    const a = c.breeze;
    if (a) {
      if (a.back !== undefined && c.time - a.back > 0.88) {
        c.wind.drawBack();
        c.breeze = undefined;
      } else if (a.open !== undefined) {
        if (c.time - a.open > 0.42 && !a.released) a.released = c.wind.escape();
        if (c.time - a.open > 1.46) {
          c.breeze = undefined;
        }
      }
    }
    if (!c.locked && !a && !c.pumping && c.time - c.pressAt < 0.84) {
      c.wind.press(this.notch + (this.rebound - this.notch) * (1 - smooth((c.time - c.pressAt) / 0.57)));
    }
    if (a || c.time - c.pressAt < 1.25) c.wind.settle();
  }
}
