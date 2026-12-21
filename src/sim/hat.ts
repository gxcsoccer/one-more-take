import { Field, M, ambient, dt, fusion, boiling } from './elements/materials';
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
export const launchMark = 50;
const media = [M.Metal, M.Water, M.Air, M.Water, M.Metal] as const;
const contactRate = [1.07, 1.02, 0.89, 0.76, 1.13];
// The two metal parts and the capped liquid column have different
// steady readings under the same flame. Only the pool boils.
const warm = [126, 93, 100, 100, 114];
const roomRate = [0.37, 0.45, 0.46, 0.15, 0.4];
// Insulating sleeves on the working set give even a single finger
// time to move on. A take loses heat a little faster than a rehearsal.
const insulated = [0.036, 0.022, 0.46, 0.085, 0.009];
const liquidLimit = fusion + 100;
const reservoir = liquidLimit + boiling;
export const capacity = 130; // mL at the start of a take
// The whistle needs the vapour from 4 mL. The stronger stage flame
// boils off 2 mL/s, so even a whole minute cannot empty the tray.
export const whistleCharge = 4 / capacity;
// The first water reaches the pool after the duck lifts and tips its jug.
export const pourStart = 1.04,
  pourEnd = 2.54,
  jugDuration = 3.54;
export type Rig = 'bench' | 'rehearsal' | 'take' | 'return' | 'jacket' | 'sample' | 'opening' | 'home';

