import type { Question } from '../../kit/quiz';
import { bath, degrees, mix, sensor } from '../../sim/heat';
import { capacity, cool, hot, sources, type Source } from './rules';

export const rounds = ['amount', 'source', 'reading'];
type Text = Question['why'];
type Option = Text & { value: number; observation: Text };
export interface Experiment extends Question {
  trial: { type: 'amount'; jug: number } | { type: 'source'; active: Source } |
    { type: 'reading'; initial: number; water: number };
  options: Option[];
}
const words = (en: string, zh: string) => ({ en, zh });
const option = (value: number, en: string, zh: string, observation: Text): Option => ({ en, zh, value, observation });

/** Both baths contain the same mass of the same liquid. Only the
 * amount added differs. The caps mark a prediction, never the answer. */
function amount(jug: number): Experiment {
  const positions = jug ? ['left', 'right', '左', '右'] : ['right', 'left', '右', '左'];
  const [a, b, left, right] = positions;
  const cup = degrees(mix(bath(35), hot, capacity.cup)), full = degrees(mix(bath(35), hot, capacity.pitcher));
  const observation = words(`The cup gives ${cup}°C. The jug gives ${full}°C.`, `小杯这缸 ${cup}°C，大壶这缸 ${full}°C。`);
  return {
    id: 'bath-amount-' + jug, round: rounds[0], objectives: ['T02', 'I02'], trial: { type: 'amount', jug },
    caption: words('The two baths', '两缸水'),
    ask: words(`Both baths hold 12 cups of water at 35°C.\nAdd one cup of 50°C water on the ${a} and six cups at 50°C on the ${b}. After mixing, which bath is warmer?`,
      `两缸各有 12 杯 35°C 的水。\n${left}缸加一杯 50°C 的水，${right}缸加六杯 50°C 的水。混匀后，哪缸温度更高？`),
    options: [
      option(jug, `The ${b} bath`, right + '缸', observation),
      option(1 - jug, `The ${a} bath`, left + '缸', observation),
      option(2, 'Both are equally warm, above 35°C', '一样高，都超过 35°C', observation),
      option(3, 'Both stay at 35°C', '都停在 35°C', observation),
    ],
    why: words(`Heat is energy that passes from hotter water to cooler water. The added water was equally hot. The larger amount transferred more energy to the bath. ${observation.en}`,
      `热是从较热的水传给较冷的水的能量。加入的水温度相同，量越多，传给原来那缸水的能量越多。${observation.zh}`),
  };
}

function source(active: Source): Experiment {
  const warm = sources.indexOf(active);
  const names = [words('Sunlight through the window', '透过窗户的阳光'), words('The electric hotplate', '电热板'),
    words('The fire under the pan', '盘下的炉火'), words('The thermometer', '温度计')];
  const changed = words('This pan warmed from 24°C to 50°C.', '这一盘从 24°C 升到了 50°C。');
  const still = words('This pan is still at 24°C.', '这一盘仍是 24°C。');
  const seen = words('The probe went into two cool pans. Both stayed at 24°C.', '探针先后放入两盘凉水中，两盘水都保持在 24°C。');
  return {
    id: 'bath-source-' + active, round: rounds[1], objectives: ['T01', 'T02'], trial: { type: 'source', active },
    caption: words('A new heat source', '寻找热源'),
    ask: words('The three pans started at 24°C.\nOnly the ' + ['left', 'middle', 'right'][warm] +
      ' pan warmed to 50°C. Look at the set. Which source supplied the heat?',
      '三个水盘起初都是 24°C。\n只有' + ['左边', '中间', '右边'][warm] + '的水升到了 50°C。看片场，热量来自哪里？'),
    options: [warm, (warm + 1) % 3, (warm + 2) % 3, 3].map(i =>
      option(i, names[i].en, names[i].zh, i === warm ? changed : i === 3 ? seen : still)),
    why: words(names[warm].en + ' supplied the heat. The water gained energy and its temperature rose. The thermometer measures temperature.',
      names[warm].zh + '提供了热量。水吸收能量后温度上升。温度计用来测量温度。'),
  };
}

export const series = (from: number, to: number) => [0, 1, 2, 3, 4].map(t => Math.round(sensor(from, to, t)));
function reading(initial: number, water: number): Experiment {
  const values = series(initial, water), labels = values.join(', '), unit = (n: number) => n + '°C';
  return {
    id: 'bath-reading-' + water, round: rounds[2], objectives: ['T04', 'I02'], trial: { type: 'reading', initial, water },
    caption: words('A steady reading', '等读数稳定'),
    ask: words(`A probe is put in water. The readings are one second apart (°C).\n${labels}\nWhich reading best shows the water temperature?`,
      `探头放入水中。记录仪每秒的读数依次为（°C）\n${values.join('、')}\n应该把哪个读数记作水温？`),
    options: [3, 0, 1, 2].map(i => option(values[i], unit(values[i]), unit(values[i]),
      words(`You marked ${unit(values[i])}. The curve levels off at ${unit(water)}.`, `你标在 ${unit(values[i])}，曲线在 ${unit(water)} 变平。`))),
    why: words(`The probe needs time to reach the water temperature. The last two readings are both ${unit(water)}. The line is level there.`,
      `探头需要时间才能和水达到相同的温度。最后两次读数都是 ${unit(water)}，曲线在这里变平。`),
  };
}
export const questions = () => [amount(1), amount(0), source('sun'), source('fire'), reading(20, hot), reading(hot, cool)];
