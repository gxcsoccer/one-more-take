import { describe, expect, it } from 'vitest';
import { nextQuestion } from '../../../kit/quiz';
import { equalBaths, interviews, readings, rounds, stoneReading, supply } from './interviews';
import { board, place, stoneCapacity, warmed } from './model';
import { tide } from './tidal';

describe('Wrap party experiments', () => {
  it('rotates complete sets without changing a question on a wrong answer', () => {
    const ids: string[] = [];
    for (let run = 0; run < 3; run++) {
      for (const round of rounds) {
        const q = nextQuestion(interviews, round, ids);
        expect(nextQuestion(interviews, round, [...ids])).toBe(q);
        expect(q.options).toHaveLength(4);
        for (const language of ['zh', 'en'] as const) {
          expect(new Set(q.options.map(o => o[language])).size).toBe(4);
          expect(q.ask[language].length).toBeGreaterThan(8);
        }
        ids.push(q.id);
      }
    }
    expect(ids).toEqual(['rise', 'contrast', 'coldStone', 'fall', 'source', 'warmStone', 'rise', 'same', 'coldStone']);
    expect(new Set(interviews.flatMap(q => q.objectives))).toEqual(new Set(['T04','I02','T02','T01','T03']));
  });

  it('uses the steady reading even when the last reading is the lowest one', () => {
    for (const id of ['rise', 'fall'] as const) {
      const key = interviews.find(q => q.id === id)!.options[0];
      const end = readings[id].at(-1);
      expect(end).toBe(readings[id].at(-2));
      expect(key.zh).toBe(end + '°C');
      expect(key.en).toBe(end + '°C');
    }
  });

  it('compares identical starting baths and the actual serving sizes', () => {
    for (const school of [true, false]) {
      const [small, big] = supply(school);
      expect(small > big).toBe(school);
      expect(equalBaths(school, 0)).toEqual(Array(2).fill({ celsius: 30, parts: 8 }));
      const [a, b] = equalBaths(school, 1);
      expect(a.celsius).toBeGreaterThan(30);
      expect(a.celsius).toBeLessThan(b.celsius);
      expect(a.parts * a.celsius).toBeCloseTo(240 + .25 * small);
      expect(b.parts * b.celsius).toBeCloseTo(240 + 4 * big);
    }
  });

  it('the fire and sunshine are the only two sources in the four-jug shot', () => {
    const b = board(4);
    for (const spot of ['fire','sun','blanket','lamp'] as const) {
      place(b, 'plain', spot);
      expect(warmed(b, 'plain') > 24).toBe(spot === 'fire' || spot === 'sun');
    }
  });

  it('takes both directions to a shared equilibrium without inventing a midpoint', () => {
    for (const reverse of [false, true]) {
      const a = stoneReading(reverse, 0), b = stoneReading(reverse, 1);
      expect(a.water.celsius > a.stone).toBe(!reverse);
      expect(b.water.celsius).toBe(b.stone);
      expect(b.stone).not.toBe((a.water.celsius + a.stone) / 2);
      expect((8 + stoneCapacity) * b.stone).toBeCloseTo(8 * a.water.celsius + stoneCapacity * a.stone);
    }
  });

  it('the crest reaches the camera before the bow, then drains completely', () => {
    expect(tide(0).active).toBe(false);
    expect(tide(1.24).x).toBeLessThan(-12);
    expect(tide(2.3).force).toBeGreaterThan(.95);
    expect(tide(2.8).z).toBeGreaterThan(65);
    expect(tide(4.52).depth).toBe(0);
    expect(tide(5.42).active).toBe(false);
    expect(tide(5.42).soak).toBe(0);
  });
});
