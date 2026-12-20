import type { Question } from '../../kit/quiz';
import { begin, move, release, sprout, step } from '../../sim/grow';
import type { Art } from './art';
import { levels } from './levels';
import { paint } from './plant';

export const questions: Question[] = [
  {
    id: 'grow-P1',
    round: 'grow',
    objectives: ['P01'],
    ask: {
      zh: '哪个部位从土壤里吸收水分和矿物质？',
      en: 'Which part takes in water and mineral salts from the soil?',
    },
    options: [
      {
        zh: 'Z',
        en: 'Z',
      },
      {
        zh: 'X',
        en: 'X',
      },
      {
        zh: 'Y',
        en: 'Y',
      },
      {
        zh: 'X 和 Y',
        en: 'X and Y',
      },
    ],
    why: {
      zh: '根把植物固定在土里，并吸收水分和矿物质。',
      en: 'Roots hold the plant in the soil and take in water and mineral salts.',
    },
    caption: {
      zh: '植物',
      en: 'Plants',
    },
  },
  {
    id: 'grow-P2',
    round: 'grow',
    objectives: ['P01'],
    ask: {
      zh: '茎有哪两个作用？',
      en: 'What are two functions of the stem?',
    },
    options: [
      {
        zh: '支撑植物，并把水分运到叶子',
        en: 'It supports the plant and carries water to the leaves',
      },
      {
        zh: '制造养分，并吸收水分',
        en: 'It makes food and takes in water',
      },
      {
        zh: '吸收阳光，并固定植物',
        en: 'It traps sunlight and holds the plant in the soil',
      },
      {
        zh: '吸收水分，并制造养分',
        en: 'It takes in water and makes food',
      },
    ],
    why: {
      zh: '茎撑起叶和花，把根吸收的水分往上运，也把叶子制造的养分运到其他部位。',
      en: 'The stem holds up the leaves and flowers, carries water up from the roots and carries food made by the leaves to other parts.',
    },
    caption: {
      zh: '植物',
      en: 'Plants',
    },
  },
  {
    id: 'grow-P3',
    round: 'grow',
    objectives: ['P01'],
    ask: {
      zh: '一株植物被搬进黑暗的柜子里，照常浇水。几天后它长得很差。最可能的原因是什么？',
      en: 'A plant is moved into a dark cupboard and watered as usual. After some days it grows poorly. What is the most likely reason?',
    },
    options: [
      {
        zh: '叶子得不到光，制造不出养分',
        en: 'Its leaves get no light, so they cannot make food',
      },
      {
        zh: '根吸收不到水分',
        en: 'Its roots cannot take in water',
      },
      {
        zh: '茎不能运送水分',
        en: 'Its stem cannot carry water',
      },
      {
        zh: '柜子里没有空气',
        en: 'There is no air in the cupboard',
      },
    ],
    why: {
      zh: '叶子需要光才能制造养分。',
      en: 'Leaves need light to make food.',
    },
    caption: {
      zh: '植物',
      en: 'Plants',
    },
  },
  {
    id: 'grow-P4',
    round: 'grow',
    objectives: ['I01'],
    ask: {
      zh: '小明想知道“水的多少会不会影响植物长高”。他准备了两盆同样的植物。为了公平，他应该怎样做？',
      en: 'Ming wants to find out whether the amount of water affects how tall a plant grows. He has two identical pots of the same plant. What should he do to make the test fair?',
    },
    options: [
      {
        zh: '两盆浇不同量的水，放在同一个地方',
        en: 'Give the pots different amounts of water and put them in the same place',
      },
      {
        zh: '两盆浇不同量的水，一盆放窗边，一盆放柜子里',
        en: 'Give different amounts of water. Put one by the window and one in a cupboard',
      },
      {
        zh: '两盆浇同样多的水，放在同一个地方',
        en: 'Give the same amount of water and put them in the same place',
      },
      {
        zh: '两盆浇同样多的水，一盆放窗边，一盆放柜子里',
        en: 'Give the same amount of water. Put one by the window and one in a cupboard',
      },
    ],
    why: {
      zh: '只改变要研究的那一样（水量），其他都保持相同。',
      en: 'Change only the one thing being tested (the amount of water) and keep everything else the same.',
    },
    caption: {
      zh: '植物',
      en: 'Plants',
    },
  },
  {
    id: 'grow-P5',
    round: 'grow',
    objectives: ['P01'],
    ask: {
      zh: '把一枝白色的花插进红色的水里，过了一天花瓣变红了。这说明了什么？',
      en: 'A white flower is placed in red-coloured water. A day later its petals turn red. What does this show?',
    },
    options: [
      {
        zh: '茎把水分往上运送',
        en: 'The stem carries water upwards',
      },
      {
        zh: '花瓣能制造养分',
        en: 'The petals make food',
      },
      {
        zh: '根能吸收阳光',
        en: 'The roots take in sunlight',
      },
      {
        zh: '叶子能吸收水分',
        en: 'The leaves take in water',
      },
    ],
    why: {
      zh: '有颜色的水沿着茎里的管道被运到花瓣。',
      en: 'The coloured water was carried up through tubes in the stem to the petals.',
    },
    caption: {
      zh: '植物',
      en: 'Plants',
    },
  },
];

export function diagram(art: Art) {
  // The question opens with the finale's sprites resident. The diagram
  // uses that leaf on a simple plant with one stem.
  const p = sprout({ ...levels[0], starter: false, leaf: levels.at(-1)!.leaf });
  function stroke(x: number, y: number, dx: number, dy: number) {
    begin(p, { x, y });
    for (let i = 1; i <= 45; i++) {
      move(p, { x: x + (dx * i) / 45, y: y + (dy * i) / 45 });
      step(p);
    }
    release(p);
    for (let i = 0; i < 55; i++) step(p);
  }
  stroke(-10, 47, -92, 78);
  stroke(4, -72, 118, -28);
  const canvas = document.createElement('canvas');
  canvas.width = 752;
  canvas.height = 518;
  const c = canvas.getContext('2d')!;
  c.setTransform(1.62, 0, 0, 1.62, 366, 271);
  c.fillStyle = '#628981';
  c.fillRect(-226, -168, 470, 325);
  art.draw(c, 'soil', -245, 0);
  art.draw(c, 'grass', -245, 0);
  paint(c, art, p, true);
  for (const [name, x, y, ax, ay] of [
    ['X', 170, -123, 81, -103],
    ['Y', -145, -63, -4, -41],
    ['Z', -179, 96, -75, 101],
  ] as const) {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(ax, ay);
    c.strokeStyle = '#fffce1';
    c.lineWidth = 2.8;
    c.stroke();
    c.fillStyle = '#fffbea';
    c.beginPath();
    c.arc(x, y, 22, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#132e30';
    c.font = 'bold 27px system-ui,sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(name, x, y + 0.5);
  }
  return canvas;
}
