import { finish } from './finish-fixture';
import { describe, expect, it } from 'vitest';
import { path, guard } from '../../games/elements/levels/heat';
import { Forge } from './forge';
import { dt, M } from '../elements';

function play(p: Forge, sec: number) {
  for (let n = 0; n < Math.round(sec / dt) && !p.won; n++) p.step();
}
function draw(p: Forge, points: number[][]) {
  const [a, ...rest] = points.map(([x, y]) => ({ x, y }));
  expect(p.down(a)).toBe(true);
  rest.forEach((q) => p.move(q));
  p.up();
}

function heat(p: Forge, seconds = 17) {
  expect(p.down(p.spark)).toBe(true);
  for (let n = 0; n < Math.round(seconds / dt) && !p.unlocked && !p.damaged; n++) p.step();
  p.up();
  p.step();
}
function route(p: Forge, y: number) {
  draw(p, [
    [163, 365],
    [350, 365],
    [350, y],
    [611, y],
    [611, 365],
    [771, 365],
  ]);
  expect(p.rod).toBeDefined();
}
const detour = [
  [162, 365],
  [360, 365],
  [398, 450],
  [583, 450],
  [640, 365],
  [773, 365],
];
describe('A finite copper supply', () => {
  it('previews the entire illegal stretch, spends nothing and does not draw on stone', () => {
    const p = new Forge(path);
    const before = p.field.material.slice();
    p.down(p.from);
    p.move(p.to);
    expect(p.draft?.invalid[0].length).toBeGreaterThan(40);
    expect(p.stock).toBe(path.stock);
    expect(p.field.material).toEqual(before);
    p.up();
    expect(p.rod).toBeUndefined();
    expect(p.field.material).toEqual(before);
    expect(p.started).toBe(false);
    expect(p.stock).toBe(path.stock);
    for (const partial of [detour.slice(0, 3), detour.slice(2)]) draw(p, partial);
    expect(p.stock).toBe(path.stock);
    expect(p.rod).toBeUndefined();
    expect(p.field.material).toEqual(before);
  });
  it('accepts vertical legs and reverse routes; tapping the rod refunds every cell', () => {
    const p = new Forge(path);
    const before = p.field.material.slice();
    const rightAngles = [
      [162, 365],
      [350, 365],
      [350, 454],
      [620, 454],
      [620, 365],
      [773, 365],
    ];
    draw(p, rightAngles.slice().reverse());
    expect(p.rod).toBeDefined();
    expect(p.stock).toBeLessThan(path.stock);
    expect(p.stock).toBe(path.stock - p.rod!.cells.size);
    expect(p.field.material[p.field.at(54, 65)]).toBe(M.Metal);
    expect(p.observation).toEqual([0, 2]);
    play(p, 0.4);
    const liquid = p.liquid;
    const cells = Array.from(p.rod!.cells);
    draw(p, [[365, 450]]);
    expect(p.rod).toBeUndefined();
    expect(p.stock).toBe(path.stock);
    expect(cells.every((i) => p.field.material[i] === before[i] && before[i] === M.Room)).toBe(true);
    expect(liquid).toBeGreaterThan(0);
    expect(p.liquid).toBe(0);
    p.down(p.from);
    p.move({ x: 350, y: 365 });
    p.up(true);
    expect(p.stock).toBe(path.stock);
    expect(p.draft).toBeUndefined();
    draw(p, detour);
    expect(p.rod).toBeDefined();
  });

  it('shows the missing path as long as the flame is held, without consuming fuel', () => {
    const p = new Forge(path);
    expect(p.down(p.spark)).toBe(true);
    play(p, 2.1);
    expect(p.left).toBeCloseTo(20, 1);
    expect(p.refusal).toEqual({ icon: 'copper-cell', where: p.spark });
    expect(p.hint).toBeGreaterThan(p.age);
    expect(p.right).toBeLessThan(20);
    expect(p.fuel).toBe(1);
    p.up();
    play(p, 1);
    expect(p.hint).toBeLessThan(p.age);
  });
  it('compares lengths at a common end temperature, independently of the stock', () => {
    const p = new Forge({ ...path, stock: 1200 });
    draw(p, detour);
    play(p, 1);
    expect(p.started).toBe(false);
    expect(p.left).toBeLessThan(20);
    expect(p.observation).toEqual([0, 2]);
    expect(p.beam!.length).toBeLessThan(p.control!.length);
    heat(p, 0.35);
    expect(p.left).toBeGreaterThan(100);
    expect(p.right).toBeLessThan(p.threshold);
    expect(p.observation).toEqual([0, 2]);
    heat(p);
    expect(p.arrival).toBeLessThan(p.otherArrival!);
    expect(p.comparison).toEqual([p.arrival, p.otherArrival]);
    expect(finish(p)).toEqual([true, true, false]);
  });
  it.each([232, 450])('compares actual heat arrivals after replacing the route at %i', (y) => {
    const p = new Forge(path);
    const other = y === 450 ? 232 : 450;
    route(p, other);
    expect(p.observation).toEqual([0, 2]);
    heat(p, 1.25);
    expect(p.observation).toEqual([1, 2]);
    expect(p.fuel).toBeLessThan(0.8);
    draw(p, [[472, other]]);
    expect(p.wiping).toBeTruthy();
    play(p, 0.52);
    expect(p.wiping).toBeFalsy();
    expect(p.fuel).toBe(1);
    route(p, y);
    expect(p.observation).toEqual([1, 2]);
    expect(p.beam!.length).toBeGreaterThan(1);
    expect(p.field.material[p.field.at(121, 57)]).toBe(M.Metal);
    const t = p.age;
    heat(p, 4);
    expect(p.unlockedAt! - t).toBeLessThan(4);
    expect(p.arrival).toBeGreaterThan(50);
    expect(p.bonus).toBe(p.beam!.length < p.control!.length);
    expect(finish(p)).toEqual([true, y === 450, true]);
  });
  it('warms a reversed path from the flame, independent of the starting end', () => {
    const p = new Forge(path),
      q = new Forge(path);
    draw(p, detour);
    draw(q, [...detour].reverse());
    heat(p, 0.47);
    heat(q, 0.47);
    expect(p.beam!.length).toBeCloseTo(q.beam!.length, 1);
    expect(q.left).toBeGreaterThan(q.right + 100);
  });
  it('can run out of candle on repeated taps and relight without losing the road', () => {
    const p = new Forge(path);
    route(p, 232);
    const length = p.beam!.length;
    for (let n = 0; n < 14 && p.fuel > 0; n++) {
      heat(p, 0.3);
      play(p, 0.65);
    }
    expect(p.won).toBeUndefined();
    expect(p.fuel).toBe(0);
    heat(p);
    expect(p.beam!.length).toBe(length);
    expect(finish(p)).toEqual([true, false, false]);
  });
  it('returns all material when a complete route costs too much', () => {
    const p = new Forge({ ...path, stock: 48 });
    draw(p, detour);
    expect(p.rod).toBeUndefined();
    expect(p.stock).toBe(48);
    expect(p.started).toBe(false);
  });
});

