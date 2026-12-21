import { Machine, type Reading, type Direction } from '../../sim/hat';
import type { Beat } from './rules';
import { clamp, ease } from './pose';

export type Leg = 'grip' | 'melt' | 'drop' | 'slip' | 'boil' | 'sail' | 'lower' | 'home';

// The ring takes up slack in a cable. The key can only turn the valve
// once seated. There is no deadline between closing the jaws and melting
// the ice. If it falls through, the claw retrieves it for another try.
export class Journey {
  leg: Leg = 'grip';
  age = 0;
  // The suspended key and the pool have independent heat budgets.
  private readonly block = new Machine();
  ice = 1;
  contact = -100;
  direction: Direction = 1;
  constructor(private sound: (event: Beat) => void) {
    this.block.reset('ice');
  }
  touch(dir: Direction, time: number, held: boolean) {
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
    if (this.leg === 'slip' && this.age > 0.54) this.block.touch(3, -1, true);
    this.block.step(dt, false, 'jacket');
    this.ice = this.block.read().thickness;
    if (!this.ice && this.leg !== 'slip') this.stop();
    const held = this.pull(s) >= 1;
    switch (this.leg) {
      case 'grip':
      case 'melt':
        if (!this.ice) {
          if (held) this.enter('drop', 'tick');
          else {
            this.enter('slip', 'bump');
          }
        } else if (held && this.leg === 'grip') this.enter('melt', 'catch');
        else if (!held && this.leg === 'melt') this.enter('grip', 'tick');
        break;
      case 'slip':
        if (this.age - dt < 0.6 && this.age >= 0.6) this.sound('splash');
        if (this.age >= 2.36 && this.ice === 1) this.enter(held ? 'melt' : 'grip', 'freeze');
        break;
      case 'drop':
        if (this.age >= 3.31) this.enter('boil', 'catch');
        break;
      case 'boil':
        if (s.water === 100 && s.steam >= 30 / 130) {
          machine.stop(3);
          this.enter('sail', 'whistle');
        }
        break;
      case 'sail':
        if (this.age - dt < 1.15 && this.age >= 1.15) machine.ventSteam();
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
