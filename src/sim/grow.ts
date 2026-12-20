// The seed is the origin. Distance is in picture units, time in seconds.
// Both the touch game and tests drive this clock, one tick at a time.
export const dt = 1 / 60;
export const day = 30, lap = day + 5;
export const goal = { x: 0, y: -355 };
export const wall = { x: 215, y: -211 };
export const capacity = 34, bloomCost = 8, starMark = 21;
export const rocks = [
  { x: 39, y: 109, rx: 45, ry: 31 },
  { x: -185, y: 116, rx: 37, ry: 29 },
  { x: 261, y: 66, rx: 38, ry: 26 },
  { x: -318, y: 58, rx: 50, ry: 24 },
  { x: -44, y: 207, rx: 30, ry: 16 },
];
export type Point = { x: number; y: number };
export type Oval = Point & { rx: number; ry: number };
export const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
export const dist = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);
export function smooth(v: number) {
  const u = clamp(v);
  return u * u * (3 - 2 * u);
}
export function inside(p: Point, oval: Oval, margin = 0) {
  return ((p.x - oval.x) / (oval.rx + margin)) ** 2 + ((p.y - oval.y) / (oval.ry + margin)) ** 2 <= 1;
}
export type Node = Point & { s: number };
type Path = Node[];
export const tip = (path: Path) => path[path.length - 1];
const seed = { x: 0, y: 0, s: 0 };
function push(path: Path, p: Point) {
  const last = tip(path);
  path.push({ x: p.x, y: p.y, s: last.s + dist(p, last) });
}
export function along(path: Path, s: number): Node {
  if (s <= 0) return path[0];
  if (s >= tip(path).s) return tip(path);
  let a = 0, b = path.length - 1;
  while (b - a > 1) {
    const m = (a + b) >> 1;
    if (path[m].s < s) a = m;
    else b = m;
  }
  const p = path[a], q = path[b], f = (s - p.s) / (q.s - p.s);
  return { x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f, s };
}
export type Root = { path: Path; start: number };
export type Pocket = Oval & { stock: number; max: number; route?: Path; since: number };
function spring(x: number, y: number, rx: number, ry: number, max: number): Pocket {
  return { x, y, rx, ry, stock: max, max, since: 0 };
}
export type Leaf = {
  joint: Node; side: number; length: number; open: number; droop: number;
  lit: boolean; wet: boolean; made: number; lastDrop: number;
};
type Drag = {
  from: Point; to: Point; moved: number;
  root?: Root; branch?: Node; joint?: Node; kind: 'root' | 'shoot' | 'stem' | 'leaf';
  leaf?: Leaf;
};
export interface Plant {
  stem: Path;
  roots: Root[];
  water: Pocket[];
  leaves: Leaf[];
  gold: { leaf: Leaf; start: number; duration: number }[];
  store: number;
  ticks: number; time: number; age: number; idle: number;
  started: boolean;
  drag?: Drag;
  wilted: boolean;
  wind: number;
  flattened: boolean;
  fallen?: { leaf: Leaf; at: Point; time: number };
  won?: { age: number; stars: boolean[] };
  flash: number;
  bump?: Point & { at: number };
}

export function sprout(): Plant {
  const stem = [seed], path = [seed];
  for (let i = 1; i <= 19; i++) push(stem, { x: -5 * Math.sin(i * 0.25), y: -4 * i });
  for (let i = 1; i <= 13; i++) push(path, { x: 4 * Math.sin(i / 3) - i * 0.52, y: 3.6 * i });
  return {
    stem, roots: [{ path, start: 0 }],
    water: [spring(-104, 104, 53, 24, 40), spring(166, 160, 66, 32, 165), spring(-267, 186, 74, 29, 175)],
    leaves: [], gold: [], store: 18, ticks: 0, time: 0, age: 0, idle: 0, started: false,
    wilted: false, wind: 0, flattened: false, flash: -1,
  };
}
export function sun(t: number) {
  const k = clamp((t % lap) / day);
  return { x: -365 + 820 * k, y: -272 - 165 * Math.sin(k * Math.PI) };
}
export const night = (t: number) => t % lap >= day;

