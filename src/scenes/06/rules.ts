import { connected, cost, empty, read, rim, type Reading, type Track, type Cue, type Direction } from '../../sim/hat';
import { clamp, ease, lerp } from './pose';

export type Part = 0 | 1 | 2 | 3;
export type Mode = 'toy' | 'wind' | 'live' | 'align' | 'miss' | 'cross' | 'bow' | 'wrap';
export type Refusal = 'limits' | 'moving' | 'other' | 'taken' | 'empty';
export type Beat =
  | 'ring'
  | 'column'
  | 'puff'
  | 'freeze'
  | 'thaw'
  | 'catch'
  | 'clap'
  | 'miss'
  | 'hop'
  | 'laugh'
  | 'bow'
  | 'wrap';
const beats: Beat[] = ['ring', 'column', 'puff', 'freeze', 'thaw'];
export const clapAt = 0.51;
export const travel = 0.36;
export const repeat = 1.62;

// An unfinished joint is either approaching its partner, past it, or
// moving away. Judge the measured fit, never the name of a heat source.
function missed(cue: Cue, before: Reading, s: Reading) {
  switch (cue) {
    case 0:
      return s.shoulder > 1 || s.diameter < before.diameter;
    case 1:
      return Math.abs(s.level - s.pin) > Math.abs(before.level - before.pin) || s.level < s.pin - 0.16;
    case 2:
      return s.lift < before.lift || s.lift > rim + 0.026;
    case 3:
      return s.water > before.water;
    case 4:
      return s.water !== 0;
  }
}

export class Trick {
  mode: Mode = 'toy';
  time = 0;
  age = 0;
  idle = 0;
  firstTouch?: number;
  cue: Cue = 0;
  readonly track = empty();
  private from = empty();
  readonly struck = empty().fill(-1000);
  readonly sign = empty();
  private released = false;
  private beatIndex = 0;
  private start = read(empty());
  misses = 0;
  constructor(private sound: (event: Beat, power?: number) => void = () => {}) {}
  get toy() {
    return this.mode === 'toy';
  }
  get active() {
    return this.toy || this.mode === 'live';
  }
  get part(): Part {
    return this.cue === 4 ? 3 : this.cue;
  }
  get lamps() {
    return this.toy ? 12 : Math.max(0, 12 - cost(this.track));
  }
  get current() {
    return read(this.track);
  }
  get fits() {
    return this.mode === 'live' && connected(this.cue, this.current);
  }
  get last() {
    return this.time - this.struck[this.cue];
  }
  touch() {
    this.firstTouch ??= this.time;
    this.idle = 0;
  }
  private enter(mode: Mode) {
    this.mode = mode;
    this.age = this.idle = 0;
    this.beatIndex = 0;
    this.released = false;
  }
  private reset(i: Cue) {
    this.from[i] = this.value(i);
    this.track[i] = 0;
    this.struck[i] = this.time;
    this.sign[i] = 0;
  }
  private value(i: Cue) {
    return lerp(this.from[i], this.track[i], ease((this.time - this.struck[i]) / travel));
  }
  // Independent contacts can move different parts of the toy together.
  // During a take, only the loose joint is reachable.
  impulse(part: Part, dir: Direction): Refusal | undefined {
    if (!this.active) return 'moving';
    if (!this.toy && this.part !== part) return 'other';
    const i = this.toy ? part : this.cue;
    if (Math.abs(this.track[i] + dir) > 3) return 'limits';
    this.touch();
    this.released = false;
    this.from[i] = this.value(i);
    this.track[i] += dir;
    this.sign[i] = dir;
    this.struck[i] = this.time;
    this.sound(beats[i], dir);
  }
  lift() {
    if (this.mode === 'live') this.released = true;
  }
  cancel(before: Track) {
    for (const i of [0, 1, 2, 3, 4] as const) {
      if (before[i] !== this.track[i]) {
        this.reset(i);
        this.track[i] = before[i];
      }
    }
    this.released = false;
  }
  private inspect() {
    this.released = false;
    const s = this.current;
    if (connected(this.cue, s)) {
      this.sound('catch');
      this.enter(this.cue === 3 ? 'cross' : this.cue === 4 ? 'bow' : 'align');
    } else if (missed(this.cue, this.start, s) || Math.abs(this.track[this.cue]) === 3) {
      this.misses++;
      this.sound('miss');
      this.enter('miss');
    }
  }
  // A child can keep a second finger on the glass. Even a finished
  // trick waits for it before changing scene, cue or take.
  step(dt: number, held: boolean) {
    this.time += dt;
    this.idle = held ? 0 : this.idle + dt;
    if (held && !this.active) return;
    this.age += dt;
    if (held) return;
    switch (this.mode) {
      case 'toy':
        if (this.firstTouch === undefined || this.time - this.firstTouch < 10 || this.idle < 0.55) return;
        for (const i of [0, 1, 2, 3] as const) this.reset(i);
        this.enter('wind');
        break;
      case 'wind':
        if (!this.beatIndex && this.age >= clapAt) {
          this.sound('clap');
          this.beatIndex++;
        }
        if (this.age > 1.22) this.enter('live');
        break;
      case 'live':
        if (this.released && this.last >= travel + 0.06) this.inspect();
        break;
      case 'miss':
        if (this.beatIndex === 0 && this.age > 0.48) {
          this.sound('laugh');
          this.beatIndex++;
        }
        if (this.age >= this.missDuration) {
          this.reset(this.cue);
          this.enter('live');
        }
        break;
      case 'cross':
        if (this.beatIndex < 7 && this.age >= 0.19 + 0.31 * this.beatIndex) {
          this.sound('hop', this.beatIndex);
          this.beatIndex++;
        }
        if (this.age < 2.99) return;
        this.advance();
        break;
      case 'align':
        if (this.age >= 0.64) this.advance();
        break;
      case 'bow':
        if (!this.beatIndex) {
          this.beatIndex++;
          this.sound('bow');
        }
        if (this.age > 1.98) {
          this.enter('wrap');
          this.sound('wrap');
        }
        break;
    }
  }
  private advance() {
    this.cue = (this.cue + 1) as Cue;
    this.start = this.current;
    this.enter('live');
  }
  get missDuration() {
    return this.cue < 2 ? 2.95 : 1.47;
  }
  readings() {
    const track = this.track.map((_, i) => this.value(i as Cue)) as Track;
    // The footlights warm the air slightly between rehearsals. A first
    // touch takes over the spring instead of starting a taped answer.
    if (this.firstTouch === undefined) track[2] = 0.58 * (1 - Math.cos(2.7 * this.time));
    return read(track);
  }
  response(i: Cue) {
    const u = clamp((this.time - this.struck[i]) / 0.71);
    return this.sign[i] * Math.sin(1.34 * Math.PI * u) * (1 - u);
  }
}
