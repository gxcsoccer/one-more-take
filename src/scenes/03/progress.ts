import { count, counts, inside, openBook } from '../../kit/save';
import { clamps, fittings, id, initial, materials, order, results, total, validOrder, type Choice, type Look } from './rules';

export function fresh(run: number, previous: Look[] = []) {
  return {
    run, stats: { ...counts(), done: 0, misses: 0 }, rig: initial(0),
    clock: 0, elapsed: 0, attempts: 0, direction: 0, moved: false, miss: false,
    picks: Array<Choice>(3).fill(null), wanted: order(previous), slot: 0, exposed: false,
  };
}
export type Save = ReturnType<typeof fresh>;
export const guided = (s: Save) => s.stats.shots - Number(s.exposed) >= 2;
export const exact = (s: Save) => results(s.wanted, s.picks).every(r => r.correct);

export function checkpointOf(raw: unknown): Save | null {
  const s = raw as Save;
  if (!s?.stats || !s.rig || !count(s.run) || !s.run) return null;
  const { stats: v, rig, wanted, picks } = s;
  if (![v.done, v.misses, v.shots, v.asked, v.right, s.attempts, s.slot].every(count) ||
      ![v.time, s.clock, s.elapsed].every(n => inside(n, 0, 1e8)) ||
      ![s.moved, s.miss, s.exposed].every(b => typeof b === 'boolean')) return null;
  if (v.done > total || v.shots > 3 || v.asked > 3 || v.right > v.asked || (v.done < total && v.asked)) return null;
  if (![-1, 0, 1].includes(s.direction) || (s.direction && (!s.moved || v.done >= 4))) return null;
  if (s.attempts > v.misses || (s.miss && (v.done >= 4 || !s.attempts)) || (s.attempts && v.done >= 4)) return null;
  const fit = fittings[v.done], fixed = initial(v.done);
  for (const part of ['lamp', 'trolley', 'screen'] as const) {
    const [lo, hi] = clamps[part];
    if (!inside(rig[part], lo, hi) || (part !== fit?.move && rig[part] !== fixed[part])) return null;
  }
  if (![0, Math.PI].includes(rig.turn) || (v.done >= 2 && rig.turn !== fixed.turn)) return null;
  if (!Array.isArray(wanted) || !validOrder(wanted) || !Array.isArray(picks) || picks.length !== 3 ||
      !picks.every(k => k === null || materials.includes(k)) || s.slot > 2) return null;
  if (v.done < 4 && (v.shots || s.exposed || picks.some(Boolean) || s.slot)) return null;
  if (v.done === 4 && !s.moved && picks.some(Boolean)) return null;
  if (s.exposed && (!v.shots || picks.includes(null))) return null;
  const hit = s.exposed && exact(s);
  if ((v.done === total && !hit) || (v.shots === 3 && !hit) || v.first !== Number(hit && v.shots === 1)) return null;
  return s;
}
export const book = openBook(id, checkpointOf);
export const status = () => book.checkpoint && { done: book.checkpoint.stats.done, total };