function pad(p: Forge, i: number) {
  expect(p.down(p.mat(i))).toBe(true);
  p.move(p.target);
  p.up();
  expect(p.shield).toBe(i);
}
describe('Protect a real wax castle', () => {
  it('exchanges heat with the ice at rest, never from hovering with the pad', () => {
    const p = new Forge(guard);
    p.down(p.mat(1));
    p.move(p.target);
    play(p, 1);
    expect(p.started).toBe(false);
    expect(p.shield).toBe(-1);
    p.up(true);
    expect(p.shield).toBe(-1);
    expect(p.left).toBeGreaterThan(p.right);
    expect(p.right).toBeLessThan(20);
    expect(p.waxHeat).toBeLessThan(20);
    expect(p.observation).toEqual([0, 2]);
    expect(p.won).toBeUndefined();
  });

  it.each([-1, 1])('shows the actual melt at 60°C on contact %i, then starts fresh', (i) => {
    const p = new Forge(guard);
    if (i === 1) pad(p, 1);
    heat(p);
    expect(p.damaged).toBe(true);
    expect(p.waxHeat).toBeCloseTo(60);
    expect(p.won).toBeUndefined();
    expect(p.observedSites.size).toBe(0);
    play(p, 0.7);
    expect(p.slump).toBeGreaterThan(0.3);
    play(p, 0.8);
    expect(p.slump).toBe(1);
    play(p, 1);
    expect(p.damaged).toBe(false);
    expect(p.started).toBe(false);
    expect(p.shield).toBe(-1);
    expect(p.solid).toBeGreaterThan(0.95);
    expect(p.locked).toBe(1);
    expect(p.hottest).toBeLessThan(20);
    pad(p, 0);
    expect(p.field.material[p.field.at(p.matBox.x, p.matBox.y)]).toBe(M.Cork);
    heat(p, 1.95);
    play(p, 2);
    heat(p);
    expect(finish(p)).toEqual([true, true, false]);
  });
  it('can win on cork without steering, but the wax warms too much for its bonus', () => {
    const p = new Forge(guard);
    pad(p, 0);
    heat(p);
    expect(p.hottest).toBeGreaterThan(30);
    expect(p.hottest).toBeLessThan(37);
    expect(finish(p)).toEqual([true, false, false]);
  });
  it.each([0.17, 0.78, 1.45, 1.85])('a %f s metal trial costs no candle or wax on cork', (s) => {
    const p = new Forge(guard);
    pad(p, 1);
    heat(p, s);
    expect(p.observedSites.size).toBe(0);
    play(p, 1.7);
    expect(p.observedSites.has(1)).toBe(s >= 1.45);
    pad(p, 0);
    expect(p.waxHeat).toBe(18);
    expect(p.hottest).toBe(18);
    expect(p.solid).toBe(1);
    heat(p, 1.95);
    const warm = p.waxHeat;
    play(p, 2.06);
    expect(p.waxHeat).toBeLessThan(warm);
    expect(p.observedSites.has(0)).toBe(false);
    heat(p);
    expect(finish(p)).toEqual([true, true, s >= 1.45]);
    expect(p.comparison).toEqual([Math.ceil(p.hottest), p.safe]);
  });
});
describe('A flame that has to be held', () => {
  for (const level of [path, guard])
    it('distinguishes a short pulse and room melting from sustained heat on level ' + level.id, () => {
      const p = new Forge(level);
      if (level === path) route(p, 450);
      else pad(p, 0);
      play(p, 30);
      expect(p.solid).toBeGreaterThan(0.86);
      expect(p.solid).toBeLessThan(1);
      expect(p.looseAt).toBeUndefined();
      heat(p, 1);
      play(p, 30);
      expect(p.held.some((i) => p.field.material[i] === M.Ice)).toBe(true);
      expect(p.looseAt).toBeUndefined();
      expect(p.won).toBeUndefined();
    });
});