// Project the top edge of the wall from the centre of the sun. This
// boundary is also the one painted across the soil and the leaves.
export function shadow(t: number, x: number) {
  const light = sun(t);
  if (light.x <= wall.x || x > wall.x) return Infinity;
  return wall.y + ((wall.x - x) * (wall.y - light.y)) / (light.x - wall.x);
}
export function lit(t: number, p: Point) {
  return !night(t) && p.y < shadow(t, p.x);
}
export const climbing = (p: Plant) => -tip(p.stem).y;
export function world(p: Plant, q: Point): Point {
  const k = clamp(-q.y / climbing(p));
  const bloom = p.won ? smooth((p.age - p.won.age) / 0.37) * k ** 3 : 0;
  const sway = (2.1 + 0.01 * climbing(p)) * Math.sin(1.91 * p.age + 1.6 * k) * k;
  const angle = p.wind * (0.92 + 0.57 * k), c = Math.cos(angle), s = Math.sin(angle);
  const dx = goal.x - tip(p.stem).x, dy = goal.y - tip(p.stem).y;
  return { x: q.x * c + q.y * s + sway + dx * bloom, y: q.y * c - q.x * s + dy * bloom };
}
export function blade(p: Plant, leaf: Leaf) {
  const anchor = world(p, leaf.joint);
  const flutter = p.time % 20 > 19 ? 0.16 * Math.sin(39 * p.age) : 0;
  const angle = -0.32 + leaf.droop * 1.09 + flutter + 0.05 * Math.sin(3.08 * p.age + leaf.joint.s)
    - p.wind * leaf.side * 0.51;
  const reach = (0.3 + leaf.open * 0.7) * leaf.length;
  return {
    anchor, angle, reach,
    x: anchor.x + leaf.side * Math.cos(angle) * reach * 0.62,
    y: anchor.y + Math.sin(angle) * reach * 0.62,
  };
}
export const flowSpeed = 260;
export function wetHeight(p: Plant) {
  let height = -Infinity;
  for (const w of p.water) if (w.route && w.stock > 0)
    height = Math.max(height, (p.age - w.since) * flowSpeed - tip(w.route).s);
  return height;
}
export function strength(p: Plant) {
  let left = 0, right = 0, depth = 0;
  for (const root of p.roots) for (const q of root.path) {
    left = Math.min(left, q.x);
    right = Math.max(right, q.x);
    depth = Math.max(depth, q.y);
  }
  return clamp(Math.max((right - left) / 195, depth / 155));
}
function nearest(path: Path, pos: Point, view: (q: Node) => Point) {
  let near = path[0], distance = Infinity;
  for (const q of path) {
    const d = dist(view(q), pos);
    if (d < distance) { near = q; distance = d; }
  }
  return { near, distance };
}

