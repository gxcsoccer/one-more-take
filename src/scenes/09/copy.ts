import { lang } from '../../i18n';
import { complete, storm, type Miss, type Board, type Frame, type Level, type Slot } from './model';
import { ready, type Care, type CareFrame, type CareMiss, type Note, type Target, type Day } from './care';
import type { Item } from './layout';

export const say = (zh: string, en: string) => (lang === 'zh' ? zh : en);
const names: Record<Item, [string, string]> = {
  skate: ['小轮车', 'Wheels'],
  cup: ['吸盘', 'Suction'],
  sponge: ['海绵', 'Sponge'],
  roots: ['根', 'Roots'],
  shallow: ['短根', 'Short roots'],
  steel: ['钢柱', 'Steel'],
  stem: ['茎', 'Stem'],
  hose: ['软管', 'Hose'],
  short: ['矮茎', 'Short stem'],
  plastic: ['塑料叶', 'Plastic'],
  leaves: ['绿叶', 'Leaves'],
  fan: ['金扇', 'Gold fans'],
  small: ['小叶', 'Small leaves'],
  can: ['水壶', 'Watering can'],
  lamp: ['灯', 'Lamp'],
  screen: ['挡风板', 'Wind screen'],
};
export function name(id: Item, n: Level) {
  if (n >= 4) {
    if (id === 'roots') return say('深根', 'Deep roots');
    if (id === 'stem') return say('高茎', 'Tall stem');
    if (id === 'leaves') return say('大叶', 'Big leaves');
  }
  return say(...names[id]);
}
export const title = (n: Level) =>
  [
    say('大风来了！', 'Hold on tight!'),
    say('花头别掉！', 'Heads up!'),
    say('开花特写', 'Bloom on cue'),
    say('风开到最大！', 'Full blast!'),
    say('棚下的影子', 'In the shade'),
    say('干巴巴的土', 'Parched soil'),
    say('明星亲自上！', 'The star steps in!'),
  ][n - 1];
export const place = (s: Slot) =>
  s === 'foot' ? say('底座', 'Base') : s === 'trunk' ? say('中间', 'Middle') : say('两侧', 'Sides');
export const target = (s: Target) =>
  ({
    face: say('脸', 'Face'),
    floor: say('地面', 'Floor'),
    off: say('关灯', 'Off'),
    leaf: say('叶片', 'Leaf'),
    soil: say('盆土', 'Pot'),
    left: say('左边', 'Left'),
    right: say('右边', 'Right'),
  })[s];
export const date = (n: number) => (n === 4 ? say('几天后', 'Days later') : say('第 ' + n + ' 天', 'Day ' + n));
export const other = (more: boolean) => (more ? say('还有别的地方也不对。', ' Something else went wrong too.') : '');
export type Slip = 'empty' | 'wrong';

function outcome(b: Board, f: Frame) {
  switch (f.entry.verdict) {
    case 'loose':
      return say('海绵湿透了，却没抓住土。替身飞了！', 'The sponge got wet but lost its grip. Off it flew!');
    case 'toppled':
      return say('风吹到高处，整棵被掀翻了！', 'The gust caught the top and tipped the whole double over!');
    case 'sail':
      return say('两边兜住风，像张帆一样飞走了！', 'The sides caught the wind like a sail. Away it flew!');
    case 'sealed':
      if (b.level === 6)
        return say(
          '站稳了，水却被挡在外面。几天后，叶子蔫了。',
          'It stood firm, but water stayed outside. Days later the leaves wilted.'
        );
      return say('吸盘站稳了。好几天没喝到水，叶子蔫了。', 'The cup held. After days without water the top wilted.');
    case 'stranded':
      return say(
        '下面的土还湿着，水却没进去。过了几天，叶子蔫了。',
        'Damp soil below, but no water got in. Days later the leaves wilted.'
      );
    case 'blocked':
      if (b.level === 6)
        return say('水进来了，却停在半路，花头蔫了。', 'Water got in but stopped partway up. The top wilted.');
      return say('钢柱撑住了花头，水却停在钢柱底下。', 'The pole held the head up. Water stopped at the steel.');
    case 'floppy':
      return say(
        '水流到了软管顶端，可软管撑不住叶片和花苞。',
        'Water reached the end of the hose. It could not support the leaves and bud.'
      );
    case 'covered':
      return say('好几天照不到光，叶子做不出足够的食物。', 'Days in the shade. The leaves could not make enough food.');
    case 'counterfeit':
      return say('塑料叶看着绿，却没做出食物。', 'The plastic looked green, but made no food.');
    case 'shiny':
      return say('金扇闪闪发亮，花苞却没等到食物。', 'The fans glittered. No food reached the bud.');
    case 'bloom':
      return [
        say('根抓牢了土，还从土里吸收水和矿物质。', 'Roots anchor the plant and absorb water and minerals from soil.'),
        say(
          '茎撑起花和叶，向上送水，也把食物送去花苞和根。',
          'The stem supports the top, carries water up and takes food to buds and roots.'
        ),
        say(
          '绿叶利用光、水和空气里的二氧化碳制造食物。',
          'Green leaves use light, water and carbon dioxide from air to make food.'
        ),
        say('这次身子矮，叶子小，短根也抓稳了！', 'Low and small, this double held on even with short roots!'),
        say(
          '高茎把叶子举到亮处，深根让替身站稳。',
          'The tall stem lifted the leaves into the light. Deep roots held it steady.'
        ),
        say('上面的土干了，根还从下层湿土里吸到了水！', 'Dry at the top! The roots reached water in the damp soil below.'),
      ][b.level - 1];
  }
}

