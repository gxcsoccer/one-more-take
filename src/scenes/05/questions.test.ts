import { describe, expect, it } from 'vitest';
import { nextQuestion } from '../../kit/quiz';
import { couple, start, visit } from '../../sim/ice';
import { questions, rounds } from './questions';

describe('The palace press', () => {
  const bank = questions();
  it('rotates six bilingual questions and makes each choice playable', () => {
    for (const round of rounds) {
      const first = nextQuestion(bank, round, []);
      expect(nextQuestion(bank, round, [first.id]).id).not.toBe(first.id);
    }
    expect(new Set(bank.map(q => q.id)).size).toBe(6);
    for (const q of bank) {
      expect(q.options).toHaveLength(4);
      for (const locale of ['en', 'zh'] as const) {
        expect(new Set(q.options.map(o => o[locale])).size).toBe(4);
        for (const text of [q.ask, q.why, q.caption, ...q.options, ...q.options.map(o => o.observation)])
          expect(text[locale]).toBeTruthy();
      }
      expect(new Set(q.options.map(o => JSON.stringify(o.trial))).size).toBe(4);
    }
  });
  it('checks the answer keys against the trial, in both versions', () => {
    for (const q of bank) {
      const scores = q.options.map(({ trial }) => {
        if (trial.kind === 'trays') {
          const change = couple(trial.hotLeft, 0).map(t => t > 21 ? 'down' : 'up');
          return Number(change.join() !== trial.arrows.join());
        }
        if (trial.kind === 'compare') {
          const size = q.id === 'ice-test-size';
          return Number(trial.delay || trial.small !== size || trial.metal === size);
        }
        const end = visit(start, trial.leg);
        return q.id === 'ice-out' ? end.tray : end.melt;
      });
      expect(scores[0]).toBeLessThan(Math.min(...scores.slice(1)));
    }
  });
});