// An old piece of root is a socket for a new branch. Keep an immutable
// prefix so water from a fork flows all the way back to the seed.
export function begin(p: Plant, pos: Point, radius = 35) {
  if (p.won || p.drag) return false;
  const base = { from: pos, to: pos, moved: p.age };
  if (pos.y >= 0) {
    let best = radius;
    for (const root of p.roots) {
      const { near, distance } = nearest(root.path, pos, q => q);
      if (distance <= best) {
        const branch = dist(near, tip(root.path)) < 13 ? tip(root.path) : near;
        p.drag = { ...base, kind: 'root', root, branch };
        best = distance;
      }
    }
  } else {
    const { near, distance } = nearest(p.stem, pos, q => world(p, q));
    if (distance <= radius && !p.flattened) {
      const joint = along(p.stem, clamp(near.s, 43, tip(p.stem).s));
      p.drag = { ...base, kind: 'shoot', joint };
    }
  }
  if (p.drag) {
    p.started = true;
    p.idle = 0;
  }
  return !!p.drag;
}
export function move(p: Plant, pos: Point) {
  const d = p.drag;
  if (!d || dist(pos, d.to) < 0.35) return;
  d.to = pos;
  d.moved = p.age;
  p.idle = 0;
  if (d.kind === 'shoot' && dist(d.from, pos) > 12) {
    const up = d.from.y - pos.y;
    if (up > 0 && up * 1.23 >= Math.abs(pos.x - d.from.x)) d.kind = 'stem';
    else if (Math.abs(pos.x - d.from.x) > 12) d.kind = 'leaf';
  }
}
export function release(p: Plant) {
  p.drag = undefined;
}
function spend(p: Plant, units: number) {
  if (p.store + 1e-6 < units) { p.flash = p.age; return false; }
  p.store = Math.max(0, p.store - units);
  return true;
}
function rootStep(p: Plant, d: Drag) {
  let root = d.root!;
  const a = d.branch ?? tip(root.path);
  const b = { x: clamp(d.to.x, -398, 398), y: clamp(d.to.y, 22, 222) };
  const len = dist(a, b);
  if (len < 1.7 || b.y < a.y - 0.75 * len) return;
  const speed = 265;
  const distance = Math.min(len, speed * dt);
  const q = { x: a.x + (b.x - a.x) * distance / len, y: a.y + (b.y - a.y) * distance / len };
  if (rocks.some(r => inside(q, r, 5))) {
    p.bump = { ...a, at: p.age };
    return;
  }
  if (!spend(p, distance * 0.074)) return;
  if (d.branch && d.branch !== tip(root.path)) {
    root = { path: root.path.slice(0, root.path.indexOf(d.branch) + 1), start: d.branch.s };
    p.roots.push(root);
    d.root = root;
  }
  d.branch = undefined;
  push(root.path, q);
  for (const w of p.water) if (!w.route && inside(q, w, 3)) {
    w.route = root.path.slice();
    w.since = p.age;
  }
}
function stemStep(p: Plant, d: Drag) {
  const a = tip(p.stem);
  if (a.y <= goal.y || d.to.y >= a.y || wetHeight(p) < 0) return;
  const dy = Math.min(117 * dt, a.y - goal.y, a.y - d.to.y);
  const y = a.y - dy;
  // Leave room on both sides. Near the outline, guide the shoot
  // gently into the centre of the flower.
  const limit = Math.min(76, (y - goal.y) * 0.51);
  const x = clamp(a.x + clamp(d.to.x - a.x, -dy * 0.6, dy * 0.6), -limit, limit);
  if (dy > 0 && spend(p, Math.hypot(x - a.x, dy) * 0.255)) push(p.stem, { x, y });
}
const leafCost = 5;
export function free(p: Plant, joint: Node, side: number) {
  return !p.leaves.some(l => l.side === side && Math.abs(l.joint.s - joint.s) < 50);
}
function leafStep(p: Plant, d: Drag) {
  const side = Math.sign(d.to.x - d.from.x);
  const joint = d.joint!;
  if (!d.leaf) {
    if (!side || !free(p, joint, side) || !spend(p, leafCost)) return;
    d.leaf = { joint, side, length: 72, open: 0, droop: 0, lit: false, wet: false, made: 0, lastDrop: -1 };
    p.leaves.push(d.leaf);
  }
  d.leaf.length = clamp(Math.abs(d.to.x - joint.x) + 12, 72, 118);
}
function gust(p: Plant) {
  const t = p.time % 20;
  if (p.time < 20) return;
  if (p.ticks % 1200 === 0) {
    const tall = climbing(p) > 167;
    p.flattened = tall && strength(p) < 0.73;
    if (p.flattened) {
      release(p);
      const top = p.leaves.reduce<Leaf | undefined>((a, b) => !a || a.joint.s < b.joint.s ? b : a, undefined);
      if (top) {
        p.leaves.splice(p.leaves.indexOf(top), 1);
        p.fallen = { leaf: top, at: blade(p, top), time: p.age };
      }
    }
  }
  if (t > 3.35) { p.wind = 0; p.flattened = false; p.fallen = undefined; return; }
  const tilt = p.flattened ? 0.93 : 0.07 + (1 - strength(p)) * climbing(p) / 470;
  p.wind = tilt * smooth(t / 0.63) * (1 - smooth((t - (p.flattened ? 2.1 : 1.02)) / 1.21));
}
function supply(p: Plant) {
  const height = wetHeight(p);
  for (const leaf of p.leaves) {
    leaf.open = Math.min(1, leaf.open + dt * 2.65);
    leaf.wet = height >= leaf.joint.s;
    leaf.droop = clamp(leaf.droop + dt * (leaf.wet ? -1.8 : 0.64));
    if (leaf.droop > 0.76) p.wilted = true;
    leaf.lit = lit(p.time, blade(p, leaf));
    if (!leaf.wet || !leaf.lit || leaf.open < 1) continue;
    // Leaves share the flow up one stem. A first leaf keeps producing
    // while adding more leaves increases the total rate, up to saturation.
    leaf.made += dt * 0.94 / (1 + 0.31 * (p.leaves.length - 1));
    if (leaf.made >= 1) {
      leaf.made -= 1;
      leaf.lastDrop = p.age;
      p.gold.push({ leaf, start: p.age, duration: (leaf.joint.s + 60) / 225 });
    }
  }
  for (let i = p.gold.length - 1; i >= 0; i--) {
    const drop = p.gold[i];
    if (p.age - drop.start >= drop.duration) {
      p.store = Math.min(capacity, p.store + 1);
      p.gold.splice(i, 1);
    }
  }
  // A seed has reserves. Remobilise just enough for a rescue root or the
  // first leaf; a dry leaf, a shaded leaf and a night never make gold.
  if ((height < 0 || !p.leaves.length) && p.store < leafCost + 1)
    p.store = Math.min(leafCost + 1, p.store + dt * 2.4);
}
export function step(p: Plant) {
  p.age += dt;
  if (p.won) return;
  p.idle += dt;
  if (p.started) {
    p.time = ++p.ticks * dt;
    for (const w of p.water) if (w.route && w.stock > 0) {
      // The two deeper springs seep in slowly; they remain reachable
      // even after a long pause with the tab open.
      const seep = w === p.water[0] ? 0 : Math.max(0, 1 - w.stock / (0.4 * w.max));
      w.stock = Math.max(0, w.stock - dt * (1 - seep));
    }
    gust(p);
  }
  const d = p.drag;
  if (d && p.age - d.moved < 0.085 && dist(d.from, d.to) > 5) {
    if (d.kind === 'root') rootStep(p, d);
    if (d.kind === 'stem') stemStep(p, d);
    if (d.kind === 'leaf') leafStep(p, d);
  }
  supply(p);
  // The visible bud and the flower's heart overlap before their centres
  // coincide. Never require a sub-pixel release at the exact centre.
  if (dist(tip(p.stem), goal) < 22 && p.store >= bloomCost && p.wind < 0.05 && !p.flattened) {
    p.won = { age: p.age, stars: [true, !p.wilted, p.store > starMark] };
    release(p);
  }
}

// The one visible demonstration uses the same drag as a finger. Wait for
// the first real touch before starting the sun, wind or water clock.
const first = tip(sprout().roots[0].path);
export function guide(t: number) {
  const f = smooth((t - 0.79) / 1.17);
  return { x: first.x - 94 * f, y: first.y + 57 * f + 9 * Math.sin(f * Math.PI),
    alpha: 0.88 * smooth((t - 0.21) / 0.46) * (1 - smooth((t - 2.22) / 0.64)) };
}
export function advance(p: Plant) {
  if (!p.started && p.age < 2.88) {
    if (p.age > 0.77 && p.age < 2.06) {
      if (!p.drag) begin(p, first);
      move(p, guide(p.age));
      p.started = false;
    } else release(p);
  }
  step(p);
}
