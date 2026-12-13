import { expect, it } from 'vitest';
import { deliver } from '../../sim/mail';
import { questions, rounds } from './questions';

it('gives each reporter one reproducible experiment in both languages', () => {
  const bank = questions();
  expect([...new Set(bank.map(q => q.round))]).toEqual(rounds);
  for (const q of bank) {
    for (const lang of ['en', 'zh'] as const) {
      expect(q.ask[lang] && q.caption[lang] && q.why[lang]).toBeTruthy();
      expect(new Set(q.options.map(o => o[lang])).size).toBe(4);
      for (const o of q.options.slice(1)) expect(o.observation?.[lang]).toBeTruthy();
    }
    const outcomes = q.options.map(({ trial: t }) => {
      if (t.kind === 'gap') return deliver({ k: t.k, puffs: 1, ml: 0 }, t.keys, 0).result === 'right';
      if (t.kind === 'volume') return t.prior + t.ml === 500;
      return t.test === 'dry';
    });
    expect(outcomes).toEqual([true, false, false, false]);
  }
});
