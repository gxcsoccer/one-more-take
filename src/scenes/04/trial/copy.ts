import { lang } from '../../../i18n';
import { bathWater, cause, closeCall, dwell, full, farOff, isSource, temperature, waiting, type Board, type Frame,
  type Level, type Mood, type Source, type Take } from './model';

// The photo pages, interviews and newspaper share these observations.
export const facts = {
  equal: ['温度一样了', 'The same temperature'],
  flow: ['热从温度高的地方传到温度低的地方，直到两边温度一样。',
    'Heat flows from the warmer object to the cooler one until both reach the same temperature.'],
  sources: ['火、电炉和阳光都能给水加热。毯子自己不发热。',
    'Fire, a working stove and sunlight can heat water. A blanket makes no heat of its own.'],
} as const;

type Phrase = readonly [string, string];
export const ideas: { levels: Level[]; title: Phrase; line: Phrase }[] = [
  { levels: [1, 6], title: ['量一量，等一等', 'Measure and wait'],
    line: ['等红柱停稳，或等纸带上的线走平，再读水温。', 'Read when the column stops moving or the pen draws a flat line.'] },
  { levels: [2, 3], title: ['有多烫，有多少', 'How hot? How much?'],
    line: ['要知道浴缸能暖多少，得看水温，也得看水量。', 'Both the temperature and the amount of water matter.'] },
  { levels: [4, 7], title: ['热从哪里来', 'Where heat comes from'], line: facts.sources },
  { levels: [5], title: facts.equal, line: facts.flow },
];

export const say = (zh: string, en: string) => lang === 'zh' ? zh : en;
export const challenge = (b: Board) => [
  say('哪一壶水是热的？', 'Which jug is hot?'),
  say('大明星要热水！', 'Hot water for the star!'),
  b.first ? say('第二次 · 调水温', 'Pour 2 · Adjust') : say('第一次 · 试水温', 'Pour 1 · Toe test'),
  say('片场热水不够用啦！', 'We need more hot water!'),
  say('石头鸭也要泡澡！', 'A stone duck too!'),
  say('泡泡下的秘密', 'Under the foam'),
  say('海啸！两位主角', 'Two stars, one wave'),
][b.level - 1];

function toeLine(mood: Mood, far: boolean) {
  if (mood === 'right') return say('现在刚好！', 'Just right so far!');
  if (mood === 'cold') return far ? say('冷得缩脚！', 'Cold toes!') : say('还差一点！', 'A little chilly!');
  return far ? say('哎哟！好烫！', 'Ow! Too hot!') : say('有点烫！', 'A bit hot!');
}

export function demand(b: Board, tries: number) {
  if (b.first) {
    const value = bathWater(b).celsius;
    if (b.level === 6) return waiting(b) ? say('快点！我还要拍海啸呢！', 'Hurry! My big wave is next!') : say('这次你看纸带！', 'Read the strip!');
    return toeLine(temperature(value), farOff(value));
  }
  const encore = tries % 3;
  if (encore === 1) return say('重拍！我的鳞片很贵！', 'Again! These scales cost a fortune!');
  if (encore === 2) return say('再来！只许泡绿格！', 'One more take! Green only!');
  return [
    say('大明星只泡绿格！', 'Green band only, darling!'),
    say('我的爪子可挑剔了！', 'My claws are very picky!'),
    say('先让我试试脚！', 'Toes first, please!'),
    say('我还赶着去演海啸呢！', 'My tsunami scene is next!'),
    say('带上我的石头鸭！', 'My stone duck comes too!'),
    say('泡泡！再来点！', 'More bubbles!'),
    say('海啸，准备！', 'Wave, please!'),
  ][b.level - 1];
}

export function remark(f: Frame) {
  if (!f.mood) return '';
  if (f.toe) return toeLine(f.mood, f.far);
  if (f.mood === 'right') {
    if ((f.guessed || f.early) && f.reaction > 1.28)
      return f.early ? say('还没稳呢！', 'Too soon!') : say('蒙的不算！', 'No guessing!');
    return say('呼噜噜…', 'Bliss…');
  }
  if (!f.far && !closeCall(f.reading)) return f.mood === 'cold'
    ? say('好凉！<br>还得暖一截', 'Brr! Still too cool!')
    : say('好烫！<br>得降一截', 'Ouch! Still too hot!');
  if (f.mood === 'hot') return f.far
    ? say('烫烫烫！差得远！', 'YOW! Way too hot!')
    : say('有点烫！<br>只差一点点', 'A bit hot! So close!');
  return f.far ? say('差得远！阿嚏！', 'Way too cold! Achoo!')
    : say('有点凉！<br>只差一点点', 'A little chilly! So close!');
}

