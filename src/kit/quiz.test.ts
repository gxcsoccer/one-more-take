import { expect, it } from 'vitest';
import { missedOptions, optionOrder, type Question } from './quiz';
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

const run = 1778130555888;

it('keeps the same letters on retry, including the crossed choice', () => {
  const order = optionOrder(q, run);
  const wrong = order.find(i => i !== 0)!;
  const crossed = missedOptions(q, [miss(q.options[wrong].en)]);
  const retry = optionOrder(q, run);
  expect(retry).toEqual(order);
  expect(retry.findIndex(i => crossed.has(i))).toBe(order.indexOf(wrong));
  expect(crossed.has(retry[order.indexOf(0)])).toBe(false);
});

it('rebuilds the first display from a saved shoot without storing an order or a first answer', () => {
  let data = '';
  const store = { getItem: () => data, setItem: (_: string, v: string) => { data = v; } };
  const open = () => openBook('paint', raw => raw as { run: number }, store);
  const first = optionOrder(q, run);
  open().write({ run });
  const saved = open().checkpoint!;
  expect(saved).toEqual({ run });
  expect(optionOrder(structuredClone(q), saved.run)).toEqual(first);
});

it('leaves the answer and every distractor in place across languages', () => {
  const translated = { ...q, options: q.options.map(o => ({ zh: o.en, en: o.zh })) };
  expect(optionOrder(translated, run)).toEqual(optionOrder(q, run));
});

it('deals afresh for another shoot, round or question without changing the bank', () => {
  const original = structuredClone(q);
  const deals = (question: Question, from = run) =>
    Array.from({ length: 32 }, (_, i) => optionOrder(question, from + i));
  const series = deals(q);
  expect(series).not.toEqual(deals(q, run + 1));
  expect(series).not.toEqual(deals(q, run + 2 ** 32));
  expect(series).not.toEqual(deals({ ...q, round: 'sky' }));
  expect(series).not.toEqual(deals({ ...q, id: 'wall' }));
  expect(new Set(series.map(order => order.indexOf(0))).size).toBe(4);
  for (const order of series) expect([...order].sort()).toEqual([0, 1, 2, 3]);
  expect(q).toEqual(original);
});
