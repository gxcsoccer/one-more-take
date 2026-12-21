import { describe, expect, it } from 'vitest';
import { example, finds } from '../games/grow/finds';
import { demo } from '../games/grow/demo';
import { levels } from '../games/grow/levels';
import {
  along,
  begin,
  buds,
  leafCost,
  seedReserve,
  mark,
  bloomCost,
  capacity,
  darkness,
  dist,
  dt,
  height,
  healthyLeaves,
  growSegment,
  deepWater,
  inside,
  lit,
  move,
  night,
  release,
  scores,
  secure,
  shadow,
  sprout,
  starMark,
  step,
  sun,
  tip,
  warning,
  wetHeight,
  world,
  type Plant,
  type Point,
  type Shoot,
} from './grow';

// Exercise the bare seed on level 2. Level 1 now starts with a working leaf.
const grow = (n = 2) => sprout(levels[n - 1]);
function wait(p: Plant, t: number) {
  for (let i = 0; i < Math.round(t / dt); i++) step(p);
}
function drag(p: Plant, from: Point, to: Point, seconds = 0.75) {
  expect(begin(p, from)).toBe(true);
  const count = Math.round(seconds / dt);
  for (let i = 1; i <= count && !p.won; i++) {
    move(p, { x: from.x + ((to.x - from.x) * i) / count, y: from.y + ((to.y - from.y) * i) / count });
    step(p);
  }
  release(p);
}
const bud = (p: Plant, s = p.shoots[0]) => world(p, tip(s.path));
const end = (p: Plant) => tip(p.roots[0].path);
function drink(p: Plant) {
  drag(p, end(p), p.water[0]);
  wait(p, 0.66);
  expect(wetHeight(p)).toBeGreaterThan(height(p));
}
function leaf(p: Plant, side = -1, length = 125, joint = bud(p)) {
  drag(p, joint, { x: joint.x + side * length, y: joint.y - 34 }, 0.56);
}
function up(p: Plant, y: number, s: Shoot = p.shoots[0]) {
  const a = bud(p, s);
  drag(p, a, { x: p.shoots.length === 1 ? 0 : s.goal.x, y }, Math.max(0.65, (a.y - y) / 119));
}
describe('the three drags', () => {
  it('touching or missing a handle never starts time, drains water or spends sugar', () => {
    const p = grow();
    expect(begin(p, { x: 240, y: 170 })).toBe(false);
    expect(p.ripple).toBeDefined();
    begin(p, end(p));
    move(p, { x: -10, y: 48 });
    release(p);
    begin(p, bud(p));
    release(p);
    wait(p, 80);
    expect(p.time).toBe(0);
    expect(p.store).toBe(p.level.store);
    expect(p.water[0].route).toBeUndefined();
  });
  it('the disposable preview shows three gestures and a gold drop, leaving the real plant untouched', () => {
    for (const level of levels) {
      const guide = demo(level),
        real = sprout(level);
      let gold = false;
      while (!guide.done) {
        guide.tick();
        if (guide.p.gold.length) gold = true;
      }
      expect(guide.alpha).toBe(0);
      expect(height(guide.p)).toBeGreaterThan(height(real));
      expect(guide.p.leaves.length, 'level ' + level.id).toBe(real.leaves.length + 1);
      expect(gold, 'level ' + level.id).toBe(true);
      expect(real).toEqual(sprout(level));
    }
  });
  it('limits speed, stops on release and spends nothing at a rock or on a reversal', () => {
    const p = grow(),
      a = end(p);
    begin(p, a);
    move(p, p.level.rocks[0]);
    step(p);
    expect(dist(a, end(p))).toBeLessThan(5.2);
    wait(p, 0.25);
    const stationary = end(p);
    wait(p, 1);
    expect(end(p)).toBe(stationary);
    release(p);
    drag(p, end(p), p.level.rocks[0]);
    expect(p.ripple).toBeDefined();
    expect(p.roots[0].path.some((q) => inside(q, p.level.rocks[0]))).toBe(false);
    const cost = p.store,
      stuck = end(p);
    drag(p, stuck, p.level.rocks[0]);
    drag(p, stuck, a);
    expect(end(p)).toBe(stuck);
    expect(p.store).toBe(cost);
  });
  it('does not spend on a fast reversal past a short segment at any input speed', () => {
    for (let n = 0; n < 36; n++) {
      const p = grow();
      const a = end(p);
      begin(p, a);
      for (let i = 1; i <= 36; i++) {
        move(p, { x: a.x + i * (1.6 + 0.082 * n), y: a.y + 2 });
        step(p);
      }
      const far = end(p),
        before = p.store;
      for (let i = 1; i <= 40; i++) {
        move(p, { x: far.x - i * 3.5, y: far.y });
        step(p);
      }
      expect(end(p)).toBe(far);
      expect(p.store).toBe(before);
    }
  });

  it('will not grow a stem before the blue reaches the seed', () => {
    const p = grow();
    up(p, -190);
    expect(height(p)).toBe(76);
    drag(p, end(p), p.water[0], 0.48);
    expect(p.water[0].route).toBeDefined();
    expect(wetHeight(p)).toBeLessThan(0);
    wait(p, 0.72);
    up(p, -100);
    expect(height(p)).toBe(100);
  });
  it('branches from the point touched and brings water along its parent', () => {
    const p = grow(2);
    drink(p);
    p.store = capacity;
    const old = p.roots[0].path,
      point = old[10];
    drag(p, point, { x: 123, y: 44 });
    const fork = p.roots[1];
    expect(fork.start).toBe(point.s);
    drag(p, tip(fork.path), p.water[2]);
    expect(p.water[2].route?.slice(0, 11)).toEqual(old.slice(0, 11));
    expect(p.roots[0].path).toBe(old);
  });
  it('grows lateral leaves on an old joint and rewards more area with more gold', () => {
    function yieldOf(size: number) {
      const p = grow();
      drink(p);
      p.store = capacity;
      up(p, -172);
      leaf(p, -1, size, world(p, along(p.shoots[0].path, 59)));
      expect(p.leaves[0].joint.s).toBeLessThan(66);
      const before = p.store;
      wait(p, 0.33);
      expect(p.store).toBe(before);
      wait(p, 2.44);
      expect(p.income).toBeGreaterThan(0);
      wait(p, 8);
      return p.store - before;
    }
    expect(yieldOf(168)).toBeGreaterThan(yieldOf(83));
  });
  it('flags a refused drag at the bud, then a leaf pays for another stroke', () => {
    const p = grow();
    drink(p);
    leaf(p);
    up(p, -330);
    expect(p.refusal).toBeGreaterThan(0);
    expect(p.dim).toBe(p.shoots[0]);
    const before = height(p);
    wait(p, 2.95);
    up(p, -300);
    expect(height(p)).toBeGreaterThan(before);
    expect(p.store).toBeLessThanOrEqual(capacity);
  });
});
describe('pressure, light and recovery', () => {
  it('projects a moving shadow with low leaves in shade and high leaves making sugar', () => {
    const p = grow(3);
    drink(p);
    leaf(p);
    wait(p, 2);
    expect(p.leaves[0]).toMatchObject({ lit: false, wet: true, made: 0 });
    expect(shadow(p, 100)).toBeLessThan(shadow(p, -100));
    expect(lit(p, p.level.goals[0])).toBe(true);
    up(p, -153);
    wait(p, 2);
    leaf(p, -1);
    wait(p, 3);
    expect(p.leaves[1]).toMatchObject({ lit: true, wet: true });
    expect(p.income).toBeGreaterThan(0);
    expect(p.leaves[0].made).toBe(0);
  });
  it('keeps the visible sun below the level controls and makes no sugar at night', () => {
    const p = grow(1);
    drink(p);
    leaf(p);
    wait(p, p.level.day / 2 - p.time);
    expect(sun(p).y - 38).toBeGreaterThan(-420);
    wait(p, p.level.day - p.time + 1.6);
    expect(night(p)).toBe(true);
    const balance = p.store,
      made = p.leaves[0].made;
    up(p, -111);
    wait(p, 1.5);
    expect(height(p)).toBe(111);
    expect(p.store).toBeLessThan(balance);
    expect(p.leaves[0].made).toBe(made);
  });
  it('recovers both leaves and the leaf star after an earlier wilt', () => {
    const p = grow(2);
    drink(p);
    leaf(p);
    leaf(p, 1);
    wait(p, 0.8);
    expect(scores(p)[1]).toBe(true);
    wait(p, 35);
    expect(p.water[0].stock).toBe(0);
    expect(p.leaves[0]).toMatchObject({ wet: false, droop: 1 });
    expect(scores(p)[1]).toBe(false);
    const made = p.leaves[0].made;
    wait(p, 2);
    expect(p.leaves[0].made).toBe(made);
    drag(p, end(p), { x: -134, y: 185 });
    drag(p, end(p), p.water[1]);
    wait(p, 3);
    expect(p.leaves[0]).toMatchObject({ wet: true, droop: 0 });
    expect(healthyLeaves(p)).toBe(2);
    expect(scores(p)[1]).toBe(true);
  });
  it('warns for two and a half seconds and rehearses before the first costly gust', () => {
    const p = grow(4);
    drink(p);
    leaf(p);
    p.store = capacity;
    up(p, -177);
    leaf(p, 1);
    const low = p.leaves[0];
    wait(p, 17.5 - p.time);
    expect(warning(p)).toBe(0);
    wait(p, 0.2);
    expect(warning(p)).toBeGreaterThan(0);
    wait(p, 19.8 - p.time);
    expect(warning(p)).toBeGreaterThan(0.5);
    expect(p.wind).toBe(0);
    wait(p, 1);
    expect(p.wind).toBeGreaterThan(0.14);
    expect(p.flattened).toBe(false);
    expect(p.fallen).toBeUndefined();
    expect(p.leaves).toHaveLength(2);
    wait(p, 39.8 - p.time);
    expect(p.wind).toBe(0);
    expect(warning(p)).toBeGreaterThan(0.5);
    wait(p, 1);
    expect(p.flattened).toBe(true);
    expect(bud(p).y).toBeGreaterThan(-70);
    expect(p.leaves).toEqual([low]);
    const finger = bud(p);
    expect(begin(p, finger)).toBe(false);
    expect(p.need).toMatchObject({ ...finger, kind: 'flat' });
    wait(p, 3);
    expect(p.flattened).toBe(false);
    expect(bud(p).y).toBeLessThan(-170);
    const first = grow(1);
    drink(first);
    wait(first, 19.8 - first.time);
    expect(warning(first)).toBe(0);
    wait(first, 2);
    expect(first.wind).toBe(0);
  });
  it('bounds observations when an unfinished plant is left open', () => {
    const p = grow(2);
    drink(p);
    wait(p, 751);
    expect(p.samples.length).toBeLessThanOrEqual(480);
    expect(p.samples.some(([, water]) => water === 0)).toBe(true);
    expect(p.samples.some(([, water]) => water === 1)).toBe(true);
  });
});
it.each(levels)('level $id can bloom with all three stars by dragging only', (level) => {
  const p = sprout(level);
  drink(p);
  const n = level.id;
  if (n === 3) up(p, -170);
  leaf(p);
  wait(p, n === 3 ? 3.1 : 0.5);
  leaf(p, 1);
  if (n === 3) {
    wait(p, 10);
    drag(p, p.roots[0].path[10], { x: 153, y: 46 });
    drag(p, tip(p.roots[1].path), p.water[1]);
  }
  if ([2, 4, 5, 6].includes(n)) {
    wait(p, 9.45);
    if (n === 6) {
      drag(p, end(p), { x: -145, y: 200 });
      drag(p, end(p), { x: -165, y: 226 });
      drag(p, end(p), p.water[2], 1.1);
    } else if (n === 4) {
      drag(p, p.roots[0].path[10], { x: 201, y: 45 }, 1);
      drag(p, tip(p.roots[1].path), p.water[1], 0.86);
    } else if (n === 5) {
      drag(p, end(p), { x: -124, y: 154 });
      drag(p, end(p), { x: -163, y: 187 });
      drag(p, end(p), p.water[2], 1.1);
    } else {
      drag(p, end(p), { x: -118, y: 177 });
      drag(p, end(p), p.water[1]);
    }
    expect(p.support).toBe(1);
    expect(p.water.filter((w) => !!w.route)).toHaveLength(2);
  }
  for (let i = 0; i < 13 && !p.won; i++) {
    wait(p, 3);
    const s = p.shoots.find((q) => q.opened === undefined)!;
    const remaining = -s.goal.y + tip(s.path).y;
    const target = remaining < 70 ? 42 : 34;
    for (let j = 0; j < 80 && p.store < target; j++) wait(p, 0.5);
    up(p, Math.max(bud(p, s).y - 61, s.goal.y), s);
  }
  expect(deepWater(p)?.contact).toBeDefined();
  expect(p.won?.stars).toEqual([true, true, true]);
  expect(p.time).toBeGreaterThan(55);
  expect(p.time).toBeLessThanOrEqual(120);
  expect(p.store).toBeGreaterThan(starMark);
  expect(p.store).toBeGreaterThanOrEqual(bloomCost);
  expect(p.shoots.every((s) => s.opened !== undefined && dist(tip(s.path), s.goal) < 22)).toBe(true);
  const at = p.time;
  wait(p, 10);
  expect(p.time).toBe(at);
});

