import { count, counts, inside, openBook } from '../../kit/save';
import { length } from './direction';
import { belt, final, id, letters, limit, pulse, testing, total, verdict, type Take } from './rules';

export interface Save extends Take {
  run: number; result: ReturnType<typeof verdict>; opened: boolean; head: number;
  stats: ReturnType<typeof counts> & { misses: number; free: boolean };
}
export function fresh(run: number, mirror = false): Save {
  return { run, mirror, done: 0, first: '', guess: '', plans: [[], [], []], index: 0, attempt: 0,
    elapsed: 0, times: [], result: '', opened: false, head: 0, stats: { ...counts(), misses: 0, free: false } };
}

export function checkpointOf(raw: unknown): Save | null {
  const s = raw as Save;
  if (!s?.stats || !Array.isArray(s.plans) || s.plans.length !== 3 || !Array.isArray(s.times)) return null;
  const { done, index, stats: v, times, result } = s;
  if (![s.run, done, index, s.attempt, v.misses, v.first, v.shots, v.asked, v.right].every(count) ||
    !s.run || done > total || index > 2 || s.attempt > v.misses || v.right > v.asked || v.asked > 3 ||
    v.first > Math.min(1, v.shots) || !inside(v.time, 0, 1e8) || !inside(s.elapsed, 0, limit) ||
    !inside(s.head, 0, 20) || ![s.opened, s.mirror, v.free].every(x => typeof x === 'boolean')) return null;
  if (!['', 'bell', 'can'].includes(s.first) || !['', 'up', 'same'].includes(s.guess) ||
    (done > 1 && !s.first) || (!done && s.first) || (!!s.guess && !testing(s)) ||
    ((done || result || s.attempt) && !s.opened) || (!result && s.head) ||
    (done === 1 && !s.first && s.guess)) return null;
  const max = done === final ? Math.min(1, index) : done === belt ? index : !done ? 0 : -1;
  if (!s.plans.every((p, i) => Array.isArray(p) && p.length <= (i > max ? 0 : done ? 2 : 1) &&
    p.every(k => k === 'in' || k === 'out'))) return null;
  if (done === belt) {
    if (times.length !== s.plans[index].length || !times.every(t => inside(t, 0, limit + pulse)) ||
      (times.length && times[0] > s.elapsed) || (times.length === 2 && (times[1] < times[0] + pulse || times[1] > s.elapsed + pulse)) ||
      (!index && !times.length && s.elapsed) || letters(s).slice(0, index).some(l => l.result !== 'right')) return null;
  } else if (s.elapsed || times.length || (done !== final && index)) return null;
  if (s.head > length(s)) return null;
  if (result !== '' && result !== verdict(s) || ((!done || testing(s)) && result !== verdict(s))) return null;
  const failed = Number(!!result && result !== 'right' && result !== 'seen');
  if (done < total && v.asked || done < final && v.shots || Number(v.free) > v.misses) return null;
  if (!done && (v.misses !== s.attempt + failed || v.free !== !!v.misses)) return null;
  if (testing(s) && (s.attempt || v.free !== !!v.misses)) return null;
  if (done && s.attempt + failed + Number(v.free) > v.misses) return null;
  if (done === final && (v.shots !== s.attempt + Number(!!result) ||
    v.first !== Number(result === 'right' && !s.attempt))) return null;
  if (done === total && (s.attempt || !v.shots || v.misses < v.shots - 1 + Number(v.free) ||
    v.first !== Number(v.shots === 1))) return null;
  return s;
}
export const book = openBook(id, checkpointOf);
export const status = () => book.checkpoint && { done: book.checkpoint.done, total };
