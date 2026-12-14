import { lang } from '../../i18n';
import { complete, type Board, type Frame, type Level, type Part, type Slot } from './model';

export const say = (zh: string, en: string) => (lang === 'zh' ? zh : en);
export const names: Record<Part, [string, string]> = {
  cup: ['吸盘', 'Suction'],
  sponge: ['海绵', 'Sponge'],
  roots: ['根', 'Roots'],
  steel: ['钢柱', 'Steel'],
  stem: ['茎', 'Stem'],
  hose: ['软管', 'Hose'],
  shade: ['遮住的叶', 'Covered'],
  fan: ['金扇', 'Gold fans'],
  leaves: ['绿叶', 'Leaves'],
};
export const title = (n: Level) =>
  [
    say('大风来了！', 'Hold on tight!'),
    say('花头别掉！', 'Heads up!'),
    say('开花特写', 'Bloom on cue'),
    say('风暴连拍！', 'Storm finale!'),
  ][n - 1];
export const place = (s: Slot) =>
  s === 'foot' ? say('底座', 'Base') : s === 'trunk' ? say('中间', 'Middle') : say('两侧', 'Sides');

export function line(b: Board, f?: Frame, miss?: 'empty' | 'wrong') {
  if (f?.phase === 'result') {
    switch (f.entry.verdict) {
      case 'loose':
        return say(
          '海绵泡了水，可没抓住土。风一吹，整个替身飞了！',
          'The sponge got wet but had no grip. The wind took the whole double!'
        );
      case 'sealed':
        return say(
          '吸盘吸得牢，可水留在土里，没进替身。上面都蔫了！',
          'The suction cup held tight. Water stayed in the soil and the top wilted.'
        );
      case 'blocked':
        return say(
          '钢柱撑得住，可根吸上来的水到了钢柱底下就停了。',
          'The pole held the head up. Water from the roots stopped at the solid steel.'
        );
      case 'floppy':
        return say(
          '水流到了软管顶端，可软管撑不住叶片和花苞。',
          'Water made it through the hose. It could not hold up the leaves and bud!'
        );
      case 'covered':
        return say(
          '叶子有水，也有空气。棚子挡住了光，叶子没制出新食物。',
          'Water and air reached the leaves. The cover blocked the light. No new food!'
        );
      case 'shiny':
        return say(
          '金扇闪闪发亮，可它不会像绿叶那样制造食物。',
          'The gold fans glittered in the light. They cannot make food like green leaves.'
        );
      case 'bloom':
        return [
          say('根抓牢了土，还从土里吸收水和矿物质。', 'Roots anchor the plant and absorb water and minerals from soil.'),
          say(
            '茎撑起叶和花，还把根吸收的水送上去。',
            'The stem supports leaves and flowers. It carries water up from the roots.'
          ),
          say(
            '绿叶利用光、水和空气里的二氧化碳制造食物。',
            'Green leaves use light, water and carbon dioxide from air to make food.'
          ),
          say(
            '根吸水，茎送水，绿叶制造的食物送到了花苞和根。',
            'Roots took in water. The stem carried it up. Food went from leaves to bud and roots.'
          ),
        ][b.level - 1];
    }
  }
  if (f) {
    if (f.phase === 'wind' || !f.entry.held) return say('大风开到最大！它站得住吗？', 'Full blast! Will it stay put?');
    if (f.lesson !== 'crown' || f.phase === 'day')
      return say('热了一整天。看蓝色水珠，水到哪儿了？', 'A whole hot day goes by. How far does the blue water go?');
    if (f.food > 0.05)
      return say('金色小六角是食物。看它们往哪儿走！', 'The gold hexagons are food. Where are they going?');
    return say('有水、有空气，光照到哪儿了？', 'There is water and air. Where does the light land?');
  }
  if (miss === 'empty') return say('替身还没装好。把零件拖到空位里。', 'There’s a gap. Drag a part into it.');
  if (miss === 'wrong')
    return say('这里装不上。再拖一次，松手时对准接口。', 'It won’t fit there. Line it up with a socket and let go.');
  if (complete(b)) return say('装好了！可以换零件，准备好了就开拍。', 'Ready! You can swap parts or tap Action.');
  return [
    say(
      '大明星怕风！拖一个底座放进土里，让替身挺过大风和热天。',
      'Drag a base into the soil. The double must brave wind and a hot day.'
    ),
    say(
      '给替身装上中间那段。要把花头撑起来，还得让水上得去。',
      'Fit the middle. Hold up the head and get water to the top.'
    ),
    say('在花苞下装一对零件，让替身制出食物、开出花。', 'Fit a pair below the bud so the double can make food and bloom.'),
    say(
      '新替身！装好三处，连拍大风、热天和开花。',
      'New double! Fit all three parts for the wind, the heat and the bloom.'
    ),
  ][b.level - 1];
}

export function aside(n: Level, f?: Frame) {
  if (f?.phase === 'result' || f?.phase === 'react') {
    switch (f.entry.verdict) {
      case 'loose':
        return say('谁把我替身吹跑了！', 'My double flew away!');
      case 'sealed':
        return say('底下湿，上面干？', 'Wet below, dry above?');
      case 'blocked':
        return say('咦，水呢？', 'Where’s the water?');
      case 'floppy':
        return say('头别歪呀！', 'Mind the head!');
      case 'shiny':
        return say('刺眼！花呢？', 'So shiny! No flower?');
      case 'covered':
        return say('还没开呀？', 'Still waiting…');
      case 'bloom':
        return n === 4 ? say('好吧，算你红！', 'Fine. You’re the star!') : say('嗬！抢我镜头！', 'Hey! That’s my shot!');
    }
  }
  if (f)
    return f.phase === 'wind'
      ? say('快放挡风板！', 'Shield, please!')
      : f.phase === 'day'
        ? say('这么晒？', 'What a scorcher!')
        : say('来个特写！', 'Close-up!');
  return [
    say('别吹乱我的发型！\n替身上！', 'Not my hair!\nSend my double!'),
    say('头得留在镜头里！', 'Keep that head up!'),
    say('轮到我美了！', 'My best angle!'),
    say('一口气拍完？', 'All in one take?'),
  ][n - 1];
}
