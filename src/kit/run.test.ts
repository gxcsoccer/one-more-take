import { expect, it } from 'vitest';
import { Run } from './run';
const make = () => new Run([{ targets: [{}, { blind: true }] }, { targets: [{}] }], .5);

it('requires movement after a cut, even if the toys still meet the next goal', () => {
  const r = make();
  r.open(0, 0);
  r.tick(3, true);
  expect(r.phase).toBe('live');
  expect(r.progress).toBe(0);
  r.move();
  r.tick(.3, true);
  expect(r.progress).toBeCloseTo(.6);
  r.tick(.1, false);
  expect(r.progress).toBeCloseTo(.2);
  expect(r.tick(.5, true)).toBe('hit');
  expect(r.cheer).toBe(0);
  r.tick(.525, false);
  r.paused = true;
  r.tick(2, false);
  expect(r.cheer).toBeCloseTo(.5);
  r.paused = false;
  expect(r.tick(.525, true)).toBe('target');
  expect(r.cheer).toBeUndefined();
  expect(r.phase).toBe('blind');
  expect(r.submit()).toBe(false);
});

it('freezes a reveal, reports the miss once, then gives the player another try', () => {
  const r = make();
  r.open(0, 1);
  r.move();
  expect(r.submit()).toBe(true);
  expect(r.submit()).toBe(false);
  r.paused = true;
  r.tick(25, true);
  expect(r.age).toBe(0);
  r.paused = false;
  expect(r.tick(.81, false)).toBe('miss');
  expect(r.tick(1, false)).toBeUndefined();
  expect(r.tick(1.25, false)).toBe('retry');
  expect(r.submit()).toBe(false);
  r.move();
  expect(r.submit()).toBe(true);
  expect(r.tick(.81, true)).toBe('hit');
});

it('resumes a pending reveal, crosses a wave and wraps exactly once', () => {
  const r = make();
  r.open(0, 1, true);
  expect(r.tick(.81, true)).toBe('hit');
  expect(r.tick(1.1, true)).toBe('target');
  expect([r.waveIx, r.targetIx, r.readiness]).toEqual([1, 0, 'title']);
  r.move();
  expect(r.tick(.5, true)).toBe('hit');
  expect(r.tick(1.1, true)).toBe('wrap');
  expect(r.tick(1.1, true)).toBeUndefined();
});
