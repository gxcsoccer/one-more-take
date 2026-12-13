import type { Board, Material } from '../../sim/ice';
import { outcome } from './rules';

type Swap = { from: number; to: number };

/** Suggest just the first move on a shortest path from the child's own
 * arrangement. A stage has at most 210 arrangements. No script of moves
 * can account for a different working crossing or an already used tray. */
export function nudge(board: Board, materials: Material[], released: boolean): Swap | null {
  const size = materials.length - Number(board.gift !== undefined && !released);
  const queue: { pieces: Material[]; first: Swap | null }[] = [{ pieces: materials, first: null }];
  const seen = new Set([materials.join()]);
  for (const { pieces, first } of queue) {
    const result = outcome(board, pieces, released);
    if (result.won || result.reward) return first;
    // Prefer a gesture from a loose tray and leave equivalent spoons alone.
    for (let from = size - 1; from > 0; from--) {
      for (let to = 0; to < from; to++) {
        if (pieces[from] === pieces[to]) continue;
        const next = pieces.slice();
        [next[from], next[to]] = [next[to], next[from]];
        const key = next.join();
        if (seen.has(key)) continue;
        seen.add(key);
        queue.push({ pieces: next, first: first ?? { from, to } });
      }
    }
  }
  // The board tests require a reachable solution from every legal position.
  return null;
}
