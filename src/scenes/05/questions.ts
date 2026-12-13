import { bilingual } from '../../i18n';
import type { Question } from '../../kit/quiz';
import { start, visit, type Leg, type Pair } from '../../sim/ice';
import type { Arrow } from './rules';

export const rounds = ['transfer', 'fair', 'courier'];
type Trial = { kind: 'trays'; hotLeft: boolean; arrows: Pair<Arrow> }
  | { kind: 'compare'; metal: boolean; small: boolean; delay: boolean }
  | { kind: 'ride'; leg: Leg };
export interface Experiment extends Question {
  options: (Question['why'] & { trial: Trial; observation: Question['why'] })[];
}
const text = (name: string) => bilingual('ice.press.' + name);

function trays(hotLeft: boolean): Experiment {
  const side = hotLeft ? 'left' : 'right';
  const choices: Pair<Arrow>[] = [['down', 'up'], ['up', 'down'], ['down', 'same'], ['same', 'same']];
  if (!hotLeft) choices.forEach(a => a.reverse());
  return {
    id: 'ice-trays-' + side, round: rounds[0], objectives: ['T03'],
    ask: text(side), caption: text('trays.photo'), why: text('trays.why'),
    options: choices.map(arrows => ({
      ...text(arrows.join('.')), trial: { kind: 'trays', arrows, hotLeft }, observation: text('trays.seen'),
    })),
  };
}

function compare(size: boolean): Experiment {
  const topic = size ? 'size' : 'material';
  const test = (name: string, metal: boolean, small: boolean, delay = false) => ({
    ...text(name), trial: { kind: 'compare' as const, metal, small, delay }, observation: text(name + '.seen'),
  });
  const plate = test('metal', true, false), cube = test('small', false, true);
  return {
    id: 'ice-test-' + topic, round: rounds[1], objectives: ['I01', 'T07'],
    ask: text(topic), caption: text(topic + '.photo'), why: text(topic + '.why'),
    options: [size ? cube : plate, size ? plate : cube, test('both', true, true), test('delay', true, false, true)],
  };
}

function courier(cooling: boolean): Experiment {
  const topic = cooling ? 'out' : 'in';
  const ride = (key: string, leg: Leg) => {
    const end = String(Math.round(visit(start, leg).tray)), seen = text('ride.seen');
    return {
      ...text(key), trial: { kind: 'ride' as const, leg },
      observation: { en: seen.en.replace('{end}', end), zh: seen.zh.replace('{end}', end) },
    };
  };
  return {
    id: 'ice-' + topic, round: rounds[2], objectives: ['T03', 'T07', 'I04'],
    ask: text(topic), caption: text(topic + '.photo'), why: text(topic + '.why'),
    options: cooling ? [
      ride('metalCold', { liner: 'steel', station: 4, stop: true }),
      ride('woodCold', { liner: 'wood', station: 4, stop: true }),
      ride('metalHot', { liner: 'steel', station: 38, stop: true }),
      ride('woodHot', { liner: 'wood', station: 38, stop: true }),
    ] : [
      ride('woodPass', { liner: 'wood', station: 38, stop: false }),
      ride('woodStop', { liner: 'wood', station: 38, stop: true }),
      ride('metalPass', { liner: 'steel', station: 38, stop: false }),
      ride('metalStop', { liner: 'steel', station: 38, stop: true }),
    ],
  };
}
export function questions() {
  return [trays(true), trays(false), compare(false), compare(true), courier(true), courier(false)];
}
