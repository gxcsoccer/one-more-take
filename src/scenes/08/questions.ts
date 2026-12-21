import { bilingual } from '../../i18n';
import type { Question } from '../../kit/quiz';

export const rounds = ['wind', 'rain', 'heel'];
export const bank: Question[] = rounds.map((round) => {
  const text = (key: string) => bilingual('van.press.' + round + '.' + key);
  return {
    id: 'van-' + round,
    round,
    ask: text('ask'),
    caption: text('photo'),
    why: text('why'),
    options: ['a', 'b', 'c', 'd'].map(text),
    objectives: round === 'rain' ? ['M02', 'M03'] : ['M02', 'M03', 'I02'],
  };
});
