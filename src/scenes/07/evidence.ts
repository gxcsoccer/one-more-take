import { grams, type Delivery } from '../../sim/mail';
import { book, type Save } from './progress';
import { belt, dispute, fault, final, letters, verdict, type Dispute } from './rules';

export function challenge(s: Save, first: Dispute) {
  if (s.done !== 1 || s.first) return;
  s.first = first;
  book.record({ run: s.run, shot: 'mail-first', kind: 'take', objectives: ['M04'], data: { first } });
}

function record(trip: Delivery) {
  const { lane, keys, readings, end, result, stamp } = trip, before = readings[0];
  return { lane, keys: keys.join(','), start: before.k, puffs: before.puffs, grams: grams(before.puffs),
    end: end.k, left: end.puffs, after: grams(end.puffs), ml: end.ml, gap: stamp.gap,
    clearance: stamp.dry, print: stamp.print, result };
}

/** Log once, before the reel starts. Replay reads the same sequence of
 * physical states, never the current position of the animated water. */
export function cut(s: Save) {
  if (s.result) return;
  const result = verdict(s);
  if (!result) return;
  s.result = result;
  const run = s.run, test = dispute(s);
  if (test) {
    const data = { first: s.first, guess: s.guess, right: s.guess === 'up' };
    book.record({ run, shot: 'mail-' + test, kind: 'got-shot', objectives: ['M01', 'M03'],
      data: test === 'can' ? { ...data, before: grams(0), after: grams(1), attached: false }
        : { ...data, cylinder: 500, trough: 500, admitted: 500 } });
    return;
  }
  const right = result === 'right', prediction = s.done === final;
  const free = !s.done && !s.attempt && !right;
  if (free) s.stats.free = true;
  if (!right) s.stats.misses++;
  if (prediction) {
    s.stats.shots++;
    if (right && !s.attempt) s.stats.first++;
  }
  const trips = letters(s);
  const a = record(trips[prediction ? 0 : s.index]);
  const common = { run, shot: prediction ? 'mail-seal' : s.done === belt ? 'mail-belt' : 'mail-first-print',
    kind: right ? 'got-shot' as const : 'take' as const, objectives: ['M01', 'M03'] };
  const data = { ...a, right, attempt: s.attempt + 1, step: s.index, free, prediction, elapsed: s.elapsed };
  if (!prediction) book.record({ ...common, data });
  else {
    const b = record(trips[1]);
    book.record({ ...common, data: { ...data, firstFault: fault(s).index, cause: result,
      laneB: b.lane, keysB: b.keys, startB: b.start, endB: b.end, leftB: b.left, afterB: b.after,
      mlB: b.ml, gapB: b.gap, clearanceB: b.clearance, printB: b.print, resultB: b.result } });
  }
}

export function advance(s: Save) {
  if (!s.result) return;
  const more = s.done === belt && s.index < 2 && s.result === 'right';
  if (more) s.index++;
  else {
    if (s.result === 'right' || s.result === 'seen') { s.done++; s.attempt = 0; }
    else s.attempt++;
    s.index = 0;
    s.plans = [[], [], []];
  }
  s.guess = '';
  s.result = '';
  s.head = s.elapsed = 0;
  s.times = [];
}
