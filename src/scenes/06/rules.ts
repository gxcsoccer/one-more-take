import { Machine, parts, rim, bellHeight, type Part, type Direction } from '../../sim/hat';
import { clamp, ease } from './pose';
export type { Part } from '../../sim/hat';

export type Mode =
  | 'toy'
  | 'want'
  | 'live'
  | 'attempt'
  | 'cross'
  | 'bow'
  | 'reset'
  | 'ready'
  | 'take'
  | 'miss'
  | 'wrap';
export type Need = 'lock' | 'bell' | 'lake' | 'air';
type Obstacle = Exclude<Need, 'air'>;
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
  | 'wrap'
  | 'hiss'
  | 'trill'
  | 'tick'
  | 'chime'
  | 'bump'
  | 'splash';
export const takeDuration = 60;
export const demoStart = 1.05,
  demoContact = demoStart + 1.25;
export const leapTime = 0.82,
  recoil = 0.31,
  returnTime = 0.92,
  pointTime = 1.94;
const soundOf: Beat[] = ['ring', 'column', 'puff', 'freeze', 'ring'];

export class Trick {
  mode: Mode = 'toy';
  readonly machine = new Machine();
  s = this.machine.read();
  time = 0;
  age = 0;
  idle = 0;
  private readonly explored = parts.map(() => 0);
  private first = false;
  private demonstrated = false;
  private beatIndex = 0;
  readonly struck = parts.map(() => -100);
  readonly lastContact = parts.map(() => -100);
  readonly sign = parts.map(() => 0);
  dropped?: number;
  unlocked?: number;
  rang?: number;
  chime = -100;
  landed = false;
  final = false;
  remaining = takeDuration;
  misses = 0;
  spray = -100;
  vent = -100;
  jam = -100;
  sneeze = -100;
  private twist = -100;
  paired = -100;
  private opposite = 0;
  private airPressed = false;
  private spilling = false;
  private waitingAtEdge = false;
  private focus?: Need;
  obstacle?: Obstacle;
  impact = -100;
  askAt = -100;
  frozen = -100;
  constructor(private sound: (event: Beat, power?: number) => void = () => {}) {}
  get toy() {
    return this.mode === 'toy';
  }
  get playing() {
    return this.mode === 'live' || this.mode === 'take';
  }
  get jumping() {
    return this.mode === 'attempt' || this.mode === 'want';
  }
  get holdingAir() {
    return this.mode === 'cross' || this.mode === 'bow';
  }
  get active() {
    return this.toy || this.playing || this.jumping;
  }
  get running() {
    return this.final && (this.mode === 'take' || this.mode === 'attempt');
  }
  get resetting() {
    return this.mode === 'reset';
  }
  get demo() {
    return this.toy && !this.first ? this.time - demoStart : -1;
  }
  get counterweight() {
    return this.toy && this.idle > 1.1 && this.playCount < 3 ? this.opposite : 0;
  }
  get playCount() {
    return this.explored.filter(Boolean).length;
  }
  get discoveries() {
    return this.explored.slice();
  }
  get lamps() {
    return this.final ? Math.ceil((12 * this.remaining) / takeDuration) : 0;
  }
  get fall() {
    if (this.dropped === undefined) return 0;
    const down = clamp((this.time - this.dropped) / 0.43) ** 2;
    return this.resetting ? down * (1 - ease((this.age - 1.08) / 1.13)) : down;
  }
  // The first thing the beak would actually hit, in travel order.
  get blocker(): Obstacle | undefined {
    if (this.s.ice < 1) return 'lake';
    if (this.unlocked === undefined) return 'lock';
    if (this.rang === undefined) return 'bell';
    return undefined;
  }
  get cue(): Need {
    return this.blocker ?? 'air';
  }
  get showingNeed() {
    return (
      this.playing ||
      (this.jumping && this.time - this.impact < 1.69 && this.obstacle === this.cue && this.cue !== 'lake')
    );
  }
  get jumpAge() {
    return this.age - (this.mode === 'want' ? pointTime : 0);
  }
  reshoot() {
    if (this.mode === 'wrap') this.enter('reset');
  }
  private enter(mode: Mode) {
    this.mode = mode;
    this.age = this.idle = this.beatIndex = 0;
    this.focus = undefined;
    this.airPressed = false;
  }
  touch() {
    this.first = true;
    this.idle = 0;
  }
  // Only an actual last finger lifting can change free play into rehearsal.
  lift() {
    if (this.toy && this.playCount >= 3) {
      this.enter('want');
      this.sound('laugh');
    }
  }
  roll() {
    if (this.mode !== 'ready') return;
    this.enter('take');
    this.sound('clap');
  }
  ask() {
    if (!this.playing) return;
    this.focus = this.cue;
    this.askAt = Math.max(this.time, (this.unlocked ?? -100) + 1.19, (this.rang ?? -100) + 1.03);
  }
  contact(part: Part, dir: Direction, sustained = false) {
    if (!this.active && !(this.holdingAir && sustained && part === 2 && dir > 0)) return;
    this.lastContact[part] = this.time;
    if (sustained && this.playing && part === 2 && dir > 0 && !this.blocker) this.airPressed = true;
    if (!sustained) {
      this.touch();
      if (this.toy) {
        const before = this.explored[part];
        this.explored[part] |= dir > 0 ? 1 : 2;
        this.opposite = this.explored[part] === 3 ? 0 : -dir;
        if (before !== 3 && this.explored[part] === 3) {
          this.paired = this.time;
          this.sound('laugh');
        }
      }
      this.sign[part] = dir;
      this.struck[part] = this.time;
      this.sound(part === 3 && dir === 1 ? 'thaw' : soundOf[part], dir);
      if (((part === 0 && dir < 0) || (part === 4 && dir > 0)) && this.dropped === undefined) this.jam = this.time;
      if (part === 2) {
        this.airPressed = dir > 0 && this.playing;
        if (dir < 0) this.sneeze = this.time;
      }
    }
    this.machine.touch(part, dir, sustained);
  }
  private mechanisms(previousLevel: number) {
    // Both catches belong to the set. Either can be tripped first, even
    // before the duck asks. The plate holds the chest open once tripped.
    if (this.dropped === undefined && this.s.fits) {
      this.dropped = this.time;
      this.sound('catch');
    }
    if (this.fall === 1 && this.unlocked === undefined) {
      this.unlocked = this.time;
      this.sound('catch');
    }
    if (previousLevel < bellHeight && this.s.level >= bellHeight) {
      this.rang ??= this.time;
      this.chime = this.time;
      this.sound('chime');
    }
    if (this.s.level < bellHeight) this.spilling = false;
    if (this.s.level >= 21.5 && (!this.spilling || this.time - this.spray > 1.8)) {
      this.spilling = true;
      this.spray = this.time;
      this.sound('hiss');
    }
    if (this.time - this.sneeze < 0.72 && this.time - this.sneeze >= 0.46 && this.twist < this.sneeze) {
      this.twist = this.time;
      this.sound('laugh');
    }
    if (!this.playing) return;
    if (this.cue !== this.focus || (this.time - this.askAt > 5.6 && this.idle > 1.4)) this.ask();
    if (!this.airPressed || this.s.lift < rim - 0.001) return;
    this.vent = this.time;
    this.sound('puff', -1);
    if (this.blocker) this.enter('attempt');
    else this.cross();
  }
  private cross(inFlight = false) {
    this.enter('cross');
    // A second finger can finish a catch before the jump lands. Continue
    // from the fourth footfall and let the mechanism clear the landing.
    this.waitingAtEdge = inFlight;
    if (inFlight) {
      this.age = 0.34 + 4 * 0.31;
      this.beatIndex = 4;
    }
    this.sound('trill');
  }
  private attempt() {
    const t = this.jumpAge;
    if (!this.beatIndex && t >= 0) {
      this.beatIndex++;
      this.sound('hop');
    }
    if (this.beatIndex === 1 && t >= leapTime) {
      this.beatIndex++;
      // An engine that clears a catch while the duck is in flight counts.
      // The introductory, unpowered jump can only reach the near bank.
      this.obstacle = this.blocker;
      if (!this.obstacle && this.mode === 'attempt') {
        this.cross(true);
        return;
      }
      this.impact = this.time;
      if (this.obstacle && this.obstacle !== 'lake') this.askAt = this.time;
      this.sound(this.obstacle === 'lake' ? 'splash' : this.obstacle ? 'bump' : 'hop');
    }
    if (t >= leapTime + recoil + returnTime + 0.39) {
      const follow = this.showingNeed;
      this.enter(this.final ? 'take' : 'live');
      if (follow) this.focus = this.cue;
      else this.ask();
    }
  }
  private ready() {
    this.final = true;
    this.remaining = takeDuration;
    this.enter('ready');
  }
  private count(dt: number) {
    const lights = this.lamps;
    this.remaining = Math.max(0, this.remaining - dt);
    if (this.lamps < lights && this.remaining > 0) this.sound('tick', this.lamps);
    if (this.remaining <= 0) {
      this.misses++;
      this.sound('miss');
      this.enter('miss');
    }
  }
  step(dt: number, held: boolean) {
    this.time += dt;
    this.age += dt;
    this.idle = held ? 0 : this.idle + dt;
    if (this.demo >= demoContact - demoStart && !this.demonstrated) {
      this.demonstrated = true;
      this.machine.touch(2, 1);
      this.struck[2] = this.lastContact[2] = this.time;
      this.sign[2] = 1;
      this.sound('puff');
    }
    this.machine.step(dt, this.resetting && this.age >= 0.55 && this.age < 2.97);
    const before = this.s;
    this.s = this.machine.read();
    if (before.ice < 1 && this.s.ice === 1) {
      this.frozen = this.time;
      this.sound('freeze');
    }
    if (this.running) this.count(dt);
    // A plate still descending when time expires keeps its momentum.
    if (this.active || this.mode === 'miss' || this.mode === 'ready') this.mechanisms(before.level);
    switch (this.mode) {
      case 'attempt':
      case 'want':
        this.attempt();
        break;
      case 'cross':
        if (this.waitingAtEdge && this.time < Math.max(this.unlocked! + 1.36, this.rang! + 1.07)) {
          this.age = 0.34 + 4 * 0.31;
          break;
        }
        this.waitingAtEdge = false;
        if (this.beatIndex < 7 && this.age >= 0.34 + 0.31 * this.beatIndex) this.sound('hop', this.beatIndex++);
        if (this.age >= 3.16) {
          this.landed = true;
          this.sound('trill');
          this.enter('bow');
        }
        break;
      case 'bow':
        if (!this.beatIndex && this.age >= 1.11) {
          this.beatIndex++;
          this.sound('bow');
        }
        if (this.age > (this.final ? 3.25 : 2.65) && !held) {
          this.enter(this.final ? 'wrap' : 'reset');
          if (this.final) this.sound('wrap');
        }
        break;
      case 'reset':
        if (this.age >= 3.18) {
          this.landed = false;
          this.dropped = this.unlocked = this.rang = undefined;
          this.spilling = false;
          this.sign.fill(0);
          this.ready();
        }
        break;
      case 'miss':
        if (!this.beatIndex && this.age > 0.44) {
          this.beatIndex++;
          this.sound('laugh');
        }
        if (this.age >= 3.28) this.ready();
        break;
    }
  }
  response(i: Part) {
    const u = clamp((this.time - this.struck[i]) / 0.71);
    return this.sign[i] * Math.sin(1.34 * Math.PI * u) * (1 - u);
  }
}
