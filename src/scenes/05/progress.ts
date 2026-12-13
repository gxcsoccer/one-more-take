import { count, counts, inside, openBook } from '../../kit/save';
import type { Evidence } from '../../kit/evidence';
import type { Material } from '../../sim/ice';
import { layout, total } from './layout';
import { id, outcome } from './rules';

export interface Save {
  run: number;
  level: number;
  phase: 'arrange' | 'burn' | 'reward' | 'photo' | 'album' | 'wrap';
  materials: Material[];
  released: boolean;
  /** A spoon set aside temporarily. Its home is the only gap in the chain. */
  parked: number | null;
  misses: number;
  // Winning arrangements are the negatives. Only these few bytes per
  // level are needed to reshoot the whole album on a different screen.
  wins: Material[][];
  stats: ReturnType<typeof counts> & { misses: number };
}

export function fresh(run: number): Save {
  return {
    run,
    level: 0,
    phase: 'arrange',
    materials: layout(0).start,
    released: false,
    parked: null,
    misses: 0,
    wins: [],
    stats: { ...counts(), misses: 0 },
  };
}
export function openLevel(s: Save, level: number) {
  if (!count(level) || level >= total || level > s.wins.length) return false;
  s.level = level;
  s.materials = layout(level).start;
  s.phase = 'arrange';
  s.released = false;
  s.parked = null;
  s.misses = 0;
  return true;
}

export function locked(s: Save, slot: number) {
  return slot === s.materials.length - 1 && layout(s.level).gift !== undefined && !s.released;
}
export function onChain(level: number, i: number) {
  return count(i) && layout(level).links.some((link) => link.slot === i);
}
export function park(s: Save, i: number) {
  if (s.phase !== 'arrange' || s.parked !== null || !onChain(s.level, i)) return false;
  s.parked = i;
  return true;
}
export function exchange(s: Save, a: number, b: number) {
  const m = s.materials;
  if (s.phase !== 'arrange' || a === b || ![a, b].every((i) => count(i) && i < m.length && !locked(s, i))) return false;
  // Filling the gap sends the parked spoon to the vacated position.
  if (s.parked === a || s.parked === b) s.parked = null;
  [m[a], m[b]] = [m[b], m[a]];
  return true;
}

// A pending exposure is immutable. Reloading it plays it from the start.
// Committing the result and its observation is a single book write.
export function develop(s: Save): Omit<Evidence, 'at' | 'level'> | null {
  if (s.phase !== 'burn' || s.parked !== null) return null;
  const board = layout(s.level);
  const result = outcome(board, s.materials, s.released);
  const step = Number(s.released) + 1;
  const attempt = s.misses + 1;
  s.stats.shots++;
  s.phase = result.reward ? 'reward' : 'photo';
  if (result.won) {
    s.wins[s.level] = s.materials.slice();
    s.misses = 0;
  } else if (result.reward) s.misses = 0;
  else {
    s.misses++;
    s.stats.misses++;
  }
  return {
    run: s.run,
    shot: 'ice-' + (s.level + 1) + '-' + step,
    kind: result.won || result.reward ? 'got-shot' : 'take',
    objectives: ['T07', 'I04'],
    data: {
      level: s.level + 1,
      step,
      attempt,
      setup: s.materials.join(','),
      purpose: board.actors.map((a) => (a.thaw ? 'thaw' : 'protect')).join(','),
      warmed: result.warm.map(Number).join(','),
      reason: result.reason,
      right: result.won || result.reward,
      freed: result.reward,
    },
  };
}

/** A second miss can still point to the previous take on retry. If the
 * child has since rearranged the spoons, that take no longer describes
 * the board, even when a reload or a demonstration clears the UI. */
export function repeatHint(s: Save, last?: Pick<Evidence, 'kind' | 'data'>) {
  return (
    s.phase === 'arrange' &&
    s.parked === null &&
    s.misses >= 2 &&
    last?.kind === 'take' &&
    last.data?.level === s.level + 1 &&
    last.data.step === 1 + Number(s.released) &&
    last.data.setup === s.materials.join(',')
  );
}

function validLayout(index: number, pieces: unknown, released: boolean): pieces is Material[] {
  const { start, gift } = layout(index);
  if (!Array.isArray(pieces) || pieces.length !== start.length || (released && gift === undefined)) return false;
  if (!released && gift !== undefined && pieces.at(-1) !== 'steel') return false;
  return (['wood', 'steel'] as const).every(
    (m) => pieces.filter((x) => x === m).length === start.filter((x) => x === m).length
  );
}
export function checkpointOf(raw: unknown): Save | null {
  const s = raw as Save;
  if (!s?.stats || !Array.isArray(s.wins) || s.wins.length > total || typeof s.released !== 'boolean') return null;
  const v = s.stats,
    done = s.wins.length;
  if (
    ![s.run, s.level, s.misses, v.shots, v.misses, v.asked, v.right, v.first].every(count) ||
    !s.run ||
    s.level >= total ||
    v.first !== 0 ||
    s.level > done ||
    s.misses > v.misses ||
    !inside(v.time, 0, 1e8) ||
    v.right > v.asked ||
    v.asked > 3 ||
    (done < total && v.asked) ||
    !validLayout(s.level, s.materials, s.released)
  )
    return null;
  if (!['arrange', 'burn', 'reward', 'photo', 'album', 'wrap'].includes(s.phase)) return null;
  if ((s.phase === 'album' || s.phase === 'wrap') && done !== total) return null;
  if (s.parked !== null && (s.phase !== 'arrange' || !onChain(s.level, s.parked))) return null;
  let minimum = done;
  for (let i = 0; i < done; i++) {
    const board = layout(i),
      earned = board.gift !== undefined;
    if (!validLayout(i, s.wins[i], earned) || !outcome(board, s.wins[i], earned).won) return null;
    if (earned) minimum++;
  }
  if (s.level === done && (s.released || s.phase === 'reward')) minimum++;
  if (v.shots < minimum + v.misses) return null;
  const result = outcome(layout(s.level), s.materials, s.released);
  if (s.phase === 'reward' && (!result.reward || s.misses)) return null;
  if (s.phase === 'photo') {
    if (result.reward || result.won !== !s.misses) return null;
    if (result.won && s.wins[s.level]?.join() !== s.materials.join()) return null;
  }
  return s;
}
export const book = openBook(id, checkpointOf);
export const status = () => book.checkpoint && { done: book.checkpoint.wins.length, total };
