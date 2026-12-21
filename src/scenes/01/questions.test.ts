import { describe, expect, it } from 'vitest';
import { QUESTIONS } from './questions';
import { nextQuestion } from '../../kit/quiz';

describe('press questions', () => {
  it('every item has four distinct options in both languages and a reason', () => {
    for (const q of QUESTIONS) {
      expect(q.options).toHaveLength(4);
      for (const l of ['en', 'zh'] as const) {
        expect(new Set(q.options.map(o => o[l])).size).toBe(4);
        expect(q.ask[l].length).toBeGreaterThan(5);
        expect(q.why[l].length).toBeGreaterThan(5);
      }
    }
    for (const round of ['play', 'cat', 'dark']) {
      const pool = QUESTIONS.filter(q => q.round === round);
      expect(pool.length).toBeGreaterThanOrEqual(3);
      const history: string[] = [];
      for (const q of pool) {
        expect(nextQuestion(QUESTIONS, round, history)).toBe(q);
        history.push(q.id);
      }
      expect(nextQuestion(QUESTIONS, round, history)).toBe(pool[0]);
    }
  });
  it('the data-table item quotes heights that really rise as the lamp comes closer', () => {
    const q = QUESTIONS.find(x => x.id === 'L-table')!;
    const nums = q.options.map(o => parseInt(o.en, 10));
    expect(nums[0]).toBeGreaterThan(nums[1]);
    expect(nums[1]).toBeGreaterThan(nums[2]);
    expect(nums[2]).toBeGreaterThan(nums[3]);
  });
});
