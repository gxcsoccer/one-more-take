import { expect, it } from 'vitest';
import {
  advance, begin, capacity, day, dt, goal, inside, lap, lit, move, release,
  rocks, shadow, sprout, starMark, step, strength, tip, wetHeight, world,
  type Plant, type Point,
} from './grow';

function wait(p: Plant, seconds: number) {
  for (let i = 0; i < Math.round(seconds / dt); i++) advance(p);
}
function drag(p: Plant, a: Point, b: Point, seconds = 0.7) {
  expect(begin(p, a)).toBe(true);
  const frames = Math.round(seconds / dt);
  for (let i = 1; i <= frames; i++) {
    move(p, { x: a.x + (b.x - a.x) * i / frames, y: a.y + (b.y - a.y) * i / frames });
    step(p);
  }
  release(p);
}
const shoot = (p: Plant) => world(p, tip(p.stem));
function leaf(p: Plant, side = 1) {
  const q = shoot(p);
  drag(p, q, { x: q.x + side * 100, y: q.y - 25 }, 0.42);
}
function demo() {
  const p = sprout();
  wait(p, 3);
  return p;
}

it('shows a single root drag, then keeps the first pool for the player', () => {
  const p = demo();
  expect(p.water[0].route).toBeDefined();
  expect(wetHeight(p)).toBeGreaterThan(tip(p.stem).s);
  expect(p.store).toBeGreaterThanOrEqual(5);
  wait(p, 50);
  expect(p.water[0].stock).toBe(40);
  expect(p.time).toBe(0);
  expect(p.roots).toHaveLength(1);
  expect(tip(p.roots[0].path).x).toBeCloseTo(-105, -1);
  leaf(p);
  expect(p.leaves).toHaveLength(1);
  const store = p.store;
  wait(p, 1.31);
  expect(p.gold).toHaveLength(1);
  expect(p.store).toBe(store);
  wait(p, 0.68);
  expect(p.store).toBe(store + 1);
});

it('limits growing to moving fingers and cannot spend through a rock', () => {
  const p = sprout();
  const path = p.roots[0].path;
  const a = tip(path);
  begin(p, a); move(p, { x: 290, y: 64 }); step(p);
  expect(tip(path).x - a.x).toBeLessThan(5);
  wait(p, 0.4);
  const pos = tip(path);
  wait(p, 1);
  expect(tip(path)).toBe(pos);
  release(p);
  drag(p, pos, rocks[0]);
  expect(p.bump).toBeDefined();
  expect(path.every(q => !inside(q, rocks[0]))).toBe(true);
  const remaining = p.store;
  drag(p, tip(path), rocks[0]);
  expect(p.store).toBe(remaining);
  drag(p, shoot(p), goal);
  expect(tip(p.stem).y).toBe(-76);
});

it('uses the same moving wall shadow as the view and makes no sugar at night', () => {
  const p = demo();
  leaf(p);
  expect(lit(5, { x: 50, y: -80 })).toBe(true);
  expect(lit(day - 0.4, { x: 50, y: -80 })).toBe(false);
  expect(lit(day - 0.4, goal)).toBe(true);
  expect(shadow(day - 0.4, 155)).toBeLessThan(shadow(day - 0.4, 0));
  wait(p, day - 0.6 - p.time);
  expect(p.leaves[0].lit).toBe(false);
  wait(p, 1);
  const made = p.leaves[0].made;
  drag(p, shoot(p), { x: 0, y: -119 });
  expect(tip(p.stem).y).toBe(-119);
  wait(p, lap - 0.2 - p.time);
  expect(p.leaves[0].made).toBe(made);
});

it('wilts without water, branches from an old root and recovers even at zero', () => {
  const p = demo();
  leaf(p);
  wait(p, 43);
  expect(p.water[0].stock).toBe(0);
  expect(p.leaves[0]).toMatchObject({ wet: false, droop: 1 });
  expect(p.wilted).toBe(true);
  const made = p.leaves[0].made;
  p.store = 0;
  wait(p, 3);
  expect(p.leaves[0].made).toBe(made);
  expect(p.gold).toHaveLength(0);
  drag(p, { x: -8, y: 42 }, { x: 122, y: 49 });
  expect(p.roots).toHaveLength(2);
  const branch = p.roots[1];
  for (let i = 0; i < 5 && !p.water[1].route; i++) {
    wait(p, 3);
    drag(p, tip(branch.path), tip(branch.path).x < 105 ? { x: 122, y: 49 } : p.water[1]);
  }
  expect(p.water[1].route?.[0]).toEqual({ x: 0, y: 0, s: 0 });
  wait(p, 3);
  expect(p.leaves[0]).toMatchObject({ wet: true, droop: 0 });
  expect(p.wilted).toBe(true);
});

it('flattens a top-heavy shoot, sheds only its top leaf and stands again', () => {
  const p = demo();
  leaf(p);
  p.store = capacity;
  drag(p, shoot(p), { x: 0, y: -185 }, 1.14);
  p.store = 10;
  leaf(p, -1);
  expect(p.leaves).toHaveLength(2);
  const lower = p.leaves[0];
  wait(p, 21 - p.time);
  expect(p.flattened).toBe(true);
  expect(shoot(p).y).toBeGreaterThan(-60);
  expect(p.leaves).toEqual([lower]);
  wait(p, 3);
  expect(p.flattened).toBe(false);
  expect(shoot(p).y).toBeLessThan(-180);
});

it('can bloom in one to two minutes with all three stars using just the three drags', () => {
  const p = demo();
  leaf(p); wait(p, 2); leaf(p, -1);
  wait(p, 13);
  drag(p, tip(p.roots[0].path), { x: -152, y: 173 });
  drag(p, tip(p.roots[0].path), p.water[2]);
  expect(p.water[2].route).toBeDefined();
  expect(strength(p)).toBe(1);
  for (const y of [-141, -210, -281, -330, -355]) {
    for (let i = 0; i < 40 && p.store < capacity - 1; ++i) wait(p, 1);
    drag(p, shoot(p), { x: goal.x, y }, 0.9);
    if (y === -141) leaf(p, -1);
    if (y === goal.y) expect(tip(p.stem).y).toBeLessThan(goal.y + 22);
    else expect(tip(p.stem).y).toBe(y);
  }
  expect(p.store).toBeGreaterThan(starMark);
  expect(p.won?.stars).toEqual([true, true, true]);
  expect(p.time).toBeGreaterThanOrEqual(60);
  expect(p.time).toBeLessThanOrEqual(120);
});
