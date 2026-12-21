import { order, type Part } from './meal';
import { closeUp } from './insert';
import type { Film, Brief } from './film';

// In the edit, cut straight to each camera. The silent lead-in to a
// close-up uses the same biscuit and contacts as the rest of the film.
// Even two cameras at the same organ get their own exposure and hold.
export class Show {
  private stations: { brief: Brief; part: Part }[];
  private index = -1;
  private start = 0;
  private action = 0;

  constructor(gold: Part, water: Part) {
    this.stations = [
      { brief: 'gold', part: gold },
      { brief: 'water', part: water },
    ];
    this.stations.sort((a, b) => order(a.part) - order(b.part));
  }

  step(f: Film) {
    if (this.index < f.roll.length) {
      if (this.index >= 0 && f.time - f.snap < 2.58) return false;
      this.index++;
      if (this.index === this.stations.length) return true;
      const { part } = this.stations[this.index];
      f.food = closeUp(part, f.sound, 6);
      f.choose(part, false);
      this.start = f.time;
      this.action = 0;
    }
    const { brief, part } = this.stations[this.index];
    const age = f.time - this.start;
    const m = f.food;
    if (age >= 0.26 + 0.48 * this.action && this.action < 5) {
      const beat = this.action++;
      f.tap(part);
      switch (part) {
        case 'mouth':
          m.chew();
          break;
        case 'gullet':
          if (!beat) m.squeeze(false, 0.64);
          break;
        case 'stomach':
          m.rock(beat % 2 ? -1.07 : 1.07, 0.23);
          break;
        case 'small':
          if (!beat) m.brush(4);
          break;
        case 'large':
          m.brush(1);
          break;
      }
    }
    m.step();
    if (age >= 4.41 && (part !== 'large' || m.waterProof) && (part !== 'small' || m.proof)) {
      f.pending = brief;
    }
    return false;
  }
}
