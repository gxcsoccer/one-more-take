import { openBook } from '../kit/save';
import { monster, type Pair } from './monster';

export const total = monster.waves.reduce((sum, w) => sum + w.targets.length, 0);
export const blindCount = monster.waves.flatMap(w => w.targets).filter(t => t.blind).length;
export const freshStats = () => ({ scared: 0, woke: 0, time: 0, shots: 0, first: 0, right: 0, asked: 0 });
export type Stats = ReturnType<typeof freshStats>;

export interface Checkpoint {
  run: number;
  stats: Stats;
  pair: Pair;
  waveStart: Pick<Stats, 'time' | 'woke'>;
  woken: boolean[];
  attempt: number;
  advice: string;
  /** A submitted pose whose reveal has not finished. Its evidence is already stored. */
  pending: boolean;
}

/** The count is the cursor. Advancing through a cheer can never repeat a completed target. */
export function nextUp(scared: number) {
  for (const [wave, w] of monster.waves.entries()) {
    if (scared < w.targets.length) return { wave, target: scared, blind: !!w.targets[scared].blind };
    scared -= w.targets.length;
  }
  return null;
}

const count = (n: number) => Number.isSafeInteger(n) && n >= 0;
const inside = (n: number, lo: number, hi: number) => Number.isFinite(n) && n >= lo && n <= hi;

/** Reject an inconsistent save rather than combining counters from different targets. */
export function checkpointOf(raw: unknown): Checkpoint | null {
  const c = raw as Checkpoint | undefined;
  if (!c?.stats || !c.pair || !c.waveStart || (!count(c.run) || !c.run)) return null;
  const { stats: s, pair, waveStart, attempt, pending, advice } = c;
  if (![s.scared, s.woke, s.shots, s.first, s.asked, s.right, attempt, waveStart.woke].every(count)) return null;
  if (!inside(s.time, 0, 1e8) || !inside(waveStart.time, 0, s.time) || waveStart.woke > s.woke) return null;
  if (!inside(pair.lampZ, monster.lamp.min, monster.lamp.max) || !inside(pair.duckX, monster.duck.min, monster.duck.max)) return null;
  if (s.scared > total || s.asked > 3 || s.right > s.asked || (s.scared < total && s.asked)) return null;
  if (!Array.isArray(c.woken) || c.woken.length > 3 || c.woken.some(b => typeof b !== 'boolean')) return null;
  if (typeof pending !== 'boolean' || !['', 'left', 'right', 'closer', 'further'].includes(advice)) return null;
  if (((pending || advice) && !attempt) || (pending && advice)) return null;
  const cursor = nextUp(s.scared);
  if (!cursor?.blind && attempt) return null;
  if (s.scared < total - blindCount && s.shots) return null;
  if (c.woken.length && (!cursor || cursor.blind || c.woken.length !== monster.waves[cursor.wave].targets[cursor.target].sleepers.length + 1)) return null;
  if (c.woken.filter(Boolean).length > s.woke) return null;
  const hits = Math.max(0, s.scared - (total - blindCount));
  if (s.first > hits || s.shots < hits * 2 - s.first + attempt) return null;
  if (s.first === hits && s.shots !== hits + attempt) return null;
  return c;
}

export const book = openBook(monster.id, checkpointOf);
