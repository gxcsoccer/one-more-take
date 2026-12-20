import { describe, expect, it } from 'vitest';
import { states } from '../../games/elements/levels/heat';
import { States } from './states';
import { dt } from '../elements';
import type { Point } from './lab';

function move(p: States, a: Point, b: Point) {
  expect(p.down(a)).toBe(true);
  p.move(b);
  p.up();
}
function play(p: States, sec: number, stage = 3) {
  const samples: number[] = [];
  for (let n = 0; n < Math.round(sec / dt) && !p.won && p.stage < stage; n++) {
    p.step();
    samples.push(p.reading());
  }
  return samples;
}
function boil() {
  const p = new States(states);
  move(p, p.link, states.dock);
  const melting = play(p, 12, 1);
  expect(melting[0]).toBeGreaterThanOrEqual(-10);
  expect(melting.filter((x) => x === 0).length).toBeGreaterThan(75);
  expect(p.water).toBe(1);
  expect(p.stage).toBe(1);
  play(p, 3);
  expect(p.lift).toBeGreaterThan(0);
  expect(p.down(states.burner)).toBe(true);
  const cooking = play(p, 16, 2);
  expect(cooking.filter((x) => x === 100).length).toBeGreaterThan(45);
  expect(p.angle).toBeGreaterThan(Math.PI * 2);
  expect(p.stage).toBe(2);
  expect(p.vapour).toBeGreaterThanOrEqual(states.boilFraction);
  expect(p.water + p.vapour + p.ice).toBeCloseTo(1, 12);
  p.up();
  return p;
}
describe('Three states of one batch', () => {
  it('needs the conductor and an extra push to boil', () => {
    const p = new States(states);
    p.down(states.burner);
    play(p, 10);
    p.up();
    expect(p.ice).toBe(1);
    move(p, p.link, states.dock);
    play(p, 38);
    expect(p.stage).toBe(1);
    expect(p.angle).toBe(0);
    expect(p.reading()).toBeLessThan(100);
  });
  it('requires insulation against the hot side to solidify the whole mould', () => {
    const p = boil();
    play(p, 22);
    expect(p.ice).toBe(0);
    move(p, p.mat, p.level.seat);
    const cooling = play(p, 17);
    expect(cooling.filter((t) => t === 0).length).toBeGreaterThan(150);
    expect(p.ice).toBe(1);
    expect(p.batch.amount[0]).toBe(1);
    expect(p.won?.stars).toEqual([true, true, true]);
  });
  it('also accepts an air gap and keeps the condensed vapour', () => {
    const p = boil();
    move(p, p.link, p.level.rack);
    expect(p.contact).toBe(false);
    play(p, 22);
    expect(p.vapour).toBe(0);
    expect(p.ice).toBe(1);
    expect(p.won?.stars).toEqual([true, false, true]);
  });
});
