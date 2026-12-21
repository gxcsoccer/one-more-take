// Picture units measured from the seed, y positive into the soil.
// The simulation knows nothing about the display, storage or wall clock.
export const dt = 1 / 60;
export const capacity = 48,
  bloomCost = 8,
  starMark = 23;
export const flowSpeed = 306;
export const leafCost = 4,
  seedReserve = 14;
export const mark = (p: Plant) => p.level.mark ?? starMark;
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
  let a = 0,
    b = path.length - 1;
  while (b - a > 1) {
    const m = (a + b) >> 1;
    if (path[m].s < s) a = m;
    else b = m;
  }
  const p = path[a],
    q = path[b],
    f = (s - p.s) / (q.s - p.s);
  return { x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f, s };
}

export type Source = Oval & { seconds: number; spring: boolean };
export interface Level {
  id: number;
  scale: number;
  day: number;
  night: number;
  wall: Point;
  light: 'arc' | 'low' | 'ridge';
  water: Source[];
  rocks: Oval[];
  goals: Point[];
  fork?: number;
  starter?: boolean;
  /** In a glass pot, roots can curl up towards a pocket above the tip. */
  curlRoots?: boolean;
  /** Optional calibration for the long-exposure set. A travelling
   * drop still credits half a unit, and only upon arrival. */
  secondsPerSeed?: number;
  newLeafCost?: number;
  /** Keep enough food for a new leaf unless the pot already supplies it. */
  protectedFood?: number;
  span?: number;
  depth?: number;
  mark?: number;
  gust: number;
  rehearsal?: boolean;
  store: number;
  stemCost: number;
  leaf: 'oval' | 'heart' | 'lance';
}
type Axis = { path: Path; start: number };
export type Shoot = Axis & { goal: Point; opened?: number };
export type Pocket = Source & { stock: number; route?: Path; contact?: Point; since: number };
export type Leaf = {
  joint: Node;
  shoot: Shoot;
  side: number;
  length: number;
  open: number;
  droop: number;
  lit: boolean;
  shade: number;
  wet: boolean;
  made: number;
};
export type Gold = { leaf: Leaf; start: number; reach: number; duration: number };
type Drag = {
  from: Point;
  to: Point;
  moved: number;
  finger?: Point;
  anchor: Node;
  root?: Axis;
  shoot?: Shoot;
  leaf?: Leaf;
  kind: 'ready' | 'root' | 'stem' | 'leaf';
  blocked?: 'sugar' | 'stone' | 'water' | 'occupied';
  refused?: boolean;
};
export type Stars = [boolean, boolean, boolean];
export type Sample = [number, number, number]; // available light, water at the stem, stored sugar
export interface Plant {
  level: Level;
  shoots: Shoot[];
  roots: Axis[];
  water: Pocket[];
  leaves: Leaf[];
  gold: Gold[];
  store: number;
  ticks: number;
  time: number;
  age: number;
  idle: number;
  started: boolean;
  drag?: Drag;
  wind: number;
  support: number;
  spread: { left: number; right: number; depth: number };
  flattened: boolean;
  fallen?: { leaf: Leaf; at: Point; time: number };
  won?: { age: number; stars: Stars };
  income: number;
  refusal: number;
  reserve: number;
  paying: number;
  paidAt: number;
  hungry: number;
  reminded: boolean;
  remind?: Bud & { at: number };
  flash?: { at: number; rock: Oval };
  need?: Point & { at: number; kind: 'water' | 'occupied' | 'rock' | 'flat' | 'handle' };
  dim?: Shoot | Axis;
  shortAt?: Point;
  ripple?: Point & { at: number };
  samples: Sample[];
  stride: number;
}

