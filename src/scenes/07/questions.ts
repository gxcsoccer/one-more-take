import { bilingual } from '../../i18n';
import type { Question } from '../../kit/quiz';
import type { Key } from '../../sim/mail';
import { full } from '../../sim/measure';

export const rounds = ['gap', 'mass', 'volume'];
export type Weigh = 'dry' | 'extra' | 'hose' | 'same';
export type Trial = { kind: 'gap'; k: number; keys: Key[] }
  | { kind: 'mass'; test: Weigh }
  | { kind: 'volume'; prior: number; ml: number };
export interface Experiment extends Question {
  options: (Question['why'] & { trial: Trial; observation?: Question['why'] })[];
}
const text = (key: string) => bilingual('mail.press.' + key);

function prompt(round: string, name = round) {
  return { round, id: 'mail-' + name, ask: text(name), caption: text(round + '.photo'),
    why: text(round + '.why'), objectives: round === 'volume' ? ['M03'] : ['M01', 'M03'] };
}
function gap(k: number): Experiment {
  const moves: Record<string, Key[]> = { out: ['out'], twice: ['out', 'out'], in: ['in'], hold: [] };
  const order = k === 3 ? ['out', 'twice', 'in', 'hold'] : ['twice', 'out', 'in', 'hold'];
  return { ...prompt('gap', k === 3 ? 'gap' : 'gap2'),
    options: order.map(name => ({
      ...text(name), trial: { kind: 'gap', k, keys: moves[name] },
      observation: text(name === 'twice' ? 'wet' : 'blank'),
    })) };
}
function mass(): Experiment {
  const tests: Weigh[] = ['dry', 'same', 'extra', 'hose'];
  return { ...prompt('mass'), options: tests.map(test => ({
    ...text(test), trial: { kind: 'mass', test }, observation: test === 'dry' ? undefined : text(test + '.seen'),
  })) };
}
function volume(prior: number): Experiment {
  const values = [full - prior, 100, 400, full];
  return { ...prompt('volume', prior === 300 ? 'volume' : 'volume2'),
    options: values.map(ml => ({
      en: ml + ' mL', zh: ml + ' mL', trial: { kind: 'volume', prior, ml },
      observation: text(ml + prior > full ? 'over' : 'short'),
    })) };
}
export const questions = () => [gap(3), gap(2), mass(), volume(300), volume(200)];
