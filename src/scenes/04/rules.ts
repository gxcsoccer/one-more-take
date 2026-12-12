import { bath, clamp01, degrees, interval, mix, pulse, watch, type Delivery } from '../../sim/heat';

export const id = 'bath';
export const waves = [
  { id: 'service', targets: [{}, {}] },
  { id: 'supply', targets: [{}, {}, {}] },
  { id: 'towel', targets: [{ blind: true }] },
];
export const total = waves.reduce((n, w) => n + w.targets.length, 0), final = total - 1;
export const vessels = ['kettle', 'bucket', 'cup', 'pitcher'] as const;
export type Vessel = typeof vessels[number];
export const capacity = { kettle: 3, bucket: 2, cup: 1, pitcher: 6 };
export const sources = ['sun', 'plate', 'fire'] as const;
export type Source = typeof sources[number];
export type Pour = Delivery & { vessel: Vessel };
export type Tag = { read: number; column: number; seconds: number };
export const hot = 50, cool = 24;
export interface Order { from: number; goal: number; source?: Source }
export const orders: Order[] = [
  { from: 34, goal: 36 }, { from: 40, goal: 37 },
  { from: 35, goal: 37, source: 'sun' }, { from: 33, goal: 38, source: 'plate' },
  { from: 34, goal: 38, source: 'fire' },
];
export const blind: Order[] = [35, 36, 34, 33].map(from => ({ from, goal: 38 }));
export const stationWater = (order: Order, i: number) => sources[i] === order.source ? hot : cool;
export const need = (o: Order, n: number) => degrees(mix(bath(o.from), hot, n)) === o.goal;

export interface Take {
  done: number; attempt: number; rehearsal: number; station: number; pours: Pour[];
}
export const demo = (s: Take) => s.done === final && s.rehearsal < 2;
export const covered = (s: Take) => s.done === final && !demo(s);
export function order(s: Take): Order {
  if (demo(s)) return { from: 35, goal: degrees(mix(bath(35), hot, s.rehearsal ? 6 : 1)) };
  return orders[s.done] ?? blind[s.attempt % blind.length];
}
export function supply(s: Take, v: Vessel) {
  if (s.done < 2) return (v === 'kettle') === (s.done === 0) ? hot : cool;
  if (s.done < final) return stationWater(order(s), s.station);
  return hot;
}
export const choices = (s: Take): readonly Vessel[] => s.done < 2 ? ['kettle', 'bucket']
  : demo(s) ? [s.rehearsal ? 'pitcher' : 'cup'] : covered(s) ? ['cup', 'pitcher'] : ['pitcher'];
export const left = (s: Take, v: Vessel) => capacity[v] -
  s.pours.reduce((n, p) => n + (p.vessel === v ? p.starts.length : 0), 0);
export const water = (s: Take) => s.pours.reduce((w, p) => watch(w, p), bath(order(s).from));
export const locked = (s: Take) => s.done >= 2 && !demo(s) && !!s.pours.length;
export const fullTrial = (s: Take) => demo(s) && !left(s, choices(s)[0]);
export const verdict = (s: Take) => {
  const n = degrees(water(s)) - order(s).goal;
  return n > 0 ? 'hot' : n < 0 ? 'cold' : 'right';
};
export const patience = (s: Take) => s.done === 1 ? 90 : s.done < final ? 60 : 50;

// Each 44 px band has an equal share of the rail. Pulling back cannot
// remove a dose. A short lift in the first band deliberately locks zero.
export const slack = 5;
export const band = (width: number, height: number) => Math.min(44, height * .054, width * .038);
export function dose(distance: number, step: number, rest: number) {
  return Math.min(rest, Math.max(0, Math.floor((distance - slack) / step)));
}
export const riseTime = .64, fallTime = .52, airTime = .14;
export interface Lift {
  pour: Pour; age: number; released: boolean;
}
export function lift(s: Take, v: Vessel): Lift {
  return { pour: { vessel: v, supply: supply(s, v), starts: [] }, age: 0, released: false };
}
export function pull(a: Lift, portions: number) {
  const starts = a.pour.starts;
  while (!a.released && starts.length < portions) {
    const prev = starts[starts.length - 1];
    // A second click during a pour queues behind it. After the valve
    // closes, finish the trip home before lifting for another dose.
    const next = !starts.length ? a.age + riseTime + airTime
      : a.age < prev + pulse ? Math.max(prev + interval, a.age + airTime)
      : Math.max(a.age, prev + pulse + fallTime) + riseTime + airTime;
    starts.push(next);
  }
}
export function finish(a: Lift) {
  const starts = a.pour.starts;
  return starts.length ? starts[starts.length - 1] + pulse + fallTime : 0;
}
export function movement(a: Lift) {
  const { age, pour: { starts } } = a;
  // The trip follows the valve pulses, independently of finger release.
  // At zero and between separated pours the vessel stands upright.
  let progress = 0;
  for (const t of starts) {
    const up = clamp01(1 + (age - t + airTime) / riseTime);
    const down = clamp01((age - t - pulse) / fallTime);
    progress = Math.max(progress, up * (1 - down));
  }
  const since = age - (starts.find(t => age < t + pulse) ?? Infinity);
  const front = clamp01((since + airTime) / airTime), tail = clamp01((since - pulse + airTime) / airTime);
  return { progress, front, tail };
}
