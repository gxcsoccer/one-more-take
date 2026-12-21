import { Machine, parts, rim, bellHeight, type Part, type Direction } from '../../sim/hat';
import { clamp, ease } from './pose';
import { Journey } from './journey';
import { Playback, Storyboard } from './storyboard';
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
  | 'clear'
  | 'change'
  | 'return'
  | 'plan'
  | 'flop'
  | 'press'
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
  | 'squeak'
  | 'whistle'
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
  wave: 1 | 2 | 3 = 1;
  score = 0;
  readonly board = new Storyboard();
  playback?: Playback;
  takes = 0;
  journey: Journey;
  private spring = 0;
  private raisedFrom = 0;
  private raising = false;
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
  constructor(private sound: (event: Beat, power?: number) => void = () => {}) {
    this.journey = new Journey(sound);
  }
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
    return (
      this.toy ||
      (this.wave === 1 && (this.playing || this.jumping)) ||
      (this.mode === 'return' && this.journey.active)
    );
  }
  get running() {
    return this.final && this.wave === 1 && (this.mode === 'take' || this.mode === 'attempt');
  }
  get resetting() {
    return this.mode === 'reset' || this.mode === 'clear';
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
    return this.final && this.wave === 1 ? Math.ceil((12 * this.remaining) / takeDuration) : 0;
  }
  get returning() {
    return this.mode === 'return' || this.mode === 'change';
  }
  get lifting() {
    return this.raising;
  }
  get fall() {
    if (this.raising) return this.raisedFrom * (1 - ease((this.time - this.spring) / 0.86));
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
      !this.final &&
      (this.playing ||
        (this.jumping && this.time - this.impact < 1.69 && this.obstacle === this.cue && this.cue !== 'lake'))
    );
  }
  get jumpAge() {
    return this.age - (this.mode === 'want' ? pointTime : 0);
  }
  private clearSet() {
    this.machine.reset();
    this.s = this.machine.read();
    this.landed = this.raising = this.spilling = false;
    this.dropped = this.unlocked = this.rang = this.obstacle = undefined;
    this.sign.fill(0);
    this.lastContact.fill(-100);
    this.impact = this.spray = this.vent = this.jam = this.sneeze = this.frozen = this.chime = -100;
  }
  rehearse() {
    this.clearSet();
    this.enter('want');
  }
  // Restoring a reel starts with its own props, never a saved half-jump.
  restart(wave: 1 | 2 | 3) {
    this.clearSet();
    this.final = true;
    this.wave = wave;
    this.playback = undefined;
    if (wave === 1) this.ready();
    else if (wave === 2) {
      this.journey = new Journey(this.sound);
      this.landed = true;
      this.enter('change');
    } else this.enter('plan');
  }
  record() {
    if (this.mode !== 'plan' || !this.board.ready) return;
    this.clearSet();
    this.takes++;
    this.playback = new Playback(this.board.marks.map((m) => ({ ...m })));
    this.enter('take');
    this.sound('clap');
  }
  press() {
    this.clearSet();
    this.wave = 3;
    this.final = true;
    this.playback = undefined;
    this.enter('press');
  }
  finish() {
    this.enter('wrap');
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
      this.enter('clear');
      this.sound('laugh');
    }
  }
  roll() {
    if (this.mode !== 'ready') return;
    this.enter('take');
    this.sound('clap');
  }
  ask() {
    if (!this.playing || this.final) return;
    this.focus = this.cue;
    this.askAt = Math.max(this.time, (this.unlocked ?? -100) + 1.19, (this.rang ?? -100) + 1.03);
  }
  contact(part: Part, dir: Direction, sustained = false) {
    if (!this.active && !(this.holdingAir && sustained && part === 2 && dir > 0)) return;
    if (this.returning && !this.working(part)) return;
    this.pulse(part, dir, sustained);
  }
  working(part: Part) {
    if (!this.returning) return true;
    const leg = this.journey.leg;
    if (leg === 'lower') return part === 2;
    return part === 3 || (part === 0 && (leg === 'grip' || leg === 'melt'));
  }
  private pulse(part: Part, dir: Direction, sustained: boolean) {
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
      if (((part === 0 && dir < 0) || (part === 4 && dir > 0)) && this.dropped === undefined && !this.returning) {
        this.jam = this.time;
        this.sound('squeak');
      }
      if (part === 2) {
        this.airPressed = dir > 0 && this.playing;
        if (dir < 0) this.sneeze = this.time;
      }
    }
    this.machine.touch(part, dir, sustained);
  }
  private mechanisms(previousLevel: number) {
    // Remove the pressure on either mechanism and its return spring
    // closes it again. Reversing a stroke also works mid-air.
    if (this.raising && this.time - this.spring >= 0.86) this.raising = false;
    if (!this.s.fits && this.dropped !== undefined) {
      this.raisedFrom = this.fall;
      this.dropped = this.unlocked = undefined;
      this.raising = true;
      this.spring = this.time;
      this.sound('tick');
    } else if (this.s.fits && this.dropped === undefined) {
      this.dropped = this.time - 0.43 * Math.sqrt(this.fall);
      this.raising = false;
      this.sound('catch');
    }
    if (this.dropped !== undefined && this.fall === 1 && this.unlocked === undefined) {
      this.unlocked = this.time;
      this.sound('catch');
    }
    if (previousLevel < bellHeight && this.s.level >= bellHeight) {
      this.rang = this.chime = this.time;
      this.sound('chime');
    }
    if (this.s.level < bellHeight) {
      this.spilling = false;
      if (this.rang !== undefined) this.sound('tick');
      this.rang = undefined;
    }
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
    if (this.mode === 'press' || this.mode === 'wrap' || this.mode === 'plan') return;
    if (this.playing || this.jumping) {
      this.playback?.step(dt, (m, held) => this.pulse(m.part, m.dir, held));
    }
    if (this.mode === 'change') {
      this.machine.touch(0, 1, true);
      this.machine.touch(3, -1, true);
      this.machine.touch(2, 1, true);
    }
    const rig = this.returning ? 'return' : this.toy ? 'bench' : this.final ? 'take' : 'rehearsal';
    this.machine.step(dt, this.resetting && this.age >= 0.42, rig);
    const before = this.s;
    this.s = this.machine.read();
    if (before.ice < 1 && this.s.ice === 1) {
      this.frozen = this.time;
      this.sound('freeze');
    }
    if (this.s.steam > 0 && !before.steam) this.sound('hiss');
    if (this.running) this.count(dt);
    // A plate still descending when time expires keeps its momentum.
    if (this.playing || this.jumping || this.toy || this.mode === 'miss' || this.mode === 'ready')
      this.mechanisms(before.level);
    if (this.mode === 'take' && this.playback?.end && this.playback.age > 0.75) {
      this.enter('flop');
      this.sound('miss');
    }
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
        if (!this.beatIndex && this.age >= 1.81) {
          this.beatIndex++;
          this.sound('bow');
        }
        if (this.age > (this.final ? 4.72 : 3.71) && !held) {
          if (!this.final) this.enter('reset');
          else if (this.wave === 1) {
            this.score = this.lamps;
            this.restart(2);
          } else this.press();
        }
        break;
      case 'reset':
      case 'clear':
        if (this.age >= 3.24) {
          const start = this.mode === 'clear';
          this.clearSet();
          if (start) this.enter('want');
          else this.ready();
        }
        break;
      case 'change':
        if (this.age >= 3.02) {
          this.machine.stop(0);
          this.machine.stop(2);
          this.machine.stop(3);
          this.enter('return');
          this.sound('trill');
        }
        break;
      case 'return':
        this.journey.step(dt, this.machine, this.s);
        if (this.journey.leg === 'home' && this.journey.age >= 2.91 && !held) this.restart(3);
        break;
      case 'flop':
        if (!this.beatIndex && this.age > 0.47) {
          this.beatIndex++;
          this.sound('laugh');
        }
        if (this.age >= 3.53) this.restart(3);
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
