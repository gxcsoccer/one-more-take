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
describe('A finite copper supply', () => {
  it('charges new copper, never paints through the rock, and does not join disjoint ends', () => {
    const p = new Forge(path);
    draw(p, [
      [166, 365],
      [770, 365],
    ]);
    const stock = p.stock;
    expect(stock).toBeLessThan(path.stock);
    expect(p.strokes.length).toBe(2);
    draw(p, [
      [166, 365],
      [770, 365],
    ]);
    expect(p.stock).toBe(stock);
    const b = path.obstacle!;
    for (let y = 0; y < b.h; y++)
      for (let x = 0; x < b.w; x++) expect(p.field.material[p.field.at(b.x + x, b.y + y)]).toBe(M.Stone);
    play(p, 5);
    expect(p.won).toBeUndefined();
    // Room-temperature copper at the cold end can itself melt a rim.
    // Compare it with exactly the same path on an unheated burner.
    const off = new Forge({ ...path, hot: 20 });
    draw(off, [
      [166, 365],
      [770, 365],
    ]);
    play(off, 5);
    expect(p.solid).toBeCloseTo(off.solid, 8);
    expect(p.locked).toBe(1);
  });
  it('heats a curved path and records separate readings at the two contacts', () => {
    const p = new Forge(path);
    draw(p, [
      [162, 365],
      [360, 365],
      [398, 450],
      [583, 450],
      [640, 365],
      [773, 365],
    ]);
    expect(p.stock).toBeGreaterThan(0);
    p.probe.x = p.from.x;
    p.probe.y = p.from.y;
    play(p, 2);
    expect(p.observed).toEqual([true, false]);
    p.probe.x = p.to.x;
    play(p, 21);
    expect(p.won?.stars).toEqual([true, true, true]);
  }, 15_000);
  it('cannot build a long route with a tiny supply', () => {
    const p = new Forge({ ...path, stock: 48 });
    draw(p, [
      [162, 365],
      [350, 440],
      [625, 490],
      [775, 365],
    ]);
    expect(p.stock).toBe(0);
    expect(p.strokes[0].at(-1)!.x).toBeLessThan(270);
  });
});
describe('Protection in either direction', () => {
  it.each([0, 1, 2, -1])('compares mat %i with direct contact', (i) => {
    const p = new Forge(guard);
    if (i >= 0 && i < 2)
      draw(p, [
        [p.level.mats[i].x, 642],
        [460, 328],
      ]);
    else if (i === 2)
      draw(p, [
        [461, 281],
        [460, 205],
      ]);
    else p.started = true;
    expect(p.shield).toBe(i);
    play(p, 9);
    expect(p.damaged).toBe(i === -1);
    if (i !== -1) expect(p.waxHeat).toBeLessThan(25);
  });
});