export function sprout(level: Level): Plant {
  const stem = [seed],
    path = [seed];
  for (let i = 1; i <= 19; i++) push(stem, { x: -5 * Math.sin(i * 0.25), y: -4 * i });
  for (let i = 1; i <= 13; i++) push(path, { x: 4 * Math.sin(i / 3) - i * 0.52, y: 3.6 * i });
  const p: Plant = {
    level,
    shoots: [{ path: stem, start: 0, goal: level.goals[0] }],
    roots: [{ path, start: 0 }],
    water: level.water.map((w) => ({ ...w, stock: w.seconds, since: 0 })),
    leaves: [],
    gold: [],
    store: level.store,
    ticks: 0,
    time: 0,
    age: 0,
    idle: 0,
    started: false,
    wind: 0,
    support: 0.27,
    spread: { left: -11, right: 0, depth: 47 },
    flattened: false,
    income: -1,
    refusal: -1,
    reserve: seedReserve,
    paying: 0,
    paidAt: -1,
    hungry: 0,
    reminded: false,
    samples: [],
    stride: 30,
  };
  if (level.starter) {
    // A second root, visibly reaching a small spring, keeps the first
    // blade working while the child experiments with the loose root.
    const w = p.water[1];
    const extra = [seed];
    for (let i = 1; i <= 30; i++) push(extra, { x: (w.x * i) / 30, y: w.y * Math.sqrt(i / 30) });
    p.roots.push({ path: extra, start: 0 });
    w.route = extra.slice();
    w.since = -1;
    p.spread.right = w.x;
    p.leaves.push({
      joint: along(stem, 55),
      shoot: p.shoots[0],
      side: 1,
      length: 131,
      open: 1,
      droop: 0,
      lit: true,
      shade: 0,
      wet: true,
      made: 0.83,
    });
  }
  return p;
}
export const phase = (p: Plant) => p.time % (p.level.day + p.level.night);
export const night = (p: Plant) => phase(p) >= p.level.day;
// Twilight affects the picture, never the light or water tests.
export function darkness(p: Plant) {
  const t = phase(p) - p.level.day;
  return smooth((t + 1.95) / 2.8) * (1 - smooth((t - p.level.night + 2) / 2));
}
export function sun(p: Plant) {
  const time = phase(p);
  const k = clamp(time / p.level.day);
  const arc = Math.sin(Math.PI * k);
  const disc =
    p.level.light === 'low'
      ? { x: 399 - 34 * k, y: -263 - 6 * arc }
      : p.level.light === 'ridge'
        ? { x: 478 - 202 * k, y: -303 - 85 * arc }
        : { x: 401 - 802 * k, y: -292 - 77 * arc };
  // The low and ridge paths stay on the right. They still have to
  // disappear behind the hills before nightfall.
  const descent = smooth((k - 0.81) / 0.19);
  disc.y += (-42 - disc.y) * descent;
  return disc;
}
export function shadow(p: Plant, x: number, light = sun(p)) {
  const w = p.level.wall;
  if (light.x <= w.x || x > w.x) return Infinity;
  return w.y + ((w.x - x) * (w.y - light.y)) / (light.x - w.x);
}
export function lit(p: Plant, q: Point) {
  const light = sun(p);
  return !night(p) && light.y < -106 * p.level.scale && q.y < shadow(p, q.x, light);
}
export const height = (p: Plant) => Math.max(...p.shoots.map((s) => -tip(s.path).y));
export const secure = (p: Plant) => p.support >= 0.81;
export const warningLead = (p: Plant) => (p.level.rehearsal ? 2.5 : 1);
export function warning(p: Plant) {
  if (!p.level.gust || p.won) return 0;
  return smooth((p.time % p.level.gust) - p.level.gust + warningLead(p));
}
export function world(p: Plant, q: Point): Point {
  const k = clamp(-q.y / 360);
  const loose = p.level.gust && !secure(p) ? 8 * smooth(-q.y / 52) * (1 - k) * Math.sin(p.age * 3.6) : 0;
  const sway = loose + 5.7 * Math.sin(1.91 * p.age + 1.6 * k) * k;
  const stop = q.x > 0 ? Math.max(0, Math.atan2(-q.y, q.x) - 0.12) : 1.42;
  const angle = Math.min(stop, p.wind * (0.92 + 0.57 * k)),
    c = Math.cos(angle),
    s = Math.sin(angle);
  return { x: q.x * c - q.y * s + sway, y: q.y * c + q.x * s };
}
export function blade(p: Plant, leaf: Leaf) {
  const anchor = world(p, leaf.joint);
  // Keep the warning at the tip to three picture units at most.
  const w = warning(p);
  const flutter = (w * (1 + 2 * w) * Math.sin(39 * p.age)) / leaf.length;
  const angle =
    -0.35 + leaf.droop * 1.04 + flutter + 0.04 * Math.sin(3.08 * p.age + leaf.joint.s) + p.wind * leaf.side * 0.46;
  const reach = (0.28 + smooth(leaf.open) * 0.72) * leaf.length;
  return {
    anchor,
    angle,
    reach,
    x: anchor.x + leaf.side * Math.cos(angle) * reach * 0.62,
    y: anchor.y + Math.sin(angle) * reach * 0.62,
  };
}
export function wetHeight(p: Plant) {
  let wet = -Infinity;
  for (const w of p.water)
    if (w.route && w.stock > 0) wet = Math.max(wet, (p.age - w.since) * flowSpeed - tip(w.route).s);
  return wet;
}
export function free(p: Plant, joint: Node, side: number) {
  return !p.leaves.some((l) => l.side === side && dist(l.joint, joint) < 49);
}
// Count fully open, supplied leaves at the bloom. Losing one in a gust
// or letting one droop is recoverable before the last flower opens.
export function healthyLeaves(p: Plant) {
  return p.leaves.filter((l) => l.open === 1 && l.wet && l.droop <= 0.76).length;
}
// Use the midpoint between the shallowest and deepest water on this hill.
// The starter root has no contact gesture.
export function deepWater(p: Plant) {
  const depths = p.water.map((w) => w.y);
  const middle = (Math.min(...depths) + Math.max(...depths)) / 2;
  return p.water.find((w) => w.contact && w.y > middle);
}
export function scores(p: Plant): Stars {
  return [
    p.shoots.length === p.level.goals.length && p.shoots.every((s) => s.opened !== undefined),
    healthyLeaves(p) >= 2,
    !!deepWater(p) && p.store >= mark(p),
  ];
}

