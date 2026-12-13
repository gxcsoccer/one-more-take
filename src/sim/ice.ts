export type Material = 'steel' | 'wood';

// Distances are measured in spoon lengths. The stove gives the same pulse
// every time. A hot end can feed either side of a junction.
export const span = 17.5;
export const reach = 5.23;
// A teaching model. One wooden span needs longer than a full burn.
export const woodCost = 12;
export const travel = 6;
export const burn = travel + 0.82;
export const cells = 24;
export const clamp = (x: number) => Math.max(0, Math.min(1, x));
export function spoon(material: Material) {
  return { material, surface: new Float64Array(cells), a: 0, b: 0 };
}
export type Spoon = ReturnType<typeof spoon>;
export type Junction = { x: number; z: number };
export type Link = { a: number; b: number; length: number; slot: number };
export type Board = {
  nodes: Junction[];
  links: Link[];
  stoves: number[];
  actors: { at: number; thaw: boolean }[];
  start: Material[];
  gift?: number;
};
// A glow can arrive from either end. A plate accepts heat but doesn't
// send it down a second path. Wood warms near the contact; the stove goes
// out long before the front can cross a wooden spoon.
export function routes(board: Board, materials: Material[], wood = woodCost) {
  const d = board.nodes.map(() => Infinity);
  for (const i of board.stoves) d[i] = 0;
  const plates = new Set(board.actors.map((friend) => friend.at));
  for (let i = 0; i < d.length; i++) {
    let changed = false;
    for (const { a, b, slot, length } of board.links) {
      const cost = length * (slot >= 0 && materials[slot] === 'wood' ? wood : 1);
      if (!plates.has(a) && d[a] + cost < d[b]) {
        d[b] = d[a] + cost;
        changed = true;
      }
      if (!plates.has(b) && d[b] + cost < d[a]) {
        d[a] = d[b] + cost;
        changed = true;
      }
    }
    if (!changed) break;
  }
  return d;
}

export function pulse(board: Board, materials: Material[]) {
  const contacts = board.nodes.map(() => false);
  const pipes = board.links.map(() => ({ a: 0, b: 0 }));
  const hits = board.actors.map(() => Infinity);
  const ends = new Set(board.actors.map((friend) => friend.at));
  const path = routes(board, materials);
  return { contacts, pipes, hits, ends, path };
}
export type Pulse = ReturnType<typeof pulse>;

// Positions are read from one fixed set-up and an absolute time. Rewinding
// the demonstration therefore walks the same path, even on a slow device.
export function advance(board: Board, pieces: Spoon[], run: Pulse, until: number) {
  const { contacts, pipes, hits, ends } = run;
  const distance = clamp(until / travel) * reach;
  const walked = (at: number) => (ends.has(at) ? 0 : Math.max(0, distance - run.path[at]));
  run.path.forEach((d, i) => {
    contacts[i] = until > 0 && distance >= d;
  });
  // Bodies are reused across takes and can move to a cold tray. Clear
  // their old contacts too, including spoons that have just left a link.
  for (const piece of pieces) piece.a = piece.b = 0;
  board.links.forEach(({ a, b, slot }, i) => {
    const edge = slot < 0 ? pipes[i] : pieces[slot];
    edge.a = walked(a);
    edge.b = walked(b);
  });
  board.actors.forEach(({ at }, i) => {
    hits[i] = contacts[at] ? (run.path[at] * travel) / reach : Infinity;
  });
  for (const { material, surface, a, b } of pieces) {
    for (let i = 0; i < cells; i++) {
      const x = (i + 0.5) / cells;
      if (material === 'wood') {
        const edge = (d: number, u: number) =>
          d <= 0 ? 0 : 0.58 * Math.exp(-u / (0.04 + 0.088 * Math.sqrt(clamp(d / reach)))) * clamp(d / 0.23);
        surface[i] = Math.max(edge(a, x), edge(b, 1 - x));
      } else {
        // Measure from the near edge of a cell. An untouched spoon must
        // stay silver at both tips, even when the rest of the set is hot.
        const depth = Math.max(a - i / cells, b - (cells - 1 - i) / cells);
        surface[i] = 0.94 * clamp(depth / 0.16);
      }
    }
  }
}

/** Don't wait on a stove when every metal front has stopped. Give the
 * last friend time to melt or jump out before the shutter fires. */
export function duration(board: Board, materials: Material[], heat: Pulse) {
  const { ends, path } = heat;
  let last = 0;
  for (const { a, b, length, slot } of board.links) {
    if (slot >= 0 && materials[slot] === 'wood') continue;
    const x = ends.has(a) ? Infinity : path[a];
    const y = ends.has(b) ? Infinity : path[b];
    if (Math.min(x, y) > reach) continue;
    const stop = Math.min(x + length, y + length, (x + y + length) / 2);
    last = Math.max(last, (Math.min(stop, reach) * travel) / reach);
  }
  for (const { at } of board.actors) {
    if (path[at] <= reach) last = Math.max(last, (path[at] * travel) / reach + 0.78);
  }
  return Math.min(burn, Math.max(1.96, last + 0.44));
}