describe('The two pictures and the live plant', () => {
  it.each(levels)('shows both examples on separate plants in level $id', (l) => {
    const p = sprout(l);
    const original = structuredClone(p);
    const pictures = finds(
      p,
      () => {},
      () => () => {}
    );
    for (const sugar of [false, true]) {
      const ghost = example(p, sugar);
      for (let i = 0; i < 116; i++) ghost.tick();
      const q = ghost.plant;
      if (sugar) {
        expect(q.income).toBeGreaterThan(0);
        expect(q.store).toBeGreaterThanOrEqual(mark(p));
      } else {
        expect(deepWater(q)?.contact).toBeDefined();
        expect(wetHeight(q)).toBeGreaterThan(0);
      }
      expect(pictures.map((f) => f.found)).toEqual([false, false]);
      expect(p).toEqual(original);
    }
  });
  it('can keep two healthy leaves and the sugar mark while missing the deeper water', () => {
    const p = grow(1);
    const pictures = finds(
      p,
      () => {},
      () => () => {}
    );
    leaf(p);
    for (const y of [-133, -191, -249, -307, -355]) {
      wait(p, 20);
      up(p, y);
    }
    expect(p.store).toBeGreaterThanOrEqual(mark(p));
    expect(p.won?.stars).toEqual([true, true, false]);
    expect(pictures.map((x) => x.found)).toEqual([false, true]);
  });
  it('reaching a deep pocket is remembered, high initial sugar by itself earns no discovery', () => {
    const p = grow(3),
      pictures = finds(
        p,
        () => {},
        () => () => {}
      );
    expect(pictures.map((f) => f.found)).toEqual([false, false]);
    expect(pictures[1].progress).toBeGreaterThanOrEqual(1);
    drag(p, end(p), { x: 153, y: 46 });
    drag(p, end(p), p.water[1]);
    expect(pictures[0].found).toBe(true);
    wait(p, 90);
    expect(p.water[1].stock).toBeLessThan(p.water[1].seconds * 0.2);
    expect(pictures[0].found).toBe(true);
  });
});

