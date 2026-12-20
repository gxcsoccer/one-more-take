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

function measure(p: Forge, q: { x: number; y: number }) {
  const dial = p.dial;
  expect(p.down(dial)).toBe(true);
  p.move({ x: dial.x + q.x - p.probe.x, y: dial.y + q.y - p.probe.y });
  p.up();
  return p.reading();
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
    expect(p.liquid).toBe(liquid);
    p.down(p.from);
    p.move({ x: 350, y: 365 });
    p.up(true);
    expect(p.stock).toBe(path.stock);
    expect(p.draft).toBeUndefined();
    draw(p, detour);
    expect(p.rod).toBeDefined();
  });
  it('conducts through copper, seats the idle meter and counts deliberate readings only', () => {
    const p = new Forge(path);
    draw(p, detour);
    expect(p.stock).toBeGreaterThanOrEqual(p.spare);
    expect(p.rod?.contains(p.probe)).toBe(true);
    play(p, 2);
    expect(p.observation).toEqual([0, 2]);
    expect(measure(p, p.from)).toBeGreaterThan(100);
    expect(p.observation).toEqual([1, 2]);
    expect(measure(p, p.to)).toBeLessThan(30);
    play(p, 27);
    expect(p.won?.stars).toEqual([true, true, true]);
  }, 20000);
  it('returns all material when a complete route costs too much', () => {
    const p = new Forge({ ...path, stock: 48 });
    draw(p, detour);
    expect(p.rod).toBeUndefined();
    expect(p.stock).toBe(48);
    expect(p.started).toBe(false);
  });
});
describe('Protect a real wax castle', () => {
  it('allows measuring, holding and cancelling before ignition without warming the wax', () => {
    const p = new Forge(guard);
    const before = p.field.energy.slice();
    for (const q of [{ x: 110, y: 318 }, guard.mats[1], p.dial]) {
      expect(p.down(q)).toBe(true);
      play(p, 5);
      p.up(true);
    }
    expect(measure(p, p.probeSites[1])).toBeCloseTo(18);
    measure(p, p.probeSites[0]);
    expect(p.observation).toEqual([0, 2]);
    play(p, 40);
    expect(p.field.energy).toEqual(before);
    expect(p.started).toBe(false);
    expect(p.won).toBeUndefined();
    expect(p.failures).toBe(0);
  });
  it.each([-1, 1])('slumps with contact %i, holds that pose and resets without a win', (i) => {
    const p = new Forge(guard);
    draw(
      p,
      i < 0
        ? [[115, 310]]
        : [
            [656, 642],
            [379, 328],
          ]
    );
    expect(p.shield).toBe(i);
    for (let n = 0; n < 360 && !p.damaged; n++) p.step();
    expect(p.damaged).toBe(true);
    expect(p.waxHeat).toBeCloseTo(60);
    expect(p.won).toBeUndefined();
    play(p, 0.7);
    expect(p.slump).toBeGreaterThan(0.3);
    play(p, 0.8);
    expect(p.slump).toBe(1);
    play(p, 1.2);
    expect(p.failures).toBe(1);
    expect(p.damaged).toBe(false);
    expect(p.started).toBe(false);
    expect(p.shield).toBe(-1);
    expect(p.solid).toBe(1);
    expect(p.locked).toBe(1);
    expect(p.waxHeat).toBe(18);
    expect(p.won).toBeUndefined();
  });
  it('takes the key with the insulating pad intact on a correct first try', () => {
    const p = new Forge(guard);
    expect(p.down(guard.mats[0])).toBe(true);
    p.move(p.target);
    play(p, 12);
    expect(p.started).toBe(false);
    p.up();
    expect(p.field.material[p.field.at(p.matBox.x, p.matBox.y)]).toBe(M.Cork);
    play(p, 5);
    for (const q of p.probeSites) measure(p, q);
    play(p, 24);
    expect(p.won?.stars).toEqual([true, true, true]);
    expect(p.failures).toBe(0);
    expect(p.waxHeat).toBeLessThan(35);
  }, 20000);
});
