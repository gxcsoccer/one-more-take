import { describe, it, expect } from 'vitest';
import { Meal, type Part } from './meal';
import { dt } from '../../sim/body';

function wait(m: Meal, s: number, held = false) {
  for (let i = 0; i < Math.round(s / dt); i++) m.step(held);
}
function through(m: Meal, to: Part, extra = 0) {
  if (to === 'mouth') return;
  for (let i = 0; i < 4 + extra; i++) {
    m.chew();
    wait(m, 0.33);
  }
  expect(m.part).toBe('mouth');
  m.swallow();
  wait(m, 2.46);
  expect(m.part).toBe('gullet');
  if (to === 'gullet') return;
  for (let i = 0; i < 3; i++) {
    m.squeeze(false);
    wait(m, 1);
  }
  wait(m, 2.48);
  expect(m.part).toBe('stomach');
  if (to === 'stomach') return;
  for (let i = 0; i < 5; i++) {
    m.rock(i % 2 ? 2 : -2, 0);
    wait(m, 0.4);
  }
  wait(m, 7);
  expect(m.stomach.smooth).toBe(true);
  expect(m.part).toBe('stomach');
  expect(m.pour()).toBe(true);
  wait(m, 3.05);
  expect(m.part).toBe('small');
  if (to === 'small') return;
  m.brush(m.small.total);
  wait(m, 8);
  expect(m.continue()).toBe(true);
  wait(m, 3.4);
  expect(m.part).toBe('large');
}
describe('The biscuit on a string', () => {
  it('a whole biscuit hiccups back, the jaw separates it, saliva follows. A held hand cannot advance the scene', () => {
    const m = new Meal();
    m.swallow();
    wait(m, 0.64);
    expect(m.hiccup).toBeGreaterThan(0.7);
    wait(m, 2);
    expect(m.part).toBe('mouth');
    for (let i = 0; i < 4; i++) {
      m.chew();
      wait(m, 0.13, true);
      expect(m.mouth.wet).toBeLessThan(m.eaten);
      wait(m, 0.22, true);
    }
    wait(m, 16, true);
    expect(m.part).toBe('mouth');
    expect(m.ready).toBe(true);
    wait(m, 3);
    expect(m.part).toBe('mouth');
    m.swallow();
    wait(m, 1.88);
    expect(m.part).toBe('mouth');
    wait(m, 1.01);
    expect(m.part).toBe('gullet');
  });
  it('an idle throat does not transport the food and an opposing pinch sends it partway back intact', () => {
    const m = new Meal();
    through(m, 'gullet');
    wait(m, 25);
    expect(m.down).toBe(0);
    m.squeeze(false);
    wait(m, 1.5);
    const x = m.down;
    expect(x).toBeGreaterThan(0.25);
    m.squeeze(true);
    wait(m, 0.65);
    expect(m.down).toBeLessThan(x);
    expect(m.down).toBeGreaterThan(0);
    expect(m.eaten).toBe(4);
    expect(m.mouth.wet).toBe(4);
    expect(m.stomach.progress).toBe(0);
    m.squeeze(false, 1);
    wait(m, 4, true);
    expect(m.part).toBe('gullet');
    wait(m, 1.2);
    expect(m.part).toBe('stomach');
  });
  it('one stomach tap rocks the food part way and waiting cannot finish stirring', () => {
    const m = new Meal();
    through(m, 'stomach');
    m.slosh();
    const amount = m.stomach.progress;
    expect(amount).toBeGreaterThan(0.08);
    expect(amount).toBeLessThan(0.25);
    expect(m.lean).toBeGreaterThan(0);
    wait(m, 5);
    expect(m.stomach.progress).toBe(amount);
    for (let i = 0; i < 10; i++) m.slosh();
    expect(m.stomach.smooth).toBe(true);
    wait(m, 3);
    expect(m.part).toBe('stomach');
    expect(m.pour()).toBe(true);
  });
  it('only movement churns, only the thin intestine admits the gold and the closing press releases the residue', () => {
    const m = new Meal();
    through(m, 'stomach');
    m.chew();
    m.rock(0, 0);
    m.brush(8);
    wait(m, 9);
    expect(m.stomach.progress).toBe(0);
    expect(m.proof).toBe(false);
    m.rock(0.85, 0);
    const some = m.stomach.progress;
    expect(some).toBeGreaterThan(0);
    wait(m, 5);
    expect(m.stomach.progress).toBe(some);
    for (let i = 0; i < 6; i++) m.rock(1.46, 0);
    wait(m, 6.4);
    expect(m.part).toBe('stomach');
    expect(m.pour()).toBe(true);
    wait(m, 1.88);
    expect(m.part).toBe('stomach');
    wait(m, 2.32);
    expect(m.part).toBe('small');
    expect(m.small.total).toBe(5);
    expect(m.continue()).toBe(false);
    expect(m.proof).toBe(false);
    m.brush(1);
    expect(m.proof).toBe(false);
    wait(m, 0.77);
    expect(m.split).toBeGreaterThan(0);
    expect(m.split).toBeLessThan(1);
    expect(m.proof).toBe(false);
    wait(m, 1.72);
    expect(m.small.count).toBe(0);
    expect(m.proof).toBe(false);
    wait(m, 2);
    expect(m.small.count).toBe(1);
    expect(m.proof).toBe(true);
    expect(m.small.water).toBe(false);
    m.brush(6);
    wait(m, 90);
    expect(m.part).toBe('small');
    expect(m.readyToPass).toBe(true);
    expect(m.proof).toBe(true);
    expect(m.continue()).toBe(true);
    wait(m, 3.1);
    expect(m.part).toBe('large');
    expect(m.large.water).toBe(true);
    expect(m.proof).toBe(false);
    expect(m.large.count).toBe(0);
    m.brush(6);
    wait(m, 4.4);
    expect(m.large.count).toBe(5);
    wait(m, 14);
    expect(m.waterProof).toBe(true);
    expect(m.ended).toBe(false);
    expect(m.wrap()).toBe(true);
    wait(m, 3);
    expect(m.ended).toBe(true);
  });
  it.each([0, 0.29, 1.27, 1.99, 2.07])('keeps pressure begun %s s after a swallow', (delay) => {
    const m = new Meal();
    for (let i = 0; i < 4; i++) {
      m.chew();
      wait(m, 0.33);
    }
    m.swallow();
    wait(m, delay);
    m.squeeze(false, 1);
    wait(m, 2.52, true);
    expect(m.down).toBeGreaterThan(0.19);
    wait(m, 4.3);
    expect(m.part).toBe('stomach');
  });
  it.each([0.61, 2.45])('reverses one drop after %s s, then dries the very same parcel', (delay) => {
    const m = new Meal();
    through(m, 'large');
    expect(m.wring(true)).toBe(true);
    expect(m.left).toBe(5);
    wait(m, 1);
    expect(m.wring(false)).toBe(true);
    expect(m.wring(false)).toBe(false);
    wait(m, delay);
    const wet = m.fraction;
    expect(wet).toBeGreaterThan(0);
    expect(m.wring(true)).toBe(true);
    expect(m.large.count).toBe(0);
    expect(m.wring(false)).toBe(false);
    wait(m, 0.42);
    expect(m.fraction).toBeGreaterThan(0);
    expect(m.fraction).toBeLessThan(wet);
    wait(m, 1);
    expect(m.fraction).toBe(0);
    expect(m.large.available).toHaveLength(5);
    for (let i = 1; i <= 5; i++) {
      expect(m.wring(false)).toBe(true);
      expect(m.waterProof).toBe(false);
      wait(m, 2.11);
      expect(m.large.count).toBe(i);
    }
    expect(m.waterProof).toBe(true);
    expect(m.wring(true)).toBe(true);
    expect(m.waterProof).toBe(false);
    wait(m, 1);
    expect(m.wring(false)).toBe(true);
    wait(m, 2.2);
    expect(m.waterProof).toBe(true);
    expect(m.wrap()).toBe(true);
    expect(m.wring(true)).toBe(false);
    wait(m, 4);
    expect(m.ended).toBe(true);
  });
  it.each([4, 5, 6])('absorbs all the gold and passes only undigested cores and crumbs after %i chews', (chews) => {
    const m = new Meal();
    through(m, 'small', chews - 4);
    expect(m.cores).toBe(6 - chews);
    expect(m.cores + m.small.total).toBe(7);
    m.brush(1);
    wait(m, 20);
    expect(m.small.count).toBe(1);
    expect(m.loose).toBe(chews);
    expect(m.continue()).toBe(true);
    expect(m.continue()).toBe(false);
    expect(m.inTransit).toBe(true);
    wait(m, 1);
    expect(m.loose).toBeGreaterThan(0);
    expect(m.flush).toBe(0);
    for (let i = 0; i < 8 / dt && m.part === 'small'; i++) {
      m.step();
      if (m.loose) expect(m.flush).toBe(0);
    }
    expect([m.part, m.small.count, m.loose, m.cores]).toEqual(['large', chews + 1, 0, 6 - chews]);
    expect(m.small.particles.every((q) => q.pass?.entered)).toBe(true);
    m.brush(5);
    wait(m, 5);
    expect(m.wrap()).toBe(true);
    wait(m, 4);
    expect(m.ended).toBe(true);
    expect([m.loose, m.cores]).toEqual([0, 6 - chews]);
  });
  it('carries missed drops with a fast parcel without resetting or counting them as absorbed', () => {
    const m = new Meal();
    through(m, 'large');
    for (let i = 0; i < 5; i++) {
      expect(m.wring(false)).toBe(true);
      wait(m, i === 1 ? 2.2 : 0.55);
    }
    expect(m.waterProof).toBe(false);
    wait(m, 24);
    expect(m.pressing).toBe(5);
    expect(m.large.count).toBe(2);
    expect(m.soggy).toBe(true);
    expect(m.large.particles.map((p) => m.transit(p))).toEqual([0, 1, 0, 0, 1]);
    expect(m.fraction).toBeCloseTo(0.4);
    expect(m.flow).toBeCloseTo(0.815);
    expect(m.ended).toBe(false);
    expect(m.wrap()).toBe(true);
    wait(m, 4);
    expect(m.ended).toBe(true);
    expect(m.inTransit).toBe(false);
  });
  it('the fine bite carries its own extra supply across all five organs', () => {
    const m = new Meal();
    through(m, 'large', 2);
    expect(m.small.total).toBe(7);
    expect(m.mouth.wet).toBe(6);
    expect(m.small.count).toBe(7);
    expect(m.large.count).toBe(0);
    wait(m, 11);
    expect(m.large.count).toBe(0);
  });
});
