import { Field, M, fusion } from './elements/materials';
import { column, expanded, pressure } from './elements/expansion';

// The detents of the five controls, from left to right on the console.
// A detent is one stage action, not a fixed heat or time interval.
export type Cue = 0 | 1 | 2 | 3 | 4;
export type Direction = -1 | 1;
export type Track = [number, number, number, number, number];
export type Start = { ring: number; liquid: number; gas: number; water: number };
export const opening: Start = { ring: 20, liquid: 50, gas: 20, water: 10 };
export const empty = (): Track => [0, 0, 0, 0, 0];
export const cost = (track: Track) => track.reduce((total, n) => total + Math.abs(n), 0);
export const pinFalls = [0, 2.55, 10.9715] as const;
export const rim = 14.821;
export const catchHeight = 13.048;
export const bore = (t: number) => 40 * expanded(t, 0.0002, 10);
const tongue = (fall: number) => 15.598 - fall;
const stem = (t: number) => column(t, 30, catchHeight, 2, 10);

function piston(t: number) {
  const chamber = new Field(1, 1, M.Air);
  chamber.put(0, M.Air, t);
  // A loaded piston maintains constant pressure. For this gas the
  // fixed-volume pressure ratio is the equal-pressure volume ratio.
  return 7 * pressure(chamber, 0);
}

const raised = piston(50);

function exchange(dish: Field, detents: number) {
  const direction = Math.sign(detents);
  for (let n = 0; n < Math.abs(detents); n++) {
    const fraction = Math.min(1, Math.abs(detents) - n);
    const atZero = dish.temperature[0] === 0;
    const changing = atZero && (direction < 0 ? dish.solid(0) < 1 : dish.solid(0) > 0);
    dish.heat(0, direction * fraction * (changing ? fusion / 2 : 10));
  }
}

export function read(track: Track, start = opening) {
  const ring = start.ring + 10 * track[0],
    liquid = start.liquid + 10 * track[1],
    gas = start.gas + 10 * track[2];
  const diameter = bore(ring);
  const shoulder = diameter >= 40.02 ? 2 : diameter >= 40.012 ? 1 : 0;
  const drop = pinFalls[shoulder],
    air = piston(gas);
  const dish = new Field(1, 1, M.Water);
  dish.put(0, M.Water, start.water);
  exchange(dish, track[3]);
  // The same water goes through both cues, including the two
  // different appearances of 0 °C on either side of a crossing.
  exchange(dish, track[4]);
  return {
    ring,
    diameter,
    shoulder,
    drop,
    pin: tongue(drop),
    liquid,
    level: stem(liquid),
    gas,
    air,
    lift: rim + 4 * (air - raised),
    water: dish.temperature[0],
    ice: dish.solid(0),
    lamps: Math.max(0, 12 - cost(track)),
  };
}
export type Reading = ReturnType<typeof read>;

export function connected(cue: Cue, s: Reading) {
  switch (cue) {
    case 0:
      return s.shoulder === 1;
    case 1:
      return s.shoulder === 1 && Math.abs(s.level - s.pin) < 0.16;
    case 2:
      return Math.abs(s.lift - rim) < 0.026;
    case 3:
      return s.ice === 1;
    case 4:
      return s.ice === 0 && s.water === 0;
  }
}
