import { type Album } from '../../kit/album';
import { cutting, morning, type Cutting } from './continuity';
import { handleDay, type Day } from './days';
import { recordDay, recordRetake, type Shoot } from './progress';
import { CloseUp } from './take';

export type Phase = 'intro' | 'live' | 'quiz' | 'wrap';

// A reporter can point at any part of the plant, but cannot start a fourth
// day. Match the routes in the child's last photograph, including fresh tips.
export function interviewSet(saved: Cutting) {
  const actor = new CloseUp(3, saved);
  actor.heat = undefined;
  const p = actor.plant;
  morning(p, saved);
  for (const [i, w] of p.water.entries()) {
    if (i === 0 || i === 3) w.stock = 0;
    if (w.route) w.since = p.age - 3;
  }
  return actor;
}

// The print and the clapper are separate events. Closing the tab with the
// print still in view must resume on the following morning.
export class ShootDays {
  change?: { from: Day; age: number };
  repeatUntil = -1;
  private advanceAfterPrint = false;
  constructor(
    private film: Shoot,
    private album: Pick<Album, 'add'>
  ) {}

  clap(c: CloseUp) {
    if (this.change || c.proof?.current) return;
    if (c.photo !== undefined) {
      this.advanceAfterPrint = true;
    } else if (c.night?.missed || c.stranded || c.time < this.repeatUntil) {
      this.repeatUntil = -1;
      recordRetake(this.film, c.day, c.time);
      const next = new CloseUp(c.day, this.film.plant);
      next.clap = 0;
      return next;
    } else this.repeatUntil = c.time + 3;
  }

  develop(c: CloseUp, image: string, held: boolean) {
    // The print supplies an image only on reaching its peg. Reduced
    // motion can finish earlier, and a second capture can finish later.
    if (this.change || c.photo === undefined || !image || held) return;
    if (this.film.done + 1 === c.day) {
      this.album.add(c.day - 1, image, 'takes');
      this.film.plant = cutting(c.plant);
      recordDay(
        this.film,
        c.day,
        c.time,
        c.plant.store,
        c.plant.leaves.some((l) => l.wet)
      );
    }
    if (this.advanceAfterPrint && this.film.done === c.day) {
      this.advanceAfterPrint = false;
      this.repeatUntil = -1;
      this.change = { from: c.day, age: 0 };
    }
  }

  update(phase: Phase, c: CloseUp, dt: number, held: boolean) {
    if (phase !== 'live') return;
    if (!this.change) return c.update(dt, held);
    if (held) return;
    this.change.age += dt;
    if (this.change.age >= 1.14 && this.change.from === c.day) {
      if (c.day < 3) return handleDay(c.day + 1);
      this.change = undefined;
      return 'quiz' as const;
    }
    if (this.change.age >= 2.23) this.change = undefined;
  }
}
