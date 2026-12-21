import { describe, expect, it } from 'vitest';
import { pour, tiltFor } from '../measure';
import { lidded, cherry, bootFits, empty, limit, rainML, Rain, tanks, cylinder, weigh, Wind } from './packing';

describe('Prop van • what can change on the bench', () => {
  it('keeps the volume and mass of the blue rain distinct', () => {
    expect(weigh(true, undefined, 250)).toBe(260);
    expect(weigh(true, undefined, 200)).toBe(208);
    expect(weigh(false, 'red', 250, new Wind())).toBe(1210);
    expect(weigh(true, 'red', 250, new Wind())).toBe(limit);
    expect(weigh(true, 'copper', 250, new Wind())).toBe(510);
  });
  it('the same rigid heel clears the cutout once in a full turn', () => {
    expect([-1, 0, 1, 2, 3, 4].map(bootFits)).toEqual([false, true, false, false, false, true]);
  });
  it('tiltFor meets the rim on the full, half-full and dry-floor branches', () => {
    const { radius, height, area } = cylinder;
    const capacity = height * area;
    expect(tiltFor(0, cylinder)).toBe(Math.PI / 2);
    expect(tiltFor(capacity, cylinder)).toBe(0);
    expect(tiltFor(capacity / 2, cylinder)).toBeCloseTo(Math.atan(height / (2 * radius)), 10);
    for (const amount of [0.2, 30, 110, capacity / 2 - 0.01, capacity / 2 + 0.01, 210, 250, 310]) {
      const theta = tiltFor(amount, cylinder);
      expect(pour(theta - 0.0001, amount, cylinder).poured).toBeCloseTo(0, 6);
      expect(pour(theta + 0.0001, amount, cylinder).poured).toBeGreaterThan(0);
    }
  });
  it('the cylinder and both boxes agree with the calibrated measuring marks', () => {
    for (const ml of [250, 201, 200, 166.572, 111, 50, 3, 0.05]) {
      expect(pour(tiltFor(ml, cylinder), rainML, cylinder).remaining).toBeCloseTo(ml, 3);
    }
    expect(tiltFor(200, cylinder)).toBeCloseTo(1.108004, 5);
    expect(tanks.map((b) => b.capacity)).toEqual([200, 260]);
    expect(pour(0, rainML, cylinder).depth(0)).toBeCloseTo(250 / 24);
  });
  it('keeps all the liquid and gas accounted for at either receiving tank', () => {
    for (const pair of [tanks, cherry, lidded]) {
      for (const bay of [0, 1] as const) {
        const rain = new Rain(bay, pair);
        for (let i = 0; i < 300 && !rain.finished; i++) rain.tick();
        expect(rain.spilled).toBeCloseTo(Math.max(0, rainML - pair[bay].capacity), 5);
        const wind = new Wind();
        wind.letOut(bay, pair);
        for (let i = 0; i < 125; i++) wind.settle();
        expect(wind.filled).toBeCloseTo(pair[bay].capacity);
        expect(wind.grams).toBeCloseTo(30, 5);
        expect(wind.volume).toBe(0);
        expect(wind.filled).toBeLessThan(400);
        expect(wind.tankG).toBeCloseTo(30, 5);
        expect(wind.content).toBe(0);
        expect(weigh(true, undefined, 0, wind)).toBe(30);
        expect(wind.drawBack()).toBeCloseTo(160, 5);
        expect(wind.grams).toBeCloseTo(30, 5);
        wind.press(1);
        expect(wind.volume).toBe(240);
        expect(wind.grams).toBeCloseTo(30, 5);
      }
    }
  });
  for (const target of [0, 1, 'duck'] as const) {
    it('not a drop disappears, even in the falling stream to ' + target, () => {
      const rain = new Rain(target);
      for (let i = 0; i < 300 && !rain.finished; i++) {
        const before = rain.amount;
        rain.tick();
        expect(rain.amount).toBeLessThanOrEqual(before);
        expect(rain.total).toBeCloseTo(rainML, 6);
      }
      expect(rain.finished).toBe(true);
      expect(rain.received).toBeCloseTo(target === 0 ? 200 : target === 1 ? 250 : 0, 6);
      expect(rain.spilled).toBeCloseTo(target === 0 ? 50 : target === 1 ? 0 : 250, 6);
    });
  }
  it('a sealed bag changes the space it takes, never its mass on the scale', () => {
    const wind = new Wind();
    const mass = wind.content;
    expect(weigh(false, undefined, 0)).toBe(empty);
    expect(weigh(true, undefined, 0)).toBe(0);
    expect(weigh(true, undefined, 0, wind)).toBe(30);
    for (const percent of [0, 0.5, 1, 0.25, 1, 0, 1]) {
      wind.press(percent);
      for (let i = 0; i < 50; i++) wind.settle();
      expect(wind.volume).toBe(400 - 160 * percent);
      expect(wind.content).toBeCloseTo(mass, 7);
      expect(weigh(true, 'red', 250, wind)).toBe(450);
      expect(weigh(true, 'copper', 250, wind)).toBe(510);
    }
    expect(weigh(true, 'red', 250, wind)).toBe(limit);
    expect(weigh(true, 'copper', 250, wind)).toBeGreaterThan(limit);
  });
  for (const bay of [0, 1] as const) {
    it('free air spreads into the whole of bay ' + bay + ' and escapes through the opening', () => {
      const wind = new Wind(),
        amount = wind.content;
      wind.letOut(bay);
      expect(wind.volume).toBe(0);
      expect(wind.tankG).toBeCloseTo(30);
      for (let i = 0; i < 94; i++) wind.settle();
      expect(wind.filled).toBe(tanks[bay].capacity);
      expect(wind.escape()).toBeCloseTo(amount, 6);
      expect(wind.filled).toBe(0);
      expect(wind.volume).toBe(0);
      for (const stroke of [0, 1 / 3, 2 / 3, 1]) {
        wind.pump(stroke);
        expect(wind.volume).toBe(Math.round(400 * stroke));
        expect(wind.grams).toBeCloseTo(30 * stroke, 6);
      }
    });
  }
});
