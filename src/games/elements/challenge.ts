import type { Question } from '../../kit/quiz';
import { Elements, M } from '../../sim/elements';

// Display order is shuffled by the shared challenge panel. The original
// index remains stable in the saved first attempt across both languages.
export const questions: Record<'heat' | 'matter', Question[]> = {
  heat: [
    {
      id: 'heat-T1',
      round: 'heat',
      objectives: ['T01'],
      ask: {
        zh: '下面哪一个不是热源？',
        en: 'Which of these is not a source of heat?',
      },
      options: [
        {
          zh: '毯子',
          en: 'A blanket',
        },
        {
          zh: '太阳',
          en: 'The Sun',
        },
        {
          zh: '点着的蜡烛',
          en: 'A lit candle',
        },
        {
          zh: '通电的电炉',
          en: 'A switched-on electric stove',
        },
      ],
      nudge: { zh: '想一想，哪样东西自己会发热？', en: 'Think about which things give off heat of their own.' },
      why: {
        zh: '毯子自己不发热，它只是让热不容易散走。',
        en: 'A blanket slows heat transfer. It does not generate heat.',
      },
      caption: {
        zh: '热',
        en: 'Heat',
      },
    },
    {
      id: 'heat-T2',
      round: 'heat',
      objectives: ['T02'],
      ask: {
        zh: '一小杯 80°C 的热茶和一大桶 40°C 的温水都冷却到 20°C，哪一句是对的？',
        en: 'A small cup of tea at 80°C and a large pail of water at 40°C both cool to 20°C. Which statement is correct?',
      },
      options: [
        {
          zh: '茶的起始温度更高，但一桶水放出的热更多',
          en: 'The tea starts hotter, but the pail of water gives out more heat',
        },
        {
          zh: '茶的起始温度更高，所以放出的热也更多',
          en: 'The tea starts hotter, so it gives out more heat',
        },
        {
          zh: '两者起始温度一样',
          en: 'Both start at the same temperature',
        },
        {
          zh: '水的起始温度更高',
          en: 'The water starts hotter',
        },
      ],
      nudge: {
        zh: '先比起始温度，再比一比两边的液体有多少。',
        en: 'Compare the starting temperatures and the amounts of liquid.',
      },
      why: {
        zh: '温度表示冷热程度。冷却到相同温度时，大量温水可以比一小杯热茶放出更多的热。',
        en: 'Temperature tells how hot something is. When both cool to the same temperature, a large amount of warm water can give out more heat than a small cup of hot tea.',
      },
      caption: {
        zh: '热',
        en: 'Heat',
      },
    },
    {
      id: 'heat-T3',
      round: 'heat',
      objectives: ['T03'],
      ask: {
        zh: '把一个冷的金属勺放进热汤里。热怎样传递？到什么时候为止？',
        en: 'A cold metal spoon is put into hot soup. How does heat flow, and until when?',
      },
      options: [
        {
          zh: '从汤传到勺，直到两者温度相同',
          en: 'From the soup to the spoon, until both are at the same temperature',
        },
        {
          zh: '从勺传到汤，直到两者温度相同',
          en: 'From the spoon to the soup, until both are at the same temperature',
        },
        {
          zh: '从汤传到勺，直到汤变冷',
          en: 'From the soup to the spoon, until the soup is cold',
        },
        {
          zh: '冷从勺传到汤',
          en: 'Coldness flows from the spoon to the soup',
        },
      ],
      nudge: {
        zh: '回想把冷热水混在一起时，两个温度计的读数怎样变化。',
        en: 'Think about how the two readings changed when you mixed hot and cold water.',
      },
      why: {
        zh: '热从较热的物体传到较冷的物体，直到温度相同。',
        en: 'Heat flows from a hotter object to a colder one until both reach the same temperature.',
      },
      caption: {
        zh: '热',
        en: 'Heat',
      },
    },
    {
      id: 'heat-T4',
      round: 'heat',
      objectives: ['T07'],
      ask: {
        zh: '锅是金属做的，锅柄常用塑料或木头做。为什么？',
        en: 'A pot is made of metal, but its handle is often made of plastic or wood. Why?',
      },
      options: [
        {
          zh: '金属传热快，塑料和木头传热慢',
          en: 'Metal is a good conductor of heat and plastic and wood are poor conductors',
        },
        {
          zh: '金属传热慢，塑料和木头传热快',
          en: 'Metal is a poor conductor of heat and plastic and wood are good conductors',
        },
        {
          zh: '塑料和木头比金属结实',
          en: 'Plastic and wood are stronger than metal',
        },
        {
          zh: '塑料和木头会自己发热',
          en: 'Plastic and wood give out heat',
        },
      ],
      nudge: {
        zh: '回想用不同材料连接火和冰时，冰块融化的快慢。',
        en: 'Remember how fast the ice melted with each material in the gap.',
      },
      why: {
        zh: '金属是良导热体，让食物很快变热，塑料和木头是不良导热体，手握着不烫。',
        en: 'Metal conducts heat well, so the food heats up quickly. Plastic and wood conduct heat poorly, so the handle stays cooler.',
      },
      caption: {
        zh: '热',
        en: 'Heat',
      },
    },
    {
      id: 'heat-T5',
      round: 'heat',
      objectives: ['T05'],
      ask: {
        zh: '玻璃罐上的金属盖拧得太紧，打不开。用热水冲一冲盖子就容易打开了，因为金属盖……',
        en: 'A metal lid is stuck tight on a glass jar. After hot water is poured over the lid it opens easily, because the lid…',
      },
      options: [
        {
          zh: '吸收热后膨胀了一点',
          en: 'gained heat and expanded slightly',
        },
        {
          zh: '吸收热后收缩了一点',
          en: 'gained heat and contracted slightly',
        },
        {
          zh: '放出热后膨胀了一点',
          en: 'lost heat and expanded slightly',
        },
        {
          zh: '被热水融化了',
          en: 'was melted by the hot water',
        },
      ],
      nudge: {
        zh: '回想加热金属环前后，小球通过圆孔时有什么变化。',
        en: 'Think about what happened at the ring when you heated it.',
      },
      why: {
        zh: '大多数物体受热时会膨胀，冷却时会收缩。',
        en: 'Most things expand when they gain heat and contract when they lose heat.',
      },
      caption: {
        zh: '热',
        en: 'Heat',
      },
    },
    {
      id: 'heat-T6',
      round: 'heat',
      objectives: ['T06', 'I03'],
      ask: {
        zh: '一块冰被加热，温度变化如图。平的那一段发生了什么？',
        en: 'A block of ice is heated and its temperature is shown in the graph. What is happening during the flat part?',
      },
      options: [
        {
          zh: '冰正在融化成水',
          en: 'The ice is melting into water',
        },
        {
          zh: '水正在沸腾',
          en: 'The water is boiling',
        },
        {
          zh: '冰没有吸收热',
          en: 'The ice is not gaining heat',
        },
        {
          zh: '水正在结冰',
          en: 'The water is freezing',
        },
      ],
      nudge: { zh: '看看图中平的那段对应几摄氏度。', en: 'Read the temperature where the line goes flat.' },
      why: {
        zh: '冰在 0°C 融化，融化时仍在吸收热，但温度不变。',
        en: 'Ice melts at 0°C. It keeps gaining heat while melting, but its temperature stays the same.',
      },
      caption: {
        zh: '热',
        en: 'Heat',
      },
    },
  ],
  matter: [
    {
      id: 'matter-M1',
      round: 'matter',
      objectives: ['M01'],
      ask: {
        zh: '把倒扣的玻璃罩直直压进水里，罩内的纸船还是干的。这说明了什么？',
        en: 'A glass bell is pushed straight down into water, open end first. A paper boat inside stays dry. What does this show?',
      },
      options: [
        {
          zh: '空气占有空间',
          en: 'Air occupies space',
        },
        {
          zh: '玻璃罩里没有空气',
          en: 'There is no air inside the glass bell',
        },
        {
          zh: '倒扣的玻璃罩一入水就会装满水',
          en: 'An upside-down glass bell always fills with water straight away',
        },
        {
          zh: '纸船上的纸不会吸水',
          en: 'Paper cannot absorb water',
        },
      ],
      nudge: {
        zh: '比一比玻璃罩内外的水面，哪边更高？',
        en: 'Compare the water levels inside and outside the bell.',
      },
      why: {
        zh: '玻璃罩里的空气占着空间，水没有升到纸船那么高。',
        en: 'The trapped air takes up space, so the water stays below the paper boat.',
      },
      caption: {
        zh: '物质',
        en: 'Matter',
      },
    },
    {
      id: 'matter-M2',
      round: 'matter',
      objectives: ['M02'],
      ask: {
        zh: '把 200 毫升的水从杯子倒进一个花瓶。水的什么变了，什么没变？',
        en: '200 ml of water is poured from a cup into a vase. What changes and what stays the same?',
      },
      options: [
        {
          zh: '形状变了，体积没变',
          en: 'Its shape changes and its volume stays the same',
        },
        {
          zh: '形状和体积都变了',
          en: 'Both its shape and its volume change',
        },
        {
          zh: '形状没变，体积变了',
          en: 'Its shape stays the same and its volume changes',
        },
        {
          zh: '形状和体积都没变',
          en: 'Neither its shape nor its volume changes',
        },
      ],
      nudge: {
        zh: '回想换了几次容器后，量筒上的读数。',
        en: 'Remember the reading after you poured the same water through different containers.',
      },
      why: {
        zh: '液体没有固定的形状，但有固定的体积。',
        en: 'A liquid has no definite shape but has a definite volume.',
      },
      caption: {
        zh: '物质',
        en: 'Matter',
      },
    },
    {
      id: 'matter-M3',
      round: 'matter',
      objectives: ['M02'],
      ask: {
        zh: '下面哪一个既没有固定的形状，也没有固定的体积？',
        en: 'Which of these has no definite shape and no definite volume?',
      },
      options: [
        {
          zh: '房间里的空气',
          en: 'The air in a room',
        },
        {
          zh: '一块石头',
          en: 'A stone',
        },
        {
          zh: '杯子里的牛奶',
          en: 'The milk in a cup',
        },
        {
          zh: '一枚硬币',
          en: 'A coin',
        },
      ],
      nudge: {
        zh: '想想换个容器和用活塞压一压，分别会怎样。',
        en: 'Try two tests in your head. Change the container, then push down with a piston.',
      },
      why: {
        zh: '气体会充满整个容器，还可以被压缩。',
        en: 'A gas fills its whole container and can be compressed.',
      },
      caption: {
        zh: '物质',
        en: 'Matter',
      },
    },
    {
      id: 'matter-M4',
      round: 'matter',
      objectives: ['M02'],
      ask: {
        zh: '两个密封的圆筒，一个装满空气，一个装满水。分别往下压活塞，会怎样？',
        en: 'One sealed cylinder holds air and the other holds water. What happens when you push down on each piston?',
      },
      options: [
        {
          zh: '装空气的能推进去，装水的推不动',
          en: 'The one with air can be pushed in and the one with water cannot be pushed in',
        },
        {
          zh: '两个活塞都能推进去',
          en: 'Both can be pushed in',
        },
        {
          zh: '两个活塞都推不动',
          en: 'Neither can be pushed in',
        },
        {
          zh: '装水的能推进去，装空气的推不动',
          en: 'The one with water can be pushed in and the one with air cannot be pushed in',
        },
      ],
      nudge: {
        zh: '想一想，活塞要往下移动，筒里的物质需要发生什么变化？',
        en: 'What would have to happen to the space taken up by the contents for a piston to move down?',
      },
      why: {
        zh: '活塞能把空气压缩到更小的空间。实验里，水的体积一直是 160 毫升。',
        en: 'The piston squeezes the air into a smaller space. In this experiment the volume of water stays 160 ml.',
      },
      caption: {
        zh: '物质',
        en: 'Matter',
      },
    },
    {
      id: 'matter-M5',
      round: 'matter',
      objectives: ['M03'],
      ask: {
        zh: '要量出一块小石头的体积，应该用什么？',
        en: 'Which should be used to find the volume of a small stone?',
      },
      options: [
        {
          zh: '装了水的量筒',
          en: 'A measuring cylinder with water',
        },
        {
          zh: '天平',
          en: 'A balance',
        },
        {
          zh: '温度计',
          en: 'A thermometer',
        },
        {
          zh: '尺子',
          en: 'A ruler',
        },
      ],
      nudge: {
        zh: '石头的形状不规则。哪种量法能把它凸出和凹进的地方都算进去？',
        en: 'A stone has bumps and dents. How could you measure the space it takes up?',
      },
      why: {
        zh: '把石头完全浸入量筒的水中。读数从 180 毫升升到 200 毫升，增加的 20 毫升就是这块石头的体积。',
        en: 'Submerge the stone in a measuring cylinder of water. If the reading rises from 180 ml to 200 ml, the stone takes up 20 ml.',
      },
      caption: {
        zh: '物质',
        en: 'Matter',
      },
    },
    {
      id: 'matter-M6',
      round: 'matter',
      objectives: ['M01'],
      ask: {
        zh: '天平两边各放一个球，刚好平衡。给其中一个球打气，天平就向那一边倾斜。这说明了什么？',
        en: 'Two balls balance. When air is pumped into one ball, the balance tips towards it. What does this show?',
      },
      options: [
        {
          zh: '空气有质量',
          en: 'Air has mass',
        },
        {
          zh: '空气占有空间',
          en: 'Air occupies space',
        },
        {
          zh: '空气没有固定的形状',
          en: 'Air has no definite shape',
        },
        {
          zh: '球一定变大了',
          en: 'The ball must have grown larger',
        },
      ],
      nudge: {
        zh: '回想打气前后，天平两边的读数。',
        en: 'Compare the readings on both sides of the balance before and after pumping.',
      },
      why: {
        zh: '球的大小没变，打气后质量增加了，所以天平向它倾斜。增加的质量来自空气。',
        en: 'The ball stays the same size but has more mass after pumping. The balance tips because the extra air has mass.',
      },
      caption: {
        zh: '物质',
        en: 'Matter',
      },
    },
  ],
};

