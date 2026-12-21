import { cursor } from '../../kit/run';
import { count, counts, inside, openBook, validTake, type SavedTake } from '../../kit/save';
import { monster, type Pair } from './rules';

const { waves, lamp, duck } = monster;
export const total = waves.reduce((sum, w) => sum + w.targets.length, 0);
export const blindCount = waves.flatMap(w => w.targets).filter(t => t.blind).length;
export const freshStats = () => ({ ...counts(), scared: 0, woke: 0 });
export type Stats = ReturnType<typeof freshStats>;
export const nextUp = (done: number) => cursor(waves, done);

export interface Checkpoint extends SavedTake {
  stats: Stats;
  pair: Pair;
  waveStart: Pick<Stats, 'time' | 'woke'>;
  woken: boolean[];
}

/** The two tracks, the number of neighbours and the valid hints belong to this scene. */
export function checkpointOf(raw: unknown): Checkpoint | null {
  const c = raw as Checkpoint | undefined;
  if (!validTake(c, waves, c?.stats?.scared) || !c.pair) return null;
  const { stats, pair, waveStart, woken } = c;
  if (!inside(pair.lampZ, lamp.min, lamp.max) || !inside(pair.duckX, duck.min, duck.max)) return null;
  if (!count(stats.woke) || !count(waveStart.woke) || waveStart.woke > stats.woke) return null;
  if (!['', 'left', 'right', 'closer', 'further'].includes(c.advice)) return null;
  const next = nextUp(stats.scared);
  const rooms = next && !next.blind ? waves[next.wave].targets[next.target].sleepers.length + 1 : 0;
  if (!Array.isArray(woken) || (woken.length && woken.length !== rooms)) return null;
  if (woken.some(b => typeof b !== 'boolean') || woken.filter(Boolean).length > stats.woke) return null;
  return c;
}

export const book = openBook(monster.id, checkpointOf);

export const status = () => book.checkpoint && { done: book.checkpoint.stats.scared, total };
