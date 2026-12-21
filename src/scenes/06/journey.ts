import { Machine, whistleCharge, type Reading, type Direction } from '../../sim/hat';
import type { Beat } from './rules';
import { clamp, ease } from './pose';

export type Leg = 'grip' | 'melt' | 'release' | 'drop' | 'slip' | 'boil' | 'sail' | 'lower' | 'home';

// The ring takes up slack in a cable. The key can only turn the valve
// once seated. There is no deadline between closing the jaws and melting
// the ice. If it falls through, the claw retrieves it for another try.
export class Journey {
  leg: Leg = 'grip';
  age = 0;
  // The suspended key and the pool have independent heat budgets.
  private readonly block = new Machine();
  ice = 1;
  private recovered = false;
  get retrieved() {
    return this.recovered;
  }
  get temperature() {
    return this.block.read().water;
  }
  contact = -100;
  direction: Direction = 1;
  constructor(private sound: (event: Beat) => void) {
    this.block.reset('ice');
  }
  // Resume on a stable frame. A recovered key hangs bare in the claw.
  restore(leg: Leg, recovered: boolean) {
    this.leg = leg;
    this.age = 0;
    this.recovered = recovered;
    if (recovered || this.seated) {
      this.block.reset();
      this.ice = 0;
    }
  }
  touch(dir: Direction, time: number, held: boolean) {
    // A bare key hangs from the claw after a failed catch. Cooling
    // the ring aligns the jaws. Only a new tap can unhook the key.
    if (this.leg === 'release' && !held) this.enter('drop', 'tick');
    if (!this.ice || this.leg === 'slip') return;
    this.contact = time;
    this.direction = dir;
    if (!held) this.sound(dir === 1 ? 'thaw' : 'freeze');
    this.block.touch(3, dir, held);
  }
  stop() {
    this.block.stop(3);
  }
  get active() {
    return (
      this.leg === 'grip' ||
      this.leg === 'slip' ||
      this.leg === 'melt' ||
      this.leg === 'release' ||
      this.leg === 'boil' ||
      this.leg === 'drop' ||
      this.leg === 'lower'
    );
  }
  get seated() {
    return this.leg === 'boil' || this.leg === 'sail' || this.leg === 'lower' || this.leg === 'home';
  }
  get landed() {
    return this.leg === 'lower' || this.leg === 'home';
  }
  pull(s: Reading) {
    return this.seated ? 1 : clamp((59 - s.ring) / 45);
  }
  get drop() {
    if (this.seated) return 1;
    if (this.leg === 'slip') return ease(this.age / 0.72) * (1 - ease((this.age - 2.94) / 1.18));
    return this.leg === 'drop' ? ease(this.age / 0.72) : 0;
  }
  private enter(leg: Leg, sound: Beat) {
    this.leg = leg;
    this.age = 0;
    this.sound(sound);
  }
  step(dt: number, machine: Machine, s: Reading, interactive = false) {
    this.age += dt;
    this.block.step(dt, false, interactive ? 'home' : 'jacket');
    this.ice = this.block.read().thickness;
    if (!this.ice && this.leg !== 'slip') this.stop();
    const held = this.pull(s) >= 1;
    switch (this.leg) {
      case 'grip':
      case 'melt':
        if (!this.ice) {
          if (!this.recovered) this.enter(held ? 'drop' : 'slip', held ? 'tick' : 'bump');
          else if (held) this.enter('release', 'catch');
        } else if (held && this.leg === 'grip') this.enter('melt', 'catch');
        else if (!held && this.leg === 'melt') this.enter('grip', 'tick');
        break;
      case 'release':
        if (!held) this.enter('grip', 'tick');
        break;
      case 'slip':
        if (this.age - dt < 0.72 && this.age >= 0.72) this.sound('squeak');
        // Leave it visibly wedged across the jaws before fishing it out.
        // The plan stops on that same failed move. Neither mode credits it.
        if (this.age >= 4.22) {
          this.recovered = true;
          this.enter(held ? 'release' : 'grip', 'catch');
        }
        break;
      case 'drop':
        if (this.age >= 3.31) this.enter('boil', 'catch');
        break;
      case 'boil':
        if (s.steam >= whistleCharge) {
          this.enter('sail', 'whistle');
        }
        break;
      case 'sail':
        if (this.age >= 2.72) this.enter('lower', 'hop');
        break;
      case 'lower':
        if (s.gas <= 7.2) {
          machine.stop(2);
          this.enter('home', 'trill');
        }
        break;
    }
  }
}
