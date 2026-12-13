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
  /** Burns since entering this board, including misses before a spoon was released. */
  burns: number;
  stamped: boolean[];
  /** The child may still be reading when a tab is closed after the crossing demo. */
  crossingNotes?: true;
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
    burns: 0,
    stamped: [],
    wins: [],
    stats: { ...counts(), misses: 0 },
  };
}
export function openLevel(s: Save, level: number) {
  if (!count(level) || level >= total || level > s.wins.length) return false;
  s.level = level;
  delete s.crossingNotes;
  s.materials = layout(level).start;
  s.burns = 0;
  s.phase = 'arrange';
  s.released = false;
  s.parked = null;
  s.misses = 0;
  return true;
}

/** Only a player's completed burns use film. A pending exposure is
 * displayed as already fed into the camera, even after a reload. */
export const frames = (level: number) => 1 + Number(layout(level).gift !== undefined);
export function film(s: Save) {
  const used = s.burns + Number(s.phase === 'burn');
  return Math.max(0, frames(s.level) - used);
}
export function cleanPrint(s: Save) {
  return s.phase === 'photo' && !s.misses && s.burns === frames(s.level);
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
  s.burns++;
  s.phase = result.reward ? 'reward' : 'photo';
  if (result.won) {
    s.misses = 0;
    // A later, messy win cannot borrow the gold stamp or replace its picture.
    if (!s.stamped[s.level] || cleanPrint(s)) {
      s.wins[s.level] = s.materials.slice();
      s.stamped[s.level] = cleanPrint(s);
    }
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
      clean: result.won && cleanPrint(s),
    },
  };
}

/** The next arrangement starts without a marker. Keep the miss count
 * so a further failed photo can point to its own cause. */
export function retryTake(s: Save) {
  if (s.phase !== 'photo') return false;
  s.phase = 'arrange';
  return true;
}

function validLayout(index: number, pieces: unknown, released: boolean): pieces is Material[] {
  const { start, gift } = layout(index);
  if (!Array.isArray(pieces) || pieces.length !== start.length || (released && gift === undefined)) return false;
  if (!released && gift !== undefined && pieces.at(-1) !== 'steel') return false;
  return (['wood', 'steel'] as const).every(
    (m) => pieces.filter((x) => x === m).length === start.filter((x) => x === m).length
  );
}

// The previous release stored a print as the positions of the spoons,
// not a bitmap. Recreate each earned print on the current set. The take
// book retains the player's actual choices, including failed attempts.
const reprints: Partial<Record<number, string>> = {
  1: 'sssww',
  3: 'sswssssw',
  5: 'swwwsssww',
  6: 'swssswwwww',
  7: 'swwwsssww',
};
function migrate(s: Save): Save {
  const wins = s.wins.map((row, i) => {
    const print = reprints[i];
    return print ? Array.from(print, (m): Material => (m === 's' ? 'steel' : 'wood')) : row;
  });
  const next = { ...s, wins, stamped: s.stamped ?? wins.map(() => false), burns: s.misses };
  if (s.phase === 'album' || s.phase === 'wrap' || (s.phase === 'photo' && !s.misses)) {
    next.materials = wins[s.level]?.slice();
    next.released = layout(s.level).gift !== undefined;
    next.burns = frames(s.level);
    next.misses = 0;
  } else if (s.phase === 'burn' || reprints[s.level]) {
    // An interrupted shot must not score or spend film on a different set.
    openLevel(next, s.level);
  }
  return next;
}

export function checkpointOf(raw: unknown): Save | null {
  let s = raw as Save;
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
    (done < total && v.asked)
  )
    return null;
  if (!['arrange', 'burn', 'reward', 'photo', 'album', 'wrap'].includes(s.phase)) return null;
  if ((s.phase === 'album' || s.phase === 'wrap') && done !== total) return null;
  if (s.burns === undefined) {
    const spoons = (row: unknown) =>
      Array.isArray(row) && row.length > 0 && row.every((m) => m === 'wood' || m === 'steel');
    if (!spoons(s.materials) || !s.wins.every(spoons)) return null;
    s = migrate(s);
  }
  if (
    (s.crossingNotes !== undefined && (s.crossingNotes !== true || s.level !== 2 || s.phase !== 'arrange')) ||
    !count(s.burns) ||
    s.burns > v.shots ||
    s.burns < s.misses ||
    !Array.isArray(s.stamped) ||
    s.stamped.length !== done ||
    !s.stamped.every((x) => typeof x === 'boolean') ||
    !validLayout(s.level, s.materials, s.released)
  )
    return null;
  if (s.parked !== null && (s.phase !== 'arrange' || !onChain(s.level, s.parked))) return null;
  let minimum = done;
  for (let i = 0; i < done; i++) {
    const board = layout(i),
      earned = board.gift !== undefined;
    if (!validLayout(i, s.wins[i], earned) || !outcome(board, s.wins[i], earned).won) return null;
    if (earned) minimum++;
  }
  if (s.level === done && (s.released || s.phase === 'reward')) minimum++;
  if (v.shots < minimum + v.misses || s.burns < s.misses + Number(s.released || s.phase === 'reward')) return null;
  const result = outcome(layout(s.level), s.materials, s.released);
  if (s.phase === 'reward' && (!result.reward || s.misses)) return null;
  if (s.phase === 'photo') {
    if (result.reward || result.won !== !s.misses || (result.won && s.burns < frames(s.level))) return null;
    if (result.won && !(s.stamped[s.level] && !cleanPrint(s)) && s.wins[s.level]?.join() !== s.materials.join())
      return null;
  }
  return s;
}
export const book = openBook(id, checkpointOf);
export const status = () => book.checkpoint && { done: book.checkpoint.wins.length, total };
