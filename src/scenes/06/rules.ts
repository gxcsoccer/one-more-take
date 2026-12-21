import type { guidanceClock } from '../../kit/guidance';
import { Machine, parts, rim, bellHeight, whistleCharge, type Part, type Direction } from '../../sim/hat';
import { clamp, ease, secondsPerLamp } from './pose';
import { Journey } from './journey';
import { Playback, Storyboard, target, type Contact, type Mark } from './storyboard';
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
export const takeDuration = 60,
  showReason = 4.15;
export const demoStart = 1.05,
  demoContact = demoStart + 1.92;
export const leapTime = 0.82,
  recoil = 0.31,
  returnTime = 0.92,
  pointTime = 1.94;
const soundOf: Beat[] = ['ring', 'column', 'puff', 'freeze', 'ring'];

export class Trick {
  mode: Mode = 'toy';
  wave: 1 | 2 | 3 = 1;
  score = 0;
  homeScore = 0;
  offered = false;
  private reverse = false;
  private toSlate = false;
  private queued = false;
  protest = -100;
  readonly board = new Storyboard();
  playback?: Playback;
  takes = 0;
  journey: Journey;
  readonly machine = new Machine();
  s = this.machine.read();
  time = 0;
  age = 0;
  private usefulAt = 0;
  private attempted = false;
  private readonly started: number;
  private bestIce = 0;
  private nextAsk = 8;
  stoppedAt?: Need | 'key';
  private stoppedWhen = 0;
  postMiss = 0;
  get now() {
    return this.guidance?.time ?? this.time;
  }
  get idle() {
    return this.guidance?.idle ?? this.time - this.usefulAt;
  }
  private progress() {
    this.guidance?.progress();
    this.usefulAt = this.time;
    this.nextAsk = 8;
  }
  private readonly explored = parts.map(() => 0);
  private demonstrated = false;
  private beatIndex = 0;
  readonly struck = parts.map(() => -100);
  readonly lastContact = parts.map(() => -100);
  readonly sign = parts.map(() => 0);
  dropped?: number;
  unlocked?: number;
  rang?: number;
  chime = -100;
  closing = -100;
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
  thinIce = false;
  askAt = -100;
  frozen = -100;
  constructor(
    private sound: (event: Beat, power?: number) => void = () => {},
    private guidance?: ReturnType<typeof guidanceClock>
  ) {
    this.started = this.now;
    this.progress();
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
      (this.wave === 2 && this.mode === 'return' && this.journey.active)
    );
  }
  get running() {
    if (!this.final) return false;
    return this.wave === 1
      ? this.mode === 'take' || this.mode === 'attempt'
      : this.wave === 2 && this.mode === 'return' && this.journey.leg !== 'home';
  }
  get resetting() {
    return this.mode === 'reset' || this.mode === 'clear';
  }
  get demo() {
    const age = this.now - this.started - demoStart;
    return this.toy && !this.playCount && age >= 0 && age < 4.4 ? age : -1;
  }
  get lookAgain() {
    if (this.toy && !this.offered && this.idle >= 12) return (this.idle - 12) % 12;
    return -1;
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
    if (!this.final || this.wave === 3) return 0;
    const count = this.remaining / secondsPerLamp;
    // The current interval burns on the dial. At the bow, only whole
    // five-second intervals fly into the saved-lamps tray.
    return this.celebrating || this.mode === 'cross' ? Math.floor(count + 1e-9) : Math.ceil(count);
  }
  get returning() {
    return this.reverse;
  }
  get celebrating() {
    return this.mode === 'bow' || (this.mode === 'return' && this.journey.leg === 'home');
  }
  get celebrationAge() {
    return this.returning ? this.journey.age : this.age;
  }
  get arrow() {
    if (this.toy) return this.offered;
    return (
      this.celebrating &&
      !(this.wave === 3 && !this.returning) &&
      this.celebrationAge >= (this.final && this.wave !== 3 ? 5.95 : 4.15)
    );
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
      !this.final &&
      (this.playing ||
        (this.jumping && this.time - this.impact < 1.69 && this.obstacle === this.cue && this.cue !== 'lake'))
    );
  }
  private checksGap = false;
  get jumpAge() {
    return this.age - (this.mode === 'want' ? pointTime : this.mode === 'attempt' && this.checksGap ? 0.96 : 0);
  }
  private clearSet() {
    this.bestIce = 0;
    this.stoppedAt = undefined;
    this.machine.reset();
    this.s = this.machine.read();
    this.landed = this.reverse = this.spilling = this.offered = false;
    this.protest = -100;
    this.struck.fill(-100);
    this.dropped = this.unlocked = this.rang = this.obstacle = undefined;
    this.sign.fill(0);
    this.lastContact.fill(-100);
    this.impact = this.spray = this.vent = this.jam = this.sneeze = this.frozen = this.closing = this.chime = -100;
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
    this.queued = false;
    if (wave === 1) this.ready();
    else if (wave === 2) this.homeSet(false);
    else this.enter('plan');
  }
  homeSet(toSlate: boolean) {
    this.clearSet();
    this.toSlate = toSlate;
    this.reverse = this.landed = true;
    this.final = this.wave === 3 || toSlate;
    this.machine.reset('return');
    this.s = this.machine.read();
    this.journey = new Journey(this.sound);
    this.enter('change');
  }
  record() {
    if (this.mode !== 'plan' || !this.board.ready) return;
    this.clearSet();
    this.takes++;
    this.board.failed = undefined;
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
    this.age = this.beatIndex = 0;
    if (mode !== 'attempt' && mode !== 'live') this.progress();
    this.focus = undefined;
    this.airPressed = false;
  }
  touch() {
    // A pointer cancels the automatic heat pulse, never the help clock.
    this.attempted = true;
  }
  // Lifting offers the clapper. A fresh tap is the only way out.
  lift() {
    if (this.toy && this.playCount >= 3 && !this.offered) {
      this.offered = true;
      this.progress();
      this.sound('laugh');
    }
  }
  next() {
    if (!this.arrow) return;
    // One tap after rehearsal orders a reset, then the dial and clap.
    // A restored or expired take waits for its own fresh clap.
    this.queued = !this.toy && !this.final;
    if (!this.queued) this.sound('clap');
    if (this.toy) this.enter('clear');
    else if (this.wave === 1) {
      if (!this.final) this.enter('reset');
      else {
        this.score = this.lamps;
        this.restart(2);
      }
    } else if (this.wave === 2) {
      if (!this.final) this.homeSet(true);
      else {
        this.homeScore = this.lamps;
        this.restart(3);
      }
    } else this.press();
  }
  roll() {
    if (this.mode !== 'ready') return;
    this.queued = false;
    this.enter(this.returning ? 'return' : 'take');
    this.sound('clap');
  }
  ask() {
    if (!this.playing || this.final) return;
    if (this.cue === this.focus && this.now - this.askAt < 4.6) return;
    this.focus = this.cue;
    this.askAt =
      this.now + Math.max(0, (this.unlocked ?? -100) + 1.19 - this.time, (this.rang ?? -100) + 1.03 - this.time);
  }
  get underSteam() {
    return this.mode === 'return' && this.journey.leg === 'sail';
  }
  contact(part: Contact, dir: Direction, sustained = false) {
    if (
      !this.active &&
      !(this.holdingAir && sustained && part === 2 && dir > 0) &&
      !(this.underSteam && sustained && part === 3)
    )
      return;
    this.pulse(part, dir, sustained);
  }
  private pulse(part: Contact, dir: Direction, sustained: boolean) {
    if (part === 3 && this.s.jug >= 0) return;
    if (this.returning && !sustained) {
      const j = this.journey;
      const helps =
        (part === 'key' && ((dir > 0 && j.leg === 'melt') || j.leg === 'release')) ||
        (part === 0 && dir < 0 && !j.seated) ||
        (part === 3 && dir > 0 && j.seated && !j.landed) ||
        (part === 2 && dir < 0 && j.landed);
      if (!helps) {
        this.protest = this.time;
        this.sound('squeak');
      }
    }
    if (part === 'key') {
      if (this.returning) this.journey.touch(dir, this.time, sustained);
      return;
    }
    this.lastContact[part] = this.time;
    if (sustained && this.playing && part === 2 && dir > 0 && !this.blocker) this.airPressed = true;
    if (!sustained) {
      this.touch();
      if (this.toy) {
        const before = this.explored[part];
        this.explored[part] |= dir > 0 ? 1 : 2;
        if (this.explored[part] !== before) this.progress();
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
    // Gravity keeps the weight on the lower stop. Only the visible
    // jack on the reset stroke can lift it back through the collar.
    if (this.s.fits && this.dropped === undefined) {
      this.dropped = this.time;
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
      if (this.rang !== undefined) {
        this.closing = this.time;
        this.sound('tick');
      }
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
    if (!this.final) {
      if (
        this.dropped === this.time ||
        this.unlocked === this.time ||
        this.rang === this.time ||
        this.s.ice > this.bestIce
      )
        this.progress();
      this.bestIce = Math.max(this.bestIce, this.s.ice);
      if (this.cue !== this.focus) this.ask();
      else if (this.idle >= this.nextAsk) {
        this.ask();
        this.nextAsk = this.idle + 12;
      }
    }
    if (this.s.jug >= 0 || !this.airPressed || this.s.lift < rim - 0.001) return;
    this.vent = this.time;
    this.sound('puff', -1);
    this.checksGap = this.blocker === 'lake' && this.s.ice > 0;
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
      this.thinIce = this.obstacle === 'lake' && this.s.ice > 0;
      this.impact = this.time;
      if (this.obstacle && this.obstacle !== 'lake') this.askAt = this.now;
      this.sound(this.obstacle === 'lake' ? 'splash' : this.obstacle ? 'bump' : 'hop');
    }
    if (t >= leapTime + recoil + returnTime + 0.39) {
      const follow = this.showingNeed;
      this.enter(this.final ? 'take' : 'live');
      if (follow) this.focus = this.cue;
      else this.ask();
    }
  }
  // Evaluate the mechanism at the end of the exposure. A pressure
  // charge can wait in the hose. A launched duck cannot wait midair.
  private worked({ part }: Mark) {
    switch (part) {
      case 0:
      case 4:
        return this.unlocked !== undefined;
      case 1:
        return this.rang !== undefined;
      case 3:
        return this.s.ice === 1;
      case 2:
        return this.mode === 'cross';
      case 5:
        return this.journey.pull(this.s) >= 1;
      case 6:
        return this.journey.seated;
      case 7:
        return this.s.steam >= whistleCharge;
      case 8:
        return this.journey.leg === 'home';
    }
  }
  private flop(m: Mark) {
    this.board.failed = m.part;
    this.enter('flop');
    this.sound('miss');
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
    if (this.remaining <= 0 && this.wave !== 2) {
      this.stoppedWhen = this.now;
      this.postMiss = -showReason;
      const leg = this.journey.leg;
      this.stoppedAt = !this.returning
        ? this.cue
        : leg === 'grip'
          ? 'lock'
          : leg === 'lower'
            ? 'air'
            : leg === 'boil' || leg === 'sail'
              ? 'lake'
              : 'key';
      this.misses++;
      this.sound('miss');
      this.enter('miss');
    }
  }
  // The player can study a phase change in close-up. Keep the stage
  // clock running, but expose the working prop at the filmed rate.
  step(dt: number, held: boolean, live?: { exposure: number; elapsed: number }) {
    this.time += dt;
    this.age += dt;
    if (this.demo >= demoContact - demoStart && !this.attempted && !this.demonstrated) {
      this.demonstrated = true;
      this.machine.touch(2, 1);
      this.struck[2] = this.lastContact[2] = this.time;
      this.sign[2] = 1;
      this.sound('puff');
    }
    if (this.mode === 'press' || this.mode === 'wrap' || this.mode === 'plan') return;
    if (
      this.playing ||
      this.jumping ||
      (this.mode === 'return' && this.journey.active && this.journey.leg !== 'drop')
    ) {
      const bad = this.playback?.step(
        dt,
        (m, held) => this.pulse(target[m.part], m.dir, held),
        (m) => this.worked(m)
      );
      if (bad) this.flop(bad);
    }
    const rig = this.returning ? 'return' : this.toy ? 'bench' : this.final ? 'take' : 'rehearsal';
    this.machine.step(live?.exposure ?? dt, this.resetting && this.age >= 0.42, live ? 'home' : rig);
    const before = this.s;
    this.s = this.machine.read();
    // A timed take cannot run dry. An unhurried bench or rehearsal can.
    if ((this.toy || this.mode === 'live') && this.s.steam >= 1 - 1e-9) {
      this.machine.refill();
      this.s = this.machine.read();
      this.sign[3] = 0;
      this.lastContact[3] = -100;
    }
    if (before.jug >= 0 && before.fill === 0 && this.s.fill > 0) this.sound('splash');
    if (before.ice < 1 && this.s.ice === 1) {
      this.frozen = this.time;
      this.sound('freeze');
    }
    if (this.s.steam > 0 && !before.steam) this.sound('hiss');
    if (this.running) this.count(live?.elapsed ?? dt);
    // A plate still descending when time expires keeps its momentum.
    if (
      !this.returning &&
      (this.playing || this.jumping || this.toy || this.mode === 'miss' || this.mode === 'ready')
    )
      this.mechanisms(before.level);
    if (
      (this.mode === 'take' || (this.mode === 'return' && this.journey.active)) &&
      this.playback?.end &&
      this.playback.age > 0.75
    ) {
      this.flop(this.playback.tape[this.playback.index - 1]);
    }
    switch (this.mode) {
      case 'ready':
        if (this.queued && this.age >= 1.18 && !held) this.roll();
        break;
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
        if (!this.beatIndex && this.age >= 3.13) {
          this.beatIndex++;
          this.sound('bow');
        }
        // The two halves of the same prediction run on a single clap.
        if (this.wave === 3 && this.age >= 4.42) this.homeSet(false);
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
          if (this.toSlate) this.ready();
          else {
            this.playback?.turn();
            this.enter('return');
          }
          this.sound('trill');
        }
        break;
      case 'return':
        const leg = this.journey.leg;
        this.journey.step(live?.exposure ?? dt, this.machine, this.s, !!live);
        if (this.journey.leg !== leg) this.progress();
        if (this.journey.leg === 'home' && !this.beatIndex && this.journey.age >= 3.13) {
          this.beatIndex++;
          this.sound('bow');
        }
        break;
      case 'flop':
        if (!this.beatIndex && this.age > 0.47) {
          this.beatIndex++;
          this.sound('laugh');
        }
        if (this.age >= 3.53) this.restart(3);
        break;
      case 'miss':
        // Only the held explanation uses real time. Give the subsequent
        // curtain, tumble and fan their full animation, even on a slow GPU.
        this.postMiss =
          this.postMiss < 0 ? Math.min(0, this.now - this.stoppedWhen - showReason) : this.postMiss + dt;
        if (!this.beatIndex && this.postMiss > 0.44) {
          this.beatIndex++;
          this.sound('laugh');
        }
        if (this.postMiss >= 3.28) {
          if (this.returning) this.homeSet(true);
          else {
            this.queued = false;
            this.enter('reset');
          }
        }
        break;
    }
  }
  response(i: Part) {
    const u = clamp((this.time - this.struck[i]) / 0.71);
    return this.sign[i] * Math.sin(1.34 * Math.PI * u) * (1 - u);
  }
}
