import { clamp, type Point } from '../../sim/van/geometry';
import {
  dt,
  bootFits,
  jugG,
  bootG,
  rainG,
  empty,
  lidded,
  tanks,
  alternate,
  cherry,
  type Tanks,
  limit,
  Rain,
  rainML,
  weigh,
  Wind,
  type Boot,
  type Bay,
  type Target,
} from '../../sim/van/packing';

import { isBay, isTicket, Tickets, type Address, type Ticket } from './tickets';
import { liftJug, readMark, returnToBench } from './measure';
import { Retake } from './retake';
import { Dispatch } from './dispatch';

export type Wave = 1 | 2 | 3;
export type Shot = 'bridge' | 'barrier' | 'over' | 'spill' | 'balloon' | 'snag';
export type Role =
  | Ticket
  | 'notes'
  | 'cab'
  | 'grams'
  | 'pan'
  | 'shelf'
  | Boot
  | 'jug'
  | 'bag'
  | 'valve'
  | 'press'
  | 'tare'
  | 'door'
  | 'slate'
  | 'duck'
  | 'clock'
  | 'sign'
  | Address
  | 'mark'
  | 'table';
export type Cause = 'zero' | 'fit' | 'rim' | 'squeeze' | 'latch' | 'mass' | 'missing' | 'measure' | 'door';
export const smooth = (f: number) => {
  const u = clamp(f);
  return u * u * (3 - 2 * u);
};
export const mix = (a: number, b: number, f: number) => a + (b - a) * f;
export const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export interface Grip {
  role: Role;
  start: Point;
  at: Point;
  from: Point;
  displaced: boolean;
  mark?: number | 'outside';
  hover?: Role;
  stroke: number;
  pinched: boolean;
  level: number;
}
export type Sample = { ml: number; grams: number };
const unset = -1000;
export class Loading {
  time = 0;
  age = 0;
  last = 0;
  story = 0;
  demo?: number;
  first?: number;
  readonly tanks: Tanks;
  readonly booking: Tickets;
  run?: Dispatch;
  glass = false;
  blast = unset;
  honk = unset;
  alarm = unset;
  clockAt = unset;
  signAt = unset;
  wrongAt = unset;
  returned = unset;
  level = 0;
  trial = false;

  struck = unset;
  pumped = unset;
  private airToPress = false;
  retake?: Retake;
  panAt = unset;
  rejectedClap = unset;
  onPan?: Boot;
  firstRead?: number;
  firstPair?: Sample[];

