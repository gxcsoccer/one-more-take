import { expect, it } from 'vitest';
import { bank, organs, rounds } from './questions';

it('keys the three interview answers to the corresponding physical targets', () => {
  expect(rounds).toEqual(['roots', 'stem', 'leaf']);
  expect(organs.map((o) => o.en)).toEqual(['Roots', 'Stem', 'Leaves', 'Petals']);
  expect(bank.map((q) => q.round)).toEqual(rounds);
  expect(new Set(bank.map((q) => q.id)).size).toBe(3);
  for (const [i, q] of bank.entries()) {
    expect(q.options[0]).toBe(organs[i]);
    expect(q.objectives).toEqual(i === 2 ? ['P02'] : ['P01']);
    for (const lang of ['en', 'zh'] as const) {
      expect(new Set(q.options.map((o) => o[lang])).size).toBe(4);
      for (const text of [q.ask, q.caption, q.why, ...q.options]) expect(text[lang].trim()).not.toBe('');
      expect(q.why[lang]).not.toBe(q.ask[lang]);
    }
  }
  expect(bank[2].ask.zh).toContain('养料');
  expect(bank[2].why.zh).toContain('二氧化碳');
});