// Give a constant amount of heat each second. Cross the melting point
// with the same phase rule used by the boiler.
export function curve() {
  const f = new Elements(1, 1, M.Ice);
  f.put(0, M.Ice, -10);
  return Array.from({ length: 51 }, (_, i) => {
    if (i) f.heat(0, 1);
    return f.temperature[0];
  });
}
export function picture(q: Question) {
  if (q.id !== 'heat-T6') return;
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 520;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', '−10°C ↗ 0°C → 0°C ↗ 13°C');
  const c = canvas.getContext('2d')!;
  c.scale(2, 2);
  c.fillStyle = '#18374b';
  c.fillRect(0, 0, 400, 260);
  c.font = '600 17px system-ui, sans-serif';
  c.textAlign = 'right';
  c.textBaseline = 'middle';
  const x = (n: number) => 56 + 6 * n,
    y = (t: number) => 131 - 6.5 * t;
  c.fillStyle = '#edfaf8';
  c.fillText('°C', 44, 23);
  c.fillText('s', 382, 236);
  for (const n of [-10, 0, 10]) {
    c.fillText(String(n), 44, y(n));
    c.fillStyle = '#9dcadd55';
    c.fillRect(55, y(n), 304, 1);
    c.fillStyle = '#edfaf8';
  }
  c.textAlign = 'center';
  for (let i = 0; i <= 50; i += 10) {
    c.fillText(String(i), x(i), 236);
    c.fillRect(x(i), 211, 1.4, 6);
  }
  c.beginPath();
  c.moveTo(56, 23);
  c.lineTo(56, 211);
  c.lineTo(367, 211);
  c.strokeStyle = '#9dcadd';
  c.lineWidth = 2;
  c.stroke();
  c.beginPath();
  curve().forEach((t, i) => c.lineTo(x(i), y(t)));
  c.strokeStyle = '#ffdf79';
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.lineWidth = 4;
  c.stroke();
  return canvas;
}