describe('Cold starts and recoveries', () => {
  it('shows gold coming from a lit working leaf in the first second without advancing the day', () => {
    const p = grow(1);
    expect(p.leaves[0]).toMatchObject({ open: 1, lit: true, wet: true });
    expect(lit(p, { x: 78, y: -79 })).toBe(true);
    expect(p.water[0].route).toBeUndefined();
    expect(wetHeight(p)).toBeGreaterThan(55);
    const seed = p.store;
    wait(p, 0.19);
    expect(p.gold[0].leaf).toBe(p.leaves[0]);
    expect(p.store).toBe(seed);
    wait(p, 0.81);
    expect(p.income).toBeGreaterThan(0);
    expect(p.store).toBeGreaterThan(seed);
    expect(p.time).toBe(0);
    expect(p.reserve).toBe(seedReserve);
  });
  it('demonstrates a second leaf, credits its own drop, then lifts the shoot', () => {
    const g = demo(levels[0]);
    const p = g.p;
    const verbs = new Set<string>();
    let first = -1,
      arrived = false,
      grew = false;
    while (!g.done) {
      g.tick();
      if (p.drag && p.drag.kind !== 'ready') verbs.add(p.drag.kind);
      const drop = p.leaves[1] && p.gold.find((d) => d.leaf === p.leaves[1]);
      if (drop && first < 0) first = drop.start + drop.duration;
      if (first > 0 && p.income >= first) arrived = true;
      if (height(p) > 77) {
        expect(arrived).toBe(true);
        grew = true;
      }
    }
    expect([...verbs]).toEqual(['root', 'leaf', 'stem']);
    expect(grew).toBe(true);
    expect(p.water[0].route).toBeDefined();
  });
  it('drains the finite reserve, protects one leaf, never refills from darkness, and can recover', () => {
    const p = grow();
    drink(p);
    p.store = 0;
    const initial = p.reserve;
    wait(p, 4);
    expect(p.store + p.reserve).toBeCloseTo(initial);
    expect(p.reserve).toBeLessThan(initial);
    for (let i = 0; i < 10; i++) {
      up(p, -165);
      wait(p, 1.35);
    }
    expect(p.reserve).toBe(0);
    expect(p.store).toBeGreaterThanOrEqual(leafCost);
    const remain = p.store;
    wait(p, 1);
    expect(p.store).toBe(remain);
    leaf(p);
    wait(p, 2.31);
    expect(p.income).toBeGreaterThan(0);
    expect(p.reserve).toBe(0);
  });
  it('can finish the first level with a spent reserve by pulling a free bud', () => {
    const p = grow(1);
    p.store = leafCost;
    p.reserve = 0;
    leaf(p, -1, 158);
    expect(p.leaves).toHaveLength(2);
    for (let n = 0; n < 7 && !p.won; n++) {
      wait(p, 15);
      up(p, Math.max(-355, -height(p) - 65));
    }
    expect(p.won).toBeTruthy();
    expect(p.reserve).toBe(0);
  });
  it('points to a real free bud once after two blocked climbs', () => {
    const p = grow(1);
    up(p, -355);
    expect(p.remind).toBeUndefined();
    up(p, -355);
    expect(p.remind).toBeDefined();
    expect(buds(p).some((b) => b.side === p.remind!.side && b.joint.s === p.remind!.joint.s)).toBe(true);
    up(p, -355);
    up(p, -355);
    expect(p.remind).toBeUndefined();
    expect(p.reminded).toBe(true);
  });
  it('acquires the tip at 48, flashes the exact rock and reports a refused leaf at the finger', () => {
    const p = grow(2);
    const a = bud(p);
    expect(begin(p, { x: a.x, y: a.y - 48 })).toBe(true);
    expect(p.drag!.from).toEqual(a);
    release(p);
    expect(begin(p, { x: a.x, y: a.y - 49 })).toBe(false);
    drag(p, end(p), p.level.rocks[0]);
    expect(p.flash?.rock).toBe(p.level.rocks[0]);
    p.store = 0;
    leaf(p);
    expect(p.refusal).toBeGreaterThan(0);
    expect(p.shortAt).toBeDefined();
  });
  it('keeps the finger distinct from a snapped handle and the rock that blocked a long drag', () => {
    const p = grow(5),
      root = end(p),
      finger = { x: root.x - 22, y: root.y + 2 };
    expect(begin(p, finger)).toBe(true);
    expect(p.drag?.from).toMatchObject({ x: root.x, y: root.y });
    expect(p.need).toMatchObject({ ...finger, kind: 'handle' });
    const rock = p.level.rocks[0],
      held = { x: rock.x - 22, y: rock.y + 2 };
    for (let i = 0; i < 35; i++) {
      move(p, { x: rock.x + i * 0.44, y: rock.y + i * 0.6 }, held);
      step(p);
    }
    expect(p.flash?.rock).toBe(rock);
    expect(p.need).toMatchObject({ ...held, kind: 'rock' });
    expect(inside(end(p), rock)).toBe(false);
  });
  it('keeps the ridge dangerous on the very first gust and stills a firmly anchored base', () => {
    const p = grow(6);
    p.started = true;
    const trunk = { x: 0, y: -55 };
    wait(p, 0.46);
    expect(world(p, trunk).x).toBeGreaterThan(5);
    p.support = 0.85;
    expect(secure(p)).toBe(true);
    expect(Math.abs(world(p, trunk).x)).toBeLessThan(1);
    p.support = 0.32;
    p.shoots[0].path.push({ x: 0, y: -176, s: 176 });
    wait(p, 20.7 - p.time);
    expect(p.flattened).toBe(true);
  });
  it('fades both twilight boundaries without changing sunrise or the sugar threshold', () => {
    for (const l of levels) {
      const p = sprout(l);
      let prev = 0;
      for (let i = -120; i <= l.night * 60; i++) {
        p.time = l.day + i / 60;
        expect(Math.abs(darkness(p) - prev)).toBeLessThan(0.014);
        prev = darkness(p);
      }
      expect(prev).toBeCloseTo(0);
      p.time = l.day + 1;
      expect(darkness(p)).toBe(1);
      p.water.reduce((a, b) => (a.y > b.y ? a : b)).contact = { x: 0, y: 0 };
      p.store = mark(p) - 0.01;
      expect(scores(p)[2]).toBe(false);
      p.store = mark(p);
      expect(scores(p)[2]).toBe(true);
    }
  });
  it('holds at a flower without sugar and opens on the first qualifying arrival', () => {
    const p = grow(1);
    drink(p);
    leaf(p);
    wait(p, 14);
    up(p, -177);
    wait(p, 14);
    up(p, -271);
    wait(p, 9);
    up(p, -355);
    expect(dist(tip(p.shoots[0].path), p.level.goals[0])).toBeLessThan(22);
    expect(p.store).toBeLessThan(bloomCost);
    expect(p.won).toBeUndefined();
    wait(p, 17);
    expect(p.won?.stars).toEqual([true, true, false]);
  });
  it('makes the old level 2 detour meet a rock and requires spread or depth on the windy slope', () => {
    const p = grow(4);
    drink(p);
    leaf(p);
    leaf(p, 1);
    drag(p, end(p), { x: -119, y: 178 });
    expect(p.flash).toBeDefined();
    expect(p.support).toBeLessThan(0.81);
    wait(p, 39.8 - p.time);
    expect(warning(p)).toBeGreaterThan(0.5);
    wait(p, 1);
    expect(p.fallen).toBeDefined();
    expect(p.flattened).toBe(true);
    expect(p.shoots[0].goal.y).toBeLessThan(-400);
  });
  it('can keep the marked amount with a direct spring connection and two high blades in level 5', () => {
    const p = grow(5);
    drag(p, end(p), p.water[2], 1.24);
    wait(p, 1.45);
    expect(p.water[2].route).toBeDefined();
    up(p, -142);
    leaf(p);
    leaf(p, 1);
    expect(p.leaves).toHaveLength(2);
    expect(p.leaves.every((l) => l.joint.y < -136)).toBe(true);
    wait(p, 18);
    up(p, -211);
    wait(p, 16);
    up(p, -288);
    wait(p, 18);
    up(p, -355);
    expect(p.won?.stars).toEqual([true, true, true]);
    expect(p.store).toBeGreaterThanOrEqual(mark(p));
  });
  it.each([3, 6])('sets the sun on the right at dusk on level %i', (n) => {
    const p = grow(n);
    const noon = sun(p);
    p.time = p.level.day - 0.02;
    expect(sun(p).y).toBeGreaterThan(noon.y + 164);
    expect(sun(p).y).toBeGreaterThan(p.level.wall.y);
  });
});

