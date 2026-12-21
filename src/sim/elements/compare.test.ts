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
function heat(p: Mixing) {
  return p.amounts[0] * p.water(0) + p.amounts[1] * p.water(1);
}
describe('Mixing two tanks', () => {
  it.each([60, 61, 67, 99, 119])('mixes %i ml with 120 ml, even after closing and reopening midway', (ml) => {
    const p = new Mixing(mixLevel);
    play(p, 30);
    expect(p.water(1)).toBeGreaterThan(mixLevel.cold + 0.2);
    expect(p.down(mixLevel.feeds[2].valve)).toBe(true);
    for (let i = 0; i < 4 / dt && p.amounts[0] < ml; i++) p.step();
    p.up();
    expect(p.amounts).toEqual([ml, 120]);
    expect(p.canJoin).toBe(true);
    expect(p.bonus).toBe(false);
    expect(p.down(mixLevel.join)).toBe(true);
    play(p, 0.29);
    p.up();
    if (ml < 119) expect(p.amounts[0]).toBeGreaterThan(ml);
    else expect(p.amounts).toEqual([119, 120]);
    const paused = p.amounts.slice();
    play(p, 0.9);
    expect(p.amounts).toEqual(paused);
    expect(p.down(mixLevel.join)).toBe(true);
    const input = heat(p);
    for (let i = 0; i < 4 / dt; i++) {
      p.step();
      expect(heat(p)).toBeCloseTo(input, 7);
      expect(p.amounts[0] + p.amounts[1]).toBe(ml + 120);
    }
    p.up();
    expect(p.finished).toBe(true);
    expect(Math.abs(p.amounts[0] - p.amounts[1])).toBeLessThanOrEqual(1);
    expect(p.water(1)).toBeCloseTo(input / (120 + ml), 8);
    expect(p.water(0)).toBeCloseTo(p.water(1), 9);
    expect(p.canFinish).toBe(ml <= 61);
  });
  it('requires the marked depth and shows how much of the hottest tank is left', () => {
    const p = new Mixing(mixLevel);
    expect(p.down(mixLevel.feeds[2].valve)).toBe(true);
    while (p.taken[2] < 30) p.step();
    expect(p.comparison).toEqual([90, 90]);
    expect(p.bonus).toBe(true);
    while (p.taken[2] < 59) p.step();
    p.up();
    expect(p.bonus).toBe(false);
    expect(p.down(p.level.join)).toBe(false);
    expect(p.refusal?.icon).toBe('tank');
    expect(p.canJoin).toBe(false);
  });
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
    expect(p.water(0)).toBeCloseTo(feed.temp, 0);
    expect(p.water(1)).toBeCloseTo(mixLevel.cold, 0);
    const total = heat(p);
    expect(p.joined).toBe(false);
    expect(p.down(mixLevel.join)).toBe(true);
    let gap = p.gap;
    for (let n = 0; n < 61; n++) {
      p.step();
      expect(heat(p)).toBeCloseTo(total, 8);
      expect(p.gap).toBeLessThan(gap);
      gap = p.gap;
    }
    p.up(true);
    play(p, 3.5);
    expect(p.gap).toBeCloseTo(gap, 0);
    const before = heat(p);
    expect(p.finished).toBe(false);
    runValve(p, -1, 4.2);
    expect(p.finished).toBe(true);
    expect(p.water(0)).toBeCloseTo(before / 240, 9);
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
    expect(p.water(0)).toBeLessThan(input / 120);
    expect(p.water(0)).toBeGreaterThan(input / 120 - 0.2);
    const before = heat(p);
    runValve(p, -1, 4);
    expect(p.water(1)).toBeCloseTo(before / 240, 8);
    expect(finish(p)).toEqual([true, a < 1, true]);
  });
  it('drains the previous 48 degree mixture at its own temperature before accepting more water', () => {
    const p = new Mixing(mixLevel);
    runValve(p, 2, 3);
    runValve(p, -1, 4);
    expect(p.won).toBeUndefined();
    expect(p.water(1)).toBeCloseTo(48, 1);
    p.down(mixLevel.feeds[0].valve);
    expect(p.draining).toBe(true);
    play(p, 0.35);
    expect(p.amounts[0]).toBeGreaterThan(0);
    expect(p.amounts[0]).toBeLessThan(120);
    expect(p.amounts[0]).toBe(p.amounts[1]);
    expect(p.water(0)).toBeCloseTo(48, 1);
    expect(p.taken).toEqual([0, 0, 120]);
    p.up();
    play(p, 1.34);
    expect(p.amounts).toEqual([0, 120]);
    expect(p.water(1)).toBeCloseTo(10, 1);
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
