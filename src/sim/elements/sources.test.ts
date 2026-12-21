import { finish } from './finish-fixture';
import { describe, expect, it } from 'vitest';
import { sources } from '../../games/elements/levels/heat';
import { Sources } from './sources';
import { M, dt } from '../elements';

function play(p: Sources, t: number) {
  for (let i = 0; i < Math.round(t / dt); i++) p.step();
}
function cover(p: Sources, thin = false, which = 0) {
  expect(p.down(p.mat(thin))).toBe(true);
  p.move(sources.blocks[which]);
  p.up();
  expect(p.wrapped).toBe(which);
}
function hold(p: Sources, t: number) {
  expect(p.down(p.control)).toBe(true);
  play(p, t);
  p.up();
  p.step();
}
function proceed(p: Sources) {
  expect(p.down(p.restart)).toBe(true);
  p.up();
  p.step();
}
function stove(p = new Sources(sources)) {
  cover(p);
  hold(p, 3.25);
  expect(p.ready).toBe(true);
  expect(p.won).toBeUndefined();
  proceed(p);
  expect(p.stage).toBe(1);
  expect(p.wrapped).toBe(-1);
  return p;
}
describe('Two forms of heating', () => {
  it('exchanges heat with the room. Moving a cover does not invent heat or light', () => {
    const p = new Sources(sources);
    play(p, 12);
    expect(p.melted[0]).toBeGreaterThan(0);
    expect(p.melted[0]).toBeCloseTo(p.melted[1], 8);
    expect(p.melted[0]).toBeLessThan(0.02);
    p.down(p.mat(true));
    p.move(sources.blocks[0]);
    play(p, 0.52);
    p.up(true);
    expect(p.wrapped).toBe(-1);
    cover(p);
    play(p, 2);
    expect(p.started).toBe(false);
    expect(p.melted[0]).toBeCloseTo(p.melted[1], 8);
    expect(p.observedSites.size).toBe(0);
    expect(p.guide()).toEqual([p.control]);
  });
  it.each([false, true])('cuts the source when moving off it and never advances while touched, stove %s', (hot) => {
    const p = hot ? stove() : new Sources(sources);
    cover(p);
    p.down(p.control);
    play(p, 1);
    expect(p.firing).toBe(true);
    const warm = p.plates[1],
      melted = p.melted[1];
    p.move({ x: 35, y: 50 });
    play(p, 0.8);
    expect(p.firing).toBe(false);
    if (hot) {
      expect(warm).toBeGreaterThan(60);
      expect(p.plates[1]).toBeLessThan(warm);
      expect(p.plates[1]).toBeGreaterThan(20);
      expect(p.melted[1] - melted).toBeGreaterThan(0.1);
    } else {
      expect(warm).toBe(0);
      expect(p.melted[1] - melted).toBeLessThan(0.01);
    }
    p.up();
    expect(p.observedSites.size).toBe(0);
    expect(p.guide()).toEqual([]);
  });
  it('requires another gesture for the stove and waits for all contacts', () => {
    const p = new Sources(sources);
    cover(p);
    hold(p, 3.1);
    p.pressed = true;
    proceed(p);
    play(p, 0.8);
    expect(p.stage).toBe(0);
    p.pressed = false;
    p.step();
    expect(p.stage).toBe(1);
    expect(p.started).toBe(false);
    cover(p);
    p.pressed = true;
    hold(p, 3.15);
    play(p, 1.3);
    expect(p.won).toBeUndefined();
    p.pressed = false;
    p.step();
    expect(finish(p)).toEqual([true, true, false]);
  });
  it('keeps the second stage available after success and never creates a third stage', () => {
    const p = stove();
    cover(p);
    hold(p, 3.2);
    play(p, 1);
    expect(p.canFinish).toBe(true);
    proceed(p);
    expect(p.stage).toBe(1);
    expect(p.ready).toBe(false);
    expect(p.canFinish).toBe(false);
    cover(p, true);
    hold(p, 2.2);
    expect(p.observedSites.has(1)).toBe(true);
  });
  it('keeps optional trials on fresh pairs and conserves water in each sleeve', () => {
    const p = new Sources(sources);
    for (let j = 0; j < 2; j++) {
      cover(p, true);
      hold(p, 0.49);
      expect(p.observedSites.has(j)).toBe(false);
      hold(p, 1.7);
      expect(p.failure).toBe('ice');
      expect(p.observedSites.has(j)).toBe(true);
      expect(p.won).toBeUndefined();
      proceed(p);
      expect(p.stage).toBe(j);
      expect(p.melted).toEqual([0, 0]);
      expect(p.retained).toBe(100);
      if (!j) stove(p);
    }
    cover(p);
    hold(p, 3.05);
    play(p, 1.45);
    expect(finish(p)).toEqual([true, true, true]);
    for (const f of p.sleeves) {
      expect(f.material.every((m) => m === M.Ice || m === M.Water)).toBe(true);
      expect(f.amount.reduce((a, b) => a + b)).toBe(256);
    }
  });
  it.each([0, 1, 2])('restarts as soon as the left crosses its line on setup %i', (variant) => {
    const p = stove();
    if (variant !== 2) cover(p, variant === 1, variant === 0 ? 1 : 0);
    hold(p, 2.4);
    expect(p.failed).toBe(true);
    expect(p.retained).toBe(p.limit - 1);
    expect(p.won).toBeUndefined();
    proceed(p);
    expect(p.stage).toBe(1);
    expect(p.plates).toEqual([0, 0]);
    expect(p.started).toBe(false);
  });
  it('keeps heat in the plates and samples when replacing a wrap', () => {
    const p = stove();
    cover(p, true);
    hold(p, 0.79);
    const plates = p.plates.slice(),
      melted = p.melted.slice();
    cover(p);
    expect(p.plates).toEqual(plates);
    expect(p.melted).toEqual(melted);
    expect(p.thin).toBe(false);
  });
  it('can lift and return, while a late release misses the star and overheating forces another trial', () => {
    const p = stove();
    cover(p);
    hold(p, 1.63);
    play(p, 0.58);
    hold(p, 1.53);
    play(p, 1.6);
    expect(finish(p)).toEqual([true, true, false]);
    const late = stove();
    cover(late);
    hold(late, 4.17);
    expect(finish(late)).toEqual([true, false, false]);
    expect(late.retained).toBeLessThan(late.save);
    const missed = stove();
    cover(missed);
    hold(missed, 5.6);
    expect(missed.failure).toBe('water');
    expect(missed.sample(1)).toBeGreaterThan(missed.maxWater);
    expect(missed.won).toBeUndefined();
    proceed(missed);
    cover(missed);
    hold(missed, 3.12);
    play(missed, 1.1);
    expect(finish(missed)).toEqual([true, true, false]);
  });
});