export function line(b: Board, f?: Frame, miss?: Slip) {
  if (f?.phase === 'result') return outcome(b, f) + other(f.entry.more);
  if (f) {
    if (f.phase === 'wind' || !f.entry.held)
      return storm(b.level)
        ? say('这阵风能把它连根拔起吗？', 'Will this gust pull the whole thing out?')
        : say('看！风吹到花头了！', 'Watch the wind hit the bud!');
    if (f.phase === 'day' || f.lesson !== 'crown') {
      if (!f.entry.absorbed) return say('水到哪儿停下了？', 'Where did the water stop?');
      if (!f.entry.supported) return say('头歪了，水还在走吗？', 'The head flopped. Is water still moving?');
      return say('水里的小点是矿物质。', 'Those specks in the water are minerals.');
    }
    if (f.food > 0.24) return say('食物从叶片出发，送到哪里？', 'Where does the food go from the leaves?');
    if (!f.entry.lit) return say('光落在了哪里？', 'Where does the light fall?');
    return say('看，空气里的二氧化碳！', 'Here comes carbon dioxide from the air!');
  }
  if (miss === 'empty') return say('替身还没装好。把零件拖到空位里。', 'There’s a gap. Drag a part into it.');
  if (miss === 'wrong') return say('这个零件不是装在这里的。', 'That part belongs somewhere else.');
  if (b.level === 5)
    return say(
      '刚才的替身进棚了。它还能开花吗？可以换零件。',
      'Your double is under the awning. Will it bloom? Try it or swap parts.'
    );
  if (complete(b)) return say('装好了！可以换零件，准备好了就开拍。', 'Ready! You can swap parts or tap Action.');
  return [
    say('明星怕风！把底座拖进土里，让替身上。', 'Our star hates wind! Drag a base into the soil for the double.'),
    say('别让花头掉出镜头！', 'Keep the head in the shot!'),
    say('让花苞等到食物，拍一朵大花！', 'Get food to the bud for a big bloom!'),
    say(
      '浅箱里已经种好了。装好中间和两侧，让它站稳！',
      'It’s planted in a shallow box. Fit the middle and sides to hold it steady.'
    ),
    '',
    say('这箱土晒干了？找找水在哪儿，装好底座和中间。', 'Dry soil? Spot the water. Fit a base and a middle.'),
  ][b.level - 1];
}

