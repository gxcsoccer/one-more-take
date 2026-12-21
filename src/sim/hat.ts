import { Field, M, ambient, dt, fusion } from './elements/materials';
import { column, expanded, pressure } from './elements/expansion';

// The glass, air cylinder and brasswork share one room. Every part
// responds to both hands, whether a camera is running or not.
export const parts = [0, 1, 2, 3, 4] as const;
export type Part = (typeof parts)[number]; // ring, liquid, air, bridge, ball
export type Direction = -1 | 1;
export const rim = 14.821;
export const travel = 10.9715; // silver pin to the lower stop, cm
export const catchHeight = 15.598 - travel;
export const bore = (t: number) => 40 * expanded(t, 0.0002, 10);
export const sphere = (t: number) => 40.012 * expanded(t, 0.0002, 10);
const max = [84, 40, 80, 85, 84];
const rate = [39, 30, 34, 40, 39];
const media = [M.Metal, M.Water, M.Air, M.Water, M.Metal] as const;

export class Machine {
  private field = new Field(parts.length, 1);
  private accumulator = 0;
  private readonly rests = parts.map(() => 0);
  private readonly strokes = parts.map(() => 0);
  private readonly pulse = parts.map(() => 0);
  private readonly hot = (7 * (273.15 + 50)) / (273.15 + ambient);
  constructor() {
    for (const i of parts) this.field.put(i, media[i], ambient);
  }
  // A tap imparts a short pulse. Sustaining contact adds heat at the
  // same rate. There is no release edge and no target temperature UI.
  touch(i: Part, dir: Direction, sustained = false) {
    this.pulse[i] = dir;
    this.strokes[i] = Math.max(this.strokes[i], sustained ? 0.18 : 0.82);
    this.rests[i] = 0;
  }
  stop(i: Part) {
    this.strokes[i] = 0;
  }
  private energy(i: Part) {
    return this.field.energy[i] * this.field.inverse[i];
  }
  private set(i: Part, e: number) {
    this.field.heat(i, (e - this.energy(i)) / this.field.inverse[i]);
  }
  // The sprung valve empties the top of the column after a squirt.
  drain(i: 1 | 2, secs: number) {
    this.stop(i);
    const offset = i === 1 ? fusion : 0;
    this.set(i, Math.max(ambient + offset, this.energy(i) - secs * 88));
  }
  step(seconds: number, holdIce = false, rewind = false) {
    this.accumulator += seconds;
    while (this.accumulator >= dt - 1e-9) {
      this.accumulator -= dt;
      for (const i of parts) {
        const offset = i === 1 || i === 3 ? fusion : 0;
        if (rewind) {
          this.stop(i);
          const e = this.energy(i),
            target = ambient + offset;
          this.set(i, e + Math.max(-54 * dt, Math.min(54 * dt, target - e)));
        } else if (this.strokes[i] > 0) {
          this.strokes[i] -= dt;
          const e = this.energy(i) + rate[i] * this.pulse[i] * dt;
          // Only the bridge has a freezing front. The glass column has
          // a hard lower stop, the open reservoir an overflow at the cap.
          this.set(i, Math.max(i === 3 ? 0 : offset, Math.min(max[i] + offset, e)));
          this.rests[i] = 0;
        } else {
          this.rests[i] += dt;
          if (this.rests[i] < 1.55 || (i === 3 && holdIce && this.field.solid(3) > 0)) continue;
          this.field.exchange(i, ambient, 0.49);
          if (Math.abs(this.energy(i) - ambient - offset) < 0.18) this.set(i, ambient + offset);
        }
      }
    }
  }
  read() {
    const [ring, liquid, gas, water, ball] = this.field.temperature;
    const opening = bore(ring),
      diameter = sphere(ball);
    // The linkage amplifies the small volume change in the sealed
    // cylinder. Its two stops are the bottom of the crown and the brim.
    const air = 7 * pressure(this.field, 2);
    const stroke = Math.max(0, Math.min(1, 0.3 + (0.7 * (air - 7)) / (this.hot - 7)));
    const level = column(liquid, 0, catchHeight, 13.048 - catchHeight, 20);
    return {
      ring,
      ball,
      opening,
      diameter,
      fits: opening >= diameter,
      liquid,
      level,
      atCatch: Math.abs(level - catchHeight) < 0.015,
      gas,
      air,
      bellows: 1.2 + 6.35 * stroke,
      lift: rim - 7.5 * (1 - stroke),
      water,
      ice: this.field.solid(3),
    };
  }
}
export type Reading = ReturnType<Machine['read']>;
export const temperatures = (s: Reading) => [s.ring, s.liquid, s.gas, s.water, s.ball];
