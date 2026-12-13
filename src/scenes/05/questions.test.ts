import { describe, expect, it } from 'vitest';
import { nextQuestion } from '../../kit/quiz';
import { questions, rounds } from './questions';

describe('Ice Duck Rescue interviews', () => {
  const bank = questions();
  it('rotates a pair of bilingual questions for each experiment', () => {
    for (const round of rounds) {
      const first = nextQuestion(bank, round, []);
      expect(nextQuestion(bank, round, [first.id]).id).not.toBe(first.id);
    }
    expect(new Set(bank.map((q) => q.id)).size).toBe(6);
    for (const q of bank) {
      expect(q.options).toHaveLength(4);
      for (const locale of ['en', 'zh'] as const) {
        expect(new Set(q.options.map((o) => o[locale])).size).toBe(4);
        for (const text of [q.ask, q.why, q.caption, ...q.options, ...q.options.map((o) => o.observation)])
          expect(text[locale]).toBeTruthy();
      }
    }
  });
  it('reverses predictions with the stove and distinguishes fast heating from long waiting', () => {
    expect(bank.map((q) => q.options[0].trial)).toEqual(['lr', 'rl', 'steel', 'only', 'up', 'down']);
    expect(bank.find((q) => q.topic === 'test')?.objectives).toContain('I01');
  });
});
