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
    nudge: {
      zh: '把房间里其他的灯都关掉，想一想还会有什么亮着。',
      en: 'Picture the room with all the other lights off. What would still shine?',
    },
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
        zh: '我们看到书，是因为灯光没碰到书就直接进入眼睛',
        en: 'We see the book because light from the lamp goes into our eyes without touching the book',
      },
    ],
    nudge: {
      zh: '从灯开始，沿着一束光走到眼睛，途中会经过哪里？',
      en: 'Follow a ray from the lamp to your eye. What does it reach on the way?',
    },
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
        zh: '光沿直线传播，被不透明的物体挡住',
        en: 'Light travels in straight lines and is blocked by an opaque object',
      },
      {
        zh: '光绕过物体',
        en: 'Light bends round an object',
      },
      {
        zh: '眼睛向墙上投出影子',
        en: 'Our eyes send a shadow onto the wall',
      },
      {
        zh: '物体发出黑色的光',
        en: 'The object gives out dark light',
      },
    ],
    nudge: {
      zh: '把一张卡片放在手电筒前，看看卡片后面的墙。',
      en: 'Hold a card in front of a torch. Look at the wall behind it.',
    },
    why: {
      zh: '光沿直线传播。不透明的物体挡住光，在它背后形成影子。',
      en: 'Light travels in straight lines. An opaque object blocks the light, forming a shadow behind it.',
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
    nudge: {
      zh: '想想手影游戏。手慢慢靠近灯时，墙上的影子会怎么变？',
      en: 'Think of a hand shadow. What happens as your hand moves closer to the lamp?',
    },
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
    nudge: {
      zh: '想想从每种材料的另一面能看到多少光。',
      en: 'Think about how much light reaches the other side of each material.',
    },
    why: {
      zh: '透明玻璃让大部分光通过，留下很淡的影子。磨砂塑料让部分光通过，影子较深。木板不透明，影子最深。',
      en: 'Clear glass lets most light through and leaves a very faint shadow. Frosted plastic lets some light through. The opaque board blocks the light and casts the darkest shadow.',
    },
  },
];