export const siteName = (id: Source) => ({
  sun: say('阳光下', 'Sunny sill'), stove: say('开着的电炉', 'Stove on'),
  fire: say('火焰上', 'Fire'), blanket: say('厚毯子', 'Thick blanket'), lamp: say('没开的灯', 'Lamp off'),
})[id];

function discovery(t: Take, f: Frame) {
  const { level, pours, mood, guessed, early, interim, toy, mixed } = t.evidence;
  if (level === 1) {
    if (early) return say('温度计还没停稳就拿出来了。省略号表示读数还会变。', 'You took the thermometer out too soon. The dots mean the reading was still changing.');
    if (mood === 'cold') return say('这壶水太凉了！重拍时，三只壶都会重新装水。', 'That jug was cold! All three jugs get a fresh refill on each take.');
    if (guessed) return say('蒙的不算！三壶重新装水。这次要量过才算。', 'No guessing! Fresh water in all three. Measure the jug you pour.');
    return say('壶的颜色会骗人。等温度计的红柱停稳，才能读出水温。', 'Paint can fool you. Wait for the thermometer to settle to read the water temperature.');
  }
  if (level === 2) {
    if (pours[0].item === 'cup') return say('这一小杯很烫，可是水太少，浴缸几乎没变。', 'That cup was very hot. It held so little water that the bath barely warmed up.');
    if (pours[0].item === 'red') return say('这大壶只比浴缸暖一点，水再多也够不到绿格。', 'A big jug, but barely warmer than the bath. Even a full jug could not lift it that far.');
    if (mood === 'cold') return say('这壶水比浴缸里的还凉。红柱反而往下走了。', 'That water was cooler than the bath. The red column fell.');
    return say('这壶水没有小杯烫，但水量大，能给浴缸带来更多热。', 'The jug was less hot than the cup, but all that water brought more heat to the bath.');
  }
  if (t.toe) return level === 6
    ? say('笔还在往上走。', 'The line is still climbing.')
    : toeLine(mood, t.far);
  if (level === 6) {
    if (early) return say('拍板时笔还在往上走，读数还会变。', 'The line was climbing when you clapped. The reading was still changing.');
    if (mood === 'right') return say('纸带记下了两次倒水。等线走平了，才能读准水温。', 'The strip recorded both pours. A flat line gives a steady temperature reading.');
    if (pours[1].item === 'red') return say('大壶里的水更暖。这一倒，水温超过了绿格。', 'The big jug held warmer water. It took the bath above the band.');
    if (pours[1].item === 'short') return say('小壶里的水很冷，倒完水温低过了绿格。', 'The small jug held very cold water. The bath ended up below the band.');
  }
  if ((level === 3 || level === 6) && interim != null) {
    const next = pours[1].item;
    if (mood === 'right') {
      if (next === 'cup') return say('水温本来就在绿格里。只加一小杯，降得少，正好。', 'Already in the band. A tiny cup cooled it just a little.');
      if (next === 'mint') return say('一大壶温水，降得比冷水少，刚好回到绿格。', 'A big jug of lukewarm water cooled the bath just enough.');
      return say('这一大壶冷水把水温降回了绿格，正好！', 'That big jug of cold water brought the temperature back into the band!');
    }
    if (next === 'cup') return say('这一小杯是凉的，可水太少，温度只降了一点。', 'The cup was cool but held so little water that the temperature hardly fell.');
    if (next === 'deep') return say('这一壶最冷，水又多，红柱一下子掉到了绿格下面。', 'The coldest jug held plenty of water. It pulled the column below the band.');
    if (next === 'sea') return say('这一大壶冷水让水温一下子降过了头。', 'So much cold water! The temperature fell right past the band.');
    return mood === 'hot'
      ? say('这壶温水不够凉，降了一截还在绿格上面。', 'Lukewarm water took it down a bit, but it was still too hot.')
      : say('本来已经刚好。再倒这么一大壶，水温就低过了绿格。', 'Already just right. One more big jug took it below the band.');
  }
  if (level === 7 && t.evidence.second) {
    const little = t.evidence.second.mood;
    if (t.passed) return say('两缸都刚好！海啸这条，过！', 'Both baths just right. That wave is a wrap!');
    const wrong = cause(t)?.item;
    if (wrong === 'cup') {
      const cup = pours.find(p => p.item === 'cup')!;
      return cup.supply > cup.source
        ? say('小杯水少，升温快，可整缸水只暖了一点。', 'The cup held very little water. It warmed up fast but barely warmed the bath.')
        : say('小杯没加热，水又少，整缸水还是凉的。', 'The little cup went in unheated. The bath stayed cool.');
    }
    if (mood === 'right') return little === 'cold'
      ? say('大明星满意了。小怪兽那缸还凉，看看给它的那壶。', 'The star is happy. Check the little one’s pour. That bath is still cool.')
      : say('大明星满意了。小怪兽那缸太烫了！', 'Happy star. Too hot for the little one!');
    if (little === 'right') return mood === 'cold'
      ? say('小怪兽刚刚好。大明星那缸还凉。', 'The little one is happy. The big star’s bath is still cool.')
      : say('小怪兽刚刚好。大明星那缸太烫了！', 'The little one is happy. The big star’s bath is too hot!');
    if (little === 'hot') return say('左边凉，右边烫。看看两壶的水量和水温。', 'Cold on the left, hot on the right. Check the amount and temperature in each jug.');
    if (mood === 'hot') return say('左边烫，右边凉。看看两壶的水量和水温。', 'Hot on the left, cold on the right. Check the amount and temperature in each jug.');
    return say('两缸都太凉。看看倒进去的水有多热、有多少。', 'Both still chilly. How warm was each pour? How much water did it carry?');
  }
  if (toy) return toy.supply > mixed
    ? say('这次石头鸭温度更高。热从石头鸭传给水，直到两边温度一样。', 'The duck started hotter. Heat flowed from the stone to the water until both reached the same temperature.')
    : say('热从热水传到冷石头上，直到两边温度一样。', 'Heat flowed from the water to the cooler stone until both reached the same temperature.');
  if (mood === 'hot') return say('两大壶水一样多，加热时间一样。火焰上的比电炉上的升温更多。这缸太烫啦！', 'Same amount of water, same time. The big jug on the fire warmed more than the one on the stove. Too hot!');
  if (mood === 'right') return say('火焰和电炉都给水加了热。阳光下的水也暖了一点。', 'The fire and stove heated the water. The jug in sunlight warmed up a little too.');
  const site = cause(t, f.review)?.site;
  if (site === 'blanket') return say('毯子里的水还是室温。毯子自己不发热。', 'The water stayed at room temperature. The blanket made no heat of its own.');
  if (site === 'lamp') return say('这盏灯没开，灯罩也是凉的。壶里的水温没有变。', 'The lamp was off and cool. That jug stayed at room temperature.');
  if (site === 'sun') return say('阳光只让这壶水暖了一点，浴缸还是太凉。', 'Sunlight warmed this jug a little. The bath was still too cool.');
  if (pours.every(p => !isSource(p.site))) return say('三壶水和浴缸一样凉，倒进去红柱没动。', 'All three jugs were as cool as the bath. The column stayed put.');
  if (pours.filter(p => isSource(p.site)).length === 2)
    return say('只差一点！留在架上的那壶还是室温。', 'So close! The jug left on the rack stayed at room temperature.');
  return say('只加热了一壶，混在一起还是太凉。', 'One jug got hot. When they mixed, the bath was still too cool.');
}

