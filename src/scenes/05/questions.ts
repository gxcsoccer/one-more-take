import { bilingual } from '../../i18n';
import type { Question } from '../../kit/quiz';

export const rounds = ['direction', 'material', 'distance'];
const text = (name: string) => bilingual('ice.press.' + name);
export interface Experiment extends Question {
  topic: string;
  options: (Question['why'] & { trial: string; observation: Question['why'] })[];
}
export function questions(): Experiment[] {
  function question(round: number, topic: string, fact: string, choices: string[], objectives: string[]): Experiment {
    return {
      id: 'ice-spoons-' + topic,
      topic,
      round: rounds[round],
      objectives,
      ask: text(topic),
      caption: text(fact + '.photo'),
      why: text(fact + '.why'),
      options: choices.map((key) => ({
        ...text(key),
        trial: key,
        observation: text(topic === 'test' ? (key === 'only' ? 'test.why' : key + '.seen') : fact + '.seen'),
      })),
    };
  }
  const direction = ['toSpoon', 'toStove', 'stays', 'center'];
  return [
    question(0, 'hot', 'flow', direction, ['T03']),
    question(0, 'other', 'flow', direction, ['T03']),
    question(1, 'fast', 'fast', ['steel', 'wood', 'same', 'neither'], ['T07']),
    question(1, 'test', 'test', ['only', 'longer', 'head', 'bothWood'], ['I01', 'T07']),
    question(2, 'short', 'path', ['up', 'down', 'together', 'trapped'], ['I04']),
    question(2, 'wait', 'path', ['down', 'up', 'together', 'trapped'], ['I04']),
  ];
}
