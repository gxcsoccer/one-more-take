import { finish } from './finish-fixture';
import { describe, expect, it } from 'vitest';
import { states } from '../../games/elements/levels/heat';
import { States } from './states';
import { dt } from '../elements';
import type { Point } from './lab';

function move(p: States, from: Point, to?: Point) {
  expect(p.down(from)).toBe(true);
  if (to) p.move(to);
  p.up();
}
function play(p: States, sec: number, stop = () => false) {
  const samples: number[] = [];
  for (let i = 0; i < Math.round(sec / dt) && !p.won && !stop(); i++) {
    p.step();
    samples.push(p.reading());
  }
  return samples;
}
function change(p: States, stage: number) {
  expect(p.ready || p.failed).toBe(true);
  move(p, p.proceed);
  play(p, 0.13);
  expect(p.stage).toBe(stage);
  expect(p.failed || p.ready).toBe(false);
}
function heat(p: States, past = 0.45) {
  expect(p.down(p.spark)).toBe(true);
  const stage = p.stage;
  const trace = play(p, 12, () => p.enough);
  expect(p.enough).toBe(true);
  play(p, past);
  expect(p.stage).toBe(stage);
  expect(p.ready).toBe(false);
  p.up();
  play(p, 0.2);
  expect(p.stage).toBe(stage);
  return trace;
}
function melt(p: States) {
  move(p, p.link, states.dock);
  const trace = heat(p);
  expect(trace.filter((t) => t === 0).length).toBeGreaterThan(50);
  expect(p.water).toBe(1);
  change(p, 1);
}
function boil(p: States, past = 0.45) {
  const trace = heat(p, past);
  expect(trace.filter((t) => t === 100).length).toBeGreaterThan(35);
  expect(p.boiled).toBe(true);
  expect(p.angle).toBeGreaterThan(2 * Math.PI);
  expect(p.water + p.vapour + p.ice).toBeCloseTo(1, 12);
  change(p, 2);
}
function chill(p: States, style: 'gap' | 'mat' | 'bare') {
  if (style === 'gap') move(p, p.link, p.level.rack);
  if (style === 'mat') move(p, p.mat, p.level.seat);
  expect(p.down(p.plate)).toBe(true);
  p.move(p.mount);
  const trace = play(p, 12, () => p.enough);
  expect(p.enough).toBe(true);
  expect(trace.filter((t) => t === 0).length).toBeGreaterThan(75);
  play(p, 0.38);
  expect(p.won).toBeUndefined();
  p.up();
  play(p, 0.1);
  expect(p.ice).toBe(1);
  expect(p.batch.amount[0]).toBe(1);
  return trace;
}
describe('Three states of one batch', () => {
  it('starts at room exposure, then needs the conductor and a held flame', () => {
    const p = new States(states);
    play(p, 12);
    expect(p.reading()).toBeGreaterThan(states.initial);
    expect(p.down(p.spark)).toBe(false);
    move(p, p.link, p.level.dock);
    play(p, 32);
    expect(p.ice).toBeGreaterThan(0.15);
    expect(p.down(p.spark)).toBe(true);
    play(p, 0.33);
    expect(p.boost).toBeGreaterThan(0.25);
    p.up();
    play(p, 4);
    expect(p.burnerOn).toBe(false);
    expect(p.ready).toBe(false);
    expect(p.stage).toBe(0);
  });
  it('keeps the successful release in view and requires a separate tap after all fingers lift', () => {
    const p = new States(states);
    move(p, p.link, p.level.dock);
    heat(p);
    const at = p.reading();
    play(p, 34);
    expect(p.stage).toBe(0);
    expect(p.reading()).toBe(at);
    p.pressed = true;
    move(p, p.proceed);
    play(p, 1);
    expect(p.stage).toBe(0);
    p.pressed = false;
    play(p, 0.4);
    expect(p.stage).toBe(1);
    play(p, 44);
    expect(p.vapour).toBe(0);
    expect(p.angle).toBe(0);
  });
  it('keeps the plate loose until dragged and pauses cooling on release', () => {
    const p = new States(states);
    melt(p);
    boil(p);
    move(p, p.mat, p.level.seat);
    move(p, p.plate);
    play(p, 10);
    expect(p.mounted).toBe(false);
    expect(p.reading()).toBe(100);
    p.down(p.plate);
    p.move(p.mount);
    play(p, 2);
    p.up();
    expect(p.mounted).toBe(true);
    const partial = p.reading();
    expect(partial).toBeLessThan(80);
    play(p, 7);
    expect(p.reading()).toBeCloseTo(partial, -1);
    expect(p.cooling).toBe(false);
    chill(p, 'bare');
    expect(finish(p)).toEqual([true, true, true]);
  });
  it('shows both plateaus and the thermal cost of keeping bare copper in contact', () => {
    const times = [];
    for (const option of ['mat', 'bare', 'gap'] as const) {
      const p = new States(states);
      melt(p);
      boil(p);
      times.push(chill(p, option).length);
      expect(finish(p)).toEqual([true, true, option === 'mat']);
      for (const t of [0, 100]) expect(p.runs[0].filter((k) => k === t).length).toBeGreaterThan(2);
    }
    expect(times[1] - times[0]).toBeGreaterThan(50);
    expect(Math.abs(times[2] - times[0])).toBeLessThan(12);
  });
  it('can turn the wheel with less than the protected amount without going dry', () => {
    const p = new States(states);
    melt(p);
    boil(p, 1.54);
    const [left, goal] = p.comparison;
    expect(left).toBeLessThan(goal);
    expect(left).toBeGreaterThan(15);
    chill(p, 'mat');
    expect(p.comparison[0]).toBe(left);
    expect(finish(p)).toEqual([true, false, true]);
  });
  it('rewinds only the failed stage after overheating, boiling dry or cracking the mould', () => {
    const p = new States(states);
    move(p, p.link, states.dock);
    heat(p, 5);
    expect(p.failed).toBe(true);
    change(p, 0);
    melt(p);
    heat(p, 7);
    expect(p.failed).toBe(true);
    expect(p.water).toBeLessThanOrEqual(0.04);
    change(p, 1);
    expect(p.water).toBe(1);
    boil(p);
    const reserve = p.comparison;
    move(p, p.mat, p.level.seat);
    p.down(p.plate);
    p.move(p.mount);
    play(p, 16);
    p.up();
    play(p, 1);
    expect(p.failed).toBe(true);
    expect(p.won).toBeUndefined();
    change(p, 2);
    expect(p.ice).toBe(0);
    expect(p.vapour).toBeGreaterThan(0.14);
    expect(p.comparison).toEqual(reserve);
    chill(p, 'gap');
    expect(finish(p)).toEqual([true, true, true]);
  });
});