export type Bud = { shoot: Shoot; joint: Node; side: number };
export function buds(p: Plant) {
  const options: Bud[] = [];
  for (const shoot of p.shoots) {
    const end = tip(shoot.path);
    for (let s = 55; s <= end.s - 12; s += 62) {
      if (s < shoot.start) continue;
      const joint = along(shoot.path, s);
      for (const side of [-1, 1]) if (free(p, joint, side)) options.push({ shoot, joint, side });
    }
  }
  return options;
}
export function budPoint(p: Plant, b: Bud) {
  const a = world(p, b.joint);
  return { x: a.x + b.side * 16, y: a.y - 6 };
}
function suggestLeaf(p: Plant, shoot: Shoot) {
  if (p.reminded) return;
  const where = tip(shoot.path);
  const list = buds(p).sort((a, b) => dist(a.joint, where) - dist(b.joint, where));
  if (!list.length) return;
  p.remind = { ...list[0], at: p.age };
  p.reminded = true;
}

// Hit testing projects every joint with the same wind transform used to draw it.
// Direction, not which side of a tiny bud the finger landed on, chooses the move.
export function begin(p: Plant, pos: Point, radius = 48, finger = pos) {
  if (p.won || p.drag) return false;
  let best = Infinity,
    closest = pos;
  let hit: Drag | undefined;
  const test = (part: Axis, shoot?: Shoot) => {
    for (const q of part.path) {
      if (q.s < part.start) continue;
      const display = shoot ? world(p, q) : q;
      const d = dist(display, pos);
      // Distinct prongs may cross exactly. An explicit handle wins that tie.
      if (d > best || (d === best && (!p.level.curlRoots || q !== pos))) continue;
      best = d;
      closest = display;
      const anchor = shoot ? along(part.path, Math.max(41, q.s)) : dist(q, tip(part.path)) < 11 ? tip(part.path) : q;
      hit = { from: pos, to: pos, kind: 'ready', moved: p.age, anchor, ...(shoot ? { shoot } : { root: part }) };
    }
  };
  for (const r of p.roots) test(r);
  for (const s of p.shoots) test(s, s);
  for (const b of buds(p)) {
    const display = budPoint(p, b);
    const d = dist(display, pos);
    if (d >= best) continue;
    best = d;
    closest = display;
    hit = { from: pos, to: pos, kind: 'ready', moved: p.age, anchor: b.joint, shoot: b.shoot };
  }
  p.need = undefined;
  const flat = p.flattened && pos.y < 0;
  if (flat || !hit || best > 19 || dist(pos, finger) > 19)
    p.need = { ...finger, at: p.age, kind: flat ? 'flat' : 'handle' };
  if (!hit || best > radius || flat) {
    p.ripple = { ...closest, at: p.age };
    return false;
  }
  p.remind = undefined;
  // A forgiving press takes hold of the actual handle. Preserve the
  // relative motion rather than teleporting the end to the finger.
  if (best > 19) {
    hit.from = closest;
    hit.to = closest;
  }
  hit.finger = finger;
  p.drag = hit;
  p.ripple = { ...closest, at: p.age };
  return true;
}
export function move(p: Plant, pos: Point, finger = pos) {
  const d = p.drag;
  if (!d) return;
  d.finger = finger;
  if (dist(pos, d.to) < 0.35) return;
  d.to = pos;
  d.moved = p.age;
  p.idle = 0;
  if (d.kind !== 'ready') return;
  const dx = Math.abs(pos.x - d.from.x),
    up = d.from.y - pos.y;
  if (dist(pos, d.from) < 8) return;
  if (d.root) {
    if (!p.level.curlRoots && up > dx * 0.65) return;
    d.kind = 'root';
  } else if (up > dx * (p.shoots.length > 1 && dist(d.anchor, tip(d.shoot!.path)) < 26 ? 0.47 : 0.83)) {
    if (d.shoot!.opened !== undefined) return;
    d.kind = 'stem';
  } else if (dx > 7) d.kind = 'leaf';
  else return;
  p.started = true;
}
export function release(p: Plant) {
  const d = p.drag;
  if (d?.kind === 'ready') {
    const at = d.shoot ? world(p, tip(d.shoot.path)) : tip(d.root!.path);
    p.ripple = { ...at, at: p.age };
    if (dist(d.from, d.to) > 7) p.need = { ...(d.finger ?? d.to), kind: 'handle', at: p.age };
  }
  if (d?.kind === 'stem' && d.refused) {
    if (++p.hungry >= 2) suggestLeaf(p, d.shoot!);
  } else if (d && d.kind !== 'ready') p.hungry = 0;
  p.drag = undefined;
}
function spend(p: Plant, d: Drag, units: number) {
  // After bumping an empty store wait for a visible piece of growth. A
  // finger held down at zero must not swallow each arriving drop unseen.
  const protect = d.kind !== 'leaf' && p.store + p.reserve - units < (p.level.protectedFood ?? leafCost);
  if (protect || p.store + 1e-6 < Math.max(units, d.blocked === 'sugar' ? 2.2 : 0)) {
    d.refused = true;
    if (d.blocked !== 'sugar') {
      p.refusal = p.age;
      p.dim = d.shoot ?? d.root;
      p.shortAt = d.finger ?? d.to;
    }
    d.blocked = 'sugar';
    return false;
  }
  d.blocked = undefined;
  p.store = Math.max(0, p.store - units);
  return true;
}
function rootStep(p: Plant, d: Drag) {
  let root = d.root!;
  const a = d.anchor,
    b = { x: clamp(d.to.x, -414 * p.level.scale, 414 * p.level.scale), y: clamp(d.to.y, 20, 222 * p.level.scale) };
  const len = dist(a, b);
  if (len < 1.4 || (!p.level.curlRoots && b.y < a.y - 0.6 * len)) return;
  const distance = Math.min(len, 310 * dt);
  const q = { x: a.x + ((b.x - a.x) * distance) / len, y: a.y + ((b.y - a.y) * distance) / len };
  const index = a === tip(root.path) ? root.path.length - 1 : root.path.indexOf(a);
  const prev = root.path[index - 1];
  // A fast return can jump all the way past a short previous segment.
  // Compare headings before spending, independent of either step length.
  const reverses =
    prev && (q.x - a.x) * (a.x - prev.x) + (q.y - a.y) * (a.y - prev.y) < -0.72 * distance * dist(a, prev);
  const rock = p.level.rocks.find((r) => inside(q, r, 6));
  const seeksWater = p.level.curlRoots && p.water.some(w => w.stock > 0 && dist(q, w) < dist(a, w));
  if ((reverses && !seeksWater) || rock) {
    if (rock && d.blocked !== 'stone') p.flash = { at: p.age, rock };
    if (d.blocked !== 'stone') p.ripple = { ...a, at: p.age };
    p.need = { ...(d.finger ?? d.to), kind: rock ? 'rock' : 'handle', at: p.age };
    d.blocked = 'stone';
    return;
  }
  if (!spend(p, d, distance * 0.058)) return;
  // Store the prefix so that a flow from a fork reaches the actual seed.
  if (a !== tip(root.path)) {
    root = { path: root.path.slice(0, index + 1), start: a.s };
    p.roots.push(root);
    d.root = root;
  }
  push(root.path, q);
  d.anchor = tip(root.path);
  const span = p.spread;
  span.left = Math.min(span.left, q.x);
  span.right = Math.max(span.right, q.x);
  span.depth = Math.max(span.depth, q.y);
  p.support = clamp(Math.max((span.right - span.left) / (p.level.span ?? 182), span.depth / (p.level.depth ?? 164)));
  for (const w of p.water)
    if (inside(q, w, 0)) {
      // A curling root can cross the same pocket many times. Keep its
      // shortest intake, as at dawn, so a later loop cannot cut off water.
      if (!w.route || (p.level.curlRoots && tip(root.path).s < tip(w.route).s)) {
        w.since = p.age;
        w.contact = { ...q };
        w.route = root.path.slice();
      } else if (!p.level.curlRoots && dist(w, q) < dist(w, tip(w.route))) w.route = root.path.slice();
    }
}
function fork(p: Plant, d: Drag) {
  const parent = p.shoots[0].path,
    at = tip(parent);
  p.shoots = p.level.goals.map((goal, i) => {
    const path = parent.slice();
    for (let j = 1; j <= 10; j++)
      push(path, {
        x: at.x + (i ? 1 : -1) * 28 * smooth(j / 10),
        y: at.y - j * 3,
      });
    return { path, start: i ? at.s : 0, goal };
  });
  d.shoot = p.shoots[d.to.x > at.x ? 1 : 0];
}
function stemStep(p: Plant, d: Drag) {
  const shoot = d.shoot!,
    a = tip(shoot.path),
    g = shoot.goal;
  const split = p.shoots.length < p.level.goals.length;
  const endY = split ? -p.level.fork! : g.y;
  if (shoot.opened !== undefined || a.y <= endY || d.to.y >= a.y) {
    p.need = { ...(d.finger ?? d.to), kind: 'handle', at: p.age };
    return;
  }
  if (wetHeight(p) < 0) {
    if (d.blocked !== 'water') {
      p.ripple = { ...tip(p.roots[0].path), at: p.age };
      p.need = { ...(d.finger ?? d.to), at: p.age, kind: 'water' };
    }
    d.blocked = 'water';
    return;
  }
  const dy = Math.min(154 * dt, a.y - endY, a.y - d.to.y);
  const y = a.y - dy;
  const centre = split ? 0 : g.x;
  const branch = p.shoots.length > 1;
  const width = Math.min(branch ? 108 : 66, (y - endY) * (branch ? 0.81 : 0.54));
  // A natural curve follows the finger. The last growth straightens gently
  // towards the flower so a diagonal gesture cannot strand the player.
  const wanted = clamp(d.to.x, centre - width, centre + width);
  const x = a.x + clamp(wanted - a.x, -dy * 0.93, dy * 0.93);
  if (dy > 0 && spend(p, d, Math.hypot(x - a.x, dy) * p.level.stemCost)) {
    push(shoot.path, { x, y });
    if (split && y <= endY + 1e-7) fork(p, d);
  }
}
function leafStep(p: Plant, d: Drag) {
  const side = Math.sign(d.to.x - d.from.x),
    joint = d.anchor;
  if (!d.leaf) {
    if (!side) return;
    if (!free(p, joint, side)) {
      if (d.blocked !== 'occupied') {
        p.need = { ...(d.finger ?? d.to), at: p.age, kind: 'occupied' };
        p.ripple = { ...world(p, joint), at: p.age };
      }
      d.blocked = 'occupied';
      return;
    }
    if (!spend(p, d, p.level.newLeafCost ?? leafCost)) return;
    d.leaf = {
      joint,
      shoot: d.shoot!,
      side,
      length: 78,
      open: 0,
      droop: 0,
      lit: false,
      wet: false,
      shade: 0,
      made: 0,
    };
    p.leaves.push(d.leaf);
  }
  d.leaf.length = clamp(Math.abs(d.to.x - joint.x) + 15, 78, 169);
}

