import type { guidanceClock } from '../../kit/guidance';
import { dt as tick, fusion } from '../../sim/elements/materials';
import { Machine, capacity, launchMark, type Direction } from '../../sim/hat';
import { clamp, secondsPerLamp } from './pose';
import type { FirstSave } from './progress';
import type { Soundtrack } from './sounds';

type Step = FirstSave['step'];
type Action = Step | 'walk' | 'unlock' | 'leap' | 'reset';
type Failure = 'wet' | 'warm' | 'jam' | 'low';
type Clock = Pick<ReturnType<typeof guidanceClock>, 'time'>;
const station = { pool: 3, piston: 4, air: 2 } as const;
export const firstHold = 3.4;
export const closeUpEnd = 1.27 + firstHold + 0.43;
export const rescueTime = 2.24;
const wrongPulse = 0.76;
const entry = (phase: Action): Step => {
  switch (phase) {
    case 'walk':
      return 'piston';
    case 'unlock':
      return 'air';
    case 'leap':
      return 'bow';
    case 'reset':
      return 'pool';
    default:
      return phase;
  }
};

// The first shot is made at the far bank. The second is made in the box.
// Rehearsal and film use the same apparatus, poses and stopping points.
export class Crossing {
  readonly machine = new Machine();
  s = this.machine.read();
  phase: Action = 'pool';
  filming = false;
  time = 0;
  age = 0;
  elapsed = 0;
  misses = 0;
  private marked: number;
  private entered: number;
  private clockAt: number;
  private tried = false;
  contact = 0.5;
  private sentAt = -1;
  private applied = 0;
  private initialGap = 1;
  left = 0;
  pack?: Direction;
  fault?: Failure;
  private faultAt = 0;
  private prompt = false;
  private soundIndex = 0;

