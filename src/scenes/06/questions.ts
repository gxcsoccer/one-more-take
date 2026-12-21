import { bilingual } from '../../i18n';
import type { Question } from '../../kit/quiz';

export const rounds = ['piston', 'melt', 'boil'] as const;
export const words = (key: string) => bilingual('hat.press.' + key);
function question(i: number, choices: string[], objectives: string[]): Question {
  const key = rounds[i];
  return {
    id: 'hat-' + key,
    round: key,
    objectives,
    ask: words(key),
    caption: words(key + '.photo'),
    why: words(key + '.why'),
    nudge: words(key + '.seen'),
    options: choices.map(words),
  };
}
export const bank = [
  question(0, ['small', 'large', 'shrink', 'squeeze'], ['T05']),
  question(1, ['inZero', 'outZero', 'inUp', 'outDown'], ['T06']),
  question(2, ['vapour', 'less', 'frozen', 'hotter'], ['T06', 'I03']),
];