function gust(p: Plant) {
  const period = p.level.gust * 60;
  if (!period || p.ticks < period) return;
  const t = (p.ticks % period) * dt;
  if (t === 0) {
    const exposed = p.level.span ? height(p) > 112 || p.leaves.length >= 2 : height(p) > 164;
    // On the first windy slope the first gust teaches the cost before
    // a subsequent gust can actually take a leaf. The ridge has no grace.
    p.flattened = exposed && !secure(p) && !(p.level.rehearsal && p.ticks === period);
    if (p.flattened) {
      release(p);
      const top = p.leaves.reduce<Leaf | undefined>((a, b) => (!a || a.joint.y > b.joint.y ? b : a), undefined);
      if (top) {
        p.leaves.splice(p.leaves.indexOf(top), 1);
        p.gold = p.gold.filter((g) => g.leaf !== top);
        p.fallen = { leaf: top, at: blade(p, top), time: p.age };
      }
    }
  }
  if (t > 3.35) {
    p.wind = 0;
    p.flattened = false;
    p.fallen = undefined;
    return;
  }
  const bend = 0.06 + ((1 - p.support) * height(p)) / 490;
  const tilt = p.flattened
    ? 1.1
    : p.level.rehearsal && p.ticks < 2 * period
      ? clamp(bend, 0.08 + 0.28 * (1 - p.support), 0.42)
      : bend;
  p.wind = tilt * smooth(t / 0.63) * (1 - smooth((t - (p.flattened ? 2.1 : 1.02)) / 1.21));
}
function supply(p: Plant) {
  const wet = wetHeight(p);
  let working = 0;
  for (const leaf of p.leaves) {
    leaf.open = Math.min(1, leaf.open + dt * 2.75);
    leaf.wet = wet >= leaf.joint.s;
    leaf.droop = clamp(leaf.droop + dt * (leaf.wet ? -1.8 : 0.48));
    leaf.lit = lit(p, blade(p, leaf));
    leaf.shade = clamp(leaf.shade + ((leaf.lit ? -1 : 1) * dt) / 0.18);
    if (leaf.wet && leaf.lit && leaf.open >= 1) working++;
  }
  for (const leaf of p.leaves) {
    if (!leaf.wet || !leaf.lit || leaf.open < 1) continue;
    // A broader blade collects more light. The leaves share one water
    // supply. Drops credit the seed only when they finish the journey.
    const rate = p.level.secondsPerSeed
      ? 2 / p.level.secondsPerSeed
      : (1.49 + leaf.length * 0.0087) / (1 + 0.25 * (working - 1));
    leaf.made += dt * rate;
    if (leaf.made >= 1) {
      leaf.made -= 1;
      const reach = 0.62 * leaf.length;
      p.gold.push({ leaf, start: p.age, reach, duration: (leaf.joint.s + reach) / 268 });
    }
  }
  for (let i = p.gold.length - 1; i >= 0; i--) {
    const drop = p.gold[i];
    if (p.age - drop.start >= drop.duration) {
      p.store = Math.min(capacity, p.store + 0.5);
      p.income = p.age;
      p.gold.splice(i, 1);
    }
  }
  // A visible, finite reserve is separate from photosynthesis. Credits
  // arrive in half-unit pulses and are debited from the inner seed ring.
  // A segment may cost less than one unit. Pay out the last fraction
  // when the combined balance is already too small for another segment.
  const limit = p.reserve < 1.5 ? leafCost + 1.5 : leafCost;
  if (!working && !night(p) && p.reserve > 0 && p.store < limit) {
    p.paying += dt;
    if (p.paying >= 0.25) {
      p.paying = 0;
      const amount = Math.min(0.5, p.reserve, limit - p.store);
      p.reserve -= amount;
      p.store += amount;
      p.paidAt = p.age;
    }
  } else p.paying = 0;
}
function observe(p: Plant) {
  // Sample the actual conditions at the plant, not the brightness of the
  // sky or the number of blue puddles. Bound the strip on very long runs.
  const light = p.leaves.some((l) => l.lit) ? 1 : 0;
  const wet = wetHeight(p) >= 0 ? 1 : 0;
  p.samples.push([light, wet, Math.round(p.store * 10) / 10]);
  if (p.samples.length > 480) {
    p.samples = p.samples.filter((_, i) => i % 2 === 0);
    p.stride *= 2;
  }
}
/** Follow an active stroke without charging another instant of sunshine
 * or evaporation for each pointer event. Normal play calls this in step. */
