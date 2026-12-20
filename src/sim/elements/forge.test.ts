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
    expect(p.observation).toEqual([1, 2]);
    play(p, 0.4);
    const liquid = p.liquid;
    const cells = Array.from(p.rod!.cells);
    draw(p, [[365, 450]]);
    expect(p.rod).toBeUndefined();
    expect(p.stock).toBe(path.stock);
    expect(cells.every((i) => p.field.material[i] === before[i] && before[i] === M.Room)).toBe(true);
    expect(p.liquid).toBe(liquid);
    p.down(p.from);
    p.move({ x: 350, y: 365 });
    p.up(true);
    expect(p.stock).toBe(path.stock);
    expect(p.draft).toBeUndefined();
    draw(p, detour);
    expect(p.rod).toBeDefined();
  });
  it('conducts only along the held, complete line. A direct route can save copper without comparing', () => {
    const p = new Forge(path);
    heat(p, 0.4);
    expect(p.left).toBeCloseTo(20, 1);
    expect(p.refusal?.icon).toBe('copper-cell');
    expect(p.right).toBeLessThan(20);
    draw(p, detour);
    expect(p.stock).toBeGreaterThanOrEqual(p.spare);
    play(p, 1);
    expect(p.started).toBe(false);
    expect(p.left).toBeCloseTo(20, 1);
    heat(p, 1.2);
    expect(p.left).toBeGreaterThan(100);
    expect(p.right).toBeLessThan(20);
    expect(p.observation).toEqual([1, 2]);
    heat(p);
    expect(p.won?.stars).toEqual([true, true, false]);
  }, 15000);
  it.each([232, 450])(
    'the final route at y=%i sets the copper margin after comparing both',
    (y) => {
      const p = new Forge(path);
      const other = y === 450 ? 232 : 450;
      route(p, other);
      draw(p, [[472, other]]);
      expect(p.wiping).toBeTruthy();
      play(p, 0.52);
      expect(p.wiping).toBeFalsy();
      route(p, y);
      expect(p.observation).toEqual([2, 2]);
      heat(p);
      expect(p.won?.stars).toEqual([true, y === 450, true]);
    },
    15000
  );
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
    expect(p.left).toBeCloseTo(20, 0);
    expect(p.right).toBeLessThan(20);
    expect(p.waxHeat).toBeLessThan(20);
    expect(p.observation).toEqual([0, 2]);
    expect(p.won).toBeUndefined();
  });
  it.each([-1, 1])(
    'slumps with contact %i. Retrying does not forfeit a star',
    (i) => {
      const p = new Forge(guard);
      if (i === 1) pad(p, 1);
      heat(p);
      expect(p.damaged).toBe(true);
      expect(p.waxHeat).toBeCloseTo(60);
      expect(p.won).toBeUndefined();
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
      heat(p);
      expect(p.won?.stars).toEqual([true, true, i === 1]);
    },
    15000
  );
  it('takes the key directly with cork but no comparison', () => {
    const p = new Forge(guard);
    pad(p, 0);
    heat(p);
    expect(p.won?.stars).toEqual([true, true, false]);
  }, 15000);
  it.each([0.79, 1.4])(
    'records the peak including latent heating after a %fs metal trial',
    (seconds) => {
      const p = new Forge(guard);
      pad(p, 1);
      heat(p, seconds);
      const first = p.hottest;
      expect(first).toBeLessThan(p.safe);
      play(p, 0.79);
      pad(p, 0);
      heat(p);
      expect(p.hottest).toBeGreaterThan(first);
      expect(p.waxHeat).toBeLessThan(p.safe);
      expect(p.won?.stars).toEqual([true, seconds < 1, true]);
      expect(p.comparison).toEqual([Math.ceil(p.hottest), p.safe]);
    },
    15000
  );
});
