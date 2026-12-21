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
      zh: '哪个东西自己发光？',
      en: 'Which one makes its own light?',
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
        zh: '灯光没有照到书，直接进入眼睛',
        en: 'Light travels from the lamp straight to our eyes without hitting the book',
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
        zh: '物体挡住沿直线传播的光',
        en: 'An object blocks light travelling in straight lines',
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
      zh: '光沿直线传播。物体挡住光，背后就有影子。光完全透不过去时，影子最深。',
      en: 'Light travels in straight lines. When an object blocks it, a shadow forms behind the object. An object that lets no light through casts the darkest shadow.',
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
      zh: '灯和幕布都不动，把物体从靠近幕布的位置移向灯。幕布上的影子会怎样？',
      en: 'A lamp and a screen stay still. An object is moved from near the screen towards the lamp. What happens to its shadow on the screen?',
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
      zh: '想想手影游戏。手慢慢靠近灯时，幕布上的影子会怎么变？',
      en: 'Think of a hand shadow. What happens as your hand moves closer to the lamp?',
    },
    why: {
      zh: '灯和幕布不动时，物体越靠近灯，幕布上的影子就越大。',
      en: 'With the lamp and screen fixed, moving the object nearer the lamp makes its shadow on the screen bigger.',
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
      zh: '透明玻璃让大部分光通过，留下很淡的影子。磨砂塑料让部分光通过，影子较深。木板完全不透光，影子最深。',
      en: 'Clear glass lets most light through and leaves a very faint shadow. Frosted plastic lets some light through. The wooden board lets no light through and casts the darkest shadow.',
    },
  },
  {
    id: 'light-L6',
    round: 'light',
    objectives: ['L04', 'L05'],
    caption: { zh: '光', en: 'Light' },
    ask: {
      zh: '灯和卡片都不动。幕布靠近卡片时影子高 120 厘米，拉远后高 180 厘米。这两次测量说明了什么？',
      en: 'The lamp and card stay still. The shadow is 120 cm tall on a screen near the card and 180 cm tall when the screen is farther away. What do the readings show?',
    },
    options: [
      { zh: '幕布拉远后，影子变高了', en: 'The shadow grew taller as the screen moved away' },
      { zh: '幕布拉远后，影子变矮了', en: 'The shadow grew shorter as the screen moved away' },
      { zh: '幕布拉远后，影子一样高', en: 'The shadow stayed the same height as the screen moved away' },
      { zh: '幕布拉远后，卡片变高了', en: 'The card grew taller as the screen moved away' },
    ],
    nudge: { zh: '比一比两次读数。尺子量的是谁的高度？', en: 'Compare the readings. What did the ruler measure?' },
    why: {
      zh: '尺子量的是影子。幕布拉远后，影子从 120 厘米增到 180 厘米，高了 60 厘米。',
      en: 'The ruler measured the shadow. Its height rose from 120 cm to 180 cm, a gain of 60 cm when the screen moved farther away.',
    },
  },
  {
    id: 'light-L7',
    round: 'light',
    objectives: ['L03'],
    caption: { zh: '光', en: 'Light' },
    ask: {
      zh: '用灯正对着一张圆纸片照。把纸片转到薄边朝向灯，屏幕上的影子会变成什么样？',
      en: 'A round card faces a lamp. You turn the card until its thin edge faces the lamp. What shape is its shadow on the screen now?',
    },
    options: [
      { zh: '一条细长的影子', en: 'A narrow strip' },
      { zh: '一个更大的圆', en: 'A larger circle' },
      { zh: '一个一样大的圆', en: 'A circle of the same size' },
      { zh: '一个正方形', en: 'A square' },
    ],
    nudge: { zh: '从灯的位置看，转过来的纸片有多宽？', en: 'How wide would the turned card look from the lamp?' },
    why: {
      zh: '纸片的薄边朝向灯时，只挡住窄窄一条光，圆影就变成了细条。',
      en: 'When the edge faces the lamp, the card blocks only a narrow strip of light. Its shadow changes from a circle to a thin strip.',
    },
  },
];
