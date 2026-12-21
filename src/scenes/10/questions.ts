import { bilingual } from '../../i18n';
import type { Question } from '../../kit/quiz';
import type { Part } from './meal';

export const rounds = ['push', 'vessel', 'water'] as const;
export const choices: Part[][] = [
  ['gullet', 'mouth', 'stomach', 'small'],
  ['small', 'large', 'mouth', 'stomach'],
  // Both intestines absorb water. The second photograph shows
  // undigested food getting drier in the large intestine.
  ['large', 'mouth', 'stomach', 'gullet'],
];
export const bank: Question[] = rounds.map((round, n) => {
  const key = 'cookie.press.' + round;
  return {
    id: 'cookie-' + round,
    round,
    objectives: n === 0 ? ['H02'] : ['H02', 'I03'],
    ask: bilingual(key),
    why: bilingual(key + '.why'),
    nudge: bilingual(key + '.seen'),
    caption: bilingual(key + '.photo'),
    options: choices[n].map((part) => bilingual('cookie.' + part)),
  };
});
