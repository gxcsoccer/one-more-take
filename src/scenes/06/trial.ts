import { Machine, capacity } from '../../sim/hat';
import { clamp, ease } from './pose';
import { rounds } from './questions';

// Each answer first rolls the experiment. For the two observation
// questions every child sees the same measured event, regardless of
// their prediction. The film slows down around each phase change.
export class Trial {
  private machine = new Machine();
  round: (typeof rounds)[number] = 'piston';
  choice = -1;
  age = 0;
  private elapsed = 0;
  private through?: number;
  get s() {
    return this.machine.read();
  }
  get drop() {
    return this.through === undefined ? 0 : ease((this.age - this.through) / 0.52);
  }
  get release() {
    return ease((this.age - 2.45) / 0.6);
  }
  get volume() {
    return Math.round(capacity * (1 - this.s.steam));
  }
  get seconds() {
    return this.elapsed;
  }
  get duration() {
    return this.round === 'piston' ? 2.21 : 3.48;
  }
  get finished() {
    return this.age >= this.duration;
  }
  begin(round: (typeof rounds)[number], choice: number) {
    this.round = round;
    this.choice = choice;
    this.age = this.elapsed = 0;
    this.through = undefined;
    this.machine.reset(round === 'piston' ? undefined : round === 'melt' ? 'ice' : 'boiling');
  }
  step(dt: number) {
    if (this.choice < 0 || this.finished) return;
    this.age = Math.min(this.duration, this.age + dt);
    const span = this.round === 'piston' ? 1.45 : this.round === 'melt' ? 1.5 : 60;
    const end = span * clamp((this.age - 0.28) / (this.round === 'piston' ? 1.45 : 2.15));
    // Keep the exposure repeatable on reload and on variable refresh
    // displays. Sixty seconds of heat remove 30 mL from a 130 mL tray.
    while (this.elapsed + 1 / 60 <= end + 1e-8) {
      if (this.round === 'piston') {
        if (this.choice !== 2) this.machine.touch(4, this.choice === 0 ? -1 : 1, true);
        if (this.choice >= 2) this.machine.touch(0, -1, true);
      } else this.machine.touch(3, 1, true);
      this.machine.step(1 / 60, false, this.round === 'boil' ? 'sample' : 'bench');
      this.elapsed += 1 / 60;
      if (this.s.fits) this.through ??= 0.28 + this.elapsed;
    }
  }
}
export function readings() {
  const test = new Trial();
  test.begin('boil', 0);
  const sample = () => [Math.round(test.seconds) + ' s', Math.round(test.s.water) + '°C', test.volume + ' mL'];
  const start = sample();
  test.step(test.duration);
  return [start, sample()];
}
