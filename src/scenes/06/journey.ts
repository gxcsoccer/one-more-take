import { type Machine, type Reading } from '../../sim/hat';
import type { Beat } from './rules';
import { clamp, ease } from './pose';

export type Leg = 'grip' | 'melt' | 'drop' | 'slip' | 'boil' | 'sail' | 'lower' | 'home';

// The ring takes up slack in a cable. The key can only turn the valve
// once seated. There is no deadline between closing the jaws and melting
// the ice. If it falls through, the magnet retrieves it for another try.
export class Journey {
  leg: Leg = 'grip';
  age = 0;
  constructor(private sound: (event: Beat) => void) {}
  get active() {
    return (
      this.leg === 'grip' || this.leg === 'melt' || this.leg === 'boil' || this.leg === 'drop' || this.leg === 'lower'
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
    if (this.leg === 'slip') return ease(this.age / 0.61) * (1 - ease((this.age - 1.14) / 0.85));
    return this.leg === 'drop' ? ease(this.age / 0.72) : 0;
  }
  private enter(leg: Leg, sound: Beat) {
    this.leg = leg;
    this.age = 0;
    this.sound(sound);
  }
  step(dt: number, machine: Machine, s: Reading) {
    this.age += dt;
    const held = this.pull(s) >= 1;
    switch (this.leg) {
      case 'grip':
      case 'melt':
        if (!s.thickness) {
          if (held) this.enter('drop', 'tick');
          else {
            machine.stop(3);
            this.enter('slip', 'bump');
          }
        } else if (held && this.leg === 'grip') this.enter('melt', 'catch');
        else if (!held && this.leg === 'melt') this.enter('grip', 'tick');
        break;
      case 'slip':
        if (this.age > 0.54) machine.touch(3, -1, true);
        if (this.age - dt < 0.6 && this.age >= 0.6) this.sound('splash');
        if (this.age >= 2.36 && s.ice === 1) this.enter(held ? 'melt' : 'grip', 'freeze');
        break;
      case 'drop':
        if (this.age >= 1.01) this.enter('boil', 'catch');
        break;
      case 'boil':
        if (s.water === 100 && s.steam >= 0.28) {
          machine.stop(3);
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