export function direction(b: Board, tries: number, missed: boolean, t?: Take, f?: Frame) {
  if (f && t) {
    if (f.phase === 'result') return discovery(t, f);
    if (b.level === 6) return t.toe
      ? say('第一壶倒下去，看纸带上的线。', 'First pour. Watch the line on the strip.')
      : say('第二次倒水，线会停在哪里？', 'Second pour. Where will the line stop?');
    if (b.level === 7) return f.phase === 'warm'
      ? say('留意每个读数，哪份水升温了？', 'Watch the readings. Which water warmed up?')
      : f.phase === 'react' ? '' : say('两位主角的绿格不一样。', 'Look at the two different green bands.');
    if (f.phase === 'warm') return b.level === 5
      ? say('时间快进，石头鸭的温度变了吗？', 'Time flies. Did the stone duck get warmer?')
      : say('同样长的时间，哪几壶变热了？', 'Same time for all three. Which jugs got warmer?');
    if (f.phase === 'react') return '';
    if (f.stone && f.phase === 'drop') return say('扑通！石头鸭下水了。', 'Splash! In goes the duck.');
    if (f.stone && f.stone.elapsed >= 1) return say('两根温度柱停在了同一格。', 'They stopped at the same temperature.');
    if (f.phase === 'exchange') return say('哪根温度柱升高了？哪根降下来了？', 'Which column is rising? Which one is falling?');
    return t.toe ? say('先试试第一壶。红柱停在哪儿？', 'First pour. Where does the column stop?')
      : say('红柱会停在绿格里吗？', 'Will the red column stop inside the green band?');
  }
  if (b.probe) return b.probe.age < dwell
    ? say('等红柱停稳再读数。点一下温度计就能拿出来。', 'Wait for the column to settle. Tap the thermometer to take it out.')
    : say('停稳了！点一下温度计拿出来，也可以直接拖壶。', 'Steady! Tap to lift the thermometer out, or move a jug.');
  if (b.level === 6) {
    if (!b.first) return full(b)
      ? say('泡泡挡住了温度计！开拍倒第一壶，纸带会记下水温。', 'Foam covered the thermometer! Tap Action to pour. The strip records the temperature.')
      : say('把这壶放回架上，再开拍。', 'Put the jug back on its rack and tap Action.');
    if (waiting(b)) return say('笔还在往上走。点纸带可以快进。', 'The line is still climbing. Tap the strip to fast-forward.');
    return full(b) ? say('线走平了。开拍倒第二份水！', 'The line is flat. Tap Action to pour again!')
      : say('线走平了。看它停在哪里，选第二份水。', 'It’s flat. Look where the line stopped and choose the second pour.');
  }
  if (b.level === 7) {
    if (!full(b)) {
      if (b.order.some(id => isSource(b.at[id]) && !b.routes[id]))
        return say('这壶还没选演员。把它拖到一个架子上，它会带着名牌回来。', 'No actor yet. Drag that jug to a rack. It will return with a name badge.');
      return say('给每位演员一壶水，再给壶找个热源。', 'Give each actor a jug, then find each jug a heat source.');
    }
    if (b.order.some(id => isSource(b.at[id]) && !b.routes[id]))
      return say('只有带名牌的壶会倒水。把壶拖上架可以换演员。', 'Only jugs with badges pour. Drag a jug to a rack to change actors.');
    return Object.values(b.at).every(isSource)
      ? say('看好名牌，开拍就一起倒水。也可以先换一换。', 'Check the name badges. Tap Action to pour both, or swap first.')
      : say('给每位演员一壶水，再给壶找个热源。', 'Give each actor a jug, then find each jug a heat source.');
  }
  if (b.level === 5) return b.at.stone
    ? say('开拍，先等一会儿，石头鸭再下水。', 'Tap Action to wait a while before the stone duck dives in.')
    : say('开拍，石头鸭就下水。也可以先把它挪到下面。', 'Tap Action to drop the duck in. Or move it to a spot below first.');
  if (b.level === 4) return Object.values(b.at).some(isSource)
    ? say('还能换位置。点「开拍」，时间快进，再把三壶水全倒进去。', 'Rearrange as you like. Tap Action to wait, then pour all three jugs.')
    : say('三壶都是室温。拖到下面选地方加热，开拍时三壶全倒。', 'Drag jugs down to choose where to warm them. All three will pour on Action.');
  if (b.level === 1 && Object.keys(b.partial).length)
    return say('带“…”的是没量稳的壶。再量一次，等红柱停稳。', 'The dots mean an unsettled reading. Measure again and wait for the column to stop.');
  if (full(b)) return say('点「开拍」就会倒水，也可以先换一换。', 'Tap Action to pour, or rearrange first.');
  if (missed) return say('倒水架还是空的。', 'The pouring rack is empty.');
  if (b.level === 3) return b.first
    ? say('再倒一次。看看红柱差多少，选多凉、多少水。', 'One more pour. How far from the band? Choose how cool and how much.')
    : say('可以倒两次。先选一份水上架，开拍试水温。', 'Two pours. Load the first one and tap Action for a toe test.');
  if (b.level === 2) return say('只能倒一次。把选好的壶或杯子拖上倒水架。', 'One pour only. Drag a jug or the cup onto the rack.');
  if (Object.keys(b.reads).length) return say('可以再量一壶，或者把量好的壶拖上倒水架。', 'Measure another, or move a jug you measured onto the rack.');
  return tries ? say('三只壶都重新装了水。把温度计拖进壶里量一量。', 'All three jugs have fresh water. Drag the thermometer into a jug.')
    : say('拖温度计量水温。选一壶放上倒水架。', 'Drag the thermometer to measure. Put one jug on the rack.');
}
