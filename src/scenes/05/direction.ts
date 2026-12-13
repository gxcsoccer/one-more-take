import { deliver, exchange, start, support, visit, type Leg, type Pair } from '../../sim/ice';
import { course, desks, final, linking, openStation, race, ready, route, short, type Take } from './rules';
import type { Frame } from './set';

const clamp = (n: number) => Math.min(1, Math.max(n, 0));
const smooth = (n: number) => clamp(n) ** 2 * (3 - 2 * clamp(n));
const stationX = 26.16, reach = (20.54 + 12.772) / 2;
const entry = stationX + reach, exit = stationX - reach;

// A stamp buys three extra beats, stationary at the centre of the pad.
function cross(leg: Leg, fraction: number) {
  if (!leg.stop) return fraction * 2 - 1;
  return fraction < .16 ? -((1 - fraction / .16) ** 2)
    : fraction <= .84 ? 0 : ((fraction - .84) / .16) ** 2;
}

export function ride(legs: Pair<Leg>, timing: ReturnType<typeof course>, at: number, brief: boolean): Frame {
  const { approach, leave, arrive, carpet, gate } = timing;
  const { first, second, end } = deliver(legs, brief);
  const index = at < leave ? 0 : 1, here = legs[index], from = index ? first : start;
  const contact = index ? arrive : approach, away = index ? carpet : leave;
  const u = clamp((at - contact) / (away - contact)), finish = clamp((at - carpet) / (gate - carpet));
  const stamp = here.stop && u >= .5 ? index : index && legs[0].stop ? 0 : -1;
  const distance = at < approach ? -entry * smooth(at / 1.1)
    : at < leave ? -stationX + reach * cross(here, u)
    : at < arrive ? exit * ((at - leave) / (arrive - leave) * (brief ? 1 : 2) - (brief ? 0 : 1))
    : at < carpet ? stationX + reach * cross(here, u)
    : entry + 68 * (1 - (1 - finish) ** 2);
  const onCarpet = at >= carpet, ending = at - gate;
  const crossing = !onCarpet && at >= contact;
  const load = onCarpet ? exchange(second, (brief ? 6 : 8) * finish) : visit(from, here, u);
  return {
    ...load, stations: [legs[0].station, legs[1].station], liner: here.liner, distance,
    carX: onCarpet ? -7 * (1 - smooth(finish)) : crossing ? 10.4 * cross(here, u) + (index ? -3.2 : 3.2) : 3 * Math.tanh(distance / 12),
    brake: !brief, contact: crossing ? here.station : null, carpet: onCarpet, stamp, lever: here.stop ? 1 : -1, cue: false,
    lamps: at < leave ? 3 : at < arrive ? 2 : 1,
    covered: false, hideReading: false, lift: smooth(ending / .6),
    fallen: end.melt > support && ending >= .65,
  };
}

export const reveal = 5.2, replay = reveal + 2.23, fastTrip = 7.25;
export const bells = 5.8, linked = 3.85;

export function direct(s: Take, age: number): Frame {
  if (s.done === final) {
    const legs = route(s), timing = course(s);
    const failed = !!s.result && s.result !== 'right';
    if (failed && age >= replay) {
      const t = age - replay;
      const at = t < fastTrip ? t / fastTrip * timing.gate : timing.gate + t - fastTrip;
      return { ...ride(legs, timing, at, false), replay: true };
    }
    if (s.result && age >= reveal) return ride(legs, timing, timing.gate + age - reveal, false);

    // Only show the child's dispatch settings. The shutter is already
    // down on the very first frame, before any of those choices change.
    const rolling = !!s.result;
    const at = rolling ? age / reveal * timing.gate : 0;
    const f = ride(legs, timing, at, false);
    return { ...f, ...start, carX: 3 * Math.tanh(f.distance / 12), lamps: 0,
      stamp: -1, liner: 'steel', lever: s.stops[0] ? 1 : s.stops[1] ? -1 : 0,
      covered: true, contact: null, hideReading: rolling,
      plan: { liners: s.liners, reverse: desks(s.roll), ready: ready(s) } };
  }
  const timing = course(s);
  if (s.done > final) {
    return ride([{ liner: 'steel', station: 4, stop: true }, { liner: 'wood', station: 38, stop: false }],
      timing, timing.gate + 2, false);
  }
  const at = !s.result ? s.elapsed : timing.arrive + age;
  const f = ride(route(s), timing, at, s.done === short);
  f.cue = s.done === short && openStation(s) === 1 && f.liner === 'steel';
  return f;
}
export function finished(s: Take, age: number) {
  if (!s.result) return false;
  if (s.done === final) return age >= (s.result === 'right' ? reveal : replay + fastTrip) + 1.6;
  if (s.done === race) return age >= bells + .44;
  if (linking(s.done)) return age >= linked + .56;
  const { gate, arrive } = course(s);
  return age >= gate - arrive + 1.12;
}
