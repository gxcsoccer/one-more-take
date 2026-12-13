import { describe, expect, it } from 'vitest';
import { nextQuestion } from '../../kit/quiz';
import { parts } from '../../sim/stunt';
import { questions, rounds } from './questions';

describe('On-set interviews', () => {
  const bank = questions();
  it('alternates two questions per reporter and stages every option in both languages', () => {
    expect(new Set(bank.map(q => q.id)).size).toBe(6);
    for (const round of rounds) {
      const first = nextQuestion(bank, round, []), second = nextQuestion(bank, round, [first.id]);
      expect(first.id).not.toBe(second.id);
      expect(nextQuestion(bank, round, [first.id, second.id])).toBe(first);
    }
    for (const q of bank) {
      expect(new Set(q.options.map(v => v.part)).size).toBe(4);
      for (const l of ['en', 'zh'] as const) {
        expect(new Set(q.options.map(v => v[l])).size).toBe(4);
        for (const v of q.options) expect(v.observation[l].length).toBeGreaterThan(6);
      }
    }
  });
  it('credits the five roles separately, including the difference between acquiring and transporting', () => {
    expect(new Set(bank.map(q => q.options[0].part))).toEqual(new Set(parts));
    expect(bank.map(q => q.options[0].part)).toEqual(['reel', 'frame', 'air', 'food', 'pump', 'pump']);
    expect(new Set(bank.flatMap(q => q.objectives))).toEqual(new Set(['H01']));
  });
});
