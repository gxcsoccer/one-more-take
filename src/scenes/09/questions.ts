import type { Question } from '../../kit/quiz';
import type { Aim } from './care';

export const rounds = ['bean', 'shed', 'compare'] as const;
const words = (zh: string, en = zh) => ({ zh, en });
const jobs = words(
  '根固定植物并吸收水分，茎支撑植物并运送水分，叶制造食物。',
  'Roots anchor the plant and absorb water. The stem supports it and carries water. Leaves make food.'
);
export const orderings = ['RQP', 'QRP', 'RPQ', 'PQR'];
export const pairs = ['RQ', 'QR', 'RP', 'PQ'];
export const spotlights: Aim[] = [{ lamp: 'leaf' }, { lamp: 'face' }, { lamp: 'soil' }, { can: 'soil' }];
export const drinks: Aim[] = [{ can: 'soil' }, { can: 'leaf' }, { can: 'floor' }, { lamp: 'leaf' }];
export const treatment = [
  { water: false, light: true },
  { water: true, light: false },
  { water: false, light: false },
  { water: true, light: true },
];

export const bank: Question[] = [
  {
    id: 'plant-route',
    round: 'bean',
    objectives: ['P01'],
    ask: words(
      '哪个部位从土里吸水？哪个部位把水往上送？哪个部位用水制造食物？按顺序选。',
      'Which parts absorb water from the soil, carry it up and use it to make food, in that order?'
    ),
    options: orderings.map(s => words([...s].join(' → '))),
    why: jobs,
    caption: words('水从根到叶', 'Roots to leaves'),
  },
  {
    id: 'plant-support',
    round: 'bean',
    objectives: ['P01'],
    ask: words(
      '哪个部位把豆苗固定在土里？哪个部位支撑叶子？按顺序选。',
      'Which part anchors the bean plant in the soil? Which supports the leaves? Choose in order.'
    ),
    options: pairs.map(s => words([...s].join(' → '))),
    why: jobs,
    caption: words('根抓牢，茎撑起', 'Roots and stem'),
  },
  {
    id: 'plant-spotlight',
    round: 'shed',
    objectives: ['P01', 'P02'],
    ask: words(
      '土是湿的，也有空气。棚里很暗，怎样让叶片制造食物？',
      'The soil is moist. The plant has air. In a dark shed, which change will help its leaves make food?'
    ),
    options: [
      words('用灯照叶子', 'Shine the lamp on the leaves'),
      words('用灯照花朵', 'Shine the lamp on the flower'),
      words('用灯照花盆', 'Shine the lamp on the pot'),
      words('再浇一次水', 'Water the soil again'),
    ],
    why: words(
      '叶子要照到光，才能用水和空气里的二氧化碳制造食物。',
      'Leaves need light to make food using water and carbon dioxide from the air.'
    ),
    caption: words('叶子见光做食物', 'Light on leaves'),
  },
  {
    id: 'plant-drink',
    round: 'shed',
    objectives: ['P01', 'P02'],
    ask: words(
      '盆土干了，一片大叶子伸到了盆外。怎样让这株植物喝到水？',
      'The soil is dry. A large leaf hangs over the edge of the pot. How can we get water to this plant?'
    ),
    options: [
      words('浇在盆土里', 'Water the soil in the pot'),
      words('浇在伸出盆外的叶子上', 'Pour on the overhanging leaf'),
      words('浇在盆边的地上', 'Water the floor by the pot'),
      words('用灯照叶子', 'Shine the lamp on the leaves'),
    ],
    why: words('水要到根那里，植物才喝得到。', 'Water has to reach the roots for the plant to absorb it.'),
    caption: words('让水到达根部', 'Water the roots'),
  },
  {
    id: 'plant-compare',
    round: 'compare',
    objectives: ['I01'],
    ask: words(
      '不浇水会使叶片下垂吗？甲有水、有光，乙怎样安排才能公平比较？',
      'Does withholding water make leaves droop? A gets water and light. How should we treat B for a fair test?'
    ),
    options: [
      words('乙不浇水，光照相同', 'No water, same light'),
      words('乙照常浇水，放在暗处', 'Same water, in the dark'),
      words('乙不浇水，放在暗处', 'No water, in the dark'),
      words('乙照常浇水，光照相同', 'Same water, same light'),
    ],
    why: words(
      '只改一样，其他都保持相同，才是公平的比较。',
      'For a fair test, change one thing and keep everything else the same.'
    ),
    caption: words('只改变供水', 'Only water changed'),
  },
];
export function observation(id: string, choice: number) {
  if (choice < 1) return;
  switch (id) {
    case 'plant-route':
      return choice === 2
        ? words('第二个镜头对着叶子，水还在茎里。', 'The second shot was on a leaf. The water was still in the stem.')
        : words('第一个镜头没拍到土里吸水的部位。', 'The first shot missed the part taking in water from the soil.');
    case 'plant-support':
      return choice === 2
        ? words('叶子下面，什么把它撑起来？', 'Look below the leaf. What holds it up?')
        : words('风吹来时，什么还抓着土？', 'What still grips the soil in the wind?');
    case 'plant-spotlight':
      return [
        undefined,
        words('灯照着脸，叶子在暗处。', 'The flower was lit. The leaves stayed in the dark.'),
        words('花盆亮了，叶子在暗处。', 'The pot lit up. The leaves stayed in the dark.'),
        words('多出来的水流走了，棚里还是很暗。', 'Extra water drained away. It was still dark.'),
      ][choice];
    case 'plant-drink':
      return choice === 3
        ? words('叶子亮了，盆土还是干的。', 'The leaves lit up. The soil was still dry.')
        : words('水落在盆外，根没吸到。', 'Water fell outside the pot. None reached the roots.');
    case 'plant-compare':
      return [
        undefined,
        words('两株都有水，换的是光照。', 'Both got water. Only the light changed.'),
        words('两样都变了，就说不清是哪一样让它垂头的。', 'Two things changed. We can’t tell which one made it droop.'),
        words('水和光都一样，没试过不浇水。', 'Same water and light. We never tried withholding water.'),
      ][choice];
  }
}