export class Machine {
  private field = new Field(parts.length);
  private accumulator = 0;
  private readonly strokes = parts.map(() => 0);
  private readonly pulse = parts.map(() => 0);
  private readonly hot = (7 * (273.15 + launchMark)) / (273.15 + ambient);
  private exhaust = 0;
  private jug = -1;
  private condensing = false;
  constructor() {
    this.reset();
  }
  reset(tray?: 'ice' | 'boiling' | 'return') {
    this.exhaust = 0;
    this.jug = -1;
    this.condensing = false;
    this.accumulator = 0;
    this.strokes.fill(0);
    for (const i of parts) this.field.put(i, media[i], ambient);
    if (tray === 'return') this.field.put(0, M.Metal, 59);
    if (tray === 'ice' || tray === 'return') {
      this.field.put(3, M.Ice, 0);
    } else if (tray === 'boiling') this.field.put(3, M.Water, 100);
  }
  // A short insert on another prop starts from the live energy in
  // each sample. It cannot fill the whistle or move the real latch.
  preview() {
    const next = new Machine();
    for (const i of parts) next.field.heat(i, this.field.energy[i] - next.field.energy[i]);
    next.exhaust = this.exhaust;
    return next;
  }
  // Replace just the spent pool. Vent the last vapour so it cannot
  // condense into the fresh water as a second, unearned refill.
  refill() {
    this.stop(3);
    this.jug = 0;
    this.exhaust = 0;
    this.condensing = false;
    this.field.put(3, M.Water, ambient);
  }
  // A tap imparts a short pulse. Sustaining contact keeps the same source
  // applied. The tray also accepts heat at its two phase boundaries.
  touch(i: Part, dir: Direction, sustained = false) {
    if (i === 3 && this.jug >= 0) return;
    this.pulse[i] = dir;
    this.strokes[i] = Math.max(this.strokes[i], sustained ? 0.09 : 0.86);
  }
  stop(i: Part) {
    this.strokes[i] = 0;
  }
  // A lid catches vapour above the free tray. The return set has a
  // one-way hose instead. Keep both separate from the liquid's heat:
  // trapped vapour cannot keep a basin boiling after the flame leaves.
  private separateVapour() {
    const out = Math.max(0, this.field.energy[3] - liquidLimit);
    this.exhaust += out / boiling;
    this.field.heat(3, -out);
  }
  private tray(delta: number, minimum = 0) {
    const f = this.field;
    let next = Math.max(minimum, Math.min(reservoir - this.exhaust * boiling, f.energy[3] + delta));
    for (const edge of [0, fusion, liquidLimit]) if (Math.abs(next - edge) < 1e-9) next = edge;
    f.heat(3, next - f.energy[3]);
  }
  private tick(i: Part, fan: boolean, rig: Rig) {
    const f = this.field;
    if (i === 3) {
      if (this.jug >= 0) {
        this.jug += dt;
        if (this.jug >= jugDuration) this.jug = -1;
        return;
      }
      const heating = !fan && this.strokes[3] > 0 && this.pulse[3] > 0;
      if (!heating) this.separateVapour();
      this.condensing = !heating && this.exhaust > 0 && rig !== 'return' && rig !== 'home';
      if (this.condensing) {
        const cold = this.strokes[3] > 0 && this.pulse[3] < 0;
        this.exhaust = Math.max(0, this.exhaust - dt * (cold ? 0.37 : fan ? 0.32 : 0.081));
      }
    }
    if (fan) {
      this.stop(i);
      const delta = (media[i] === M.Water ? fusion : 0) + ambient - f.energy[i] * f.inverse[i];
      f.heat(i, (Math.sign(delta) * Math.min(Math.abs(delta), 65 * dt)) / f.inverse[i]);
    } else if (this.strokes[i] > 0) {
      this.strokes[i] -= dt;
      if (i === 3) {
        const d = this.pulse[i];
        // Give the sheet the same 4.5 s melting plateau as the key.
        // Once liquid, heat at 18 degrees per stage second, throttling
        // back to a simmer at boiling. The effective capacity stays
        // fixed as water is lost. The interview uses a gentler flame.
        let flow = 18;
        if (d > 0 && rig === 'home' && f.temperature[3] < 100 && f.temperature[3] + flow * dt >= 100) {
          // The first boiling frame is still a full tray. The next
          // exchange, after the camera settles, produces the first gas.
          this.tray(100 - f.temperature[3]);
          return;
        }
        if (d < 0 && (rig === 'opening' || rig === 'home') && f.temperature[3] <= 10.5 * dt) {
          // End the first pulse at the phase boundary, even when a slow
          // frame spans several ticks. The next pulse removes latent heat.
          if (f.temperature[3] > 0) {
            this.tray(-f.temperature[3]);
            this.stop(3);
            return;
          }
          flow = 6;
        } else if (d < 0) flow = f.temperature[3] > ambient ? 18 : 10.5;
        else if (rig === 'sample') flow = (boiling * 30) / (capacity * 60);
        else if (rig === 'jacket' || ((rig === 'return' || rig === 'home') && f.solid(3))) flow = 6;
        else if (f.temperature[3] >= 100) flow = (boiling * 2) / capacity;
        if (rig === 'home' && d > 0 && f.temperature[3] === 100 && this.exhaust < whistleCharge) {
          const target = liquidLimit + (whistleCharge - this.exhaust) * boiling;
          // Keep rounding in the last heat exchange from costing an
          // extra frame of water. There is only one whistle per trip.
          if (f.energy[3] + flow * dt >= target - 1e-9) {
            this.exhaust = whistleCharge;
            f.heat(3, liquidLimit - f.energy[3]);
            return;
          }
        }
        // The return tray and key start completely frozen. A cold
        // token can cool solid ice below zero. The energy of the field
        // brings it back to zero before any of the ice can melt.
        this.tray(d * flow * dt, rig === 'home' ? -10 : 0);
      } else {
        const source = this.pulse[i] > 0 ? warm[i] : 0;
        // Match the initial warming rate, then approach the new equilibrium.
        // The close-up uses a gentler cold pack. The same diameter
        // test still decides the exact tick on which the pin can fall.
        const coolingPin = rig === 'opening' && i === 4 && !source;
        const slow = coolingPin && f.temperature[i] <= ambient;
        const before = f.temperature[i];
        f.exchange(i, source, contactRate[i] * (source ? 80 / (source - ambient) : slow ? 0.54 : 1));
        // Mechanical stops release the token at the same temperature
        // even after the child has warmed the ring or bellows repeatedly.
        if (rig === 'home' && !source && (i === 0 || i === 2)) {
          const stop = i === 0 ? 14 : 7.2;
          if (before > stop && f.temperature[i] < stop) f.heat(i, (stop - f.temperature[i]) / f.inverse[i]);
        }
        // End rapid cooling at room temperature so even a reheated pin
        // starts the close-up at the same reading as a fresh one.
        if (coolingPin && !slow && f.temperature[i] < ambient) f.heat(i, (ambient - f.temperature[i]) / f.inverse[i]);
        // On the opening set the falling pin leaves the pack at the
        // first fitting tick, even if this frame still has ticks to run.
        if (slow && sphere(f.temperature[4]) <= bore(f.temperature[0])) this.stop(4);
        // The relief valve opens at the same mark on both sets.
        if (i === 2 && f.temperature[i] > launchMark) {
          f.heat(i, (launchMark - f.temperature[i]) / f.inverse[i]);
        }
      }
    } else {
      const rate = rig === 'bench' ? roomRate[i] : insulated[i] * (rig === 'rehearsal' && i !== 2 ? 0.42 : 1);
      // Insulate the bridge once a sheet starts. Its edge cannot retreat
      // while the child is working the gate. The flame and reset fan
      // can still supply the heat of fusion.
      if (
        rig === 'home' ||
        rig === 'opening' ||
        rig === 'jacket' ||
        (rig === 'return' && i === 0) ||
        (i === 3 && f.solid(i) > 0)
      )
        return;
      f.exchange(i, ambient, rate);
    }
  }
  step(seconds: number, fan = false, rig: Rig = 'bench') {
    this.accumulator += seconds;
    while (this.accumulator >= dt - 1e-9) {
      this.accumulator -= dt;
      for (const i of parts) this.tick(i, fan, rig);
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
    // The front edge of the ice coincides with the solid fraction.
    const thickness = this.field.solid(3);
    const steam = Math.min(1, this.exhaust + Math.max(0, (this.field.energy[3] - liquidLimit) / boiling));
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
      condensing: this.condensing,
      steam,
      jug: this.jug,
      fill: this.jug < 0 ? 1 - steam : Math.max(0, Math.min(1, (this.jug - pourStart) / (pourEnd - pourStart))),
      boiling: water === 100 && steam < 1 - 1e-9 && this.strokes[3] > 0 && this.pulse[3] > 0,
      thickness,
      ice: thickness,
    };
  }
}
export type Reading = ReturnType<Machine['read']>;
export const temperatures = (s: Reading) => [s.ring, s.liquid, s.gas, s.water, s.ball];
