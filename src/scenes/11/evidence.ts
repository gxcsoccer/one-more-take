import { type Part } from '../../sim/stunt';
import { book, type Save } from './progress';
import { absent, cycle, final, lessons, need, rehearsal, rolling, test, verdict } from './rules';

const marker = (s: Save) => ({ take: s.done + 1, attempt: s.attempt + 1, at: +s.elapsed.toFixed(3) });

export function connect(s: Save) {
  if (!rehearsal(s.done) || s.connected || s.result) return;
  s.connected = true;
  book.record({ run: s.run, kind: 'take', shot: 'stunt-connect', objectives: ['H01'],
    data: { ...marker(s), part: lessons[s.done] } });
}
export function work(s: Save, part: Part) {
  if (s.result || s.showing || !rolling(s.done) || s.actions.length >= 2) return;
  const index = s.actions.length, cue = need(s.done)[index];
  s.actions.push(part);
  book.record({ run: s.run, kind: 'take', shot: 'stunt-work', objectives: ['H01', 'I04'],
    data: { ...marker(s), index, cue, part, right: cue === part } });
  if (part !== cue) cut(s);
  else s.showing = true;
}

/** A result is written once, on the button or clap. Replaying a saved
 * action can never spend a second take or rescore a guess. */
export function cut(s: Save) {
  if (s.result || s.showing) return;
  const result = verdict(s);
  if (!result) return;
  s.result = result;
  const right = result === 'right', hidden = s.done === final;
  if (!right) {
    s.stats.misses++;
    if (!hidden) s.stats.cuts++;
  }
  if (hidden) {
    s.stats.shots++;
    if (right && !s.attempt) s.stats.first++;
  }
  const order = test(s.roll);
  book.record({ run: s.run, kind: right ? 'got-shot' : 'take', shot: 'stunt-take', objectives: ['H01', 'I04'],
    data: { ...marker(s), result, right, prediction: hidden,
      plug: lessons[s.done] ?? '', connected: s.connected, actions: s.actions.join(','),
      suspect: s.suspect ?? '', choice: order.prints[s.choice] ?? '', slow: s.slow,
      fault: hidden ? order.fault : '', missing: hidden ? order.prints.find(p => absent(order.fault, p))! : '',
      prints: hidden ? order.prints.join(',') : '' } });
}

export function reset(s: Save) {
  if (!s.result) return;
  if (s.done === final) s.roll = (s.roll + 1) % cycle;
  if (s.result === 'right') { s.done++; s.attempt = 0; }
  else s.attempt++;
  s.result = '';
  s.connected = s.slow = s.showing = false;
  s.choice = -1;
  s.suspect = null;
  s.actions = [];
  s.elapsed = 0;
}
