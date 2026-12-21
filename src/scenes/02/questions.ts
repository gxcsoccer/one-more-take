import type { Question } from '../../kit/quiz';
import type { Prop } from './rules';

export const rounds = ['source', 'path', 'test'];
type Experiment = Question & { props: Prop[]; observations: Question['why'][] };
const text = (en: string, zh: string) => ({ en, zh });

const source = (id: string, props: Prop[], options: Question['options'], caption: Question['caption']): Experiment => ({
  id, round: 'source', objectives: ['L01'], props, options, caption,
  ask: text('Mei looks into a box through a small hole. No light enters the box. Which object can she still see?',
    '小美从小孔往盒子里看。外面的光照不进去。把哪样东西放进去，她还能看见？'),
  why: text('A light source gives out its own light. Light from it can enter Mei’s eyes even in a dark box.',
    '光源自己发光。即使盒子里没有外来的光，它发出的光也能进入小美的眼睛。'),
  observations: Array(4).fill(text('When the shutter closed, this object went dark.', '遮光板一关，这件道具就暗了。')),
});

const path = (item: 'star' | 'duck'): Experiment => {
  const star = item === 'star';
  return {
    id: 'L-path-' + item, round: 'path', objectives: ['L01'], props: [item],
    ask: star ? text('The EXIT sign is the only light source. A thick card blocks its light. Which change lets Mei see the paper star?',
      '只有出口灯发光，厚纸板挡住了灯光。怎样才能让小美看见纸星？')
      : text('The only lamp is on, but a card blocks the light from reaching the duck. Which change will make the duck visible?',
        '唯一的灯亮着，可是纸板挡住了照向小鸭的光。怎么做才能看见小鸭？'),
    caption: star ? text('The star reflects light', '纸星反射灯光') : text('Light reaches the duck', '光照到了小鸭'),
    options: [
      text('Slide the card out of the light path.', '把纸板从光经过的地方移开。'),
      text('Move the card closer to the lamp.', '把纸板往灯的方向移近一些。'),
      text('Double the brightness of the lamp.', '把灯的亮度调成原来的两倍。'),
      text('Move the card closer to the toy.', '把纸板往玩具的方向移近一些。'),
    ],
    why: star ? text('Light travels from the sign to the paper star. The paper reflects some of the light into Mei’s eyes.',
      '光从出口灯照到纸星上。纸星把一部分光反射进小美的眼睛。')
      : text('Light from the lamp reaches the duck. We see the duck when some light reflects off it into our eyes.',
        '灯光照到小鸭上。一部分光从小鸭反射进眼睛，我们就看到了小鸭。'),
    observations: [
      text('', ''),
      text('The card is nearer the lamp. The toy below it is still in shadow.', '纸板靠近了灯，下方的玩具还在阴影里。'),
      text('The top of the card got brighter. The toy stayed dark.', '纸板上方更亮了，玩具还是暗的。'),
      text('The card is lower, but it still blocks the light.', '纸板降低了，仍然挡着光。'),
    ],
  };
};

const test = (item: 'ball' | 'moon'): Experiment => {
  const moon = item === 'moon', noun = moon ? 'foil moon' : 'mirror ball', zh = moon ? '银纸月牙' : '镜球';
  return {
    id: 'L-test-' + item, round: 'test', objectives: ['L01', 'L05'], props: [item, moon ? 'bulb' : 'candle'],
    ask: text('Kai says the shiny ' + noun + ' gives out its own light. Which two observations could he compare to test his claim?',
      '小凯说闪亮的' + zh + '会自己发光。他应该比较哪两次观察来检验这个说法？'),
    caption: text('No lamp, no shine', '关掉灯就暗了'),
    options: [
      text('The same object with the lamp on, then in complete darkness.', '先开灯看它，再关掉所有灯看同一个物体。'),
      text('The same object under a bright lamp, then a dim lamp.', '先用强光照它，再用弱光照它。'),
      text('The shiny object under a lamp, then a different object in the dark.', '开灯看它，再关灯看另一个物体。'),
      text('The same object from two sides with the lamp on.', '开着灯，从两个方向观察它。'),
    ],
    why: text('Kai changed only the light falling on the ' + noun + '. It disappeared when he switched off the lamp. Its shine was reflected light.',
      '小凯只改变了照到' + zh + '上的光。关灯后就看不见它了，说明刚才看到的是反射光。'),
    observations: [
      text('', ''),
      text('Some light still reached it in both tests.', '两次都有灯光照在它上面。'),
      text('Two things changed at once, the light and the object.', '灯光和观察的物体都变了。'),
      text('The view changed. The lamp was on both times.', '观察角度变了，两次都开着灯。'),
    ],
  };
};

export const QUESTIONS: Experiment[] = [
  source('L-fireflies', ['jar', 'moon', 'star', 'mirror'], [
    text('A clear jar of glowing fireflies', '装着发光萤火虫的透明罐'),
    text('A moon made of shiny foil', '闪亮的银纸月牙'),
    text('A white paper star', '白色纸星'), text('A small mirror', '小镜子'),
  ], text('Fireflies make light', '萤火虫自己发光')),
  source('L-bulb', ['bulb', 'ball', 'duck', 'star'], [
    text('A bulb connected to a battery and switched on', '接通电池并打开开关的灯泡'),
    text('A shiny mirror ball', '闪亮的镜球'), text('A yellow wind-up duck', '黄色发条鸭'), text('A white paper star', '白色纸星'),
  ], text('A lit bulb makes light', '灯泡通电会发光')),
  path('star'), path('duck'), test('ball'), test('moon'),
];
