import type { Question } from '../../kit/quiz';

export const questions: Question[] = [
  {
    id: 'light-L1',
    round: 'light',
    objectives: ['L01'],
    caption: {
      zh: '光',
      en: 'Light',
    },
    ask: {
      zh: '下面哪一个是光源？',
      en: 'Which of these is a source of light?',
    },
    options: [
      {
        zh: '点亮的手电筒',
        en: 'A lit torch',
      },
      {
        zh: '月亮',
        en: 'The Moon',
      },
      {
        zh: '镜子',
        en: 'A mirror',
      },
      {
        zh: '白纸',
        en: 'A sheet of white paper',
      },
    ],
    why: {
      zh: '光源自己发光。月亮、镜子和白纸只是反射别处来的光。',
      en: 'A light source gives out its own light. The Moon, a mirror and white paper only reflect light.',
    },
  },
  {
    id: 'light-L2',
    round: 'light',
    objectives: ['L01'],
    caption: {
      zh: '光',
      en: 'Light',
    },
    ask: {
      zh: '在有灯的房间里，我们为什么能看见桌上的书？',
      en: 'Why can we see a book on the table in a lit room?',
    },
    options: [
      {
        zh: '灯光照到书上，再反射进我们的眼睛',
        en: 'Light from the lamp hits the book and is reflected into our eyes',
      },
      {
        zh: '光从眼睛射到书上',
        en: 'Light travels from our eyes to the book',
      },
      {
        zh: '书自己发光',
        en: 'The book gives out its own light',
      },
      {
        zh: '灯光直接进入眼睛',
        en: 'Light from the lamp goes straight into our eyes',
      },
    ],
    why: {
      zh: '我们看见不发光的物体，是因为它反射的光进入了眼睛。',
      en: 'We see an object that does not give out light when light reflected from it enters our eyes.',
    },
  },
  {
    id: 'light-L3',
    round: 'light',
    objectives: ['L02'],
    caption: {
      zh: '光',
      en: 'Light',
    },
    ask: {
      zh: '影子是怎样形成的？',
      en: 'How is a shadow formed?',
    },
    options: [
      {
        zh: '光沿直线传播，被物体挡住',
        en: 'Light travels in straight lines and is blocked by an object',
      },
      {
        zh: '光绕过物体',
        en: 'Light bends round an object',
      },
      {
        zh: '物体吸收了所有的光',
        en: 'The object takes in all the light',
      },
      {
        zh: '物体发出黑色的光',
        en: 'The object gives out dark light',
      },
    ],
    why: {
      zh: '光沿直线传播，照不到物体后面，就形成影子。',
      en: 'Light travels in straight lines, so it cannot reach the space behind an object. That is the shadow.',
    },
  },
  {
    id: 'light-L4',
    round: 'light',
    objectives: ['L04'],
    caption: {
      zh: '光',
      en: 'Light',
    },
    ask: {
      zh: '灯和墙都不动，把物体从靠近墙的位置移向灯。墙上的影子会怎样？',
      en: 'A lamp and a wall stay still. An object is moved from near the wall towards the lamp. What happens to its shadow on the wall?',
    },
    options: [
      {
        zh: '变大',
        en: 'It becomes bigger',
      },
      {
        zh: '变小',
        en: 'It becomes smaller',
      },
      {
        zh: '大小不变',
        en: 'It stays the same size',
      },
      {
        zh: '消失',
        en: 'It disappears',
      },
    ],
    why: {
      zh: '物体离光源越近，挡住的光越多，影子越大。',
      en: 'The nearer the object is to the light source, the more light it blocks and the bigger its shadow.',
    },
  },
  {
    id: 'light-L5',
    round: 'light',
    objectives: ['L02'],
    caption: {
      zh: '光',
      en: 'Light',
    },
    ask: {
      zh: '用同一盏灯分别照一块木板、一块磨砂塑料和一块透明玻璃。哪一个的影子最淡？',
      en: 'The same lamp shines on a wooden board, a piece of frosted plastic and a piece of clear glass. Which casts the faintest shadow?',
    },
    options: [
      {
        zh: '透明玻璃',
        en: 'The clear glass',
      },
      {
        zh: '木板',
        en: 'The wooden board',
      },
      {
        zh: '磨砂塑料',
        en: 'The frosted plastic',
      },
      {
        zh: '三个一样',
        en: 'All the same',
      },
    ],
    why: {
      zh: '透明的物体让大部分光通过，影子最淡。不透明的物体挡住全部的光，影子最深。',
      en: 'A transparent object lets most light through, so its shadow is faintest. An opaque object blocks all the light and gives the darkest shadow.',
    },
  },
];
