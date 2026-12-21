import { along, inside, tip, type Node, type Plant } from '../../sim/grow';

// Save wood and joints only. Grow's live graph also links every leaf back
// to its shoot. Those references and water routes are rebuilt at dawn.
export type Cutting = {
  roots: Plant['roots'];
  stalk: Node[];
  leaves: { side: number; length: number; s: number }[];
};
const hundredth = (x: number) => Math.round(x * 100) / 100;
export const rootLimit = 160;

// Preserve which side of a water boundary a point is on. A node just
// inside the lip must not turn into a missed drink on the next morning.
function compact(p: Plant, q: Node): Node {
  let x = hundredth(q.x),
    y = hundredth(q.y);
  for (const w of p.water) {
    const wet = inside(q, w);
    if (inside({ x, y }, w) === wet) continue;
    const n = wet ? 0.01 : -0.01;
    x = hundredth(x + Math.sign(w.x - x) * n);
    y = hundredth(y + Math.sign(w.y - y) * n);
  }
  if (q.y < 24 && y === 24) y = 23.99;
  return { x, y, s: hundredth(q.s) };
}

export function cutting(p: Plant): Cutting {
  // Each saved root keeps the fork, bud, contacts and tip, and the
  // travelled distance of each sample, even after a very long scribble.
  const roots = p.roots.map(({ path, start }) => {
    const keep = new Set([
      path[0],
      tip(path),
      path.find((q) => q.s === start),
      path.find((q) => q.y >= 24),
      ...p.water.map((w) => path.find((q) => inside(q, w))),
    ]);
    const stride = path.length <= rootLimit ? 1 : Math.ceil(path.length / (rootLimit - keep.size));
    const nodes: Node[] = [];
    for (const [i, node] of path.entries()) {
      if (i % stride && !keep.has(node)) continue;
      const q = compact(p, node);
      if (nodes.length && tip(nodes).s === q.s) nodes.pop();
      nodes.push(q);
    }
    return { start: hundredth(start), path: nodes };
  });
  return structuredClone({
    roots,
    stalk: p.shoots[0].path,
    leaves: p.leaves.map((l) => ({ side: l.side, length: l.length, s: l.joint.s })),
  });
}
function soundPath(path: Node[], root: boolean) {
  return (
    Array.isArray(path) &&
    path.length > 1 &&
    path.length < 16384 &&
    path.every(
      (q, i) =>
        q &&
        Number.isFinite(q.x) &&
        Math.abs(q.x) < 210 &&
        Number.isFinite(q.y) &&
        (root ? q.y >= 0 && q.y < 200 : q.y <= 0 && q.y > -470) &&
        Number.isFinite(q.s) &&
        (i ? q.s > path[i - 1].s : q.s === 0)
    )
  );
}
export function viable(c: Cutting) {
  return (
    !!c &&
    soundPath(c.stalk, false) &&
    tip(c.stalk).y <= -150 &&
    Array.isArray(c.roots) &&
    c.roots.length >= 2 &&
    c.roots.length <= 12 &&
    c.roots.every((r) => r && soundPath(r.path, true) && r.start >= 0 && r.start < tip(r.path).s) &&
    c.roots[0].path.some((q) => q.y >= 24) &&
    Array.isArray(c.leaves) &&
    c.leaves.length >= 2 &&
    c.leaves.length <= 3 &&
    c.leaves.every(
      (l, i) =>
        l && l.side === (i === 1 ? -1 : 1) && l.length >= 70 && l.length <= 180 && l.s > 0 && l.s <= tip(c.stalk).s
    )
  );
}
export function morning(p: Plant, saved: Cutting) {
  const { roots, stalk, leaves } = structuredClone(saved);
  p.roots = roots;
  p.shoots[0].path = stalk;
  p.leaves = leaves.map((l) => ({
    ...p.leaves[0],
    length: l.length,
    side: l.side,
    joint: along(stalk, l.s),
    open: 1,
    made: 0,
  }));
  for (const w of p.water) {
    w.route = undefined;
    w.contact = undefined;
    w.since = p.age;
    for (const r of roots) {
      const i = r.path.findIndex((q) => inside(q, w));
      if (i < 0 || (w.route && tip(w.route).s <= r.path[i].s)) continue;
      w.route = r.path.slice(0, i + 1);
      w.contact = r.path[i];
    }
  }
}
