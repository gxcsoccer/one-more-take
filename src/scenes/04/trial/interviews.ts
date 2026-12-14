import type { Question } from '../../../kit/quiz';
import { mix } from '../../../sim/heat';
import { exchange, parts } from './model';

const text = (zh: string, en: string) => ({ zh, en });
export type Insert = 'rise' | 'fall' | 'same' | 'contrast' | 'source' | 'coldStone' | 'warmStone';
type Card = Question & { id: Insert };
export const readings = { rise: [20, 38, 48, 52, 52], fall: [52, 34, 24, 20, 20] };
export const supply = (school: boolean) => school ? [80, 45] : [50, 50];
export function equalBaths(school: boolean, portion: number) {
  return supply(school).map((c, i) => mix({ parts: 8, celsius: 30 }, c, parts(i ? 'plain' : 'cup') * portion));
}
export function stoneReading(reverse: boolean, portion: number) {
  return exchange({ parts: 8, celsius: reverse ? 22 : 40 }, reverse ? 40 : 22, portion);
}
function logger(rising: boolean): Card {
  const id = rising ? 'rise' : 'fall';
  const sequence = readings[id].join('、');
  return {
    id, objectives: ['T04', 'I02'], round: 'meter',
    ask: text('温度计的探头放进水壶，纸带每秒记下 ' + sequence + '°C。把哪个数记作这壶水的温度？',
      'A probe goes into the jug. Each second the strip records ' + readings[id].join(', ') + '°C. Which temperature should we write down?'),
    caption: text('等读数停稳', 'A steady reading'),
    options: readings[id].slice(0, 4).reverse().map(c => text(c + '°C', c + '°C')),
    why: text('读数不再变了，才是水的温度。', 'Wait until the reading stops changing to measure the water temperature.'),
  };
}
function amount(school: boolean): Card {
  return {
    id: school ? 'contrast' : 'same', objectives: ['T02'], round: 'heat',
    ask: school
      ? text('一小杯 80°C 的水和一大壶 45°C 的水，倒进图中两缸一样多的 30°C 温水。哪句话对？',
        'A small cup at 80°C and a big jug at 45°C go into equal baths at 30°C. Which statement fits this test?')
      : text('两缸水一样多，都是 30°C。一缸加一小杯 50°C 的水，另一缸加一大壶 50°C 的水。混匀后，哪缸更暖？',
        'Two equal baths start at 30°C. Add a small cup at 50°C to one and a big jug at 50°C to the other. Which bath ends up warmer?'),
    caption: text('水量也重要', 'Amount matters'),
    options: school ? [
      text('小杯温度更高，大壶能给浴缸的热更多', 'The cup is hotter. The big jug gives the bath more heat.'),
      text('小杯温度更高，给浴缸的热也更多', 'The cup is hotter and gives the bath more heat.'),
      text('大壶温度更高', 'The big jug is hotter.'),
      text('两个一样', 'Both have the same temperature and give the same heat.'),
    ] : [
      text('大壶那缸', 'The bath with the big jug'),
      text('小杯那缸', 'The bath with the cup'),
      text('一样暖', 'Both end up equally warm'),
      text('都还是 30°C', 'Both stay at 30°C'),
    ],
    why: school ? text('温度说的是有多烫。大壶水多，带给浴缸的热更多。',
      'Temperature tells us how hot the water is. In this test the big jug held more water and brought more heat to the bath.')
      : text('温度说的是水有多烫。水温相同时，水越多，带给凉水的热就越多。',
      'Temperature tells us how hot water is. At the same temperature, more warm water can transfer more heat to a cooler bath.'),
  };
}
const source: Card = {
  id: 'source', objectives: ['T01'], round: 'heat',
  ask: text('四壶水起初都和房间一样暖。过一会儿，哪些壶里的水会升温？',
    'Four jugs start at room temperature. Which will warm up after a while?'),
  options: [
    text('放在炉火上的和晒着太阳的', 'The ones over the fire and in sunlight'),
    text('裹着厚毯子的', 'The one wrapped in a blanket'),
    text('放在没开的灯下的', 'The one under the lamp that is off'),
    text('都会升温', 'All four will warm up'),
  ],
  caption: text('寻找热源', 'Heat sources'),
  why: text('火、电炉和太阳是热源。毯子自己不发热。', 'Fire, a working stove and the Sun are heat sources. A blanket makes no heat of its own.'),
};
function stone(reverse: boolean): Card {
  const direction = text('热从水传给石头鸭，直到一样热', 'Heat goes from the water to the duck until both are equally warm.');
  const back = text('热从石头鸭传给水，直到一样热', 'Heat goes from the duck to the water until both are equally warm.');
  return {
    id: reverse ? 'warmStone' : 'coldStone', objectives: ['T03'], round: 'flow',
    ask: reverse
      ? text('把温热的石头鸭放进凉水里，不再加热。接下来会怎样？', 'Put a warm stone duck in cool water. With no more heating, what happens?')
      : text('把凉石头鸭放进温水里，不再加热。接下来会怎样？', 'Put a cool stone duck in warm water. With no more heating, what happens?'),
    options: [
      reverse ? back : direction, reverse ? direction : back,
      reverse ? text('石头鸭一直变凉，最后比水还凉', 'The duck keeps cooling until it is colder than the water.')
        : text('水一直变凉，最后比石头鸭还凉', 'The water keeps cooling until it is colder than the duck.'),
      reverse ? text('只有水升温，石头鸭温度不变', 'Only the water warms up. The duck stays as warm as before.')
        : text('只有石头鸭升温，水温不变', 'Only the duck warms up. The water stays as warm as before.'),
    ],
    caption: text('直到一样热', 'Equal warmth'),
    why: text('热从热的地方传到冷的地方，直到两边一样热。', 'Heat travels from warmer to cooler places until both are at the same temperature.'),
  };
}
export const interviews = [logger(true), logger(false), amount(true), source, amount(false), stone(false), stone(true)];
export const rounds = ['meter', 'heat', 'flow'];
export const observation = (id: Insert) => {
  if (id === 'rise' || id === 'fall') return text('看看最后两个点。笔还在上下动吗？', 'Look at the last two dots. Is the pen still moving up or down?');
  if (id === 'source') return text('哪两壶的读数变了？', 'Which two readings changed?');
  if (id === 'same' || id === 'contrast') return text('比较两缸水的温度柱升了多少。', 'Compare how far the two bath columns rose.');
  return text('看热往哪边走，两根温度柱停在哪里。', 'Which way did heat travel? Where did the two columns stop?');
};
