import { inTime, shut } from '../../sim/stride';
import type { Part, Picture } from '../../sim/stunt';
export { inTime, open, shut } from '../../sim/stride';

export const id = 'stunt';
export const lessons: Part[] = ['reel', 'frame'];
export const runs: [Part, Part][] = [['food', 'pump'], ['air', 'pump'], ['frame', 'reel']];
export const waves = [
  { id: 'rehearse', targets: lessons.map(() => ({})) },
  { id: 'stunts', targets: runs.map(() => ({})) },
  { id: 'secret', targets: [{ blind: true }] },
];
export const final = lessons.length + runs.length, total = final + 1;
export const rehearsal = (done: number) => done < lessons.length;
export const rolling = (done: number) => !rehearsal(done) && done < final;
export const limit = 16;
export const need = (done: number) => runs[done - lessons.length];

/** A missing joint and a missing pull both ground the shoe. The close-up
 * of the reel is different in those two tests. A roll never includes two
 * failed photographs. */
export function absent(fault: Part, image: Picture) {
  if (image === 'shoe' || image === 'frame') return fault === 'reel' || fault === 'frame';
  return image === fault;
}
export interface Test { fault: Part; prints: Picture[] }
const rolls: Test[] = [
  { fault: 'frame', prints: ['air', 'pump', 'shoe'] },
  { fault: 'reel', prints: ['shoe', 'air', 'pump'] },
  { fault: 'air', prints: ['food', 'air', 'shoe'] },
  { fault: 'food', prints: ['pump', 'air', 'food'] },
  { fault: 'pump', prints: ['pump', 'shoe', 'air'] },
  { fault: 'frame', prints: ['food', 'frame', 'reel'] },
  { fault: 'reel', prints: ['air', 'food', 'reel'] },
  { fault: 'air', prints: ['air', 'food', 'pump'] },
  { fault: 'food', prints: ['shoe', 'food', 'air'] },
  { fault: 'pump', prints: ['air', 'reel', 'pump'] },
];
export const cycle = rolls.length * 3;
export function test(index: number): Test {
  const { fault, prints } = rolls[index % rolls.length];
  const offset = Math.floor(index / rolls.length) % 3;
  return { fault, prints: prints.slice(offset).concat(prints.slice(0, offset)) };
}
export function correct(t: Test, suspect: Part | null, choice: number) {
  return suspect === t.fault && absent(t.fault, t.prints[choice]);
}

export interface Take {
  done: number; connected: boolean; actions: Part[]; elapsed: number;
  suspect: Part | null; choice: number; roll: number;
}
export type Outcome = '' | 'right' | 'loose' | 'wrong' | 'early' | 'late' | 'fault' | 'effect';
export function verdict(s: Take): Outcome {
  if (rehearsal(s.done)) return s.connected ? 'right' : 'loose';
  if (rolling(s.done)) {
    if (s.actions.some((v, i) => v !== need(s.done)[i])) return 'wrong';
    if (s.elapsed >= shut) return 'late';
    return s.actions.length === 2 && inTime(s.elapsed) ? 'right' : 'early';
  }
  if (s.done !== final || !s.suspect || s.choice < 0) return '';
  const order = test(s.roll);
  return s.suspect !== order.fault ? 'fault' : correct(order, s.suspect, s.choice) ? 'right' : 'effect';
}