describe('the long-exposure set', () => {
  it('moves a drawn root without advancing water, daylight or food production', () => {
    const p = sprout({ ...levels[0], rocks: [], starter: true });
    const from = end(p);
    const water = p.water[1].stock;
    const food = p.store;
    begin(p, from);
    move(p, { x: from.x + 62, y: from.y + 20 });
    for (let i = 0; i < 10; i++) growSegment(p);
    expect(end(p).s).toBeGreaterThan(from.s + 40);
    expect(p.store).toBeLessThan(food);
    expect([p.ticks, p.time, p.age, p.water[1].stock]).toEqual([0, 0, 0, water]);
    step(p);
    expect(p.age).toBeCloseTo(dt);
    expect(p.water[1].stock).toBeCloseTo(water - dt);
  });

  it('allows a root to turn back up towards a drink only when curling is enabled', () => {
    for (const curlRoots of [true, false]) {
      const p = sprout({ ...levels[1], rocks: [], curlRoots });
      const from = end(p);
      const reach = { x: from.x, y: 20 };
      Object.assign(p.water[0], reach);
      begin(p, from);
      move(p, reach);
      growSegment(p);
      expect(end(p).y < from.y).toBe(curlRoots);
    }
  });

  it('selects the touched prong at a crossing and respects a zero food reserve', () => {
    for (const protectedFood of [undefined, 0]) {
      const p = sprout({ ...levels[1], curlRoots: true, protectedFood, rocks: [] });
      const branch = structuredClone(p.roots[0]);
      p.roots.push(branch);
      p.store = 1;
      p.reserve = 0;
      const from = tip(branch.path);
      begin(p, from);
      expect(p.drag?.root).toBe(branch);
      move(p, { x: from.x + 12, y: from.y + 13 });
      growSegment(p);
      expect(tip(branch.path).s > from.s).toBe(protectedFood === 0);
      expect(end(p)).toEqual(from);
    }
  });

  it('charges the chosen price only once for a new blade', () => {
    for (const newLeafCost of [0.5, undefined]) {
      const p = sprout({ ...levels[1], newLeafCost });
      p.reserve = 0;
      const start = p.store;
      leaf(p);
      expect(p.leaves).toHaveLength(1);
      expect(start - p.store).toBeCloseTo(newLeafCost ?? leafCost);
    }
  });

  it('sends half-seeds at the calibrated rate and only credits a drop after its trip', () => {
    const p = sprout({ ...levels[0], secondsPerSeed: 4, starter: true });
    const blade = p.leaves[0];
    p.started = true;
    p.reserve = 0;
    p.store = 0;
    blade.made = 0;
    wait(p, 1.95);
    expect(p.gold).toHaveLength(0);
    wait(p, 0.1);
    expect(p.gold).toHaveLength(1);
    expect(p.store).toBe(0);
    wait(p, 0.8);
    expect(p.store).toBe(0.5);
    wait(p, 2);
    expect(p.store).toBe(1);
  });
});
