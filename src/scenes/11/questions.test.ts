import { describe, expect, it } from 'vitest';
import { nextQuestion } from '../../kit/quiz';
import { bank, rounds } from './questions';
import { experiment } from './experiment';
import { pose } from './performance';

describe('The three interviews', () => {
  it('rotates the systems question next time and keeps the science and prediction tags separate', () => {
    const ids = rounds.map(r => nextQuestion(bank, r, []).id);
    expect(ids).toEqual(['double-lower', 'double-sources', 'double-journey']);
    expect(nextQuestion(bank, rounds[0], ids).id).toBe('double-systems');
    expect(nextQuestion(bank, rounds[0], [...ids, 'double-systems']).id).toBe('double-lower');
    for (const q of bank) {
      expect(q.objectives).toEqual(q.id === ids[0] ? ['H01', 'I04'] : ['H01']);
      for (const lang of ['en', 'zh'] as const) {
        expect(q.ask[lang]).toBeTruthy();
        expect(q.caption[lang]).toBeTruthy();
        expect(new Set(q.options.map(o => o[lang]))).toHaveLength(4);
        for (const o of q.options) expect(o[lang]).toBeTruthy();
        expect(q.why[lang]).toBeTruthy();
      }
    }
  });
  it('only a downward pull feeds the duck and both missing colours stop at their real sources', () => {
    for (const i of [0, 1, 2, 3]) {
      const { run } = experiment('lower', i);
      expect(pose(run, run.duration).served).toBe(i === 0);
      const { flow } = experiment('sources', i).run;
      expect(flow.oxygen).toBe(i < 2);
      expect(flow.nutrients).toBe(i % 2 === 0);
    }
  });
  it('a correct delivery goes round the leg and other answers act out different failed predictions', () => {
    const right = experiment('journey', 0);
    expect(right.run.flow.leg.round).toBe(true);
    expect(pose(right.run, right.run.duration).bootHit).toBe(true);
    for (const q of ['journey', 'systems'] as const) {
      const trials = [1, 2, 3].map(i => experiment(q, i));
      expect(new Set(trials.map(a => a.joke))).toHaveLength(3);
      expect(trials.every(a => a.joke && a.note && !a.run.beats.flatMap(b => b.moves).length)).toBe(true);
    }
  });
});
