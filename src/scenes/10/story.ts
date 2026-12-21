import type { Film } from './film';
import type { Part } from './meal';

// Each camera trips where it was pinned. A wrong location still produces
// a real photograph, even with both negatives pinned to the same part.
// This puppeteer uses exactly the jaw, muscle, bag and wall of the live take.
export class Show {
  private last?: Part;
  private beat = 0;
  private next = 0;
  private dwelling = false;
  step(f: Film) {
    const m = f.food;
    if (m.ended || m.inTransit) return;
    if (this.last !== m.part) {
      this.last = m.part;
      this.beat = 0;
      this.next = f.time + 0.72;
      this.dwelling = false;
      f.choose(m.part, false);
    }
    if (this.dwelling) {
      const target = (['gold', 'water'] as const).find(
        (b) => f.pins[b] === m.part && !f.roll.some((n) => n.brief === b)
      );
      if (target) {
        f.pending = target;
        this.next = f.time + 1.08;
        return;
      }
      this.dwelling = false;
    }
    if (f.time < this.next) return;
    f.tap(m.part);
    this.next = f.time + 0.5;
    switch (m.part) {
      case 'mouth':
        if (m.ready) m.swallow();
        else {
          if (m.eaten === 2 && this.beat === 2) this.dwelling = true;
          else m.chew();
        }
        break;
      case 'gullet':
        if (m.down >= 0.31 && this.beat === 1) this.dwelling = true;
        else m.squeeze(false);
        this.next = f.time + 0.79;
        break;
      case 'stomach':
        if (m.stomach.smooth) m.pour();
        else if (this.beat === 3) this.dwelling = true;
        else m.rock(this.beat % 2 ? 1.43 : -1.43, 0.31);
        break;
      case 'small':
        if (!m.pressing) m.brush(7);
        else if (m.proof && !f.roll.some((n) => n.part === 'small') && Object.values(f.pins).includes('small'))
          this.dwelling = true;
        else if (m.readyToPass) m.continue();
        break;
      case 'large':
        if (m.left) m.brush(1);
        else if (m.waterProof && !f.roll.some((n) => n.part === 'large') && Object.values(f.pins).includes('large'))
          this.dwelling = true;
        else if (m.readyToWrap) m.wrap();
        this.next = f.time + 0.65;
        break;
    }
    this.beat++;
  }
}
