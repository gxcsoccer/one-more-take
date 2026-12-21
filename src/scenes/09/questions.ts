import { bilingual } from '../../i18n';
import type { Question } from '../../kit/quiz';

export const rounds = ['roots', 'stem', 'leaf'];
// The lens follows the selected organ even when the answer is wrong.
// Keep this order aligned with the four physical targets on the set.
export const organs = [...rounds, 'petals'].map((name) => bilingual('plant.' + name));
export const bank: Question[] = rounds.map((round, i) => {
  const line = (key: string) => bilingual('plant.press.' + round + '.' + key);
  return {
    round,
    id: 'plant-' + round,
    ask: line('ask'),
    why: line('why'),
    caption: line('caption'),
    options: [organs[i], ...organs.filter((_, j) => j !== i)],
    objectives: [round === 'leaf' ? 'P02' : 'P01'],
  };
});
