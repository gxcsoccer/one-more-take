import { count, counts, inside, openBook } from '../../kit/save';
import { interval } from '../../sim/heat';
import { choices, covered, demo, final, fullTrial, id, left, locked, patience, riseTime, supply,
  total, verdict, vessels, type Tag, type Take, type Vessel } from './rules';

export type Result = '' | 'right' | 'hot' | 'cold' | 'late';
export interface Save extends Take {
  run: number;
  stats: ReturnType<typeof counts> & { misses: number; walkouts: number };
  lamps: number;
  elapsed: number;
  tags: Partial<Record<Vessel, Tag>>;
  result: Result;
}

export function fresh(run: number): Save {
  return {
    run, stats: { ...counts(), misses: 0, walkouts: 0 },
    done: 0, attempt: 0, rehearsal: 0, station: -1, pours: [], lamps: 3, elapsed: 0, tags: {}, result: '',
  };
}
export const measured = (s: Save, v: Vessel) => s.done !== 1 || !!s.tags[v];
export const fetching = (s: Save) => s.done >= 2 && s.done < final && s.station < 0;
export const canLift = (s: Save, v: Vessel) => s.done < total && !s.result && !locked(s) && !fetching(s)
  && choices(s).includes(v) && measured(s, v) && left(s, v) > 0;
export const canClap = (s: Save) => s.done < total && !s.result && !!s.pours.length && (!demo(s) || fullTrial(s));

/** Rebuild each intermediate state. Impossible volumes or a saved label
 * cannot replace the water actually delivered by the chosen supply. */
export function checkpointOf(raw: unknown): Save | null {
  const s = raw as Save;
  if (!s?.stats || !s.tags || typeof s.tags !== 'object' || !Array.isArray(s.pours)) return null;
  const { stats: v, station, result, done } = s;
  if (![s.run, done, s.lamps, s.attempt, s.rehearsal, v.shots, v.first, v.misses, v.walkouts, v.asked, v.right].every(count)
    || !s.run || done > total || s.rehearsal > 2 || (done < final && s.rehearsal) || (done === total && s.rehearsal !== 2)
    || s.attempt > v.misses || s.lamps > 3 || v.walkouts !== Math.floor(v.misses / 3)
    || !inside(s.elapsed, 0, patience(s)) || !inside(v.time, s.elapsed, 1e8)
    || v.first > Math.min(v.shots, 1) || v.asked > 3 || v.right > v.asked || (done < total && v.asked)) return null;
  if (!['', 'late', 'right', 'hot', 'cold'].includes(result) || (!s.lamps && (!result || result === 'right'))) return null;
  if (![-1, 0, 1, 2].includes(station) || (station !== -1 && (done < 2 || done >= final))) return null;
  if ((station !== -1) !== !!s.tags.pitcher) return null;
  for (const [key, tag] of Object.entries(s.tags)) {
    if (!tag || ![tag.read, tag.column].every(n => count(n) && n <= 60) || !inside(tag.seconds, 0, 90)) return null;
    if (done === 1 ? !['kettle', 'bucket'].includes(key) : key !== 'pitcher') return null;
  }
  const replay: Save = { ...s, result: '', pours: [] };
  for (const p of s.pours) {
    if (!p || !vessels.includes(p.vessel) || !canLift(replay, p.vessel) || p.supply !== supply(s, p.vessel)
      || !Array.isArray(p.starts) || p.starts.length > left(replay, p.vessel)
      || (!p.starts.length && (done < 2 || demo(s)))) return null;
    if (p.starts.some((n, i) => !inside(n, riseTime, 100) || (i && n < p.starts[i - 1] + interval - 1e-8))) return null;
    replay.pours.push(p);
  }
  if (result && result !== 'late' && (!canClap(replay) || verdict(s) !== result)) return null;
  if (result === 'late' && s.elapsed < patience(s)) return null;
  if (done === total && (!v.shots || result || s.pours.length)) return null;
  if (done < total && !covered(s) && v.shots) return null;
  if (v.first && !(done === total || (covered(s) && result === 'right'))) return null;
  return s;
}
export const book = openBook(id, checkpointOf);
export const status = () => book.checkpoint && { done: book.checkpoint.done, total };
