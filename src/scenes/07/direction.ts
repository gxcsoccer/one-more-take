import { clip, rack, water, type Air, type Delivery, type Key, type Lane } from '../../sim/mail';
import type { Save } from './progress';
import { belt, dispute, final, letters, pulse, start, type Take } from './rules';

export const dive = 2.85, focusIn = .42, strike = focusIn + 1.04, high = water(3).high + 1.05;
export const shut = .78, reveal = 1.23, segment = 5.16, replayStrike = 2.07;
export const ramp = (x: number) => Math.max(0, Math.min(1, x));
export const ease = (x: number) => {
  const t = ramp(x);
  return t * t * (3 - 2 * t);
};
export const drop = (s: Take) => s.done === belt
  ? .48 + Math.max(0, (s.times.at(-1) ?? -pulse) + pulse - s.elapsed) : strike;
export function length(s: Take) {
  if (s.done === final) return reveal + 2 * segment;
  if (dispute(s)) return dispute(s) === 'can' ? 3.92 : 7.05;
  return drop(s) + 2.61;
}
export const finished = (s: Save, age: number) => !!s.result && age >= length(s);
export function still(air: Air, lane: Lane = 0) {
  return { ...air, lane, rise: 0, lift: 0, release: 0, key: '' as Key | '', depth: 0,
    flip: 0, print: '' as Delivery['stamp']['print'] | '', look: 0, suck: 0, wind: 0,
    focus: 0, cover: 0, reel: -1, pointer: false, surveying: false };
}
export type Frame = ReturnType<typeof still>;

export function change(f: Frame, before: Air, after: Air, key: Key, t: number) {
  const flow = ease((t - .08) / .59);
  Object.assign(f, flow > .78 ? after : before);
  f.k = before.k + (after.k - before.k) * flow;
  f.key = key;
  f.depth = Math.sin(Math.PI * ramp(t / .34));
  f.release = key === 'out' && after.k > before.k ? ramp(t / pulse) : 0;
  f.wind = flow * Math.PI;
}

const park = (lane: Lane) => rack - clip(lane) - .08;
function stamp(f: Frame, trip: Delivery, t: number) {
  const up = park(f.lane);
  f.lift *= 1 - ease((t + .35) / .35);
  f.lift += up * ease((t - .63) / .55);
  f.print = t >= 0 ? trip.stamp.print : '';
  f.flip = ease((t - 1.09) / .8);
  if (f.print === 'wet') {
    f.look = ease((t - 1.16) / .36) - ease((t - 2.1) / .54);
    f.suck = ease((t - 1.52) / .28) - ease((t - 2.51) / .49);
  }
}

function move(trip: Delivery, time: number, times: number[]) {
  const f = still(trip.readings[0], trip.lane);
  f.lift = park(f.lane);
  f.pointer = true;
  trip.keys.forEach((key, i) => {
    if (time >= times[i]) change(f, trip.readings[i], trip.readings[i + 1], key, time - times[i]);
  });
  return f;
}

export function direct(s: Save, age: number) {
  const trips = letters(s);
  if (s.done === final) {
    if (!s.result || age <= .45) {
      const f = still(start(s));
      f.cover = s.result ? 1 : ease(age / shut);
      // The gauge and meter are public. Neither waterline follows the plan.
      const { puffs, ml } = trips[1].end;
      f.puffs = puffs;
      f.ml = ml;
      return f;
    }
    const reel = Number(age >= reveal + segment), t = age - reveal - segment * reel;
    const f = move(trips[reel], t, [0, pulse]);
    f.reel = reel;
    f.cover = 1 - ease((age - .45) / (reveal - .45));
    stamp(f, trips[reel], t - replayStrike);
    return f;
  }
  if (s.done === belt) {
    const trip = trips[s.index];
    const f = move(trip, s.elapsed + (s.result ? age : 0), s.times);
    if (s.result) stamp(f, trip, age - drop(s));
    return f;
  }
  const f = still(start(s));
  if (!s.opened) f.rise = high * (1 - ease((age - .33) / (dive - .33)));
  if (s.done === 0 && s.result) {
    const trip = trips[0];
    // Move the camera before the first puff and hold it steady through
    // contact so that a real one-mark rise is easy to follow.
    f.focus = ease(age / focusIn) - ease((age - strike - .41) / .63);
    change(f, trip.readings[0], trip.end, trip.keys[0], Math.max(0, age - focusIn));
    f.depth = Math.sin(Math.PI * ramp(age / .34));
    f.lift = .72 * ease(age / .33);
    stamp(f, trip, age - strike);
  } else if (dispute(s) === 'bell') {
    f.surveying = !s.result;
    f.lift = park(0);
    f.pointer = !!s.result;
    if (s.result) change(f, start(s), { k: 4, puffs: 3, ml: 500 }, 'out', age - 5.25);
  }
  return f;
}
