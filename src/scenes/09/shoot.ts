import { daylight } from './exposure';
import { smooth } from '../../sim/grow';
import { type Album } from '../../kit/album';
import { cutting, morning, type Cutting } from './continuity';
import { handleDay, type Day } from './days';
import { book, recordDay, recordRetake, type Shoot } from './progress';
import { guidanceClock } from '../../kit/guidance';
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

  // The notebook measures the whole shoot, including the prints,
  // changes of set and interview. A new actor only resets the hints.
  private watch?: ReturnType<typeof guidanceClock>;
  private previousTime = 0;
  startClock(makeClock = guidanceClock) {
    if (this.watch || this.film.stats.asked === 3) return;
    this.previousTime = this.film.stats.time;
    this.watch = makeClock();
  }
  pauseClock(paused: boolean) {
    this.watch?.pause(paused);
  }
  get duration() {
    return this.watch ? this.previousTime + this.watch.time : undefined;
  }
  saveTime(finished = false) {
    if (!this.watch) return;
    this.film.stats.time = this.previousTime + this.watch.time;
    book.write(this.film);
    if (finished) {
      this.watch.dispose();
      this.watch = undefined;
    }
  }
  private dawn?: number;
  get ringCloseUp() {
    return this.dawn === undefined ? 0 : 1 - smooth((this.dawn - 2) / 0.85);
  }
  actor(day: Day, retake = false) {
    this.dawn = day === 2 && !retake ? 0 : undefined;
    return new CloseUp(day, this.film.plant, this.film.springRight);
  }

  clap(c: CloseUp, confirmed = false) {
    if (this.change || c.exposure?.staging) return;
    if (c.photo !== undefined) {
      this.advanceAfterPrint = true;
      return;
    }
    if (!confirmed && !c.night?.missed && !c.stranded) return 'confirm' as const;
    recordRetake(this.film, c.day, c.active, this.duration);
    const next = this.actor(c.day, true);
    next.clap = 0;
    return next;
  }

  commit(c: CloseUp) {
    if (c.photo === undefined || this.film.done + 1 !== c.day) return false;
    this.film.plant = cutting(c.plant);
    recordDay(
      this.film,
      c.day,
      c.guide ? c.active : c.photo,
      c.plant.store,
      c.plant.leaves.some((l) => l.wet),
      this.duration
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
    if (c.heat && c.photo !== undefined && this.printed === c.day) c.printedAt ??= c.active;
    if (!this.change && this.advanceAfterPrint && this.printed === c.day) {
      c.printedAt = undefined;
      this.advanceAfterPrint = false;
      this.change = { from: c.day, age: 0 };
    }
  }

  update(phase: Phase, c: CloseUp, dt: number, held: boolean, curtain = false) {
    if (phase !== 'live') return;
    // Start counting only after the fade. Hold the four empty sockets
    // before the clip arrives, without spending any of the daylight.
    if (this.dawn !== undefined && c.night) {
      const delta = c.guide ? c.night.advanceTo(c.active, false) : dt;
      if (!this.change) {
        if (curtain) return;
        this.dawn += delta;
        if (this.dawn >= 2.85) this.dawn = undefined;
        return;
      }
    }
    if (!this.change) {
      const sun = c.exposure;
      const elapsed = sun && c.guide ? sun.advanceTo(c.active, held) : dt;
      // The rail and the long exposure both use active seconds. An
      // expensive paint must not turn the 12-second exposure into 20.
      const exposing = !!c.night?.staging;
      if (
        sun &&
        c.guide &&
        !held &&
        !c.testing &&
        c.photo === undefined &&
        (exposing || (!sun.staging && (c.night ? !c.night.moonUp : c.heat && c.heat.age < daylight)))
      ) {
        let seconds = Math.min(elapsed, daylight + 2);
        while (seconds > 1e-8 && (exposing ? c.night?.staging : !c.night?.moonUp)) {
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
