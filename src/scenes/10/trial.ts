import { dt } from '../../sim/body';
import { Film } from './film';
import { closeUp } from './insert';
import type { Part, Play } from './meal';

// The reporter always turns to the part the child actually chose. The
// same movement plays for a part even if it answers a different question.
export class Trial {
  readonly film: Film;
  private tick = 0;
  private action = 0;
  private live = false;
  constructor(
    readonly part: Part,
    sound?: Play
  ) {
    this.film = new Film(sound);
    this.film.food = closeUp(part, sound);
    this.film.choose(part, false);
  }
  get age() {
    return this.tick * dt;
  }
  get finished() {
    const m = this.film.food;
    switch (this.part) {
      case 'mouth':
        return this.age >= 2.62;
      case 'gullet':
        return this.age >= 2.32;
      case 'stomach':
        return this.age >= 3.55;
      case 'small':
        return m.small.count >= 2 && this.age >= 4.18;
      case 'large':
        return m.waterProof && this.age >= 4.47;
    }
  }
  start() {
    this.live = true;
  }
  step() {
    if (!this.live || this.finished) return;
    this.tick++;
    const f = this.film,
      m = f.food;
    f.time = this.age;
    const i = this.action;
    if (i < 5 && this.age >= 0.32 + i * 0.49) {
      this.action++;
      f.tap(this.part);
      switch (this.part) {
        case 'mouth':
          if (i < 4) m.chew();
          break;
        case 'gullet':
          if (i === 0) m.squeeze(false, 0.79);
          break;
        case 'stomach':
          m.rock(i % 2 ? -1.49 : 1.49, 0.12);
          break;
        case 'small':
          if (!i) m.brush(5);
          break;
        case 'large':
          m.brush(1);
          break;
      }
    }
    m.step();
  }
}