export function aside(n: Level, f?: Frame) {
  if (f?.phase === 'result' || f?.phase === 'react') {
    switch (f.entry.verdict) {
      case 'loose':
        return say('谁把我替身吹跑了！', 'My double flew away!');
      case 'toppled':
      case 'sail':
        return say('我的发型！', 'My hair!');
      case 'sealed':
        return say('底下湿，上面干？', 'Wet below, dry above?');
      case 'stranded':
        return say('还差这么一点！', 'Just out of reach!');
      case 'blocked':
        return say('咦，水呢？', 'Where’s the water?');
      case 'floppy':
        return say('头别歪呀！', 'Mind the head!');
      case 'shiny':
        return say('刺眼！花呢？', 'So shiny! No flower?');
      case 'counterfeit':
        return say('连我都看走眼了！', 'Fooled me too!');
      case 'covered':
        return say('照不到呀！', 'In the shade!');
      case 'bloom':
        return n === 4
          ? say('好吧，算你红！', 'Fine. You’re the star!')
          : n === 1 || n === 5
            ? say('我可是一整棵\n长出来的！', 'I grew all in\none piece!')
            : n === 6
              ? say('特写该轮到我啦！', 'My close-up next!')
              : say('嗬！抢我镜头！', 'Hey! That’s my shot!');
    }
  }
  if (f) return '';
  return [
    say('别吹乱我的发型！\n替身上！', 'Not my hair!\nSend my double!'),
    say('轮到我美了！', 'My best angle!'),
    say('我要真花！', 'Real flowers, please!'),
    say('风机开到最大啦！', 'Full blast!'),
    say('灯移不动呀。', 'The lamp is stuck.'),
    say('这儿可真晒！', 'It’s hot out here!'),
  ][n - 1];
}

export function call(f?: Frame | CareFrame) {
  if (!f || f.phase === 'result') return '';
  if (f.kind === 'care') {
    if (f.phase === 'wind') return say('起风！', 'Wind!');
    return '';
  }
  return f.phase === 'wind' ? (storm(f.entry.level) ? say('最大档！', 'Full blast!') : say('大风！', 'Wind!')) : '';
}

