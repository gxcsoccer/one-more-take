import { describe, expect, it } from 'vitest';
import { nextQuestion } from '../../kit/quiz';
import { bath, degrees, mix } from '../../sim/heat';
import { questions, rounds, series } from './questions';
import { capacity, hot, sources } from './rules';

describe('Bath reporters', () => {
  const bank = questions();
  it('asks both versions of each round and keeps the same key in either language', () => {
    expect(new Set(bank.map(q => q.id)).size).toBe(6);
    expect(new Set(bank.flatMap(q => q.objectives))).toEqual(new Set(['T01', 'T02', 'T04', 'I02']));
    for (const round of rounds) {
      const first = nextQuestion(bank, round, []);
      expect(nextQuestion(bank, round, [first.id]).id).not.toBe(first.id);
    }
    for (const q of bank) {
      expect(q.options[0].value).toBeDefined();
      for (const l of ['en', 'zh'] as const) {
        expect(new Set(q.options.map(o => o[l])).size).toBe(4);
        for (const option of q.options) expect(option.observation[l].length).toBeGreaterThan(6);
      }
    }
  });
  it('keys the choice to the warmer bath, active heat source or stable column', () => {
    for (const { trial, options } of bank) {
      const choices = options.map(o => o.value);
      if (trial.type === 'amount') {
        const sides = [0, 1].map(i => i === trial.jug ? 'pitcher' as const : 'cup' as const);
        const temperatures = sides.map(k => degrees(mix(bath(35), hot, capacity[k])));
        expect(temperatures[choices[0]]).toBe(40);
        expect(temperatures[choices[1]]).toBe(36);
        expect(choices.slice(2)).toEqual([2, 3]);
      } else if (trial.type === 'source') {
        expect(sources[choices[0]]).toBe(trial.active);
        expect([...choices].sort()).toEqual([0, 1, 2, 3]);
      } else {
        const trace = series(trial.initial, trial.water);
        expect(trace.slice(-2)).toEqual([choices[0], choices[0]]);
        expect(choices.slice(1)).toEqual(trace.slice(0, 3));
      }
    }
  });
});
