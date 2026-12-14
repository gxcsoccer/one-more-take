import { lang } from '../../i18n';
import { complete, storm, type Miss, type Board, type Frame, type Level, type Slot } from './model';
import { owner, ready, type Care, type CareFrame, type CareMiss, type Note, type Target, type Day } from './care';
import { isTool, type Item } from './layout';

export const say = (zh: string, en: string) => (lang === 'zh' ? zh : en);
const names: Record<Item, [string, string]> = {
  bolt: ['铁座', 'Bolted base'],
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
    say('屋顶风暴', 'Rooftop storm'),
    say('明星亲自上！', 'The star steps in!'),
  ][n - 1];
export const place = (s: Slot) =>
  s === 'foot' ? say('脚', 'Feet') : s === 'trunk' ? say('身子', 'Body') : say('叶子', 'Leaves');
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
      return f.entry.roof
        ? say(
            '根抓牢了，大叶子却兜住了风，把身子扯弯了！',
            'The roots held. The broad leaves caught the gust and bent the double!'
          )
        : say('大叶子兜住风，像帆一样带着替身飞走了！', 'The big leaves caught the wind like a sail. Away it flew!');
    case 'buckled':
      return say(
        '根还抓着土！屋顶风太猛，把高高的身子吹弯了。',
        'The roots held on! The rooftop gale bent the tall double.'
      );
    case 'sealed':
      return say('吸盘站稳了。好几天没喝到水，叶子蔫了。', 'The cup held. After days without water the leaves wilted.');
    case 'stranded':
      return say(
        '湿土在下面，短根够不到。几天后，叶子蔫了。',
        'The short roots missed the damp soil. Days later the leaves wilted.'
      );
    case 'blocked':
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
          '绿叶利用光、水和空气里的二氧化碳制造食物。叶子还放出氧气。',
          'Green leaves use light, water and carbon dioxide to make food. They also release oxygen.'
        ),
        say('这次身子矮，叶子小，短根也抓稳了！', 'Low and small, this double held on even with short roots!'),
        say(
          '高茎把叶子举到亮处，深根让替身站稳。',
          'The tall stem lifted the leaves into the light. Deep roots held it steady.'
        ),
        say(
          '深根够到湿土，身子矮、叶子小，这回扛住了屋顶的风！',
          'Deep roots reached water. Low and small, this double rode out the rooftop gale!'
        ),
      ][b.level - 1];
  }
}

