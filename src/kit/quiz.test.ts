import { expect, it } from 'vitest';
import { missedOptions, type Question } from './quiz';
import { openBook } from './save';

const word = (en: string) => ({ en, zh: '译 ' + en });
const q: Question = {
  round: 'colour', id: 'paint', ask: word('Which colour?'), objectives: [],
  caption: word('The can'), why: word('The red lid fits.'),
  options: ['red', 'green', 'blue', 'white'].map(word),
};
const miss = (chose: string, question = q.id) => ({ data: { question, chose, right: false } });

it('crosses each missed option once and keeps the current key available', () => {
  const log = [miss('white'), miss('green'), miss('white'), miss('blue', 'sky'), miss('red'), miss('removed'),
    { data: { question: q.id, chose: 'blue', right: true } }, {}];
  expect(missedOptions(q)).toEqual(new Set());
  expect(missedOptions(q, log)).toEqual(new Set([3, 1]));
  const [red, green, blue, white] = q.options;
  expect(missedOptions({ ...q, options: [red, white, green, blue] }, log)).toEqual(new Set([1, 2]));
});

it('recovers every miss from the saved shoot after a reload and starts the next shoot clean', () => {
  const files = new Map<string, string>();
  const store = { getItem: (k: string) => files.get(k) ?? null, setItem: (k: string, v: string) => files.set(k, v) };
  const open = () => openBook('paint', raw => raw as { run: number }, store);
  const book = open();
  for (const chose of ['green', 'blue']) {
    book.record({ run: 1, shot: 'paint-press', kind: 'quiz', objectives: [], ...miss(chose) });
  }
  book.write({ run: 1 });
  const resumed = open();
  expect(missedOptions(q, resumed.forRun(1))).toEqual(new Set([1, 2]));
  expect(missedOptions(q, resumed.forRun(2))).toEqual(new Set());
});
