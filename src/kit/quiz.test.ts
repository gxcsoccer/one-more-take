import { expect, it } from 'vitest';
import { missedOptions, type Question } from './quiz';

const word = (en: string) => ({ en, zh: '译 ' + en });
const q: Question = {
  round: 'colour', id: 'paint', ask: word('Which colour?'), objectives: [],
  caption: word('The can'), why: word('The red lid fits.'),
  options: ['red', 'green', 'blue', 'white'].map(word),
};
const miss = (chose: string, question = q.id) => ({ data: { question, chose, right: false } });

it('allows another try at any answer unless this question opts out', () => {
  expect(missedOptions(q, [miss('blue')]).size).toBe(0);
  expect(missedOptions({ ...q, noRepeat: false }, [miss('blue')]).size).toBe(0);
});

it('restores each miss by option, even if positions changed, without excluding the key', () => {
  const once = { ...q, noRepeat: true };
  const log = [miss('white'), miss('green'), miss('white'), miss('blue', 'sky'), miss('red'), miss('removed'),
    { data: { question: q.id, chose: 'blue', right: true } }, {}];
  expect(missedOptions(once, log)).toEqual(new Set([3, 1]));
  const [red, green, blue, white] = q.options;
  expect(missedOptions({ ...once, options: [red, white, green, blue] }, log)).toEqual(new Set([1, 2]));
  expect(missedOptions(once).size).toBe(0);
});
