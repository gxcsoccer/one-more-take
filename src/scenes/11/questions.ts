import { bilingual } from '../../i18n';
import type { Question } from '../../kit/quiz';

export const rounds = ['movement', 'intake', 'delivery'] as const;
export type SceneQuestion = 'lower' | 'systems' | 'sources' | 'journey';

function question(id: SceneQuestion, round: typeof rounds[number]): Question {
  const words = (key: string) => bilingual('stunt.' + id + '.' + key);
  return {
    id: 'double-' + id, round, objectives: id === 'lower' ? ['H01', 'I04'] : ['H01'],
    ask: words('ask'), caption: words('photo'), why: words('why'),
    options: ['a', 'b', 'c', 'd'].map(words),
  };
}

export const bank = [
  question('lower', 'movement'), question('systems', 'movement'),
  question('sources', 'intake'), question('journey', 'delivery'),
];
