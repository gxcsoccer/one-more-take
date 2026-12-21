import type { guidanceClock } from '../../kit/guidance';
import { clamp, dt, ease, type Point } from '../../sim/body';
import { Meal, pulse, type Part, type Play, type Beat } from './meal';
import { Show } from './story';
import { closeUp, fromMark, mark, type Mark } from './insert';
import { briefs, type Brief, type Pins } from './briefs';
export { briefs, type Brief, type Pins } from './briefs';

export type Mode = 'toy' | 'ready' | 'rolling' | 'flash' | 'page' | 'second' | 'plan' | 'auto' | 'press' | 'wrap';
export type Fault = 'missing' | 'teeth' | 'rock' | 'brush' | 'behind' | 'busy' | 'desk' | 'wait' | 'shutter' | 'wet';
export interface Exposure {
  part: Part;
  brief: Brief;
  hit: boolean;
  grains: number;
  number: number;
  // The left and right windows can be selected in either order.
  slot?: 0 | 1;
}
export type Motif =
  | 'cap'
  | 'clapper'
  | 'camera'
  | 'shutter'
  | 'film'
  | 'paper'
  | 'pin'
  | 'focus'
  | 'desk'
  | 'arm'
  | 'face';
export class Film {
  mode: Mode = 'toy';
  time = 0;
  age = 0;
  private touched = false;
  actionId = 0;
  private pointedAt = -10;
  private raisedAt = -10;
  private raisedOn = -1;
  get showClap() {
    return this.mode === 'ready' && this.actionId === this.raisedOn && this.slateAge >= 0.48;
  }
  get cueAge() {
    return this.stalled - 6.1;
  }
  get slateAge() {
    return this.watched - this.raisedAt;
  }
  get pointAge() {
    return this.watched - this.pointedAt;
  }
  get directing() {
    return this.pointAge < 3.25;
  }
  get sampleVisible() {
    return this.filming || this.mode === 'second' || this.directing;
  }
  get wanted(): Part {
    return this.direction === 'gold' ? 'small' : 'large';
  }
  get onTarget() {
    return this.need === this.wanted && this.lens === this.wanted && !this.food.inTransit && !this.food.ended;
  }
  get shutterLit() {
    return this.filming && this.onTarget && (this.wave === 1 ? this.food.proof : this.food.waterProof);
  }
  private refused = false;
  get shakeHead() {
    const age = this.pointAge;
    if (!this.refused || age >= 1.62) return 0;
    return pulse(age / 1.62) * (Math.sin(age * 13.4) - 0.35);
  }
  pointOut(refused = true) {
    this.pointedAt = this.watched;
    this.refused = refused;
    this.tap('paper');
    this.sound('quack');
    if (this.need === this.wanted && this.lens !== this.need) this.choose(this.need, false);
  }
  // Watching for no forward progress is different from watching for no
  // fingers. A string of wrong taps must not postpone the demonstration.
  private best = -1;
  private travelling = false;
  private readonly started: number;
  private usefulAt = 0;
  get watched() {
    return this.guidance ? this.guidance.time - this.started : this.time;
  }
  get stalled() {
    return this.guidance?.idle ?? this.time - this.usefulAt;
  }
  private progress() {
    this.guidance?.progress();
    this.usefulAt = this.time;
    this.lookAt = -10;
  }
  private track() {
    const m = this.food;
    // Start timing at the child's hand-off. Don't add the duration of
    // the swallowing animation (or slow rendering) to the wait.
    if (m.inTransit && !this.travelling) this.progress();
    this.travelling = m.inTransit;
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
      this.progress();
    }
  }
  accumulator = 0;
  food: Meal;
  start?: Mark;
  lens: Part = 'mouth';
  wave: 1 | 2 | 3 = 1;
  seen = new Set<Part>();
  first?: Pins;
  pins: Pins = {};
  tilted: Pins = {};
  slot: 0 | 1 = 0;
  private openedAt = -10;
  enlarged?: number;
  get zoomAge() {
    return this.time - this.openedAt;
  }
  selected?: Brief;
  moving?: { brief: Brief; at: Point };
  show?: Show;
  pending?: Brief;
  roll: Exposure[] = [];
  shot?: Exposure;
  waste = false;
  burped = false;
  private inspected = false;
  private lookAt = -10;
  private wetAt = -10;
  private turn = -10;
  private lastBeat = -10;
  tapped: Partial<Record<Part | Motif, number>> = {};
  fault?: { at: Point; why: Fault; time: number; cause: Part };
  frozen = false;
  press = false;
  snap = -10;
  burst = -10;
  private cheer = -10;
  lastNeed = -10;
  grab?: Point;
  constructor(
    readonly sound: Play = () => {},
    private guidance?: ReturnType<typeof guidanceClock>
  ) {
    this.started = this.guidance?.time ?? 0;
    this.progress();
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
    return this.food.eaten || this.hiccup > 0 ? 1 : ease((this.time - this.turn - 0.32) / 1.83);
  }
  get slateDrop() {
    return this.bench && this.food.ended ? this.food.since : -1;
  }
  get missedSlide() {
    return this.mode === 'auto' && this.shot && !this.shot.hit && this.time - this.snap < 2.58
      ? this.shot
      : undefined;
  }
  get shrug() {
    if (this.missedSlide) {
      const age = this.time - this.snap;
      return ease(age / 0.33) * (1 - ease((age - 2.13) / 0.45));
    }
    if (!this.food.soggy || this.mode === 'auto') return 0;
    const age = this.time - this.wetAt;
    return ease(age / 0.36) * (1 - 0.65 * ease((age - 2.14) / 0.76));
  }
  get hiccup() {
    return this.food.hiccup;
  }
  get hat() {
    return pulse((this.time - this.cheer) / 1.82) * 0.92;
  }
  get wind() {
    return Math.max(pulse((this.time - this.burst) / 2.88), this.hiccup * 0.51);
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
    if (this.mode !== 'toy' || this.seen.size || this.food.eaten || this.touched) return 0;
    return pulse((this.watched - 1.28) / 0.67) + pulse((this.watched - 2.22) / 0.6);
  }
  get exposures() {
    return this.roll.length;
  }
  get won() {
    return this.roll.length === 2 && this.roll.every((q) => q.hit);
  }
  get deliveryAge() {
    return this.mode === 'flash' && this.firstPhoto ? this.age : 0;
  }
  get waitingPrint() {
    return this.mode === 'flash' && this.enlarged === undefined;
  }
  get printReady() {
    if (this.mode !== 'flash') return false;
    if (this.waste) return this.age >= 5.62;
    if (this.firstPhoto)
      return (
        this.age >= 5.44 &&
        (this.need === 'large' || (this.food.readyToPass && !this.food.loose) || this.food.onWayOut)
      );
    if (this.wave === 2 && this.won) return this.food.ended && this.food.since >= 1.94;
    return this.age >= 0.88;
  }
  openPrint(slot?: number) {
    if (!this.waitingPrint || !this.shot) return;
    const print = this.roll.find((p) => (p.slot ?? p.number - 1) === slot) ?? this.shot;
    this.enlarged = print.slot ?? print.number - 1;
    this.openedAt = this.time;
    this.tap('film');
    this.sound('paper');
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
    if (mode !== 'ready') this.pointedAt = -10;
    if (mode === 'ready') {
      this.raisedAt = this.watched;
      this.raisedOn = this.actionId;
    }
    this.enlarged = undefined;
    this.mode = mode;
    this.age = 0;
    // Offering the slate need not interrupt someone trying the puppet.
    if (mode !== 'ready' || !this.seen.size) this.progress();
    if (mode === 'rolling') this.best = -1;
    this.fault = undefined;
  }
  touch() {
    this.touched = true;
    this.fault = undefined;
  }
  choose(part: Part, manual = true) {
    if (this.lens !== part) this.sound('swish');
    if (manual && (!this.inspected || this.lens === this.need)) this.lookAt = this.stalled;
    this.lens = part;
    this.inspected = manual;
  }
  fresh(feed = false) {
    this.turn = feed ? this.time : -10;
    this.burst = -10;
    this.food = new Meal(this.sound);
    this.travelling = false;
    this.best = -1;
    this.choose('mouth', false);
  }
  clear() {
    this.cheer = -10;
    this.roll = [];
    this.slot = 0;
    this.shot = undefined;
    this.pending = undefined;
    this.waste = false;
    this.show = undefined;
    this.frozen = false;
  }
  rewindStart() {
    if (!this.start || !this.start.chews) return this.fresh(true);
    this.food = fromMark(this.start, this.sound);
    this.choose(this.food.part, false);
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
      this.show = new Show(this.pins.gold!, this.pins.water!);
      this.tilted = {};
      this.enter('auto');
    } else {
      const m = this.food;
      this.start = mark(m);
      if (m.part === 'large' || (m.part === 'small' && m.inTransit)) this.rewindStart();
      else {
        if (m.mouth.lastBite < 0) this.turn = this.time;
        this.choose(m.swallowingNow ? 'gullet' : m.part, false);
      }
      this.wave = 1;
      this.enter('rolling');
    }
    return true;
  }
  rewindGold(chews: number) {
    this.food = closeUp('small', this.sound, chews);
    this.choose('small', false);
  }
  rewindWater(chews: number) {
    this.food = closeUp('large', this.sound, chews);
    this.choose('large', false);
  }
  // The editor files one gold negative, whichever exposure earned it.
  // A water outtake rewinds only the last section of that same bite.
  dismiss() {
    if (this.mode !== 'page') return;
    if (this.firstPhoto || (this.wave === 2 && !this.won)) {
      const gold = this.roll.find((p) => p.brief === 'gold' && p.hit)!;
      this.roll = [{ ...gold, number: 1 }];
      this.slot = gold.slot === 1 ? 0 : 1;
      const retake = this.wave === 2;
      if (retake) this.rewindWater(this.food.eaten);
      else this.choose('large', false);
      this.wave = 2;
      this.shot = undefined;
      this.waste = false;
      this.enter(retake ? 'rolling' : 'second');
      return;
    }
    if (this.won && this.wave === 3) {
      this.enter('press');
      return;
    }
    const next = this.won || this.wave === 3;
    this.clear();
    if (next) this.fresh();
    else this.rewindStart();
    this.wave = next ? 3 : 1;
    this.selected = next && !this.complete ? 'gold' : undefined;
    this.enter(next ? 'plan' : 'rolling');
  }
  keepShooting() {
    if (this.mode !== 'page' || this.exposures !== 1 || this.shot?.hit || this.wave !== 1) return;
    this.slot = this.roll[0].slot === 1 ? 0 : 1;
    this.shot = undefined;
    this.waste = false;
    this.choose(this.need, false);
    this.enter('rolling');
  }
  place(brief: Brief, part: Part) {
    if (this.mode !== 'plan') return;
    if (this.tilted[brief] !== part) delete this.tilted[brief];
    if (this.pins[brief] !== part) this.progress();
    this.pins[brief] = part;
    this.selected = briefs.find((b) => !this.pins[b]);
    this.choose(part);
    this.tap(part);
    this.sound('paper');
  }
  toyFlash() {
    this.snap = this.time;
    this.sound('click');
  }
  expose() {
    if ((!this.filming && !this.pending) || this.frozen || this.exposures >= 2) return;
    // A misplaced manual press asks for directions. A planned camera
    // must still show the result of the child's actual choice.
    if (!this.pending && !this.onTarget) {
      this.pointOut();
      return;
    }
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
      slot: this.mode === 'auto' ? (this.exposures ? 1 : 0) : this.slot,
    };
    this.roll.push(this.shot);
    this.sound('click');
    return this.shot;
  }
  develop() {
    if (!this.frozen || !this.shot) return;
    this.frozen = false;
    this.snap = this.time;
    // Expose first. The negative records only the grains already in
    // the blood. The live bite keeps digesting while the duck delivers it.
    if (this.firstPhoto) this.food.brush(this.food.loose);
    if (this.mode !== 'auto') this.finishShot();
    else if (!this.shot.hit) this.sound('quack');
  }
  private finishShot() {
    const good = this.firstPhoto || this.won;
    if (this.wave === 3) for (const shot of this.roll) if (!shot.hit) this.tilted[shot.brief] = shot.part;
    this.waste = !good && !this.burped;
    if (this.waste) this.burped = true;
    this.enter('flash');
    if (!good && this.wave !== 3) this.pointOut();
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
      this.sound('quack');
    } else this.sound(name === 'clapper' ? 'slate' : name === 'arm' ? 'wind' : 'knock');
  }
  private tick(held: boolean) {
    this.time += dt;
    this.age += dt;
    if (this.fault && this.time - this.fault.time > 1.71) this.fault = undefined;
    if (this.mode === 'flash') {
      const beat = this.waste ? 2.87 : 0.64;
      if (this.age - dt < beat && this.age >= beat) {
        if (this.waste) {
          this.burst = this.time;
          this.sound('burp');
        } else if (this.won || this.firstPhoto) {
          this.sound('chime');
          this.cheer = this.time;
        } else this.sound('wind');
      }
      // The child still decides when to carry the undigested food on.
      if (this.firstPhoto && this.need === 'small') {
        if (!this.waitingPrint && this.printReady && this.food.readyToPass) this.food.continue();
        this.food.step();
        if (this.food.part === 'small') return;
        this.choose('large', false);
      }
      if (this.wave === 2 && this.won) {
        if (this.food.readyToWrap) this.food.wrap();
        this.food.step();
      }
      if (!this.waitingPrint && this.printReady && this.zoomAge >= 1.2 && !held) {
        this.sound('print');
        this.enter('page');
      }
      return;
    }
    if (this.mode === 'auto') {
      if (!this.pending && this.show!.step(this)) this.finishShot();
      return;
    }
    if (!this.play || this.borrowed) return;
    if (this.mode === 'toy' && this.watched >= 10 && this.seen.size >= 3 && !held) {
      this.sound('bell');
      this.enter('ready');
    }
    const before = this.food.part;
    const wet = this.food.soggy;
    const beforeDrop = this.slateDrop;
    this.food.step(held);
    if (!wet && this.food.soggy) {
      this.wetAt = this.time;
      this.sound('quack');
    }
    if (beforeDrop < 0 && this.slateDrop >= 0) this.progress();
    if (beforeDrop < 1.22 && this.slateDrop >= 1.22) {
      this.tap('clapper');
      this.sound('slate');
    }
    if (this.food.part !== before) {
      this.choose(this.food.part, false);
      this.lastNeed = this.time;
      this.best = 0;
    }
    this.track();
    // Looking through the wrong camera must not strand the working
    // lens there when the next demonstration begins.
    if (
      this.inspected &&
      this.lens !== this.need &&
      this.cueAge >= 0 &&
      !this.grab &&
      this.stalled - this.lookAt > 1.48
    )
      this.choose(this.need, false);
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