export function growSegment(p: Plant) {
  const d = p.drag;
  if (p.won || !d || p.age - d.moved >= 0.077) return;
  if (d.kind === 'root') rootStep(p, d);
  if (d.kind === 'stem') stemStep(p, d);
  if (d.kind === 'leaf') leafStep(p, d);
}
export function step(p: Plant) {
  p.age += dt;
  if (p.won) return;
  p.idle += dt;
  if (!p.started) {
    if (p.level.starter) supply(p);
    return;
  }
  p.time = ++p.ticks * dt;
  for (const w of p.water)
    if (w.route && w.stock > 0) {
      const seep = w.spring ? Math.max(0, 1 - w.stock / (0.34 * w.seconds)) : 0;
      w.stock = Math.max(0, w.stock - dt * (1 - seep));
    }
  gust(p);
  growSegment(p);
  supply(p);
  if (p.shoots.length === p.level.goals.length && p.wind < 0.05 && !p.flattened) {
    for (const s of p.shoots) {
      if (s.opened === undefined && dist(tip(s.path), s.goal) < 22 && p.store >= bloomCost) {
        s.opened = p.age;
        if (s === p.drag?.shoot) release(p);
      }
    }
    const stars = scores(p);
    if (stars[0]) {
      p.won = { age: p.age, stars };
      release(p);
    }
  }
  if (p.ticks === 1 || p.ticks % p.stride === 0 || p.won) observe(p);
}