export function line(b: Board, f?: Frame, miss?: Slip, firstRoot = false) {
  if (f?.phase === 'result') return outcome(b, f) + other(f.entry.more);
  if (f) {
    if (f.trial === 'wind')
      return f.entry.roof
        ? say('屋顶没了棚子，这阵风会吹到哪里？', 'No awning here. Where will the rooftop gust hit?')
        : storm(b.level)
          ? say('这阵风能把它连根拔起吗？', 'Will this gust pull the whole thing out?')
          : say('风吹到花头了，替身站得住吗？', 'Wind on the bud! Will the double stand firm?');
    if (f.trial === 'day') {
      if (f.entry.roof) return say('土面裂开了，水从哪里来？', 'Cracks on top! Where can it get water?');
      if (!f.entry.carried)
        return say('跟着蓝色水滴，看看水在哪里停下。', 'Follow the blue drops. Where does the water stop?');
      if (!f.entry.supported) return say('头歪了，水还在走吗？', 'The head flopped. Is water still moving?');
      if (firstRoot && b.level === 1)
        return say('根在吸水。水里的小点是矿物质。', 'The roots take in water. Those specks in it are minerals.');
      return say('跟着蓝色水滴，看看水能不能送到叶子。', 'Follow the blue drops. Do they reach the leaves?');
    }
    if (!f.entry.lit) return say('有水，也有空气。光落在了哪里？', 'There is water and air. Where does the light fall?');
    if (b.level === 3 || b.level === 1)
      return say(
        '水、光和空气里的二氧化碳到了，能做出食物吗？',
        'Water, light and carbon dioxide from the air. Will we see food?'
      );
    return say('金色是食物。它从叶子出发，送到哪里？', 'Gold means food. Where does it go from the leaves?');
  }
  if (miss === 'empty') return say('替身还没装好。把零件拖到空位里。', 'There’s a gap. Drag a part into it.');
  if (miss === 'wrong') return say('换个位置，再放一次。', 'Try fitting it somewhere else.');
  if (b.level === 5)
    return say(
      '刚才的替身进棚了。它还能开花吗？可以换零件。',
      'Your double is under the awning. Will it bloom? Try it or swap parts.'
    );
  if (b.level === 6)
    return say(
      '同一株上了屋顶。风更猛，水藏在深处。还能开花吗？',
      'Same double, open roof! Stronger wind, water deep down. Will it bloom?'
    );
  if (complete(b)) return say('装好啦！可以换零件，准备好了就开拍。', 'Ready! You can swap parts or tap Action.');
  return [
    say(
      '明星怕风！拖一双脚到土里，让替身站稳、喝水、开花！',
      'Drag feet into the soil. Can your double stand, drink and bloom?'
    ),
    say('给替身装个身子，撑起花头，也要把水往上送！', 'Fit a body to hold up the head and carry water up.'),
    say('装上叶子，给花苞做出食物！', 'Fit leaves that can make food for the bud!'),
    say('浅箱里已经种好了。装上身子和叶子，迎接大风！', 'Planted in a shallow box. Fit a body and leaves for the gale!'),
  ][b.level - 1];
}
export function demoLine(step: number) {
  return (
    [
      say('第一关，大风！瞧，铁座站得稳稳的。', 'First, wind! The bolted base holds firm.'),
      say('第二关，送水！水进不了铁座。', 'Next, water! It can’t get through the base.'),
      say('第三关，开花！几天都没喝到水，花没开。', 'Finally, a bloom? Days without water. No flower!'),
    ][step] ?? say('看导演装替身，拍三关！', 'Watch the director fit a part and film three tests.')
  );
}

