import { daylight } from './exposure';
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

// Save the successful exposure immediately. Printing a JPEG and moving
// the clapper are independent of the checkpoint.
export class ShootDays {
  change?: { from: Day; age: number };
  private advanceAfterPrint = false;
  private printed = 0;
  constructor(
    private film: Shoot,
    private album: Pick<Album, 'add'>
  ) {}

  actor(day: Day) {
    return new CloseUp(day, this.film.plant, this.film.springRight);
  }

  clap(c: CloseUp, confirmed = false) {
    if (this.change || c.exposure?.staging) return;
    if (c.photo !== undefined) {
      this.advanceAfterPrint = true;
      return;
    }
    if (!confirmed && !c.night?.missed && !c.stranded) return 'confirm' as const;
    recordRetake(this.film, c.day, c.time);
    const next = this.actor(c.day);
    next.clap = 0;
    return next;
  }

  commit(c: CloseUp) {
    if (c.photo === undefined || this.film.done + 1 !== c.day) return false;
    this.film.plant = cutting(c.plant);
    recordDay(
      this.film,
      c.day,
      c.photo,
      c.plant.store,
      c.plant.leaves.some((l) => l.wet)
    );
    return true;
  }

  expose(c: CloseUp, image: string) {
    if (this.change || c.photo === undefined || this.film.done !== c.day) return;
    if (image && this.printed !== c.day) {
      this.album.add(c.day - 1, image, 'takes');
      this.printed = c.day;
    }
  }
  hang(c: CloseUp) {
    if (!this.change && this.advanceAfterPrint && this.printed === c.day) {
      this.advanceAfterPrint = false;
      this.change = { from: c.day, age: 0 };
    }
  }

  update(phase: Phase, c: CloseUp, dt: number, held: boolean) {
    if (phase !== 'live') return;
    if (!this.change) {
      const sun = c.exposure;
      const elapsed = sun && c.guide ? sun.advanceTo(c.active, held) : dt;
      // Catch up slow paints in bounded steps while the sun is on its
      // rail. Menus, poses, held gestures and inserts keep their own time.
      if (
        sun &&
        c.guide &&
        !held &&
        !c.testing &&
        !sun.staging &&
        c.photo === undefined &&
        (c.night ? !c.night.moonUp : c.heat && c.heat.age < daylight)
      ) {
        let seconds = Math.min(elapsed, daylight + 2);
        while (seconds > 1e-8 && !c.night?.moonUp) {
          const step = Math.min(1 / 30, seconds);
          c.update(step, false);
          seconds -= step;
        }
      } else c.update(dt, held);
      this.commit(c);
      return;
    }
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
