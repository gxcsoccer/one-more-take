import { reach, routes, type Board, type Material } from '../../sim/ice';

export const id = 'ice';
export function goal(level: number, released: boolean, original = false) {
  if (released) return level === 5 && original ? 'ice.play.nextCold' : 'ice.play.nextTwo';
  if (level === 5 && !original) return 'ice.play.goal7';
  return 'ice.play.goal' + level;
}

/** A plate can change only once in a take. A rescued spoon-bearer stays
 * free when the player rebuilds a path to the remaining friends. */
export function outcome(board: Board, materials: Material[], released: boolean) {
  const { actors, gift } = board;
  const d = routes(board, materials);
  const warm = actors.map(({ at }, i) => (released && i === gift) || d[at] <= reach);
  const right = actors.map(({ thaw }, i) => warm[i] === thaw);
  const lost = actors.some(({ thaw }, i) => !thaw && warm[i]);
  const reward = !lost && gift !== undefined && !released && warm[gift];
  const won = !reward && right.every(Boolean);
  function reason() {
    if (lost) return 'melt';
    if (reward) return 'gift';
    if (!won) {
      const metal = routes(board, materials, Infinity);
      const needed = gift !== undefined && !released ? [actors[gift]] : actors.filter((p, i) => p.thaw && !warm[i]);
      return needed.some((p) => Number.isFinite(metal[p.at])) ? 'detour' : 'blocked';
    }
    if (!actors.some((p) => p.thaw)) return 'cold';
    return actors.some((p) => !p.thaw) ? 'both' : 'warm';
  }
  return { warm, right, reward, won, reason: reason() };
}
export type Outcome = ReturnType<typeof outcome>;

export type Cause = { kind: 'friend' | 'spoon'; index: number } | { kind: 'path'; index: number; fraction: number };
export function explanation(level: number, reason: string, original = false) {
  if (original && level === 7 && reason === 'both') return 'ice.play.pair';
  return 'ice.play.' + (['cold', 'warm', 'both'].includes(reason) ? 'win' + level : reason);
}

/** Trace the child's own shot. On a melt, walk back from the Queen to
 * the metal spoon feeding her branch, even through fixed connectors.
 * For cold ice, walk the short route to its first wooden contact, or the
 * all-metal detour to the very spot reached as the burner went out. */
export function cause(board: Board, materials: Material[], released: boolean): Cause | null {
  const result = outcome(board, materials, released);
  if (result.won || result.reward) return null;
  const { actors, gift, links } = board;
  const melt = result.reason === 'melt';
  const target = melt
    ? actors.findIndex((p, i) => !p.thaw && result.warm[i])
    : gift !== undefined && !released
      ? gift
      : actors.findIndex((p, i) => p.thaw && !result.warm[i]);
  const wood = result.reason === 'blocked';
  const d = routes(board, materials, wood ? 1 : Infinity);
  const path = routes(board, materials);
  let at = actors[target].at;
  const terminals = new Set(actors.map((a) => a.at));
  while (d[at] > 0) {
    const index = links.findIndex(({ a, b, length, slot }) => {
      if (a !== at && b !== at) return false;
      if (!wood && slot >= 0 && materials[slot] === 'wood') return false;
      const prev = a === at ? b : a;
      return !terminals.has(prev) && Math.abs(d[prev] + length - d[at]) < 1e-7;
    });
    if (index < 0) break;
    const { a, b, length, slot } = links[index];
    const prev = a === at ? b : a;
    if (melt && slot >= 0) return { kind: 'spoon', index: slot };
    // A side branch can just reach the far side of a wooden spoon,
    // without leaving enough time for the next link. Its near side
    // still explains why the short route failed.
    if (wood && slot >= 0 && materials[slot] === 'wood' && path[prev] <= reach) return { kind: 'spoon', index: slot };
    if (!wood && path[prev] <= reach && path[at] > reach) {
      const fraction = Math.max(0, Math.min(1, (reach - path[prev]) / length));
      return { kind: 'path', index, fraction: prev === a ? fraction : 1 - fraction };
    }
    at = prev;
  }
  return { kind: 'friend', index: target };
}
