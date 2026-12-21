import type { guidanceClock } from '../../kit/guidance';
import { dt as tick, fusion } from '../../sim/elements/materials';
import { Machine, capacity, launchMark, type Direction, type Reading } from '../../sim/hat';
import { clamp, secondsPerLamp } from './pose';
import type { FirstSave } from './progress';
import type { Soundtrack } from './sounds';

type Step = FirstSave['step'];
type Action = Step | 'walk' | 'unlock' | 'leap' | 'reset';
type Failure = 'wet' | 'warm' | 'jam' | 'low' | 'order';
type Clock = Pick<ReturnType<typeof guidanceClock>, 'time'>;
const station = { pool: 3, piston: 4, air: 2 } as const;
export type Site = keyof typeof station;
export const sites = Object.keys(station) as Site[];
export const firstHold = 3.4;
export const closeUpEnd = 1.27 + firstHold + 0.43;
export const rescueTime = 2.24;
// Clamp a misguided contact to an integral number of heat exchanges.
// A slow frame must not get an extra dose before the close-up.
const pulseTicks = 46;
const wrongPulse = pulseTicks * tick;
const wrongEffect = { pool: 'warm', piston: 'jam', air: 'low' } as const;
export const choiceTime = 8;
export const unlock = { drop: 0.83, slide: 1.55, open: 2.27, done: 3.47 };

// An out-of-order contact gets a short insert of that prop, then winds
// back to the cut. No heat leaks into the saved stunt. In particular a
// player can see the empty lift expand without vaulting over the pool.
function insert(site: Site, dir: Direction, before: Reading) {
  const rig = new Machine();
  if (site === 'pool') rig.reset('ice');
  if (site === 'piston' && before.fits) seatPin(rig);
  const frames = [before];
  for (let n = 0; n < pulseTicks; n++) {
    rig.touch(station[site], dir, true);
    rig.step(tick, false, 'opening');
    const { ice, thickness, water, gas, air, bellows, lift, ball, diameter, fits } = rig.read();
    const shot =
      site === 'pool'
        ? { ice, thickness, water }
        : site === 'air'
          ? { gas, air, bellows, lift }
          : { ball, diameter, fits };
    frames.push({ ...before, ...shot });
  }
  return { site, dir, at: (fraction: number) => frames[Math.round(clamp(fraction) * (frames.length - 1))] };
}

