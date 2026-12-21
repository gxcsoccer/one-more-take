import { Machine, parts, rim, type Part, type Direction } from '../../sim/hat';
import { clamp, ease } from './pose';
export type { Part } from '../../sim/hat';

export type Mode = 'toy' | 'wind' | 'live' | 'cross' | 'retake' | 'take' | 'miss' | 'bow' | 'wrap';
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
  | 'tick';
export const clapAt = 0.51;
export const takeDuration = 60;
export const demoStart = 1.05,
  demoContact = demoStart + 1.25;
const soundOf: Beat[] = ['ring', 'column', 'puff', 'freeze', 'ring'];

export class Trick {
  mode: Mode = 'toy';
  readonly machine = new Machine();
  s = this.machine.read();
  time = 0;
  age = 0;
  idle = 0;
  private started?: number;
  private readonly explored = parts.map(() => 0);
  private first = false;
  private demonstrated = false;
  private beatIndex = 0;
  readonly struck = parts.map(() => -100);
  readonly sign = parts.map(() => 0);
  dropped?: number;
  forkSet = false;
  coupled?: number;
  lifted?: number;
  landed = false;
  final = false;
  running = false;
  remaining = takeDuration;
  misses = 0;
  spray = -100;
  pop = -100;
  jam = -100;
  sneeze = -100;
  private twist = -100;
  private fullSince?: number;
  paired = -100;
  private opposite = 0;
  get counterweight() {
    return this.toy && this.idle > 1.1 && this.playCount < 3 ? this.opposite : 0;
  }
  private trayTouched = false;
  constructor(private sound: (event: Beat, power?: number) => void = () => {}) {}
  get toy() {
    return this.mode === 'toy';
  }
  get active() {
    return this.toy || this.mode === 'live' || this.mode === 'take';
  }
  get resetting() {
    return this.mode === 'wind' || this.mode === 'retake';
  }
  get demo() {
    return this.toy && !this.first ? this.time - demoStart : -1;
  }
  get playCount() {
    return this.explored.filter((m) => m === 3).length;
  }
  get discoveries() {
    return this.explored.slice();
  }
  get lamps() {
    return this.final ? Math.ceil((12 * this.remaining) / takeDuration) : 0;
  }
  get fall() {
    if (this.dropped === undefined) return 0;
    // Gravity on the way down; a screw jack raises it on the next slate.
    const down = clamp((this.time - this.dropped) / 0.43) ** 2;
    return this.resetting ? down * (1 - ease((this.age - 0.58) / 0.87)) : down;
  }
  get cue() {
    if (this.landed) return 4;
    if (this.dropped === undefined) return 0;
    if (this.coupled === undefined) return 1;
    if (this.lifted === undefined) return 2;
    return 3;
  }
  reshoot() {
    if (this.mode === 'wrap') this.enter('retake');
  }
  private enter(mode: Mode) {
    this.mode = mode;
    this.age = this.idle = this.beatIndex = 0;
  }
  touch() {
    this.first = true;
    this.idle = 0;
  }
  contact(part: Part, dir: Direction, sustained = false) {
    if (!this.active) return;
    if (!sustained) {
      this.touch();
      if (this.toy) {
        this.started ??= this.time;
        const before = this.explored[part];
        this.explored[part] |= dir > 0 ? 1 : 2;
        this.opposite = this.explored[part] === 3 ? 0 : -dir;
        if (before !== 3 && this.explored[part] === 3) {
          this.paired = this.time;
          this.sound('laugh');
        }
      }
      if (this.final) this.running = true;
      if (this.landed && part === 3 && dir > 0) this.trayTouched = true;
      this.sign[part] = dir;
      this.struck[part] = this.time;
      this.sound(part === 3 && dir === 1 ? 'thaw' : soundOf[part], dir);
      if (((part === 0 && dir < 0) || (part === 4 && dir > 0)) && this.dropped === undefined) {
        this.jam = this.time;
      }
      if (part === 2 && dir < 0) this.sneeze = this.time;
    }
    if (part === 1 && this.time - this.spray < 0.82 && dir > 0) return;
    if (part === 2 && this.time - this.pop < 1.65 && dir > 0) return;
    this.machine.touch(part, dir, sustained);
  }
  private latch() {
    // The contact itself closes each catch, including under a finger.
    // Nothing here knows the last hand, its direction or its release.
    if (this.dropped === undefined && this.s.fits) {
      this.dropped = this.time;
      this.sound('catch');
    }
    if (this.toy) return;
    if (this.s.atCatch) this.forkSet = true;
    if (this.fall === 1 && this.coupled === undefined && this.forkSet) {
      this.coupled = this.time;
      this.sound('catch');
    }
    if (
      this.coupled !== undefined &&
      this.lifted === undefined &&
      this.time - this.coupled >= 0.32 &&
      this.s.lift >= rim - 0.001
    ) {
      this.lifted = this.time;
      this.sound('trill');
    }
    if (
      this.lifted !== undefined &&
      !this.landed &&
      this.time - this.lifted > 0.53 &&
      this.s.ice === 1 &&
      this.time - this.pop > 1.75
    ) {
      this.enter('cross');
    }
    if (this.landed && this.trayTouched && this.s.ice === 0) {
      this.running = false;
      if (this.final) this.enter('bow');
      else this.enter('retake');
    }
  }
  private reset() {
    if (this.age > 2.02 + clapAt && !this.beatIndex) {
      this.beatIndex++;
      this.sound('clap');
    }
    if (this.age < 3.24) return;
    this.final = this.mode === 'retake';
    this.running = this.landed = this.trayTouched = false;
    this.forkSet = false;
    this.dropped = this.coupled = this.lifted = undefined;
    this.sign.fill(0);
    this.remaining = takeDuration;
    this.enter(this.final ? 'take' : 'live');
  }
  private hazards() {
    // These are local mechanical reactions. No board reset or lost latch.
    if (this.s.liquid > 39.9 && this.time - this.spray > 1.2) {
      this.spray = this.time;
      this.sound('hiss');
    }
    // Only an uncoupled, overfilled reservoir can blow its hose.
    if (this.s.lift < rim - 0.001 || this.coupled !== undefined) this.fullSince = undefined;
    else this.fullSince ??= this.time;
    if (this.fullSince !== undefined && this.time - this.fullSince >= 2.2 && this.s.gas > 77) {
      this.pop = this.time;
      this.sound('puff', -1);
    }
    if (this.time - this.sneeze < 0.72 && this.time - this.sneeze >= 0.46 && this.twist < this.sneeze) {
      this.twist = this.time;
      this.sound('laugh');
    }
  }
  step(dt: number, held: boolean) {
    this.time += dt;
    this.age += dt;
    this.idle = held ? 0 : this.idle + dt;
    if (this.demo >= demoContact - demoStart && !this.demonstrated) {
      this.demonstrated = true;
      this.machine.touch(2, 1);
      this.struck[2] = this.time;
      this.sign[2] = 1;
      this.sound('puff');
    }
    if (this.time - this.spray < 0.64 && this.s.liquid > 20 && this.sign[1] > 0) this.machine.drain(1, dt);
    if (this.time - this.pop < 1.46 && this.s.gas > 20 && this.sign[2] > 0) this.machine.drain(2, dt);
    // The ice box keeps a completed bridge solid for the walk. A little
    // frost left on an unfinished tray melts back into room-temperature water.
    this.machine.step(dt, !this.toy && (this.landed || this.s.ice === 1), this.resetting);
    this.s = this.machine.read();
    if (this.active) {
      this.hazards();
      this.latch();
    }
    if (this.running && this.mode === 'take') {
      const lights = this.lamps;
      this.remaining = Math.max(0, this.remaining - dt);
      if (this.lamps < lights && this.remaining > 0) this.sound('tick', this.lamps);
      if (!this.remaining) {
        this.running = false;
        this.misses++;
        this.sound('miss');
        this.enter('miss');
      }
    }
    switch (this.mode) {
      case 'toy':
        if (
          this.started !== undefined &&
          this.time - this.started >= 10 &&
          this.playCount >= 3 &&
          this.idle >= 1.4 &&
          this.time - this.pop > 1.8
        )
          this.enter('wind');
        break;
      case 'wind':
      case 'retake':
        this.reset();
        break;
      case 'cross':
        if (this.beatIndex < 7 && this.age >= 0.34 + 0.31 * this.beatIndex) this.sound('hop', this.beatIndex++);
        if (this.age >= 3.16) {
          this.landed = true;
          this.sound('laugh');
          this.enter(this.final ? 'take' : 'live');
        }
        break;
      case 'miss':
        if (!this.beatIndex && this.age > 0.44) {
          this.beatIndex++;
          this.sound('laugh');
        }
        if (this.age >= 3.28) {
          this.landed = false; // the duck already flew back behind the curtain
          this.enter('retake');
        }
        break;
      case 'bow':
        if (!this.beatIndex) {
          this.beatIndex++;
          this.sound('trill');
        }
        if (this.beatIndex === 1 && this.age >= 1.11) {
          this.beatIndex++;
          this.sound('bow');
        }
        if (this.age > 3.25 && !held) {
          this.enter('wrap');
          this.sound('wrap');
        }
        break;
    }
  }
  response(i: Part) {
    const u = clamp((this.time - this.struck[i]) / 0.71);
    return this.sign[i] * Math.sin(1.34 * Math.PI * u) * (1 - u);
  }
}