  grip?: Grip;
  private offset = 0;
  turns = { red: -1, copper: 0 };
  boot?: Boot;
  other = false;
  bench?: Point;
  swapped = unset;
  bootSet = unset;
  weightAt = unset;
  flashed = unset;
  flap = unset;
  clapped = unset;
  feedback?: { cause: Cause; at: number; where: Point; part: Role };
  reading = false;
  eye = 0;
  read?: number;
  readAt = unset;
  aimed?: Bay;
  pouring?: Rain;
  landed = unset;
  breeze?: { bay: Bay; start: number; released: number; back?: number; open?: number };
  wind = new Wind();
  air: 'table' | 'out' | 'in' = 'table';
  locked = false;
  pressAt = unset;
  trayAt = unset;
  private rebound = 0;
  samples: Sample[] = [];
  gate = 0;
  shut = false;
  snag = unset;
  shooting?: Shot;
  film = 0;
  previous?: Shot;
  takes: Shot[] = [];
  private remainder = 0;
  constructor(
    readonly sound: (id: string, speed?: number) => void = () => {},
    readonly wave: Wave = 1,
    readonly deal = 0
  ) {
    this.tanks = wave === 1 ? tanks : wave === 3 ? (deal >= 6 ? alternate : lidded) : cherry;
    this.other = wave === 2;
    this.turns.copper = 2;
    if (wave > 1) this.turns.red = 1;
    this.booking = new Tickets(deal);
    this.zero = this.planning;
  }
  get planning() {
    return this.wave === 3;
  }
  get bagBay(): Bay {
    return this.booking.slips.wind === 'tall' ? 0 : 1;
  }
  get wants() {
    return this.demo === undefined && (this.wave !== 1 || this.time >= 10);
  }
  get seated() {
    return !!this.boot && bootFits(this.turns[this.boot] - (this.wave > 1 ? 2 : 0));
  }
  get gesture() {
    // The first call runs even when nobody has touched the table.
    const p = this.first === undefined ? this.story % 19 : this.story;
    return this.wave === 1 && this.wants && !this.moving && !this.reading && p < 7.7 ? p / 1.1 : -1;
  }
  get preview() {
    const f = this.gesture;
    return smooth((f - 3.42) / 0.78) * (1 - smooth((f - 6.34) / 0.66));
  }
  get swapTime() {
    return (this.time - this.swapped) * 0.72;
  }
  get swapping() {
    return this.swapTime < 4.55;
  }
  get held() {
    return this.grip?.role;
  }
  get reflux() {
    return smooth((this.time - this.returned - 0.19) / 1.12);
  }
  get topUp() {
    if (!this.returning || this.pouring!.spilled < 0.001) return 0;
    return smooth((this.time - this.returned - 1.7) / 1.09);
  }
  get cylinder() {
    const r = this.pouring;
    if (!r) return rainML;
    return this.returning ? r.received * this.reflux + r.spilled * this.topUp : r.amount;
  }
  get returning() {
    return this.returned >= 0 && !!this.pouring;
  }
  get wet() {
    return (
      !!this.pouring?.finished && this.water >= rainML - 0.001 && !this.trial && this.read === rainML && !this.returning
    );
  }
  get filling() {
    return !!this.pouring && (!this.pouring.finished || this.returning);
  }
  get water() {
    return (this.pouring?.received ?? 0) * (this.returning ? 1 - this.reflux : 1);
  }
  get flat() {
    return !!this.wind.box && !this.breeze && !this.pumping;
  }
  get pumping() {
    return this.time - this.pumped < 2.96;
  }
  get kick() {
    const u = clamp((this.time - this.pumped - 0.57) / 1.79);
    return Math.sin(u * Math.PI * 3) ** 2;
  }
  get unloading() {
    return !!this.retake;
  }
  get pumpStroke() {
    const p = clamp((this.time - this.pumped - 0.57) / 1.79) * 3;
    return (Math.floor(p) + smooth((p % 1) * 2)) / 3;
  }
  get animatedAir() {
    const a = this.breeze;
    return !!a && (this.time - a.start < 0.72 || a.back !== undefined || a.open !== undefined);
  }
  get moving() {
    return (
      !!this.run ||
      !!this.shooting ||
      this.swapping ||
      this.pumping ||
      this.unloading ||
      this.filling ||
      this.animatedAir ||
      (!this.reading && (this.eye > 0 || this.aimed !== undefined))
    );
  }
  get full() {
    return !!this.boot && this.wet && this.air !== 'table' && !this.glass;
  }
  get closedFit() {
    return this.seated && this.wet && this.air === 'in' && this.locked && !this.glass;
  }
  get loaded() {
    return this.glass || !!this.boot || this.air !== 'table' || this.water > 0.001 || !!this.breeze;
  }
  private onScale(includeBag: boolean) {
    const carried = this.grip?.displaced ? this.grip.role : undefined;
    return weigh(
      true,
      this.boot === carried ? undefined : this.boot,
      this.water,
      !includeBag || (this.air === 'table' && !this.breeze) ? undefined : this.wind,
      this.glass && carried !== 'jug' ? jugG + (this.pouring ? 0 : rainG) : 0
    );
  }
  get payload() {
    return this.onScale(true);
  }
  get zero() {
    return this.offset === empty;
  }
  set zero(correct: boolean) {
    this.offset = correct ? empty : 0;
  }
  tare() {
    this.offset = empty + this.payload;
    this.flashed = this.weightAt = this.time;
    this.sound('wake', 1.31);
  }
  get grams() {
    return this.payload + empty - this.offset;
  }
  private get bagGrams() {
    // All other props and the tare cancel. The notebook records only
    // the change due to the bag, even when the van was already loaded.
    return this.payload - this.onScale(false);
  }
  get panGrams() {
    return this.onPan && !(this.grip?.displaced && this.held === this.onPan) ? bootG[this.onPan] : 0;
  }
  get scaleBusy() {
    return this.planning && !this.run && !this.shooting;
  }
  get panic() {
    return this.grams > limit;
  }
  get ready() {
    return this.canFilm && (this.planning || (this.shut && this.closedFit && this.zero));
  }
  private get canFilm() {
    return (
      (this.planning ? this.booking.ready && !this.booking.notes : this.full && this.wants) &&
      !this.moving &&
      !this.reading
    );
  }
  get obstruction() {
    return this.boot && !this.seated
      ? 0.1916
      : this.air === 'out' && !this.locked
        ? 0.135
        : this.closedFit || (this.full && this.locked)
          ? 1
          : 0.63;
  }
  get goal(): Role {
    if (this.planning)
      return this.booking.notes
        ? 'notes'
        : this.booking.ready
          ? 'slate'
          : this.booking.order.find((k) => !this.booking.slips[k])!;
    if (!this.zero && !this.loaded) return 'tare';
    if (this.shut) return this.panic && this.previous === 'over' ? 'door' : 'slate';
    if (this.glass) return 'jug';
    if (this.payload > limit && this.boot === 'copper') return 'red';
    if (this.pouring && !this.wet) return 'jug';
    if (!this.boot || !this.seated) return this.boot ?? 'red';
    if (this.breeze) return 'bag';
    if (!this.wet) return 'jug';
    if (this.air === 'table') return 'bag';
    if (this.air === 'out') return 'press';
    return 'door';
  }
  reject(cause: Cause, where: Point, part = this.goal) {
    this.feedback = { cause, at: this.time, where, part };
    this.flap = this.time;
    this.sound('miss', 1.1);
  }
  down(role: Role, point: Point, from = point, mark?: number | 'outside') {
    if (role === 'press' && (this.air === 'table' || this.planning || this.shut)) return;
    if (role === 'bag' && (this.air !== 'table' || this.planning)) return;
    if (this.grip || this.moving || (this.reading && role !== 'mark')) return;
    // Keep the same framing under a finger during a repeated opening.
    if (this.first === undefined && this.story >= 19) this.story %= 19;
    this.first ??= this.time;
    this.last = this.time;
    this.feedback = undefined;
    this.grip = {
      role,
      at: point,
      start: point,
      from,
      displaced: false,
      mark,
      pinched: false,
      stroke: this.gate,
      level: this.level,
    };
    if (role === 'pan') this.panAt = this.time;
    if (role === 'duck' || role === 'clock' || role === 'sign' || role === 'cab') {
      this.flap = this.time;
      if (role === 'cab' || role === 'duck') this.honk = this.time;
      if (role === 'clock') this.clockAt = this.time;
      if (role === 'sign') this.signAt = this.time;
      this.sound(role === 'clock' ? 'wake' : 'quack', role === 'duck' ? 1.32 : 0.78);
    } else if (role !== 'table') this.sound('grip', role === 'bag' ? 1.34 : 0.95);
    if ((role === 'bag' || role === 'valve') && this.flat) return;
    if (role === 'bag' && !this.breeze && this.air === 'table') {
      this.wind.press(0.75);
      this.rebound = this.wind.compression;
    }
    if (role === 'press' && !this.locked && this.air === 'out') {
      this.wind.press(0);
      this.samples = [{ ml: this.wind.volume, grams: this.bagGrams }];
    }
  }
  move(at: Point, span: number, hover?: Role) {
    const g = this.grip;
    if (!g) return;
    if (g.role === 'press' && this.air === 'table') return;
    g.at = at;
    if (!g.displaced && dist(g.start, at) < 5) return;
    const dy = at.y - g.start.y,
      dx = at.x - g.start.x;
    if (g.role === 'bag' && !g.displaced && !this.breeze) g.pinched = dy > 0 && dy > Math.abs(dx) * 1.25;
    g.displaced = true;
    g.hover = hover;
    if (g.role === 'mark') {
      this.level = clamp(g.level + dy / Math.max(40, span * 0.095));
      return;
    }
    if (g.role === 'bag' && !this.breeze) {
      if (g.pinched && dy < -8) g.pinched = false;
      if (!g.pinched) {
        this.wind.press(0);
        this.rebound = 0;
      }
    }
    if ((g.role === 'press' && !this.locked) || g.pinched) {
      const target = clamp(dy / Math.max(24, 0.068 * span));
      this.wind.press(target);
      this.rebound = this.wind.compression;
      if (target >= 0.95 && g.role === 'press' && this.struck !== this.time) {
        this.struck = this.time;
        this.sound('hit', 1.29);
      }
    }
    if (g.role === 'door') {
      const f = g.stroke + dy / (span * 0.297);
      this.gate = clamp(f, 0, this.obstruction);
      if (f > this.obstruction && this.obstruction < 1 && this.time - this.snag > 1.1) {
        this.snag = this.time;
        this.sound('hit', 0.82);
      }
    }
  }
  up(cancel = false) {
    const g = this.grip;
    if (!g) return;
    this.grip = undefined;
    this.last = this.time;
    const { role, at, hover } = g;
    if (role === 'press' && this.air === 'table') return;
    if (cancel) {
      if (!this.locked && (role === 'bag' || role === 'press') && !this.breeze) this.bounce();
      if (role === 'mark') this.level = g.level;
      return;
    }
    if (this.flat && (role === 'bag' || role === 'valve')) {
      this.pumped = this.time;
      this.airToPress = g.displaced && hover === 'shelf';
      this.wind.pump(0);
      this.rebound = 0;
      this.sound('hiss', 1.63);
      return;
    }
    if (role === 'slate') {
      if (!g.displaced) this.shoot(at);
      return;
    }
    if (this.planning) {
      if (role === 'notes' || this.booking.notes) this.booking.notes = !this.booking.notes;
      else if (isTicket(role) && g.displaced) {
        this.booking.assign(role, isBay(hover) ? hover : undefined);
        this.sound('clap', 1.08);
      } else if (isTicket(role) || isBay(role)) this.booking.touch(role);
      else this.booking.picked = undefined;
      return;
    }
    if (role === 'mark') return readMark(this, g);
    if (role === 'tare') {
      if (!g.displaced) this.tare();
      return;
    }
    if (role === 'grams') {
      this.weightAt = this.time;
      this.sound('hit', 1.45);
      return;
    }
    if (role === 'pan') {
      this.panAt = this.time;
      this.sound('hit', 1.39);
      if (this.onPan) this.onPan = undefined;
      else this.reject('mass', at, 'red');
      return;
    }
    if (role === 'door') {
      if (this.shut) {
        if (!g.displaced || this.gate < 0.78) this.shut = false;
      } else if (this.obstruction < 1) {
        this.snag = this.time;
        this.gate = this.obstruction;
        const jam = this.boot && !this.seated;
        this.reject(
          jam ? 'fit' : this.air === 'out' ? 'latch' : 'missing',
          at,
          jam ? this.boot : this.air === 'out' ? 'press' : this.goal
        );
      } else if (!g.displaced || this.gate >= 0.79) {
        this.stow();
        this.shut = true;
        this.sound('hit', 0.75);
      }
      return;
    }
    if (role === 'duck') {
      if (this.canSwap) this.offer();
      return;
    }
    if (
      this.shut &&
      (isBay(role) ||
        role === 'shelf' ||
        role === 'press' ||
        role === 'jug' ||
        role === 'valve' ||
        role === this.boot ||
        hover === 'shelf' ||
        isBay(hover))
    ) {
      this.reject('door', at, 'door');
      return;
    }
    if (role === 'red' || role === 'copper') return this.bootUp(g, role);
    if (role === 'jug') return liftJug(this, g);
    if (role === 'valve' || role === 'bag') {
      if (this.breeze) {
        this.drawBack();
        return;
      }
      if (role === 'valve') {
        if (this.air === 'table') this.open(this.pouring?.target === 1 ? 0 : 1);
        else if (this.locked) {
          this.air = 'out';
          this.locked = false;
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
        if (bay === this.pouring?.target) this.reject('squeeze', at, 'shelf');
        else this.open(bay);
      } else this.reject('squeeze', at, 'shelf');
      return;
    }
    if (role === 'press') {
      if (hover === 'table' && g.displaced) {
        this.air = 'table';
        this.locked = false;
        this.trayAt = this.time;
        this.rebound = this.wind.compression;
        this.bounce();
      } else if (this.air === 'in') {
        this.air = 'out';
        this.trayAt = this.time;
        this.sound('grip');
      } else if (this.locked) this.stow();
      else if (
        this.air === 'out' &&
        this.wind.compression >= 0.99 &&
        this.samples[0]?.ml === 400 &&
        this.samples[0].grams === this.bagGrams
      ) {
        this.locked = true;
        this.pressAt = this.time;
        this.samples = [this.samples[0], { ml: this.wind.volume, grams: this.bagGrams }];
        this.firstPair ??= this.samples;
        this.sound('clap', 1.27);
      } else {
        if (!g.displaced) {
          this.wind.press(0.53);
          this.rebound = this.wind.compression;
        }
        this.bounce();
        this.reject('squeeze', at, 'press');
      }
      return;
    }
    if (role === 'tall' || role === 'low') {
      const bay = role === 'low' ? 1 : 0;
      if (this.breeze?.bay === bay) {
        this.breeze.open = this.time;
        this.flap = this.blast = this.time;
        this.sound('hiss', 0.83);
      } else if (this.pouring?.target === bay) this.drain();
      else this.reject('rim', at, 'jug');
    }
    if (role === 'slot' || role === 'shelf')
      this.reject(role === 'slot' ? 'fit' : 'squeeze', at, role === 'slot' ? 'red' : 'bag');
  }
  private slideBag() {
    this.air = 'out';
    this.locked = false;
    this.wind.press(0);
    this.rebound = 0;
    this.samples = [{ ml: this.wind.volume, grams: this.bagGrams }];
    this.weightAt = this.trayAt = this.time;
    this.sound('hit', 1.17);
  }
  private bootUp(g: Grip, role: Boot) {
    if (!g.displaced) {
      this.turns[role]++;
      if (this.boot === role) {
        this.bootSet = this.weightAt = this.time;
        if (!this.seated) this.reject('fit', g.at, role);
      }
      this.sound('hop', 1.23);
    } else if (g.hover === 'pan' || g.hover === 'grams') {
      if (this.boot === role) this.boot = undefined;
      this.onPan = role;
      this.bench = undefined;
      this.weightAt = this.time;
      this.sound('hit', 1.35);
    } else if (g.hover === 'slot') {
      if (this.onPan === role) this.onPan = undefined;
      this.bench = undefined;
      this.boot = role;
      this.bootSet = this.weightAt = this.time;
      if (!this.seated) this.reject('fit', g.at, role);
      else this.sound('hit', 0.95);
    } else if (this.boot === role) {
      this.boot = undefined;
      this.bootSet = this.weightAt = this.time;
    } else if (this.onPan === role) {
      this.onPan = undefined;
      this.weightAt = this.time;
    } else if (g.hover === 'table') {
      if (!this.other) this.bench = { x: g.from.x + g.at.x - g.start.x, y: g.from.y + g.at.y - g.start.y };
      this.sound('hit', 1.24);
    } else this.reject('fit', g.at, 'slot');
  }
  private bounce() {
    this.pressAt = this.time;
    this.sound('hop', 1.48);
  }
  stow() {
    if (this.air === 'in') return;
    this.air = 'in';
    this.trayAt = this.time;
    this.sound('clap', 1.37);
  }
  open(bay: Bay) {
    this.wind.letOut(bay, this.tanks);
    this.breeze = { bay, start: this.time, released: 0 };
    this.sound('hiss', 1.3);
  }
  drawBack() {
    if (!this.breeze) return;
    this.breeze.back = this.time;
    this.sound('hiss', 1.56);
  }
  pour(target: Target, trial = false) {
    this.trial = trial;
    this.pouring = new Rain(target, this.tanks);
    this.returned = this.landed = unset;
    this.sound('stir', 1.14);
  }
  drain() {
    this.glass = false;
    this.returned = this.time;
    this.sound('stir', 1.4);
  }
  private get canSwap() {
    return (
      this.wants &&
      this.boot === 'red' &&
      this.seated &&
      !this.other &&
      !this.shut &&
      !this.moving &&
      !this.breeze &&
      !this.reading &&
      !this.planning &&
      this.story > 7.7
    );
  }
  private offer() {
    this.other = true;
    this.turns.copper = 0;
    this.swapped = this.flap = this.time;
    this.sound('quack', 1.24);
  }
  private shoot(at: Point) {
    this.clapped = this.time;
    this.sound('clap');
    if (!this.canFilm) {
      this.rejectedClap = this.flap = this.time;
      this.reject('missing', at);
      return;
    }
    if (this.planning) {
      this.booking.fault = this.booking.picked = undefined;
      this.run = new Dispatch(this);
    } else this.roll();
  }
  roll() {
    this.shooting = !this.seated
      ? 'snag'
      : !this.locked
        ? 'balloon'
        : !this.shut || !this.closedFit
          ? 'spill'
          : !this.zero
            ? 'barrier'
            : this.payload > limit
              ? 'over'
              : 'bridge';
    this.film = 0;
    this.takes.push(this.shooting);
    this.feedback = undefined;
  }
  private tick() {
    const r = this.pouring;
    if (r && !r.finished) {
      r.tick();
      if (r.finished) {
        this.landed = this.weightAt = this.time;
        if (this.wet) this.sound('wake', 1.17);
        else if (!this.trial || r.spilled > 0.01) {
          this.flap = this.wrongAt = this.time;
          this.sound('quack', 0.76);
        }
      }
    }
    if (this.returning && this.time - this.returned > (r!.spilled > 0.001 ? 3.14 : 1.54)) {
      this.pouring = undefined;
      this.read = undefined;
      this.trial = false;
      this.last = this.time;
    }
    if (this.pumping) {
      this.wind.pump(this.pumpStroke);
      if (this.airToPress && this.time - this.pumped > 2.42) {
        this.airToPress = false;
        this.slideBag();
      }
    }
    const a = this.breeze;
    if (a) {
      if (a.back !== undefined && this.time - a.back > 0.88) {
        this.wind.drawBack();
        this.breeze = undefined;
      } else if (a.open !== undefined) {
        if (this.time - a.open > 0.42 && !a.released) a.released = this.wind.escape();
        if (this.time - a.open > 1.46) {
          this.breeze = undefined;
        }
      }
    }
    if (!this.locked && !a && !this.pumping && this.time - this.pressAt < 0.84) {
      this.wind.press(this.rebound * (1 - smooth((this.time - this.pressAt) / 0.57)));
    }
    if (a || this.time - this.pressAt < 1.25) this.wind.settle();
  }
  private bell = -1;
  private cueDriver() {
    const point = Math.floor(this.gesture);
    if (point === this.bell) return;
    this.bell = point;
    if (point === 0) {
      this.flap = this.honk = this.time;
      this.sound('quack', 0.71);
    } else if (point >= 1) this.sound(point === 5 ? 'wake' : 'quack', [1.1, 1.31, 1.5, 0.83, 0.92, 1.2, 0.63][point]);
  }
  private high = false;
  update(seconds: number, held = false) {
    this.age += seconds;
    // A swipe which starts on the dolly-in belongs to the cylinder too.
    if (this.reading) this.eye = Math.min(1, this.eye + seconds / 0.94);
    if (held || this.grip) return;
    this.time += seconds;
    if (this.panic && !this.high) {
      this.alarm = this.time;
      this.sound('quack', 0.62);
    }
    this.high = this.panic;
    if (this.shooting) {
      const before = this.film;
      this.film += seconds;
      if (this.shooting === 'spill') this.pouring!.tipOver(clamp((this.film - 2.45) / 0.79));
      const hit = this.shooting === 'bridge' ? 4.35 : this.onDock ? 1 : 2.38;
      if (this.shooting !== 'bridge' && !this.onDock) {
        for (const at of [5.44, 6.17, 6.9, 7.63]) if (before < at && this.film >= at) this.sound('wake', 0.68);
      }
      if (before < hit && this.film >= hit) this.sound(this.shooting === 'bridge' ? 'wrap' : 'hit');
      if (before < hit + 0.41 && this.film >= hit + 0.41) this.sound('quack', this.shooting === 'bridge' ? 1.2 : 0.7);
      if (this.shooting !== 'bridge' && this.film > (this.onDock ? 3.84 : 8.42)) {
        this.previous = this.shooting;
        this.shooting = undefined;
        if (this.previous === 'barrier' || this.previous === 'spill') this.retake = new Retake(this, this.previous);
        this.last = this.time;
      }
      return;
    }
    if (this.wants && !this.moving && this.eye === 0) this.story += seconds;
    this.cueDriver();
    if (this.swapping && this.swapTime >= 3.04 && this.boot === 'red') {
      this.boot = 'copper';
      this.weightAt = this.time;
      this.sound('hit', 0.72);
    }
    if (this.canSwap && this.time - Math.max(this.last, this.bootSet) > 1.9 && this.gate < 0.05) this.offer();
    returnToBench(this, seconds);
    this.run?.step();
    this.retake?.step();
    this.gate += ((this.shut ? 1 : 0) - this.gate) * Math.min(1, seconds * 9);
    this.remainder += seconds;
    while (this.remainder >= dt) {
      this.tick();
      this.remainder -= dt;
    }
  }
  get onDock() {
    return this.shooting === 'snag' || this.shooting === 'balloon';
  }
  get arrived() {
    return this.shooting === 'bridge' && this.film > 5.86;
  }
}
