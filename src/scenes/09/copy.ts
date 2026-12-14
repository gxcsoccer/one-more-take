import { lang } from '../../i18n';
import { complete, green, storm, type Board, type Frame, type Level, type Slot } from './model';
import type { Care, CareFrame, Note, Target } from './care';
import type { Item } from './layout';

export const say = (zh: string, en: string) => (lang === 'zh' ? zh : en);
const names: Record<Item, [string, string]> = {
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
  ({ leaf: say('叶片', 'Leaf'), soil: say('盆土', 'Pot'), left: say('左边', 'Left'), right: say('右边', 'Right') })[s];
export const date = (n: number) => (n === 4 ? say('几天后', 'Days later') : say('第 ' + n + ' 天', 'Day ' + n));
export const other = (more: boolean) => (more ? say('还有别的地方也不对。', ' Something else went wrong too.') : '');
export type Slip = 'empty' | 'wrong';

function outcome(b: Board, f: Frame) {
  switch (f.entry.verdict) {
    case 'loose':
      return say('海绵湿透了，却没抓住土。替身飞了！', 'The sponge got wet but lost its grip. Off it flew!');
    case 'toppled':
      return say('风吹到高处，把这把短根拔了出来！', 'The wind caught the high top and pulled these short roots out!');
    case 'sail':
      return say('大叶兜住了风，这把短根没抓稳！', 'The big leaves caught the wind. Those short roots pulled free!');
    case 'sealed':
      return say('吸盘站稳了。好几天没喝到水，叶子蔫了。', 'The cup held. After days without water the top wilted.');
    case 'stranded':
      return say(
        '根尖碰不到下面的湿土。好几天没喝到水，叶子蔫了。',
        'The roots missed the damp soil. Days without water left the top limp.'
      );
    case 'blocked':
      return say('钢柱撑住了花头，水却停在钢柱底下。', 'The pole held the head up. Water stopped at the steel.');
    case 'floppy':
      return say(
        '水流到了软管顶端，可软管撑不住叶片和花苞。',
        'Water reached the end of the hose. It could not support the leaves and bud.'
      );
    case 'covered':
      if (f.entry.crown === 'fan')
        return say('好几天了，金扇还在棚子的阴影下。', 'Days passed. The fans stayed under the awning.');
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
        b.fit.foot === 'shallow'
          ? say('这次身子矮，叶子小，短根也抓稳了！', 'Low and small, this double held on even with short roots!')
          : say('风这么大，深根牢牢抓住了这箱土！', 'The deep roots kept this double in place through the gale!'),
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
    if (!f.entry.absorbed) return say('蓝色水珠能进替身吗？', 'Can the blue water get into the double?');
    if (!f.entry.supported)
      return say('花头歪了。水还能流到软管的另一头吗？', 'The head flopped. Can water still reach the end of the hose?');
    if (f.lesson !== 'crown' || f.phase === 'day')
      return say(
        '蓝色是水，里面的小点是矿物质。水到哪儿了？',
        'Blue is water. The specks are minerals. How far did they go?'
      );
    if (f.food > 0.05) return say('金色小六角是食物。看它们沿着茎往哪儿走！', 'Gold means food. Follow it along the stem!');
    if (!green(f.entry.crown)) return say('再等几天，花苞能等到食物吗？', 'A few more days. Will the bud get any food?');
    return say('空气里的二氧化碳飘来了。光照到哪儿了？', 'Carbon dioxide comes from the air. Where does the light land?');
  }
  if (miss === 'empty') return say('替身还没装好。把零件拖到空位里。', 'There’s a gap. Drag a part into it.');
  if (miss === 'wrong') return say('这个零件不是装在这里的。', 'That part belongs somewhere else.');
  if (complete(b)) return say('装好了！可以换零件，准备好了就开拍。', 'Ready! You can swap parts or tap Action.');
  return [
    say('明星怕风！把底座拖进土里，让替身上。', 'Our star hates wind! Drag a base into the soil for the double.'),
    say('别让花头掉出镜头！', 'Keep the head in the shot!'),
    say('让花苞等到食物，拍一朵大花！', 'Get food to the bud for a big bloom!'),
    say('风机开足了！装好三处，让新替身站稳。', 'Full blast! Fit all three parts so this double can stand its ground.'),
    say('棚子挡住了光。让替身扛住风，还能开花！', 'The awning casts a shadow. Get through the wind and bloom!'),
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
  if (f)
    return f.phase === 'wind'
      ? say('挡风板！', 'Shield, please!')
      : f.phase === 'day'
        ? say('我也有根！', 'I have roots too!')
        : say('来个特写！', 'Close-up!');
  return [
    say('别吹乱我的发型！\n替身上！', 'Not my hair!\nSend my double!'),
    say('轮到我美了！', 'My best angle!'),
    say('我要真花！', 'Real flowers, please!'),
    say('照我的样子来！', 'Make it look like me!'),
    say('灯移不动呀。', 'The lamp is stuck.'),
    say('这儿可真晒！', 'It’s hot out here!'),
  ][n - 1];
}

export function call(f?: Frame | CareFrame) {
  if (!f || f.phase === 'result') return '';
  if (f.kind === 'care' && f.phase !== 'wind') return f.close > 0 ? say('特写！', 'Close-up!') : date(f.entry.day) + '!';
  if (f.phase === 'wind') return storm(f.entry.level) ? say('最大档！', 'Full blast!') : say('大风！', 'Wind!');
  if (f.kind === 'care' || !f.entry.held) return '';
  if (f.phase === 'day') return f.date === 3 ? say('第三天！', 'Day three!') : f.date === 1 ? say('开灯！', 'Lights!') : '';
  return f.lesson === 'crown' ? say('特写！', 'Close-up!') : '';
}

export function careLine(c: Care, f?: CareFrame, miss?: Slip, selected?: Item) {
  if (f?.phase === 'result') {
    const { note, verdict, more } = f.entry;
    if (verdict === 'runoff')
      return (
        say('水顺着叶尖落到了盆外，土还是干的。', 'Water ran off the leaf past the pot. The soil is still dry.') +
        other(more)
      );
    if (verdict === 'dark')
      return say('光落在了花盆上，叶子留在暗处。', 'The pot lit up. The leaves stayed in the dark.') + other(more);
    if (verdict === 'gust')
      return say('风先吹到了花，才碰到挡风板！', 'The gust hit the star before it reached the screen!');
    if (verdict === 'star')
      return say(
        '水进了土，光照到了叶片。挡风板后面，明星抢镜啦！',
        'Water in the soil, light on the leaves. Safe from the wind, our star steals the show!'
      );
    if (note.water === 'moist')
      return say('土还是湿的。换了片场，叶子也照到了光！', 'The soil stayed damp. The leaves got light on the new set!');
    return say('水渗进了土里。叶子慢慢挺起来了！', 'Water soaked into the soil. The leaves perked up!');
  }
  if (f)
    return f.phase === 'wind'
      ? say('风先吹到谁？', 'Who gets hit by the wind first?')
      : f.close > 0
        ? say('好，镜头给你！', 'All right, take the whole frame!')
        : say('看水落到哪里，光又照到哪里。', 'Watch where the water and light land.');
  if (selected === 'screen') return say('风机开动前，选一边放挡风板。', 'Which side for the screen before the fan starts?');
  if (selected === 'lamp') return say('把灯拖到想照亮的地方。', 'Drag the lamp onto the spot you want to light.');
  if (selected === 'can') return say('把水壶拖到你想浇的地方。', 'Drag the can where you want the water to land.');
  if (miss) return say('今天的道具还没摆好。拖出来试一试。', 'Set out today’s tools. Drag them into place.');
  if (c.tray.every(k => c.fit[k]))
    return say('道具摆好了，可以挪一挪，也可以开拍。', 'All set. Move a tool or tap Action.');
  if (c.day === 1)
    return say(
      '真花不能拆。土干了，拖水壶帮它喝到水。',
      'Leave the star in one piece. The soil is dry. Drag the can to give it a drink.'
    );
  const soil = c.tray.includes('can') ? say('土干了。', 'Dry soil. ') : say('土还是湿的。', 'Still damp. ');
  return (
    soil +
    (c.day === 2
      ? say('搬进棚里了，拖灯选个地方照。', 'Indoors now. Where should the lamp shine?')
      : say('风机又来了！布置道具，拍好最后的特写。', 'The fan is back! Set up the last close-up.'))
  );
}

export function diary(n: Note) {
  const wet =
    n.water === 'soil' ? say('浇进土', 'Soaked') : n.water === 'runoff' ? say('盆外', 'Runoff') : say('仍湿', 'Damp');
  const light = n.light === 'pot' ? say('照盆', 'Pot') : n.light === 'window' ? say('窗光', 'Sun') : say('照叶', 'Leaf');
  const mood = n.dry
    ? say('垂头', 'Droop')
    : n.dim > 1
      ? say('变淡', 'Pale')
      : n.dim
        ? say('背光', 'Shade')
        : n.wind === 'exposed'
          ? say('歪头', 'Blown')
          : say('挺立', 'Perky');
  return date(n.day) + ' · ' + wet + ' / ' + light + ' / ' + mood;
}
export function starLine(c: Care, frame?: CareFrame) {
  if (frame?.entry.verdict === 'star' && frame.close > 0.22) return say('镜头全是我的！', 'All mine!');
  if (frame?.phase === 'result' && !frame.entry.passed)
    return frame.entry.note.dry
      ? say('没喝到呀…', 'Still thirsty…')
      : frame.entry.note.dim
        ? say('好暗啊！', 'So dark!')
        : say('发型！', 'My hair!');
  return [say('我要自己上！', 'My turn!'), say('窗户去哪了？', 'Where’s the sun?'), say('发型可别乱！', 'Mind my hair!')][
    c.day - 1
  ];
}
