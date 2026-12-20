import { describe, expect, it } from 'vitest';
import { questions } from '../games/grow/challenge';
import { decodeStrip, type Strip } from '../games/grow/display';
import { challengeBook, positions, worldBook } from './world';

function memory(raw: string) {
  const data = new Map<string, string>();
  return {
    getItem(key: string) {
      return data.get(key) ?? raw;
    },
    setItem(key: string, value: string) {
      data.set(key, value);
    },
  };
}
const result: Strip = { stars: [true, true, true], samples: [[1, 1, 38.7]], seconds: 81.2 };
describe('local observations', () => {
  it('shows each key position before repeating it, while retaining all distractors', () => {
    for (let i = 0; i < 40; i++) {
      const trial = positions(questions);
      expect(new Set(trial.slice(0, 4).map((row) => row.indexOf(0))).size).toBe(4);
      for (const row of trial) expect(row.slice().sort()).toEqual([0, 1, 2, 3]);
    }
  });
  it('keeps the last observations separate from the best stars', () => {
    const store = memory('invalid');
    const b = worldBook('grow', 6, decodeStrip, store);
    b.save(3, 3, result);
    b.save(3, 1, { stars: [true, false, false], samples: [[0, 1, 9]], seconds: 97.1 });
    expect(worldBook('grow', 6, decodeStrip, store).get(3)).toEqual({
      best: 3,
      bestRun: result,
      last: { stars: [true, false, false], samples: [[0, 1, 9]], seconds: 97.1 },
    });
    expect(worldBook('other', 6, decodeStrip, store).get(3)).toBeUndefined();
  });
  it('keeps earned stars when the optional strip cannot be read', () => {
    const bad = [
      { best: 3, last: { ...result, samples: [[0, 1, 49]] } },
      { best: 8, last: result },
      { best: 3, last: { ...result, stars: [false] } },
    ];
    const book = worldBook('grow', 6, decodeStrip, memory(JSON.stringify(bad)));
    expect(book.get(1)).toEqual({ best: 3 });
    expect(book.get(2)).toBeUndefined();
    expect(book.get(3)).toEqual({ best: 3 });
  });
  it('recovers best strips independently and stores only scores for worlds without a review', () => {
    const store = memory(
      JSON.stringify([
        { best: 3, last: {}, bestRun: result },
        { best: 2, last: result },
      ])
    );
    const book = worldBook(
      'grow',
      2,
      (raw) => {
        if (raw && !('stars' in (raw as Strip))) throw Error('obsolete');
        return decodeStrip(raw);
      },
      store
    );
    expect(book.get(1)?.bestRun).toEqual(result);
    expect(book.get(2)?.last).toEqual(result);
    const stars = worldBook('heat', 2, undefined, store);
    stars.save(1, 2);
    expect(JSON.parse(store.getItem('omt.world.heat.v1'))).toEqual([{ best: 3 }, { best: 2 }]);
  });
  it('still remembers progress within a tab with storage disabled', () => {
    const fail = () => {
      throw Error('no store');
    };
    const b = worldBook('grow', 6, decodeStrip, { getItem: fail, setItem: fail });
    b.save(2, 3, result);
    expect(b.get(2)?.last).toBe(result);
  });
});
describe('plant challenge', () => {
  it('has five bilingual cards with distinct answers for each locale', () => {
    expect(questions).toHaveLength(5);
    expect(new Set(questions.flatMap((q) => q.objectives))).toEqual(new Set(['P01', 'I01']));
    for (const lang of ['zh', 'en'] as const)
      for (const q of questions) {
        expect(q.ask[lang]).toBeTruthy();
        expect(q.why[lang]).toBeTruthy();
        expect(new Set(q.options.map((o) => o[lang])).size).toBe(4);
      }
  });
  it('keeps just the first choice and a local question across retries and refreshes', () => {
    const store = memory('{}');
    const b = challengeBook('grow', questions, store);
    b.answer(questions[0], 2);
    b.answer(questions[0], 1);
    expect(challengeBook('grow', questions, store).index).toBe(0);
    b.answer(questions[0], 0);
    expect(b.index).toBe(1);
    for (const q of questions.slice(1)) b.answer(q, 0);
    b.note = 'Which leaf made more sugar?';
    const restored = challengeBook('grow', questions, store);
    expect(restored.index).toBe(-1);
    expect(restored.note).toBe(b.note);
    expect(restored.score).toBe(4);
    expect(JSON.parse(store.getItem('omt.world.grow.challenge.v1')).first['grow-P1']).toBe(2);
  });
});