  constructor(
    private clock: Clock,
    private sound: Soundtrack['play'],
    saved?: FirstSave
  ) {
    this.clockAt = this.marked = this.entered = this.now;
    if (saved) {
      this.phase = saved.step;
      this.filming = saved.filming;
      this.elapsed = saved.elapsed;
      this.misses = saved.misses;
      if (saved.step !== 'pool') this.machine.reset('ice');
      // Recreate each completed step against the same physical limit.
      // A saved hop must not put the piston back above its collar.
      if (saved.step === 'air' || saved.step === 'bow') {
        for (let i = 0; i < 4 / tick && !this.machine.read().fits; i++) {
          this.machine.touch(4, -1, true);
          this.machine.step(tick, false, 'rehearsal');
        }
        this.machine.stop(4);
      }
      if (saved.step === 'bow') {
        for (let i = 0; i < 4 / tick && this.machine.read().gas < launchMark; i++) {
          this.machine.touch(2, 1, true);
          this.machine.step(tick, false, 'jacket');
        }
        this.machine.stop(2);
      }
      this.s = this.machine.read();
    }
  }
  get now() {
    return this.clock.time;
  }
  get since() {
    return this.now - this.entered;
  }
  get failureAge() {
    return this.fault ? this.now - this.faultAt : -1;
  }
  get idle() {
    return this.now - this.marked;
  }
  get liquid() {
    return this.s.ice === 1 ? 0 : Math.max(1, Math.round(capacity * (1 - this.s.ice)));
  }
  // Both edges grow away from the point touched, until one hits the wall.
  get right() {
    return this.left + this.s.ice;
  }
  get wetAt() {
    return this.left > 1 - this.right ? this.left / 2 : (1 + this.right) / 2;
  }
  private get gap() {
    if (this.phase === 'piston') return this.s.diameter - this.s.opening;
    if (this.phase === 'air') return launchMark - this.s.gas;
    return this.s.water + fusion * (1 - this.s.ice);
  }
  get progress() {
    return this.initialGap > 0 ? clamp(1 - this.gap / this.initialGap) : 1;
  }
  get part() {
    return this.phase === 'pool' || this.phase === 'piston' || this.phase === 'air' ? station[this.phase] : undefined;
  }
  get need(): Direction {
    return this.phase === 'air' || this.phase === 'leap' ? 1 : -1;
  }
  get available() {
    return this.part !== undefined && !this.fault && (this.phase === 'pool' || this.age >= 1.24);
  }
  get canSend() {
    return !this.fault && (this.phase === 'pool' || this.phase === 'ice');
  }
  get flight() {
    return clamp((this.time - this.sentAt) / 0.49);
  }
  get rescueAge() {
    return this.fault === 'wet' ? this.failureAge - closeUpEnd : -1;
  }
  get showReading() {
    return (this.phase === 'pool' && this.tried) || this.phase === 'ice' || this.phase === 'walk';
  }
  get testing() {
    return this.phase === 'pool' && !this.tried && !this.filming && this.since < 3.64;
  }
  get cue() {
    if (this.phase === 'ice') return this.since - 0.48;
    if (!this.available || this.pack) return -1;
    const start = this.idle - (this.prompt ? 0.12 : 4.53);
    return start < 0 ? -1 : start % 3.9;
  }
  get arrow() {
    return this.phase === 'bow' && this.age >= 1.46;
  }
  get lamps() {
    return Math.max(0, 12 - Math.ceil(this.elapsed / secondsPerLamp));
  }
  snapshot(): FirstSave {
    return { step: entry(this.phase), filming: this.filming, elapsed: this.elapsed, misses: this.misses };
  }
  // The pack, not the pointer, owns the contact. A tap sends it from
  // the key. A drag can land it directly, or lift it off again.
  place(dir: Direction, position = 0.5, fly = false) {
    if (!this.available || this.pack === dir) return;
    this.remove();
    this.tried = true;
    this.pack = dir;
    this.sentAt = fly ? this.time : -1;
    this.contact = clamp(position);
    this.initialGap = this.gap;
    this.applied = 0;
    this.sound(this.phase === 'pool' ? (dir < 0 ? 'freeze' : 'thaw') : this.phase === 'air' ? 'puff' : 'ring', dir);
  }
  move(position: number) {
    if (this.pack) {
      this.sentAt = -1;
      this.contact = clamp(position);
    }
  }
  remove() {
    if (!this.pack || this.part === undefined) return;
    this.machine.stop(this.part);
    this.pack = undefined;
    this.marked = this.now;
    this.prompt = false;
  }
  send() {
    if (!this.canSend) return;
    if (this.phase === 'ice') this.enter('walk');
    else {
      this.tried = true;
      this.fail('wet');
    }
  }
  private fail(why: Failure) {
    this.remove();
    this.fault = why;
    this.faultAt = this.now;
    this.soundIndex = 0;
    this.misses++;
    if (why !== 'wet') this.sound(why === 'warm' ? 'hiss' : 'bump');
  }
  clap() {
    if (!this.arrow) return false;
    this.sound('clap');
    if (this.filming) return true;
    this.filming = true;
    this.elapsed = this.misses = 0;
    this.enter('reset');
    return false;
  }
  private enter(action: Action) {
    this.phase = action;
    this.age = this.soundIndex = 0;
    this.entered = this.marked = this.now;
    this.pack = this.fault = undefined;
    this.prompt = false;
    this.tried = false;
  }
  private expose(dt: number, dir: Direction) {
    const i = this.part!;
    const before = this.s.ice;
    // Stop each pulse at the end of contact. The pool's gentle heater
    // stops short of boiling, even if the wrong power is tried repeatedly.
    if (i !== 3 || dir < 0 || this.s.water < 60) {
      this.machine.touch(i, dir);
      // The latch is already open. Keep the pin insulated when the
      // child works the bellows, including repeated attempts.
      this.machine.step(dt, false, i === 2 ? 'jacket' : 'rehearsal');
      this.machine.stop(i);
      this.s = this.machine.read();
    }
    if (i === 3) {
      const ice = this.s.ice;
      if (ice > before) {
        // A new contact can extend either bank but cannot move existing ice.
        this.left =
          before === 0
            ? this.contact - ice / 2
            : this.left -
              (ice - before) * (this.contact < this.left ? 1 : this.contact > this.left + before ? 0 : 0.5);
      } else if (ice < before && this.contact < this.left + before / 2) this.left += before - ice;
      this.left = Math.max(0, Math.min(1 - ice, this.left));
    }
    this.applied += dt;
  }
  step(dt: number) {
    const delta = Math.max(0, this.now - this.clockAt);
    this.clockAt = this.now;
    this.time += dt;
    this.age += dt;
    if (this.filming && (this.available || this.phase === 'ice')) this.elapsed += delta;
    if (this.fault) {
      if (this.fault === 'wet' && this.failureAge >= 0.72 && !this.soundIndex) {
        this.soundIndex++;
        this.sound('splash');
      }
      if (this.failureAge >= closeUpEnd + (this.fault === 'wet' ? rescueTime : 0)) {
        this.fault = undefined;
        this.marked = this.now;
        this.prompt = true;
      }
      return;
    }
    if (this.pack && dt > 0) {
      if (this.flight < 1) return;
      const dir = this.pack;
      this.expose(dt, dir);
      if (dir !== this.need) {
        if (this.applied >= wrongPulse)
          this.fail(this.phase === 'pool' ? 'warm' : this.phase === 'piston' ? 'jam' : 'low');
      } else if (this.phase === 'pool' && this.s.ice === 1) {
        this.sound('trill');
        this.enter('ice');
      } else if (this.phase === 'piston' && this.s.fits) {
        this.sound('catch');
        this.enter('unlock');
      } else if (this.phase === 'air' && this.s.gas >= launchMark) {
        this.sound('puff');
        this.enter('leap');
      }
      return;
    }
    if (this.testing && this.since >= 1.12 && !this.soundIndex) {
      this.soundIndex++;
      this.sound('splash');
    }
    if (this.phase === 'walk') {
      if (this.age >= 0.19 + 0.29 * this.soundIndex && this.soundIndex < 7) this.sound('hop', this.soundIndex++);
      if (this.age >= 2.32 && this.soundIndex === 7) {
        this.soundIndex++;
        this.sound('bump');
      }
      if (this.age >= 2.87 && this.soundIndex === 8) {
        this.soundIndex++;
        this.sound('clap');
      }
      if (this.age >= 3.53) this.enter('piston');
    } else if (this.phase === 'unlock') {
      if (this.age >= 0.72 && !this.soundIndex) {
        this.soundIndex++;
        this.sound('chime');
      }
      if (this.age >= 2.25) this.enter('air');
    } else if (this.phase === 'leap') {
      if (this.age >= 0.42 && !this.soundIndex) {
        this.soundIndex++;
        this.sound('hop');
      }
      if (this.age >= 1.54 && this.soundIndex === 1) {
        this.soundIndex++;
        this.sound('trill');
      }
      if (this.age >= 2.4) {
        this.sound('clap');
        this.sound('applause');
        this.enter('bow');
      }
    } else if (this.phase === 'reset' && this.age >= 3.36) {
      this.machine.reset();
      this.s = this.machine.read();
      this.left = 0;
      this.enter('pool');
    }
  }
}
