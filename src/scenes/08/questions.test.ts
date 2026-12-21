import { expect, it } from 'vitest';
import { bank, rounds } from './questions';

it('keeps each key first, independent of the language and display shuffle', () => {
  expect(bank.map(q => q.round)).toEqual(rounds);
  expect(bank.map(q => q.id)).toEqual(['van-wind', 'van-rain', 'van-heel']);
  expect(bank.map(q => q.options[0].zh)).toEqual(['质量不变，体积变小', '蓝色的雨', '分别放上归零的秤']);
  expect(bank.map(q => q.options[0].en)).toEqual(['Same mass, less volume', 'The blue rain', 'Weigh each on a zeroed scale']);
  for (const q of bank) {
    for (const lang of ['zh', 'en'] as const) {
      for (const text of [q.ask, q.caption, q.why, ...q.options]) expect(text[lang].trim()).toBeTruthy();
      expect(new Set(q.options.map(option => option[lang])).size).toBe(4);
    }
  }
});

it('explains the measurements seen in the three demonstrations', () => {
  for (const lang of ['zh', 'en'] as const) {
    expect(bank[0].why[lang]).toMatch(/400 mL.+240 mL/);
    expect(bank[1].why[lang]).toContain('250 mL');
    expect(bank[2].why[lang]).toMatch(/160 g.+220 g/);
  }
});