export function aside(n: Level, f?: Frame) {
  if (f?.phase === 'result' || f?.phase === 'react') {
    switch (f.entry.verdict) {
      case 'loose':
        return say('谁把我替身吹跑了！', 'My double flew away!');
      case 'buckled':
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
    say('屋顶风好大！', 'It’s wild up here!'),
  ][n - 1];
}

export function call(f?: Frame | CareFrame) {
  if (!f || f.phase === 'result') return '';
  if (f.kind === 'care') {
    if (f.phase === 'wind') return say('起风！', 'Wind!');
    return '';
  }
  if (f.lens > 0.1 || f.phase === 'react') return '';
  return f.trial === 'wind'
    ? storm(f.entry.level)
      ? say('最大档！', 'Full blast!')
      : say('大风！', 'Wind!')
    : f.trial === 'day'
      ? say('送水！', 'Water!')
      : say('开花！', 'Bloom!');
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
          say('水顺着叶尖落到盆外，盆土一直干着。', 'Water ran off the leaf past the pot. The soil stayed dry for days.') +
          add
        );
      if (f.entry.spill)
        return (
          say(
            '水全浇在地上了。导演滑了一跤，花也没喝到水！',
            'The duck slipped in the puddle. None of that water reached the plant!'
          ) + add
        );
      return say('土连着干了好几天，花头垂下来了。', 'After days of dry soil the head drooped.') + add;
    }
    if (verdict === 'dark')
      return (
        say('进棚后叶子一直没照到光，颜色都淡了。', 'No light reached the leaves in the shed. Their colour faded.') + add
      );
    if (verdict === 'gust') return say('风直接吹到了花，发型全乱了！', 'The gust hit the flower. What a hairdo!');
    const lit = notes.find(n => n.light === 'leaf')!.day;
    return say(
      '土保湿了两天，第 ' + lit + ' 天灯照到了叶子。风也挡住啦！',
      'Damp soil for two days. Light on the leaves on day ' + lit + '. Wind blocked!'
    );
  }
  if (f) {
    if (f.phase === 'bow' || f.phase === 'react')
      return f.entry.passed
        ? say('替身和明星，一起谢幕！', 'Doubles, take a bow with our star!')
        : say('拍特写啦，明星怎么样了？', 'Time for a close-up. How does our star look?');
    if (f.note.recovering) return say('水终于来了。看看叶子能抬起多少。', 'Water at last. How far do the leaves lift?');
    if (f.day === 1) return say('太阳照着叶子。留意土的颜色。', 'Sun on the leaves. Watch the colour of the soil.');
    if (f.day === 2) return say('进了暗棚，叶子还能照到光吗？', 'Inside the shed, does light reach the leaves?');
    return say('最后一天起风了。风先吹到谁？', 'A gust on the last day! Who gets hit first?');
  }
  if (miss === 'wrong') return say('没放上。拖到虚线框里，再松手。', 'Missed. Let go inside a dotted outline.');
  if (selected && isTool(selected)) {
    const from = owner(c, selected);
    if (from && from !== c.day)
      return say(
        '这件道具在第 ' + from + ' 天用过。放在这里，就移到第 ' + c.day + ' 天。',
        'Set for day ' + from + '. Place it here to move it to day ' + c.day + '.'
      );
  }
  if (selected === 'screen')
    return say('选一边放挡风板。拖回托盘就能收起。', 'Pick a side for the screen. Drag it back to put it away.');
  if (selected === 'lamp')
    return say('想让灯照哪里？也可以关灯。', 'Where should the light fall? You can turn it off too.');
  if (selected === 'can') return say('水浇在哪里？拖回托盘就能收起。', 'Water where? Drag it back to put it away.');
  if (ready(c))
    return say('三天都排好了！可以再改，或一次拍完。', 'Three days planned! Make changes or film all three at once.');
  if (miss === 'empty')
    return say('三天都要安排。没道具的那天点「今天不用」。', 'Plan every day. Pick “None today” for an empty day.');
  return say(
    '点日卡，拖道具。每件只能用一次，同一天能放好几件。',
    'Tap a day. Drag each tool once. Several can share a day.'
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
    soil: say('浇湿了盆土', 'Soil watered'),
    runoff: say('水流到盆外', 'Water missed the pot'),
    floor: say('水落在地上', 'Water hit the floor'),
    none: n.wet ? say('土还是湿的', 'Soil still damp') : say('盆土干着', 'Soil dry'),
  }[n.water];
  const light = {
    pot: say('灯照着盆，叶子在暗处', 'Pot lit, leaves in shade'),
    window: say('阳光照着叶子', 'Sun on the leaves'),
    leaf: say('灯照着叶子', 'Lamp on the leaves'),
    face: say('灯照着脸，叶子在暗处', 'Face lit, leaves in shade'),
    off: say('叶子在暗处', 'Leaves in shade'),
  }[n.light];
  const change = n.recovering
    ? say('叶子抬起一点', 'Leaves lifting')
    : n.dry >= 2
      ? say('花头垂下了', 'Head drooped')
      : n.dim > 1
        ? say('叶子变淡了', 'Leaves paler')
        : n.day === 2 && n.water === 'soil'
          ? say('叶子抬起来了', 'Leaves lifted')
          : '';
  const gust =
    n.wind === 'calm'
      ? ''
      : n.wind === 'exposed'
        ? say('风吹乱了花瓣', 'Petals blown about')
        : say('挡住了风', 'Wind blocked');
  return [date(n.day), water, light, change, gust].filter(Boolean).join(' · ');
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
export type Blooper = Miss | CareMiss | 'slip';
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
  buckled: ['弯腰谢幕', 'A deep bow'],
  stranded: ['差一点点', 'So close'],
  slip: ['导演滑倒啦', 'Duck on ice'],
  parched: ['垂头丧气', 'Heads down'],
  dark: ['褪色明星', 'Fade out'],
  gust: ['爆炸头', 'Bad hair day'],
};
export const bloopers = Object.keys(jokes) as Blooper[];
export const joke = (key: Blooper) => say(...jokes[key]);
