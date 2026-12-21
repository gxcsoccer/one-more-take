import { finish } from './finish-fixture';
import { describe, expect, it } from 'vitest';
import { mixLevel } from '../../games/elements/levels/heat';
import { Mixing } from './compare';
import { type Lab, type Point } from './lab';
import { dt } from '../elements';

function play(p: Lab, t: number) {
  for (let n = 0; n < Math.round(t / dt) && !p.won; n++) p.step();
}
function use(p: Lab, from: Point, to = from) {
  expect(p.down(from)).toBe(true);
  p.move(to);
  p.up();
}

function runValve(p: Mixing, i: number, t: number) {
  const q = i < 0 ? p.level.join : p.level.feeds[i].valve;
  expect(p.down(q)).toBe(true);
  play(p, t);
  p.up();
  p.step();
}
describe('Two equal tanks', () => {
  it.each([0, 1, 2])('only a hold pours or joins feed %i, conserving energy even if interrupted', (i) => {
    const p = new Mixing(mixLevel),
      feed = mixLevel.feeds[i];
    expect(p.water(1)).toBe(mixLevel.cold);
    expect(p.down({ x: feed.valve.x, y: 82 })).toBe(false);
    use(p, feed.valve);
    play(p, 1);
    expect(p.observation).toEqual([0, 3]);
    runValve(p, i, 0.61);
    expect(p.amounts[0]).toBeGreaterThan(0);
    expect(p.amounts[0]).toBeLessThan(120);
    expect(p.down(p.level.join)).toBe(false);
    const poured = p.amounts[0];
    play(p, 1.4);
    expect(p.amounts[0]).toBe(poured);
    runValve(p, i, 3);
    expect(p.full).toBe(true);
    expect(p.water(0)).toBe(feed.temp);
    expect(p.water(1)).toBe(mixLevel.cold);
    expect(p.joined).toBe(false);
    expect(p.down(mixLevel.join)).toBe(true);
    let gap = p.gap;
    for (let n = 0; n < 61; n++) {
      p.step();
      expect(p.water(0) + p.water(1)).toBeCloseTo(feed.temp + 10, 9);
      expect(p.gap).toBeLessThan(gap);
      gap = p.gap;
    }
    p.up(true);
    play(p, 3.5);
    expect(p.gap).toBe(gap);
    expect(p.finished).toBe(false);
    runValve(p, -1, 4.2);
    expect(p.finished).toBe(true);
    expect(p.water(0)).toBeCloseTo((feed.temp + 10) * 0.5, 9);
    expect(p.gap).toBeLessThan(1e-8);
    expect(p.canFinish).toBe(i === 1);
    if (i === 1) expect(finish(p)).toEqual([true, true, false]);
  });
  it.each([
    [0.83, 1.16],
    [1.1, 0.47],
  ])('can compare all three without a failed batch (%fs, %fs)', (a, b) => {
    const p = new Mixing(mixLevel);
    runValve(p, 0, a);
    runValve(p, 1, b);
    runValve(p, 2, 3);
    const input = p.taken.reduce((total, n, i) => total + n * p.level.feeds[i].temp, 0);
    expect(p.amounts).toEqual([120, 120]);
    expect(p.observation).toEqual([3, 3]);
    expect(p.water(0) * 120).toBeCloseTo(input, 7);
    runValve(p, -1, 4);
    expect(p.water(1)).toBeCloseTo((input + 1200) / 240, 8);
    expect(finish(p)).toEqual([true, a < 1, true]);
  });
  it('drains the previous 48 degree mixture at its own temperature before accepting more water', () => {
    const p = new Mixing(mixLevel);
    runValve(p, 2, 3);
    runValve(p, -1, 4);
    expect(p.won).toBeUndefined();
    expect(p.water(1)).toBeCloseTo(48, 8);
    p.down(mixLevel.feeds[0].valve);
    expect(p.draining).toBe(true);
    play(p, 0.35);
    expect(p.amounts[0]).toBeGreaterThan(0);
    expect(p.amounts[0]).toBeLessThan(120);
    expect(p.amounts[0]).toBe(p.amounts[1]);
    expect(p.water(0)).toBeCloseTo(48, 8);
    expect(p.taken).toEqual([0, 0, 120]);
    p.up();
    play(p, 1.34);
    expect(p.amounts).toEqual([0, 120]);
    expect(p.water(1)).toBe(10);
    expect(p.taken).toEqual([0, 0, 0]);
    runValve(p, 0, 0.38);
    runValve(p, 1, 3);
    runValve(p, -1, 4);
    expect(finish(p)).toEqual([true, true, true]);
  });
  it('can drain a partial tank, then start over with the gate shut', () => {
    const p = new Mixing(mixLevel);
    runValve(p, 1, 0.57);
    use(p, p.drain);
    play(p, 2);
    expect(p.amounts).toEqual([0, 120]);
    expect(p.joined).toBe(false);
    expect(p.finished).toBe(false);
    expect(p.observedSites.has(1)).toBe(true);
  });
});
