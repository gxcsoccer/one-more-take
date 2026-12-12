import { count, counts, inside, openBook } from '../../kit/save';
import { parts } from '../../sim/stunt';
import { cycle, final, id, limit, need, rehearsal, rolling, total, verdict, type Outcome, type Take } from './rules';

export interface Save extends Take {
  run: number; attempt: number; result: Outcome; slow: boolean; showing: boolean;
  stats: ReturnType<typeof counts> & { misses: number; cuts: number };
}
export function fresh(run: number, roll = 0): Save {
  return { run, roll, done: 0, attempt: 0, result: '', slow: false, showing: false, connected: false, actions: [], elapsed: 0,
    suspect: null, choice: -1, stats: { ...counts(), misses: 0, cuts: 0 } };
}
export function checkpointOf(raw: unknown): Save | null {
  const s = raw as Save;
  if (!s?.stats || !Array.isArray(s.actions)) return null;
  const { done, stats: v } = s;
  if (![s.run, done, s.attempt, s.roll, v.misses, v.cuts, v.first, v.shots, v.asked, v.right].every(count) ||
    !s.run || done > total || s.roll >= cycle || !inside(s.elapsed, 0, limit) || !inside(v.time, s.elapsed, 1e8) ||
    s.attempt > v.misses || v.cuts > v.misses || v.first > Math.min(1, v.shots) || v.right > v.asked || v.asked > 3 ||
    (done < total && v.asked) || (done < final && v.shots) || (done === total && !v.shots)) return null;
  if (typeof s.connected !== 'boolean' || (!rehearsal(done) && s.connected) || typeof s.slow !== 'boolean' ||
    !(s.suspect === null || parts.includes(s.suspect)) || ![-1, 0, 1, 2].includes(s.choice) ||
    (done !== final && (s.suspect || s.choice !== -1 || s.slow))) return null;
  if (!rolling(done) && (s.actions.length || s.elapsed)) return null;
  if (s.actions.length > 2 || !s.actions.every((v, i) =>
    parts.includes(v) && (v === need(done)[i] || s.result === 'wrong' && i === s.actions.length - 1))) return null;
  if (typeof s.showing !== 'boolean' || s.showing && (!s.actions.length || !!s.result)) return null;
  if (s.result !== '' && s.result !== verdict(s)) return null;
  const failed = Number(!!s.result && s.result !== 'right');
  if (done < final && (v.misses !== v.cuts || s.attempt + failed > v.cuts)) return null;
  if (done === final && (v.shots !== s.attempt + Number(!!s.result) ||
    v.misses !== v.cuts + s.attempt + failed || v.first !== Number(s.result === 'right' && !s.attempt))) return null;
  if (done === total && (s.attempt || v.misses !== v.cuts + v.shots - 1 || v.first !== Number(v.shots === 1))) return null;
  return s;
}
export const book = openBook(id, checkpointOf);
export const status = () => book.checkpoint && { done: book.checkpoint.done, total };