export function careLine(c: Care, f?: CareFrame, miss?: Slip, selected?: Item) {
  if (f?.phase === 'result') {
    const { verdict, more, notes } = f.entry;
    const add = other(more);
    if (verdict === 'parched') {
      if (f.note.recovering)
        return (
          say(
            '前两天土都干着。刚喝到水，还在慢慢恢复。',
            'Two dry days. A drink now helps, but our star is still recovering.'
          ) + add
        );
      if (notes.some(n => n.water === 'runoff'))
        return (
          say(
            '水顺着叶尖落到盆外，土连着干了两天。',
            'Water ran off the leaf past the pot. The soil stayed dry for days.'
          ) + add
        );
      return say('土连着干了好几天，花头垂下来了。', 'After days of dry soil the head drooped.') + add;
    }
    if (verdict === 'dark')
      return (
        say('进棚后叶子一直没照到光，颜色都淡了。', 'No light reached the leaves in the shed. Their colour faded.') + add
      );
    if (verdict === 'gust') return say('风直接吹到了花，发型全乱了！', 'The gust hit the flower. What a hairdo!');
    return say(
      '水进了土，叶片照到了光，大风也被挡住了！',
      'Water in the soil, light on leaves, and shelter from the wind!'
    );
  }
  if (f) {
    if (f.phase === 'bow') return say('两位替身，一起谢幕！', 'Doubles, take a bow with our star!');
    if (f.phase === 'react') return say('准备好拍特写了吗？', 'Ready for the close-up?');
    if (f.phase === 'wind') return say('风先吹到谁？', 'Who gets hit first?');
    if (f.day === 1) return say('水落到哪里了？', 'Where did the water land?');
    if (f.day === 2) return say('搬进棚了，叶片照得到光吗？', 'In the shed now. Does light reach the leaves?');
    return say('第三天，看看土和叶片。', 'Day three. Check the soil and leaves.');
  }
  if (miss === 'wrong') return say('没放上。拖到虚线框里，再松手。', 'Missed. Let go inside a dotted outline.');
  if (selected === 'screen')
    return say('选一边放挡风板。拖回托盘就能收起。', 'Pick a side for the screen. Drag it back to put it away.');
  if (selected === 'lamp')
    return say('想让灯照哪里？也可以关灯。', 'Where should the light fall? You can turn it off too.');
  if (selected === 'can') return say('水浇在哪里？拖回托盘就能收起。', 'Water where? Drag it back to put it away.');
  if (ready(c))
    return say('三天都排好了！可以再改，或一次拍完。', 'Three days planned! Make changes or film all three at once.');
  if (!c.scheduled.some(Boolean))
    return say(
      '真花上场！点日卡，拖道具。安排好三天，拍一张特写。',
      'Tap a day, drag your tools. Plan all three days for the star’s close-up.'
    );
  return say(
    '点日卡安排另一天。用不上道具可以选「今天不用」。',
    'Tap another day. If you need no tools, choose “None today”.'
  );
}
export function forecast(day: Day) {
  return [say('晴窗', 'Sunny window'), say('进暗棚', 'Dark shed'), say('棚里起风', 'Wind in shed')][day - 1];
}
export function listPlan(c: Care, d: Day) {
  if (!c.scheduled[d - 1]) return say('待安排', 'Tap to plan');
  const { can, lamp, screen } = c.plan[d - 1];
  const brief = (kind: Target) =>
    ({
      soil: say('土', 'soil'),
      leaf: say('叶', 'leaf'),
      floor: say('地', 'floor'),
      face: say('脸', 'face'),
      left: say('左', 'left'),
      right: say('右', 'right'),
      off: say('关', 'off'),
    })[kind];
  return (
    [
      can && say('水', 'Can') + '→' + brief(can),
      lamp && say('灯', 'Light') + '→' + brief(lamp),
      screen && say('屏', 'Screen') + '→' + brief(screen),
    ]
      .filter(Boolean)
      .join('  ') || say('不用道具', 'No tools')
  );
}
export function diary(n: Note) {
  const water = {
    soil: say('浇进土', 'Soaked'),
    runoff: say('流到盆外', 'Runoff'),
    floor: say('浇在地上', 'Floor'),
    none: say('没浇', 'No water'),
  }[n.water];
  const light = {
    pot: say('照盆', 'Pot lit'),
    window: say('窗光', 'Sun'),
    leaf: say('照叶', 'Leaf lit'),
    face: say('照脸', 'Face lit'),
    off: say('背光', 'Shade'),
  }[n.light];
  const mood = n.recovering
    ? say('恢复中', 'Recovering')
    : n.dry >= 2
      ? say('垂头', 'Droop')
      : n.dim > 1
        ? say('变淡', 'Pale')
        : n.dim
          ? say('歪头', 'Leaning')
          : n.wet
            ? say('土湿', 'Damp')
            : say('土干', 'Dry');
  const gust = n.wind === 'calm' ? '' : n.wind === 'exposed' ? say(' · 吹乱', ' · Blown') : say(' · 挡住', ' · Safe');
  return date(n.day) + ' · ' + water + ' / ' + light + ' / ' + mood + gust;
}
export function starLine(c: Care, f?: CareFrame) {
  if (f?.phase === 'result') {
    if (f.entry.passed) return say('下次还找你！', 'You’re hired!');
    if (f.entry.verdict === 'gust') return say('发型！', 'My hair!');
    if (f.entry.verdict === 'dark') return say('我褪色了？', 'I faded?');
    return f.note.recovering ? say('再等一会儿…', 'Give me time…') : say('渴呀…', 'Thirsty…');
  }
  if (f) return f.entry.passed && f.close > 0.22 ? say('镜头全是我的！', 'All mine!') : '';
  return [say('轮到我啦！', 'My turn!'), say('窗户去哪了？', 'Where’s the sun?'), say('发型可别乱！', 'Mind my hair!')][
    c.day - 1
  ];
}
export type Blooper = Miss | CareMiss;
const jokes: Record<Blooper, [string, string]> = {
  loose: ['海绵起飞', 'Flying sponge'],
  sealed: ['滴水不进', 'Watertight'],
  floppy: ['软趴趴', 'Flop!'],
  blocked: ['此路不通', 'Dead end'],
  shiny: ['金光闪闪', 'All glitter'],
  counterfeit: ['弹回来了', 'Bounce!'],
  toppled: ['高空翻车', 'Top over heels'],
  sail: ['乘风远航', 'Set sail!'],
  covered: ['躲猫猫', 'Hiding'],
  stranded: ['差一点点', 'So close'],
  parched: ['垂头丧气', 'Heads down'],
  dark: ['褪色明星', 'Fade out'],
  gust: ['爆炸头', 'Bad hair day'],
};
export const bloopers = Object.keys(jokes) as Blooper[];
export const joke = (key: Blooper) => say(...jokes[key]);
