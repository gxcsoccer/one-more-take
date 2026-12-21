import { Field, M, ambient, dt } from './elements/materials';
import { column, expanded, pressure } from './elements/expansion';

// The glass, air cylinder and brasswork share one room. Every part
// responds to both hands, whether a camera is running or not.
export const parts = [0, 1, 2, 3, 4] as const;
export type Part = (typeof parts)[number]; // ring, liquid, air, bridge, ball
export type Direction = -1 | 1;
export const rim = 14.821;
export const travel = 10.9715; // silver pin to the lower stop, cm
export const bore = (t: number) => 40 * expanded(t, 0.0002, 10);
export const sphere = (t: number) => 40.012 * expanded(t, 0.0002, 10);
export const bellHeight = 20.5;
const media = [M.Metal, M.Water, M.Air, M.Water, M.Metal] as const;
const contactRate = [1.54, 1.02, 0.89, 0.76, 2.13];
const roomRate = [0.37, 0.45, 0.46, 0.15, 0.4];

export class Machine {
  private field = new Field(parts.length, 1);
  private accumulator = 0;
  private readonly strokes = parts.map(() => 0);
  private readonly pulse = parts.map(() => 0);
  private readonly hot = (7 * (273.15 + 50)) / (273.15 + ambient);
  private sheet = false;
  constructor() {
    for (const i of parts) this.field.put(i, media[i], ambient);
  }
  // A tap imparts a short pulse. Sustaining contact keeps the same source
  // applied. All five parts approach the very same 0 and 100 degree baths.
  touch(i: Part, dir: Direction, sustained = false) {
    this.pulse[i] = dir;
    this.strokes[i] = Math.max(this.strokes[i], sustained ? 0.09 : 0.86);
  }
  stop(i: Part) {
    this.strokes[i] = 0;
  }
  private tick(i: Part, fan: boolean) {
    const f = this.field;
    if (fan) {
      this.stop(i);
      f.exchange(i, ambient, 2.16);
    } else if (this.strokes[i] > 0) {
      this.strokes[i] -= dt;
      if (i === 3 && this.pulse[i] < 0) {
        // The cold plate can also extract latent heat at zero. At the
        // lower stop there is no energy left to take out of this tray.
        f.heat(i, -Math.min(f.energy[i], ((31 + f.temperature[i] * 0.8) * dt) / f.inverse[i]));
      } else {
        f.exchange(i, this.pulse[i] > 0 ? 100 : 0, contactRate[i]);
      }
    } else {
      f.exchange(i, ambient, i === 3 && f.solid(i) > 0 ? 0.03 : roomRate[i]);
    }
  }
  step(seconds: number, fan = false) {
    this.accumulator += seconds;
    while (this.accumulator >= dt - 1e-9) {
      this.accumulator -= dt;
      for (const i of parts) this.tick(i, fan);
      const thickness = this.field.solid(3);
      if (thickness >= 1) this.sheet = true;
      if (!thickness) this.sheet = false;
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
    // Excess liquid escapes through the nozzle. The thermometer still
    // reads the bulk temperature even when the meniscus reaches the lip.
    const level = Math.min(21.5, column(liquid, ambient, 11.5, 9, 35));
    // A full sheet melts from underneath first. It thins for about
    // 16 seconds in the room before the water breaks through at the edge.
    const thickness = this.field.solid(3);
    return {
      ring,
      ball,
      opening,
      diameter,
      fits: opening >= diameter,
      liquid,
      level,
      gas,
      air,
      bellows: 1.2 + 6.35 * stroke,
      lift: rim - 7.5 * (1 - stroke),
      water,
      thickness,
      ice: this.sheet ? Math.min(1, thickness / 0.65) : thickness,
    };
  }
}
export type Reading = ReturnType<Machine['read']>;
export const temperatures = (s: Reading) => [s.ring, s.liquid, s.gas, s.water, s.ball];