function seatPin(rig: Machine) {
  for (let i = 0; i < 4 / tick && !rig.read().fits; i++) {
    rig.touch(4, -1, true);
    rig.step(tick, false, 'opening');
  }
  rig.stop(4);
}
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
  private holdUntil = 0;
  private insert?: ReturnType<typeof insert>;
  private zoom = 0;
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
      this.prompt = !!saved.help;
      if (saved.step !== 'pool') this.machine.reset('ice');
      // Recreate each completed step against the same physical limit.
      // A saved hop must not put the piston back above its collar.
      if (saved.step === 'air' || saved.step === 'bow') seatPin(this.machine);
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
  get goal(): Site | undefined {
    return this.phase === 'pool' || this.phase === 'piston' || this.phase === 'air' ? this.phase : undefined;
  }
  get site() {
    return this.insert?.site ?? this.goal;
  }
  get part() {
    return this.goal && station[this.goal];
  }
  get insertPower() {
    return this.insert?.dir;
  }
  get narrowing() {
    return clamp((20 - this.s.ball) / 15);
  }
  get frozenWater() {
    return capacity - this.liquid;
  }
  get metalView() {
    return this.zoom;
  }
  get need(): Direction {
    return this.phase === 'air' || this.phase === 'leap' ? 1 : -1;
  }
  get available() {
    return (
      !this.fault &&
      (this.filming
        ? !!this.goal || this.phase === 'ice'
        : !!this.goal && (this.phase === 'pool' || this.age >= 1.24))
    );
  }
  get canSend() {
    return !this.fault && !this.insert && (this.phase === 'pool' || this.phase === 'ice');
  }
  get flight() {
    return clamp((this.time - this.sentAt) / 0.49);
  }
  get rescueAge() {
    return this.fault === 'wet' ? this.failureAge - closeUpEnd : -1;
  }
  // Match the warm-water effect on the return set. Applying heat to
  // ice can still leave the tray at zero, with more liquid than before.
  get warmWater() {
    return this.s.water > 29;
  }
  get showReading() {
    if (this.insert) return this.site === 'pool';
    return this.phase === 'pool' || this.phase === 'ice' || this.phase === 'walk';
  }
  get testing() {
    return this.phase === 'pool' && !this.tried && !this.filming && this.since < 3.64;
  }
  get cue() {
    if (this.fault || this.pack) return -1;
    if (this.filming) {
      // The first attempt belongs to the child. Even after a mistake the
      // guide cannot give away a new step in its first eight active seconds.
      if (!this.prompt || this.since < choiceTime || !this.available) return -1;
      const start = Math.min(this.since - choiceTime, this.idle);
      return this.phase === 'ice' ? start : start % 3.9;
    }
    if (this.phase === 'ice') return this.since - 0.48;
    if (!this.available) return -1;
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
    const state: FirstSave = {
      step: entry(this.phase),
      filming: this.filming,
      elapsed: this.elapsed,
      misses: this.misses,
    };
    if (this.filming && (this.fault || this.prompt)) state.help = true;
    return state;
  }
  // The pack, not the pointer, owns the contact. A tap sends it from
  // the key. A drag can land it directly, or lift it off again.
  place(dir: Direction, position = 0.5, fly = false, site = this.goal) {
    if (!site || !this.available || (this.pack === dir && this.site === site)) return;
    if (!this.filming && site !== this.goal) return;
    this.remove();
    if (site !== this.goal) this.insert = insert(site, dir, this.s);
    else this.tried = true;
    this.pack = dir;
    this.sentAt = fly ? this.time : -1;
    this.contact = clamp(position);
    this.initialGap = this.gap;
    this.applied = 0;
    this.sound(site === 'pool' ? (dir < 0 ? 'freeze' : 'thaw') : site === 'air' ? 'puff' : 'ring', dir);
  }
  move(position: number) {
    if (this.pack) {
      this.sentAt = -1;
      this.contact = clamp(position);
    }
  }
  remove() {
    if (!this.pack) return;
    if (this.part !== undefined) this.machine.stop(this.part);
    if (this.insert) {
      this.s = this.insert.at(0);
      this.insert = undefined;
    }
    this.pack = undefined;
    this.marked = this.now;
    if (!this.filming) this.prompt = false;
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
    if (why === 'order') this.pack = undefined;
    else this.remove();
    this.fault = why;
    this.faultAt = this.now;
    this.soundIndex = 0;
    this.misses++;
    if (why !== 'wet') this.sound(why === 'warm' && this.warmWater ? 'hiss' : 'bump');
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
    this.holdUntil = 0;
  }
  private expose(dt: number, dir: Direction) {
    this.applied += dt;
    if (this.insert) {
      this.s = this.insert.at(this.applied / wrongPulse);
      return;
    }
    const i = this.part!;
    const before = this.s.ice;
    const water = this.s.water;
    if (i === 3 && dir < 0 && this.time < this.holdUntil) return;
    // Stop each pulse at the end of contact. The pool's gentle heater
    // stops short of boiling, even if the wrong power is tried repeatedly.
    if (i !== 3 || dir < 0 || this.s.water < 60) {
      this.machine.touch(i, dir);
      // The latch is already open. Keep the pin insulated when the
      // child works the bellows, including repeated attempts.
      this.machine.step(dt, false, 'opening');
      this.machine.stop(i);
      this.s = this.machine.read();
    }
    if (i === 3) {
      if (water > 0 && this.s.water === 0 && this.s.ice === 0) this.holdUntil = this.time + 0.58;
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
  }
  step(dt: number) {
    const delta = Math.max(0, this.now - this.clockAt);
    this.clockAt = this.now;
    this.time += dt;
    this.age += dt;
    const studying =
      this.phase === 'piston' && this.pack === -1 && !this.insert && this.flight === 1 && this.s.ball <= 20;
    // Cooling from room temperature takes 2.28 s. With the pause
    // at the open gap and the pull back, hold this shot for the same
    // five seconds as the heated, jammed pin.
    const seated = this.phase === 'unlock' && this.age < unlock.open - 0.09;
    this.zoom = clamp(this.zoom + (studying || seated ? dt / 0.39 : -dt / 0.65));
    if (this.filming && this.available && !this.insert) this.elapsed += delta;
    if (this.fault) {
      if (this.fault === 'wet' && this.failureAge >= 0.72 && !this.soundIndex) {
        this.soundIndex++;
        this.sound('splash');
      }
      if (this.fault === 'warm' && this.warmWater && !this.soundIndex && this.failureAge >= 0.93) {
        this.soundIndex++;
        this.sound('squeak');
      }
      if (this.insert) this.s = this.insert.at((closeUpEnd - this.failureAge) / 0.73);
      if ((this.fault === 'jam' || this.fault === 'low') && this.failureAge > 1.62 && !this.soundIndex) {
        this.soundIndex++;
        this.sound('laugh');
      }
      if (this.failureAge >= closeUpEnd + (this.fault === 'wet' ? rescueTime : 0)) {
        this.insert = undefined;
        this.fault = undefined;
        this.marked = this.now;
        this.prompt = true;
      }
      return;
    }
    if (this.pack && dt > 0) {
      if (this.flight < 1) return;
      const dir = this.pack;
      const mistake = this.insert ? 'order' : dir !== this.need ? wrongEffect[this.goal!] : undefined;
      this.expose(mistake ? Math.min(dt, wrongPulse - this.applied) : dt, dir);
      if (mistake) {
        if (this.applied >= wrongPulse - 1e-9) this.fail(mistake);
      } else if (this.phase === 'pool' && this.s.ice === 1) {
        this.sound('trill');
        this.enter('ice');
      } else if (this.phase === 'piston' && this.s.fits) {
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
      if (this.age >= unlock.drop && !this.soundIndex) {
        this.soundIndex++;
        this.sound('catch');
      }
      if (this.age >= unlock.slide && this.soundIndex === 1) {
        this.soundIndex++;
        this.sound('tick');
      }
      if (this.age >= unlock.open && this.soundIndex === 2) {
        this.soundIndex++;
        this.sound('chime');
      }
      if (this.age >= unlock.done) this.enter('air');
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
