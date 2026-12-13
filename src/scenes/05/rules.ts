import { reach, routes, type Board, type Material } from '../../sim/ice';

export const id = 'ice';
export function goal(level: number, released: boolean, original = false) {
  if (released && level === 7 && !original) return 'ice.play.return';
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
  // A friend who is due in the second shot gets neither a cross nor
  // a tick on the first one. Keep the actual heat readings for the log.
  const verdicts = right.map((ok, i) =>
    gift !== undefined && !released && actors[i].thaw && i !== gift ? undefined : ok
  );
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
  return { warm, right, verdicts, reward, won, reason: reason() };
}
export type Outcome = ReturnType<typeof outcome>;

export type Cause = { kind: 'friend' | 'spoon'; index: number } | { kind: 'path'; index: number; fraction: number };
export function explanation(level: number, reason: string, original = false) {
  if (original && level === 7 && reason === 'both') return 'ice.play.pair';
  return 'ice.play.' + (['cold', 'warm', 'both'].includes(reason) ? 'win' + level : reason);
}

export interface Failure {
  actor: number;
  reason: 'blocked' | 'detour' | 'melt';
  mark: Cause;
}

/** A split can heat the Queen and strand a duckling in a single shot.
 * Order those friends by their distance along the rails, irrespective
 * of which spoon is wood. The second duck is only due after release. */
export function failures(board: Board, materials: Material[], released: boolean): Failure[] {
  const result = outcome(board, materials, released);
  if (result.won || result.reward) return [];
  const length = routes(board, materials, 1),
    steel = routes(board, materials, Infinity);
  const problems: Failure[] = [];
  for (const [i, { at, thaw }] of board.actors.entries()) {
    if (result.verdicts[i] !== false) continue;
    const reason = !thaw ? 'melt' : Number.isFinite(steel[at]) ? 'detour' : 'blocked';
    problems.push({ actor: i, reason, mark: trace(board, materials, i, reason) });
  }
  return problems.sort((a, b) => length[board.actors[a.actor].at] - length[board.actors[b.actor].at]);
}
export function resultLine(level: number, reason: string, original = false, issues: Failure[] = []) {
  if (issues.length < 2) return explanation(level, reason, original);
  const [first, second] = issues;
  if (first.reason === 'melt') return second.reason === 'blocked' ? 'ice.play.meltBlocked' : 'ice.play.meltDetour';
  return first.reason === 'blocked' ? 'ice.play.blockedMelt' : 'ice.play.detourMelt';
}
export function cause(board: Board, materials: Material[], released: boolean): Cause | null {
  const issues = failures(board, materials, released);
  return (issues.find((f) => f.reason === 'melt') ?? issues[0])?.mark ?? null;
}

// On a melt, walk back to the metal spoon feeding the Queen. For
// cold ice, find the first insulating contact or the end of the glow.
function trace(board: Board, materials: Material[], target: number, reason: Failure['reason']): Cause {
  const { actors, links } = board;
  const melt = reason === 'melt';
  const wood = reason === 'blocked';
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
