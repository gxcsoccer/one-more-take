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
  it('asks about temperature with the stove on either side of the picture', () => {
    expect(bank[0].options).toEqual(bank[1].options);
    expect(bank[0].options[0].zh).toContain('从较热的炉子传向较冷的勺子');
    expect(bank[0].options[0].en).toContain('hotter stove to the cooler spoon');
    expect(bank[2].options[2].zh).toBe('两把同时。');
    for (const q of bank.slice(4)) expect(q.options[2].zh).toBe('两只同时。');
  });
  it('distinguishes fast heating from long waiting', () => {
    expect(bank.map((q) => q.options[0].trial)).toEqual(['toSpoon', 'toSpoon', 'steel', 'only', 'up', 'down']);
    expect(bank.find((q) => q.topic === 'test')?.objectives).toContain('I01');
  });
});
