import { count, counts, inside, openBook } from '../../kit/save';
import { bounds, draw, emits, id, pool, start, total, type Pick, type Prop } from './rules';

export function fresh(run: number, previous: Prop[] = []) {
  return {
    run, stats: { ...counts(), found: 0, woke: 0, flat: 0 },
    rig: { aim: { ...start }, on: true, turned: false },
    charge: 1, stirring: 0, attempts: 0, clock: 0, moved: false,
    observed: {} as Partial<Record<Prop, boolean>>, lineup: draw(previous), picks: Array<Pick>(5).fill(null), exposed: false,
  };
}
export type Save = ReturnType<typeof fresh>;

export function checkpointOf(raw: unknown): Save | null {
  const s = raw as Save;
  if (!s?.stats || !s.rig?.aim || !count(s.run) || !s.run) return null;
  const { stats: v, rig, lineup, picks } = s;
  if (![v.found, v.asked, v.right, v.woke, v.flat, s.attempts].every(count) ||
      !inside(s.clock, 0, 1e8) || !inside(v.time, 0, 1e8) || !inside(s.charge, 0, 1) || !inside(s.stirring, 0, 1)) return null;
  if (![s.exposed, s.moved, rig.on, rig.turned].every(x => typeof x === 'boolean') ||
      !inside(rig.aim.x, bounds.left, bounds.right) || !inside(rig.aim.y, bounds.bottom, bounds.top)) return null;
  if (!Array.isArray(lineup) || lineup.length !== 5 || new Set(lineup).size !== 5 ||
      !lineup.every(k => pool.includes(k)) || !lineup.some(emits) || lineup.every(emits)) return null;
  if (!Array.isArray(picks) || picks.length !== 5 || !picks.every(p => p === null || typeof p === 'boolean')) return null;
  if (v.found > total || v.asked > 3 || v.right > v.asked || (v.found < total && v.asked)) return null;
  if (v.found < 4 && (s.exposed || picks.some(p => p !== null))) return null;
  if ((s.exposed && picks.includes(null)) || (!s.exposed && v.found === total)) return null;
  if (!s.observed || typeof s.observed !== 'object' || Array.isArray(s.observed)) return null;
  const seen = Object.keys(s.observed) as Prop[];
  if (!seen.every(item => pool.includes(item) && s.observed[item] === emits(item))) return null;
  if (!v.shots ? seen.length : v.shots === 1 ? seen.length !== 5 : seen.length < 6) return null;
  if ((s.exposed || v.shots >= 2) && !lineup.every(item => seen.includes(item))) return null;
  if (!s.exposed && v.shots === 1 && lineup.every(item => seen.includes(item))) return null;
  if (!s.exposed && picks.some(p => p !== null) && !s.moved) return null;
  if (guided(s) && picks.some((p, i) => p !== null && p !== s.observed[lineup[i]])) return null;
  if (!count(v.shots) || v.shots > 3 || (s.exposed && !v.shots) || (v.found < 4 && v.shots)) return null;
  const hit = s.exposed && lineup.every((item, i) => emits(item) === picks[i]);
  if ((v.shots === 3 && !hit) || (v.found === total && !hit) || v.first !== Number(hit && v.shots === 1)) return null;
  return s;
}

export const guided = (s: Save) => s.stats.shots - Number(s.exposed) >= 2;
export const book = openBook(id, checkpointOf);
export const status = () => book.checkpoint && { done: book.checkpoint.stats.found, total };
