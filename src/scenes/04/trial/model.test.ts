import { describe, expect, it } from 'vitest';
import { settle } from '../../../sim/heat';
import { board, dip, heatSpots, initial, inside, parts, place, sample, spots, start, take, tray, type Level } from './model';

describe('The Star’s Bath · a whole vessel', () => {
  it('never treats a guess, preset ticket or interrupted dip as a measurement', () => {
    const b = board(1);
    expect(take(b)).toBeUndefined();
    dip(b, 'red');
    expect(sample(b, settle / 2)).toBe(false);
    expect(b.reads).toEqual({});
    dip(b, 'plain');
    expect(b.probe!.from).toBe(b.column);
    expect(sample(b, settle - .01)).toBe(false);
    place(b, 'plain', 'cradle');
    expect(sample(b, 100)).toBe(false);
    const t = take(b)!;
    expect(t.mood).toBe('right');
    expect(t.evidence.readings).toEqual({});
    dip(b, 'red');
    expect(sample(b, settle)).toBe(true);
    expect(sample(b, 100)).toBe(false);
    dip(b, 'plain');
    expect(sample(b, 100)).toBe(true);
    expect(take(b)!.evidence.readings).toEqual({ red: 20, plain: 52 });
    expect(t.evidence.readings).toEqual({});
    place(b, 'red', 'cradle');
    expect(take(b)!.mood).toBe('cold');
    place(b, 'red', 'home');
    expect(take(b)).toBeUndefined();
  });
  it('accepts all three active sources and never heats the water on an inactive prop', () => {
    const b = board(2);
    place(b, 'plain', 'cradle');
    expect(take(b)).toBeUndefined();
    for (const site of heatSpots) {
      place(b, 'plain', site);
      const t = take(b)!;
      expect(t.frame(0).source).toBe(24);
      expect(t.frame(t.liftAt).source).toBe(t.evidence.supply);
      expect(t.frame(t.flowAt).water.celsius).toBe(start[2]);
      const inactive = site === 'lamp' || site === 'blanket';
      expect(t.mood).toBe(inactive ? 'cold' : 'right');
      expect(t.frame(t.liftAt).source > 24).toBe(!inactive);
    }
  });
  it('holds the starting bath and supply temperatures fixed on the two amount takes', () => {
    const b = board(3);
    const rise = tray[3].map(item => {
      expect(initial(3, item)).toBe(60);
      place(b, item, 'cradle');
      const t = take(b)!;
      expect(t.evidence.readings).toEqual({});
      expect(t.mood).toBe(item === 'cup' ? 'cold' : 'right');
      return t.evidence.after - start[3];
    });
    expect(rise[0]).toBeGreaterThan(4 * rise[1]);
  });
  it('checks the continuous column, not a rounded reading', () => {
    expect([35.99, 36, 39, 39.01].map(inside)).toEqual([false, true, true, false]);
  });
  it.each<Level>([1, 2, 3])('conserves water and waits for a steady bulb in level %i', level => {
    const b = board(level);
    for (const site of spots(level)) for (const item of tray[level]) {
      place(b, item, site);
      const t = take(b)!;
      const end = t.frame(t.end);
      expect(end.phase).toBe('result');
      expect(end.water.parts).toBe(12 + parts(item));
      expect(end.water.celsius * end.water.parts).toBeCloseTo(12 * start[level] + t.evidence.supply * parts(item));
      expect(end.reading).toBeCloseTo(end.water.celsius);
      expect(t.frame(t.jumpAt).reading).toBeCloseTo(end.reading);
      expect(t.frame(t.jumpAt).jump).toBe(0);
      expect(t.frame(t.landAt).jump).toBe(1);
      for (let at = 0; at < t.jumpAt; at += .065) {
        const f = t.frame(at);
        expect(f.mood).toBe('');
        expect(f.front).toBeGreaterThanOrEqual(f.tail);
        expect(f.jump).toBe(0);
        expect(Math.abs(f.reading - start[level])).toBeLessThanOrEqual(Math.abs(f.water.celsius - start[level]) + 1e-6);
      }
    }
  });
});
