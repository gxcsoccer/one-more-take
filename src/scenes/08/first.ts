import type { Grip, Loading, Role } from './load';
import { smooth } from '../../sim/van/geometry';
import { empty, rainML } from '../../sim/van/packing';

// On the first truck the driver handles the empty tare and the shutter.
// Derive the child's next move from the actual props, including a refill,
// so a cue cannot point at a prop which has already been put away.
export class FirstVan {
  readonly tap = 1.05;
  readonly release = this.tap + 2.47;
  private pressed?: number;
  private placed?: number;
  private opened = false;
  private full?: number;
  private spill?: number;
  private caught?: { tank: number; hat: number };
  get overflow() {
    return this.c.returning || !this.c.pouring ? this.caught : undefined;
  }
  get catching() {
    return this.spill !== undefined && !this.c.returning;
  }
  private secured?: number;
  private clap?: number;
  private missed?: number;
  private bounce?: number;
  private moveAt = 0;
  private lastRole?: Role;
  constructor(private readonly c: Loading) {}

  get start() {
    return this.pressed === undefined ? Math.min(this.c.clock, this.tap) : this.tap + this.c.clock - this.pressed;
  }
  get solid() {
    return smooth((this.start - this.release) / 0.49);
  }
  get liquid() {
    return this.placed === undefined ? 0 : smooth((this.c.clock - this.placed - 0.57) / 0.62);
  }
  get gas() {
    return this.full === undefined ? 0 : smooth((this.c.clock - this.full - 0.27) / 0.67);
  }
  get mass() {
    if (this.placed === undefined)
      return this.pressed === undefined
        ? this.c.grams
        : Math.round(empty * (1 - smooth((this.c.clock - this.pressed) / 0.43)));
    return Math.round(this.c.grams * smooth((this.c.clock - this.placed) / 0.65));
  }
  get mismatch() {
    return this.missed !== undefined && this.c.clock - this.missed < 3.61;
  }
  get recoil() {
    return this.bounce === undefined ? 0 : 1 - smooth((this.c.time - this.bounce) / 0.64);
  }
  get shutting() {
    return this.clap === undefined ? 0 : this.c.time - this.clap;
  }
  get role(): Role {
    const c = this.c;
    if (this.solid < 1) return 'tare';
    if (!c.boot) return c.turns.red === 0 ? 'red' : 'turn';
    if (c.reading) return 'mark';
    if (!c.wet) return 'jug';
    if (c.air === 'table') return 'bag';
    return c.locked ? 'slate' : 'press';
  }
  get changing() {
    const c = this.c;
    if (this.solid < 1 || this.clap !== undefined) return true;
    if (c.boot && (!this.opened || this.liquid < 1)) return true;
    if (c.pouring && !c.wet) return true;
    if (c.wet && this.gas < 1) return true;
    if (c.locked && (this.secured === undefined || c.time - this.secured < 1.22)) return true;
    return this.recoil > 0;
  }
  get waiting() {
    return Math.max(0, this.c.clock - this.moveAt);
  }
  allows(role: Role) {
    if (role === 'tare' && this.c.loaded) return true;
    if (this.role === 'turn') return role === 'turn' || role === 'red';
    return this.role === role && role !== 'tare' && (role !== 'slate' || this.c.ready);
  }
  place(g: Grip) {
    const c = this.c;
    if (g.role === 'turn' || !g.displaced) {
      if (c.turns.red < 0 && (!g.displaced || g.rotation >= 0.25)) {
        c.turns.red = 0;
        c.sound('hop', 1.23);
      }
    } else if (g.hover === 'slot' && c.turns.red === 0) {
      c.boot = 'red';
      c.weightAt = c.time;
      this.placed = c.clock;
      c.sound('hit', 0.95);
    } else {
      if (g.hover === 'slot') {
        this.missed = c.clock;
        this.bounce = c.time;
      }
      c.reject('fit', g.at, 'slot');
    }
  }
  read() {
    const c = this.c;
    c.firstRead ??= rainML;
    c.read = rainML;
    c.readAt = c.time;
    c.eye = 1;
    c.reading = false;
  }
  roll() {
    this.clap = this.c.time;
  }
  step() {
    const c = this.c;
    if (this.pressed === undefined && c.clock >= this.tap) {
      c.tare();
      this.pressed = c.clock;
    }
    if (this.placed !== undefined && c.clock - this.placed >= 2.05 && !this.opened && !c.refusing) {
      this.opened = true;
      c.reading = true;
      c.level = 0;
      c.sound('grip');
    }
    // The driver keeps the upturned hat and the extra volume in view.
    // Then the tank empties and the service can tops the cylinder up.
    if (c.pouring?.finished && !c.returning && !c.wet) {
      if (this.spill === undefined) {
        this.spill = c.clock;
        this.caught = { tank: Math.round(c.water), hat: Math.round(c.pouring.spilled) };
      }
      if (c.clock - this.spill >= 3.82) c.drain();
    } else this.spill = undefined;
    if (c.wet) this.full ??= c.clock;
    if (c.locked) {
      this.secured ??= c.time;
      if (c.time - this.secured > 0.63 && c.air === 'out') c.stow();
    }
    if (this.clap !== undefined) {
      c.gate = smooth((this.shutting - 0.69) / 1.28);
      if (c.gate === 1 && !c.shut) {
        c.shut = true;
        c.sound('hit', 0.75);
      }
      if (this.shutting >= 2.81) {
        this.clap = undefined;
        c.roll();
      }
    }
    if (this.lastRole !== this.role || c.moving) {
      this.lastRole = this.role;
      this.moveAt = c.clock;
    }
  }
}
