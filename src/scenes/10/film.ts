import { clamp, dt, ease, type Point } from '../../sim/body';
import { Meal, type Part, type Play, type Beat } from './meal';
export type Mode = 'toy' | 'ready' | 'rolling' | 'flash' | 'page';
export type Fault = 'missing' | 'teeth' | 'rock' | 'brush' | 'behind' | 'busy' | 'desk' | 'wait' | 'shutter';
export interface Exposure {
  part: Part;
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
  accumulator = 0;
  food: Meal;
  lens: Part = 'mouth';
  private acted = false;
  private demo = false;
  private inspected = false;
  private turn = -10;
  private lastBeat = -10;
  tapped: Partial<Record<Part | Motif, number>> = {};
  fault?: { at: Point; why: Fault; time: number; cause: Part };
  shot?: Exposure;
  exposures = 0;
  frozen = false;
  press = false;
  reload = false;
  snap = -10;
  burst = -10;
  duck = -10;
  lastNeed = -10;
  grab?: Point;
  get play() {
    return this.mode === 'toy' || this.mode === 'ready' || this.mode === 'rolling';
  }
  get filming() {
    return this.mode === 'rolling';
  }
  get bench() {
    return this.mode === 'toy' || this.mode === 'ready';
  }
  get slate() {
    return this.mode === 'ready';
  }
  get requested() {
    return this.mode !== 'toy';
  }
  get newBite() {
    return ease((this.time - this.turn) / 0.63);
  }
  get hiccup() {
    return this.food.hiccup;
  }
  get hat() {
    return Math.max(pulse((this.time - this.duck) / 1.14) * 0.42, pulse((this.time - this.burst - 0.26) / 1.91));
  }
  get wind() {
    return Math.max(pulse((this.time - this.burst) / 1.83), this.hiccup * 0.51);
  }
  get flash() {
    return 1 - ease((this.time - this.snap) / 0.39);
  }
  get request() {
    return this.mode === 'ready' ? ease(this.age / 0.56) : Number(this.requested);
  }
  get need() {
    return this.food.part;
  }
  get demonstrating() {
    return this.mode === 'toy' && !this.acted && this.age < 2.52;
  }
  constructor(readonly sound: Play = () => {}) {
    this.food = new Meal(sound);
  }
  tap(item: Part | Motif) {
    this.tapped[item] = this.time;
  }
  wobble(item: Part | Motif, duration = 0.48) {
    const elapsed = (this.time - (this.tapped[item] ?? -10)) / duration;
    return pulse(elapsed);
  }
  private enter(mode: Mode) {
    this.mode = mode;
    this.age = 0;
    this.idle = 0;
    this.fault = undefined;
  }
  touch() {
    this.idle = 0;
    this.acted = true;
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
    this.choose('mouth', false);
  }
  action() {
    if (!this.slate) return;
    this.touch();
    if (!this.reload) this.fresh();
    else this.choose(this.food.part, false);
    this.reload = false;
    this.exposures = 0;
    this.shot = undefined;
    this.sound('slate');
    this.enter('rolling');
  }
  // Keep a bad exposure on the proof sheet and resume at the same bite.
  dismiss() {
    if (this.mode !== 'page') return;
    const next = !!this.shot?.hit || this.food.part === 'large' || this.food.onWayOut || this.food.ended;
    if (next) {
      this.fresh();
      this.enter('ready');
    } else if (this.exposures >= 2) {
      this.reload = true;
      this.enter('ready');
    } else {
      this.choose(this.food.part, false);
      this.enter('rolling');
    }
    this.shot = undefined;
  }
  toyFlash() {
    this.snap = this.time;
    this.sound('click');
    this.duck = this.time;
  }
  // One request is on the desk in this reel. Expose exactly what the
  // lens sees, even when the editor wanted a different photograph.
  expose() {
    if (!this.filming || this.frozen) return;
    this.frozen = true;
    this.shot = {
      part: this.lens,
      hit: this.lens === 'small' && this.food.proof,
      grains: this.food.small?.count ?? 0,
      number: ++this.exposures,
    };
    this.sound('click');
    return this.shot;
  }
  develop() {
    if (!this.frozen || !this.shot) return;
    this.frozen = false;
    this.snap = this.time;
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
    } else if (name === 'face') {
      this.burst = this.time;
      this.sound('burp');
    } else this.sound(name === 'clapper' ? 'slate' : name === 'arm' ? 'wind' : 'knock');
  }
  private tick(held: boolean) {
    this.time += dt;
    this.age += dt;
    this.idle = held ? 0 : this.idle + dt;
    if (this.fault && this.time - this.fault.time > 1.71) this.fault = undefined;
    if (this.mode === 'flash') {
      if (this.age - dt < 0.64 && this.age >= 0.64) {
        if (this.shot!.hit) {
          this.sound('chime');
          this.duck = this.time;
        } else {
          this.burst = this.time;
          this.sound('burp');
        }
      }
      if (!held && this.age > (this.shot!.hit ? 1.61 : 3.11)) {
        this.sound('print');
        this.enter('page');
      }
      return;
    }
    if (!this.play) return;
    if (!this.acted && !this.demo && this.time > 1.77 && !held) {
      this.demo = true;
      this.food.chew();
    }
    // An unattended demonstration gets a new whole biscuit. Never
    // take away a bite the child has touched.
    if (this.mode === 'toy' && !this.acted && this.demo && this.time >= 5.1 && this.food.eaten > 0 && !held) {
      this.fresh();
      this.sound('swish');
    }
    if (this.mode === 'toy' && this.age >= 10 && !held) {
      this.sound('bell');
      this.enter('ready');
    }
    const before = this.food.part;
    this.food.step(held);
    if (this.food.part !== before) {
      if (!this.inspected || this.lens === before) this.choose(this.food.part, false);
      this.lastNeed = this.time;
    }
    if (this.food.ended && !held && this.food.since > 2.1) this.fresh();
  }
  step(seconds: number, held = false) {
    if (this.frozen) return;
    this.accumulator += clamp(seconds, 0, 0.1);
    while (this.accumulator >= dt - 1e-8) {
      this.accumulator -= dt;
      this.tick(held);
    }
  }
}
