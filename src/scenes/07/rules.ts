import { deliver, type Air, type Key, type Lane } from '../../sim/mail';

export const id = 'mail', belt = 3, final = 4, total = 5;
export const waves = [{ targets: [{}] }, { targets: [{}, {}] }, { targets: [{}] }, { targets: [{ blind: true }] }];
export const limit = 8, pulse = .82;
export type Dispute = 'bell' | 'can';
export type Guess = 'up' | 'same';
export interface Take {
  done: number; attempt: number; mirror: boolean; first: Dispute | ''; guess: Guess | '';
  plans: Key[][]; index: number; elapsed: number; times: number[];
}
export const testing = (s: Take) => s.done === 1 || s.done === 2;
export function dispute(s: Take) {
  if (s.done === 1) return s.first;
  if (s.done === 2) return s.first === 'can' ? 'bell' : 'can';
  return '';
}
const reversed = (s: Take) => s.done === final && s.attempt % 2 ? !s.mirror : s.mirror;
export function start(s: Take): Air {
  if (!s.done || testing(s)) return { k: 3, puffs: 3, ml: 0 };
  return { k: 4, puffs: (s.done === belt ? 3 : 1) + Number(reversed(s)), ml: 0 };
}
export function route(s: Take): Lane[] {
  const high = reversed(s) ? -1 : 1, low = reversed(s) ? 1 : -1;
  return s.done === final ? [low, high] : s.done === belt ? [high, low, 0] : [0];
}
export function letters(s: Take) {
  let air = start(s);
  return route(s).map((lane, i) => {
    const trip = deliver(air, s.plans[i], lane);
    air = trip.end;
    return trip;
  });
}
export function fault(s: Take) {
  const trips = letters(s);
  const index = s.done === final ? trips.findIndex(trip => trip.result !== 'right') : s.index;
  return { index, result: index < 0 ? 'right' as const : trips[index].result };
}
export function verdict(s: Take) {
  if (s.done >= total) return '';
  if (testing(s)) return s.guess && dispute(s) ? 'seen' : '';
  if (s.done === final && s.index !== 2 || !s.done && !s.plans[0].length) return '';
  return fault(s).result;
}

export const canTap = (s: Take) => !testing(s) && s.done < total &&
  (s.done !== final || s.index < 2) && s.plans[s.index].length < (s.done ? 2 : 1);

export function tap(s: Take, key: Key) {
  if (!canTap(s)) return false;
  s.plans[s.index].push(key);
  if (s.done === belt) s.times.push(Math.max(s.elapsed, (s.times[0] ?? -pulse) + pulse));
  return true;
}

/** An earlier seal can be broken, but its successor must be planned
 * from the new end of A. Never carry a debit from a discarded plan. */
export function seal(s: Take, i: number) {
  if (s.done !== final || i < 0 || i > s.index || i >= 2) return false;
  if (i === s.index) s.index++;
  else {
    s.index = i;
    for (let j = i; j < 2; j++) s.plans[j] = [];
  }
  return true;
}
export function undo(s: Take) {
  if (s.done !== final) return false;
  if (s.index < 2 && s.plans[s.index].length) return !!s.plans[s.index].pop();
  if (!s.index) return false;
  s.index--;
  return true;
}
export const running = (s: Take) => s.done === belt && !!(s.index || s.times.length);
export const due = (s: Take) => s.elapsed >= limit || (s.times.length === 2 && s.elapsed >= s.times[1] + pulse);
