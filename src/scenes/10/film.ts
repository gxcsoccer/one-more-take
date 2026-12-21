import { clamp, dt, ease, type Point } from '../../sim/body';
import { Meal, type Part, type Play, type Beat } from './meal';
import { Show } from './story';
import { closeUp } from './insert';

export type Mode = 'toy' | 'ready' | 'rolling' | 'flash' | 'page' | 'second' | 'plan' | 'auto' | 'press' | 'wrap';
export type Fault = 'missing' | 'teeth' | 'rock' | 'brush' | 'behind' | 'busy' | 'desk' | 'wait' | 'shutter' | 'wet';
export type Brief = 'gold' | 'water';
export const briefs: Brief[] = ['gold', 'water'];
export type Pins = Partial<Record<Brief, Part>>;
export interface Exposure {
  part: Part;
  brief: Brief;
  hit: boolean;
  grains: number;
  number: number;
}
export type Motif = 'cap' | 'clapper' | 'camera' | 'shutter' | 'film' | 'paper' | 'pin' | 'desk' | 'arm' | 'face';
const pulse = (x: number) => (x <= 0 || x >= 1 ? 0 : Math.sin(Math.PI * x));
export class Film {
  mode: Mode = 'toy';
  time = 0;
  age = 0;
  idle = 0;
  // Watching for no forward progress is different from watching for no
  // fingers. A string of wrong taps must not postpone the demonstration.
  private best = -1;
  stalled = 0;
  private track() {
    const m = this.food;
    const progress =
      m.part === 'mouth'
        ? m.eaten
        : m.part === 'gullet'
          ? m.down
          : m.part === 'stomach'
            ? m.stomach.progress
            : m.part === 'small'
              ? m.small.count
              : m.large.count;
    if (progress > this.best) {
      this.best = progress;
      this.stalled = 0;
    } else this.stalled += dt;
  }
  accumulator = 0;
  food: Meal;
  lens: Part = 'mouth';
  wave: 1 | 2 | 3 = 1;
  seen = new Set<Part>();
  first?: Pins;
  pins: Pins = {};
  selected?: Brief;
  moving?: { brief: Brief; at: Point };
  show?: Show;
  pending?: Brief;
  roll: Exposure[] = [];
  shot?: Exposure;
  waste = false;
  burped = false;
  private inspected = false;
  private turn = -10;
  private lastBeat = -10;
  tapped: Partial<Record<Part | Motif, number>> = {};
  fault?: { at: Point; why: Fault; time: number; cause: Part };
  frozen = false;
  press = false;
  snap = -10;
  burst = -10;
  duck = -10;
  lastNeed = -10;
  grab?: Point;
  constructor(readonly sound: Play = () => {}) {
    this.food = new Meal(sound);
  }
  get play() {
    return this.bench || this.filming || this.mode === 'second' || this.mode === 'plan';
  }
  get filming() {
    return this.mode === 'rolling';
  }
  get bench() {
    return this.mode === 'toy' || this.mode === 'ready';
  }
  get slate() {
    return this.mode === 'ready' || this.mode === 'second' || (this.mode === 'plan' && this.complete);
  }
  get complete() {
    return !!(this.pins.gold && this.pins.water);
  }
  get requested() {
    return !this.bench && this.mode !== 'press' && this.mode !== 'wrap';
  }
  get newBite() {
    return ease((this.time - this.turn) / 0.72);
  }
  get hiccup() {
    return this.food.hiccup;
  }
  get hat() {
    return Math.max(
      pulse((this.time - this.duck) / 1.14) * 0.42,
      pulse((this.time - this.burst - 0.26) / 1.91),
      this.food.ended ? pulse((this.food.since - 0.51) / 1.85) * 0.74 : 0
    );
  }
  get wind() {
    return Math.max(pulse((this.time - this.burst) / 1.83), this.hiccup * 0.51);
  }
  get flash() {
    return 1 - ease((this.time - this.snap) / 0.39);
  }
  get request() {
    return Number(this.requested);
  }
  get need() {
    return this.food.part;
  }
  get invitation() {
    if (this.mode !== 'toy' || this.seen.size || this.food.eaten || this.age > this.idle + 0.01) return 0;
    return pulse((this.age - 1.28) / 0.67) + pulse((this.age - 2.22) / 0.6);
  }
  get exposures() {
    return this.roll.length;
  }
  get won() {
    return this.roll.length === 2 && this.roll.every((q) => q.hit);
  }
  get deliveryAge() {
    if (this.mode === 'flash' && this.firstPhoto) return this.age;
    if (this.mode === 'auto' && this.shot?.brief === 'gold' && this.shot.hit) return this.time - this.snap;
    return 0;
  }
  get firstPhoto() {
    return this.wave === 1 && this.shot?.hit === true;
  }
  get direction() {
    return this.wave === 2 ? 'water' : 'gold';
  }
  get lastPrint() {
    return this.roll.at(-1);
  }
  get borrowed() {
    return this.mode === 'plan' || this.mode === 'second';
  }
  tap(item: Part | Motif) {
    this.tapped[item] = this.time;
  }
  discover(item: Part) {
    this.tap(item);
    if (this.bench) this.seen.add(item);
  }
  wobble(item: Part | Motif, duration = 0.48) {
    return pulse((this.time - (this.tapped[item] ?? -10)) / duration);
  }
  enter(mode: Mode) {
    this.mode = mode;
    this.age = this.idle = 0;
    // Offering the slate need not interrupt someone trying the puppet.
    if (mode !== 'ready' || !this.seen.size) this.stalled = 0;
    if (mode === 'rolling') this.best = -1;
    this.fault = undefined;
  }
  touch() {
    this.idle = 0;
    this.fault = undefined;
  }
  choose(part: Part, manual = true) {
    if (this.lens !== part) this.sound('swish');
    this.lens = part;
    this.inspected = manual;
  }
  fresh() {
    this.turn = this.time;
    this.burst = -10;
    this.food = new Meal(this.sound);
    this.best = -1;
    this.choose('mouth', false);
  }
  clear() {
    this.roll = [];
    this.shot = undefined;
    this.pending = undefined;
    this.waste = false;
    this.show = undefined;
    this.frozen = false;
  }
  action() {
    if (!this.slate) return false;
    this.touch();
    this.sound('slate');
    if (this.mode === 'second') {
      // The second plate and the wet remnant belong to the same bite.
      this.choose('large', false);
      this.enter('rolling');
      return true;
    }
    const plan = this.mode === 'plan';
    this.clear();
    if (plan) {
      // The cookie is already held between the puppet's teeth on this slate.
      this.choose('mouth', false);
      this.first ??= { ...this.pins };
      this.selected = undefined;
      this.show = new Show();
      this.enter('auto');
    } else {
      // A pristine biscuit can stay in the jaw when the slate closes.
      if (this.need !== 'mouth' || this.food.eaten || this.food.hiccup || this.food.inTransit) this.fresh();
      else this.choose('mouth', false);
      this.wave = 1;
      this.enter('rolling');
    }
    return true;
  }
  // The editor files one gold negative, whichever exposure earned it.
  // A water outtake rewinds only the last section of that same bite.
  dismiss() {
    if (this.mode !== 'page') return;
    if (this.firstPhoto || (this.wave === 2 && !this.won)) {
      const gold = this.roll.find((p) => p.brief === 'gold' && p.hit)!;
      this.roll = [{ ...gold, number: 1 }];
      if (this.wave === 2) this.food = closeUp('large', this.sound, this.food.chain.wet);
      this.choose('large', false);
      this.wave = 2;
      this.shot = undefined;
      this.waste = false;
      this.enter('second');
      return;
    }
    if (this.won && this.wave === 3) {
      this.enter('press');
      return;
    }
    const next = this.won || this.wave === 3;
    this.clear();
    this.fresh();
    this.wave = next ? 3 : 1;
    this.selected = next && !this.complete ? 'gold' : undefined;
    this.enter(next ? 'plan' : 'ready');
  }
  keepShooting() {
    if (this.mode !== 'page' || this.exposures !== 1 || this.shot?.hit || this.wave !== 1) return;
    this.shot = undefined;
    this.waste = false;
    this.choose(this.need, false);
    this.enter('rolling');
  }
  place(brief: Brief, part: Part) {
    if (this.mode !== 'plan') return;
    this.pins[brief] = part;
    this.stalled = 0;
    this.selected = briefs.find((b) => !this.pins[b]);
    this.choose(part);
    this.tap(part);
    this.sound('paper');
  }
  toyFlash() {
    this.snap = this.time;
    this.sound('click');
    this.duck = this.time;
  }
  expose() {
    if ((!this.filming && !this.pending) || this.frozen || this.exposures >= 2) return;
    const brief = this.pending ?? this.direction;
    this.frozen = true;
    this.pending = undefined;
    const part = this.lens;
    const hit = brief === 'gold' ? part === 'small' && this.food.proof : part === 'large' && this.food.waterProof;
    this.shot = {
      part,
      brief,
      hit,
      grains: brief === 'water' ? (this.food.large?.count ?? 0) : (this.food.small?.count ?? 0),
      number: this.exposures + 1,
    };
    this.roll.push(this.shot);
    this.sound('click');
    return this.shot;
  }
  develop() {
    if (!this.frozen || !this.shot) return;
    this.frozen = false;
    this.snap = this.time;
    if (this.mode !== 'auto') this.finishShot();
  }
  private finishShot() {
    const good = this.firstPhoto || this.won;
    if (this.firstPhoto) this.food.brush(this.food.small.total);
    this.waste = !good && !this.burped;
    if (this.waste) this.burped = true;
    this.enter('flash');
  }
  reject(at: Point, why: Fault, beat: Beat = 'knock') {
    this.fault = { at, why, time: this.time, cause: this.food.part };
    if (this.time - this.lastBeat > 0.12) {
      this.sound(beat);
      this.lastBeat = this.time;
    }
  }
  toy(name: Motif) {
    this.tap(name);
    if (name === 'cap' || name === 'camera') {
      this.duck = this.time;
      this.sound('quack');
    } else this.sound(name === 'clapper' ? 'slate' : name === 'arm' ? 'wind' : 'knock');
  }
  private tick(held: boolean) {
    this.time += dt;
    this.age += dt;
    this.idle = held ? 0 : this.idle + dt;
    if (this.fault && this.time - this.fault.time > 1.71) this.fault = undefined;
    if (this.mode === 'flash') {
      const beat = this.waste ? 1.14 : 0.64;
      if (this.age - dt < beat && this.age >= beat) {
        if (this.waste) {
          this.burst = this.time;
          this.sound('burp');
        } else if (this.won || this.firstPhoto) {
          this.sound('chime');
          this.duck = this.time;
        } else this.sound('wind');
      }
      // The negative already belongs to the player. Finish the crossing
      // on screen and follow the remnant as far as the sleeping wall.
      if (this.firstPhoto && !held && this.need === 'small') {
        if (this.food.readyToPass) this.food.continue();
        this.food.step();
        if (this.need === 'small') return;
        this.choose('large', false);
      }
      const exiting = this.wave === 2 && this.won;
      if (exiting && !held) {
        if (this.food.readyToWrap) this.food.wrap();
        this.food.step();
        if (!this.food.ended || this.food.since < 2.46) return;
      }
      if (!held && this.age > (this.waste ? 3.64 : this.firstPhoto ? 3.85 : 1.63)) {
        this.sound('print');
        this.enter('page');
      }
      return;
    }
    if (this.mode === 'auto') {
      if (this.pending || this.time - this.snap < 0.82) return;
      this.show!.step(this);
      if (!this.pending) this.food.step();
      if (this.food.ended && this.food.since > 2.44) {
        this.finishShot();
      }
      return;
    }
    if (!this.play) return;
    if (this.borrowed) {
      this.stalled += dt;
      return;
    }
    if (this.mode === 'toy' && this.time >= 10 && this.seen.size >= 3 && !held) {
      this.duck = this.time;
      this.sound('bell');
      this.enter('ready');
    }
    const before = this.food.part;
    if (!held) {
      if (this.bench) {
        const m = this.food;
        if (m.readyToPass && m.spent > 2.7) m.continue();
        if (m.left && !m.movingDrop && m.since > 0.94 && m.spent > 2.21) m.wring(false);
        if (m.readyToWrap && m.spent > 2.51) m.wrap();
      }
    }
    this.food.step(held);
    if (this.food.part !== before) {
      if (!this.inspected || this.lens === before || this.wave === 2) this.choose(this.food.part, false);
      this.lastNeed = this.time;
      this.best = -1;
    }
    this.track();
  }
  step(seconds: number, held = false) {
    if (this.frozen) return;
    this.accumulator += clamp(seconds, 0, 0.1);
    while (this.accumulator >= dt - 1e-8) {
      this.accumulator -= dt;
      this.tick(held);
      if (this.pending) break;
    }
  }
}
