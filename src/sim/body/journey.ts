import { award, mark, type Marks, type Organ } from '../body';
import { Mouth } from './digest';
import { Stomach } from './stomach';
import { Intestine, type IntestineLevel } from './absorption';

interface MealRules {
  water: IntestineLevel;
  nutrients: IntestineLevel;
  soft: number;
  pockets: number;
  high: number;
}

// Stage zero is the water practice. Each subsequent snapshot contains
// only the bite at the entrance to that organ, never the previous model.
export class Journey {
  constructor(
    readonly rules: MealRules,
    readonly stage = 0,
    readonly wet = 0,
    readonly juice = 0,
    readonly gold = 0
  ) {}
  get organ() {
    return this.stage || 5;
  }
  get last() {
    return this.stage === 5;
  }
  get total() {
    return this.rules.water.fractions.length + this.rules.nutrients.fractions.length;
  }
  // Fewer exposed pieces release fewer nutrients. Even the coarsest
  // swallowed food has enough to finish the small intestine.
  supply(wet = this.wet) {
    const { nutrients, soft } = this.rules;
    return Math.max(nutrients.needed, nutrients.fractions.length - Math.max(0, soft - wet));
  }
  marks(p: Organ): Marks {
    const { high, soft, pockets } = this.rules;
    const returned = this.gold + (this.stage && p instanceof Intestine ? p.count : 0);
    return [
      mark('particles', returned, high, this.total),
      mark('wet', p instanceof Mouth ? p.marks()[0].count : this.wet, soft),
      mark('mixed', p instanceof Stomach ? p.dissolved.size : this.juice, pockets),
    ];
  }
  result(p: Organ) {
    if (this.last && p.won) return { at: p.won.at, stars: award(this.marks(p)) };
  }
  // Ignore a press even on blank background between the last animation
  // frame and the handoff. A release is needed before switching sheets.
  next(p: Organ): Journey | undefined {
    if (this.last || !p.won || p.held || p.age - p.won.at < 0.36 || p.level.id !== this.organ) return;
    return new Journey(
      this.rules,
      this.stage + 1,
      p instanceof Mouth ? p.marks()[0].count : this.wet,
      p instanceof Stomach ? p.dissolved.size : this.juice,
      p instanceof Intestine && !p.water ? p.count : this.gold
    );
  }
}
