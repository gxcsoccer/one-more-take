import { count, counts, inside, openBook } from '../../kit/save';
import { materials } from '../../sim/ice';
import { arrows, course, cycle, driving, final, id, linking, race, short, total, verdict, type Take } from './rules';

export interface Save extends Take {
  run: number; attempt: number;
  stats: ReturnType<typeof counts> & { misses: number; free: boolean };
}
export function fresh(run: number, roll = 0): Save {
  return { run, roll, done: 0, attempt: 0, elapsed: 0, result: '', liners: ['steel', null],
    stops: [false, false], tips: [null, null], arrows: [null, null], stats: { ...counts(), misses: 0, free: false } };
}

const pair = (a: unknown) => Array.isArray(a) && a.length === 2;
export function checkpointOf(raw: unknown): Save | null {
  const s = raw as Save;
  if (!s?.stats || ![s.liners, s.stops, s.tips, s.arrows].every(pair)) return null;
  const { done, stats: v } = s;
  if (![s.run, done, s.attempt, s.roll, v.misses, v.first, v.shots, v.asked, v.right].every(count) ||
    !s.run || done > total || s.roll >= cycle || !inside(v.time, 0, 1e8) || typeof v.free !== 'boolean' ||
    s.attempt > v.misses || v.first > Math.min(1, v.shots) || v.right > v.asked || v.asked > 3 ||
    (done < total && v.asked) || (done < final && v.shots) || Number(v.free) > v.misses) return null;
  if (!s.tips.every(m => m === null || (done === race && materials.includes(m))) ||
    s.tips[1] && (!s.tips[0] || s.tips[0] === s.tips[1]) ||
    !s.arrows.every(a => a === null || (linking(done) && arrows.includes(a)))) return null;
  if (!s.liners.every(m => m === null || (driving(done) || done === final) && (m === 'wood' || m === 'steel')) ||
    !s.stops.every(b => typeof b === 'boolean') ||
    !driving(done) && done !== final && s.stops.some(Boolean) ||
    done === final && s.stops.every(Boolean)) return null;
  if (driving(done)) {
    const { leave, arrive } = course(s);
    if (!s.liners[0] || !inside(s.elapsed, 0, arrive) || !!s.result !== (s.elapsed === arrive) ||
      (done === short && (s.liners[0] !== 'steel' || s.stops.some(Boolean))) ||
      (s.elapsed < leave && (s.liners[1] || s.stops[1]))) return null;
  } else if (s.elapsed !== 0) return null;
  if (s.result !== '' && s.result !== verdict(s)) return null;
  const failed = Number(!!s.result && s.result !== 'right');
  if (done === short && (v.misses !== s.attempt + failed || v.free !== !!v.misses)) return null;
  if (done > short && s.attempt + failed + Number(v.free) > v.misses) return null;
  if (done === final && (v.shots !== s.attempt + Number(!!s.result) ||
    v.first !== Number(s.result === 'right' && !s.attempt))) return null;
  if (done === total && (s.attempt || !v.shots || v.misses < v.shots - 1 + Number(v.free) ||
    v.first !== Number(v.shots === 1))) return null;
  return s;
}
export const book = openBook(id, checkpointOf);
export const status = () => book.checkpoint && { done: book.checkpoint.done, total };
