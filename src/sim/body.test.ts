import { describe, expect, it } from 'vitest';
import { dt, type Organ } from './body';
import { Mouth } from './body/digest';
import { Gullet } from './body/gullet';
import { Stomach } from './body/stomach';
import { Intestine, crossing } from './body/absorption';

function wait(p: Organ, seconds: number) {
  for (let i = 0; i < Math.round(seconds / dt); i++) p.step();
}

describe('The puppet’s bite', () => {
  it('waits for tooth contact and then for saliva before swallowing', () => {
    const p = new Mouth();
    expect(p.swallow()).toBe(false);
    for (let i = 0; i < 4; i++) {
      expect(p.chew()).toBe(true);
      wait(p, 0.08);
      expect(p.chews).toBe(i);
      wait(p, 0.05);
      expect(p.chews).toBe(i + 1);
      expect(p.wet).toBeLessThan(p.chews);
      expect(p.swallow()).toBe(false);
      wait(p, 0.21);
    }
    expect(p.swallow()).toBe(true);
    expect(p.swallow()).toBe(false);
    expect(p.chew()).toBe(false);
    wait(p, 2);
    expect(p.settled).toBeGreaterThan(0);
    expect(p.chews).toBe(4);
  });

  it('queues just one extra contact and stops when all six pieces are soft', () => {
    const p = new Mouth();
    for (let i = 0; i < 30; i++) p.chew();
    wait(p, 2);
    expect(p.chews).toBe(2);
    for (let i = 0; i < 120; i++) {
      p.chew();
      p.step();
    }
    wait(p, 2);
    expect([p.chews, p.wet, p.amount]).toEqual([6, 6, 1]);
  });

  it('keeps the food still when the ring of muscle relaxes', () => {
    const p = new Gullet();
    wait(p, 4);
    expect(p.progress).toBe(0);
    p.contract(0.5);
    wait(p, 0.08);
    expect(p.tightness(0.35)).toBeGreaterThan(0.9);
    expect(p.tightness(0.6)).toBe(0);
    wait(p, 1);
    expect(p.tightness(0.35)).toBe(0);
    expect(p.progress).toBeCloseTo(0.5);
    p.contract(0.6);
    expect(p.progress).toBe(1);
    wait(p, 1);
    expect(p.settled).toBeGreaterThan(0);
  });

  it('requires new parts of the stomach wall to sweep past the food', () => {
    const p = new Stomach();
    wait(p, 1);
    expect(p.progress).toBe(0);
    for (let i = 0; i < 100; i++) p.stir(i % 2 ? -0.15 : 0.15);
    const partial = p.progress;
    expect(partial).toBeLessThan(0.1);
    wait(p, 4);
    expect(p.progress).toBe(partial);
    expect(p.strain).toBeLessThan(0.01);
    for (let i = 0; i < 120; i++) p.stir(0.12);
    expect(p.smooth).toBe(true);
    wait(p, 3);
    expect(p.settled).toBeGreaterThan(0);
  });
});

describe('The gut wall', () => {
  it.each([5, 6, 7])('requires all %i digested grains to reach the blood before exit', (total) => {
    const p = new Intestine(false, total);
    expect(p.leave()).toBe(false);
    for (const [i, grain] of p.particles.entries()) {
      expect(p.draw(grain)).toBe(true);
      expect(p.draw(grain)).toBe(false);
      wait(p, crossing - dt);
      expect(p.leave()).toBe(false);
      expect(p.count).toBe(i);
      expect(grain.pass?.entered).toBe(false);
      p.step();
      expect(grain.pass?.entered).toBe(true);
      expect(p.returnWater(grain)).toBe(false);
      wait(p, 1);
      expect(p.count).toBe(i + 1);
    }
    expect(p.leave()).toBe(true);
    expect(p.leave()).toBe(false);
    wait(p, 3);
    expect(p.settled).toBeGreaterThan(0);
    expect(p.count).toBe(total);
  });

  it.each([0.08, 0.25])('reverses the same water drop at %s s without duplicating it', (delay) => {
    const p = new Intestine(true, 5);
    const q = p.particles[0];
    const foreign = new Intestine(false, 5).particles[0];
    expect(p.draw(foreign)).toBe(false);
    expect(p.draw(q)).toBe(true);
    wait(p, delay);
    expect(p.count).toBe(Number(delay >= crossing));
    expect(p.returnWater(q)).toBe(true);
    expect(p.returnWater(q)).toBe(false);
    wait(p, 2);
    expect(p.count).toBe(0);
    expect(p.available[0]).toBe(q);
    expect(p.draw(q)).toBe(true);
    wait(p, 1);
    expect(p.count).toBe(1);
    expect(p.leave()).toBe(true);
    expect(p.returnWater(q)).toBe(false);
    expect(p.draw(p.particles[1])).toBe(false);
  });
});
