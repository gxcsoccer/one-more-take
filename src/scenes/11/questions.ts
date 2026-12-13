import { bilingual } from '../../i18n';
import type { Question } from '../../kit/quiz';
import type { Part } from '../../sim/stunt';

export const rounds = ['movement', 'intake', 'transport'];
export interface Experiment extends Question {
  options: (Question['why'] & { part: Part; observation: Question['why'] })[];
}
function shoot(round: string, id: string, parts: Part[]): Experiment {
  const text = (key: string) => bilingual('stunt.' + id + '.' + key);
  return {
    id: 'stunt-' + id, round, objectives: ['H01'],
    ask: text('ask'), caption: text('photo'), why: text('why'),
    options: parts.map(part => ({
      part, ...bilingual('stunt.name.' + part), observation: bilingual('stunt.seen.' + part),
    })),
  };
}
export function questions(): Experiment[] {
  return [
    shoot(rounds[0], 'pull', ['reel', 'frame', 'air', 'pump']),
    shoot(rounds[0], 'support', ['frame', 'reel', 'pump', 'food']),
    shoot(rounds[1], 'breathe', ['air', 'food', 'pump', 'reel']),
    shoot(rounds[1], 'digest', ['food', 'frame', 'air', 'pump']),
    shoot(rounds[2], 'oxygen', ['pump', 'air', 'food', 'frame']),
    shoot(rounds[2], 'nutrients', ['pump', 'food', 'reel', 'air']),
  ];
}
