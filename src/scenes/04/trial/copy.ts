import { lang } from '../../../i18n';
import { bathWater, cause, dwell, full, gap, isSource, temperature, type Board, type Frame,
  type Mood, type Source, type Take } from './model';

export const say = (zh: string, en: string) => lang === 'zh' ? zh : en;
export const challenge = (b: Board) => [
  say('哪一壶水是热的？', 'Which jug is hot?'),
  say('大明星要热水！', 'Hot water for the star!'),
  b.first ? say('第二次 · 调水温', 'Pour 2 · Adjust') : say('第一次 · 试水温', 'Pour 1 · Toe test'),
  say('片场热水告急！', 'Out of hot water!'),
  say('石头鸭也要泡澡！', 'A stone duck too!'),
][b.level - 1];

function toeLine(mood: Mood, far: boolean) {
  if (mood === 'right') return say('现在刚好！', 'Just right so far!');
  if (mood === 'cold') return far ? say('冷得缩脚！', 'Cold toes!') : say('还差一点！', 'A little chilly!');
  return far ? say('哎哟！好烫！', 'Ow! Too hot!') : say('有点烫！', 'A bit hot!');
}

export function demand(b: Board, tries: number) {
  if (b.first) {
    const value = bathWater(b).celsius;
    return toeLine(temperature(value), gap(value) > 2.5);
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
  ][b.level - 1];
}

export function remark(f: Frame) {
  if (!f.mood) return '';
  if (f.toe) return toeLine(f.mood, f.far);
  if (f.mood === 'right') {
    if (f.guessed && f.reaction > 1.28)
      return f.early ? say('还没稳呢！', 'Too soon!') : say('蒙的不算！', 'No guessing!');
    return say('呼噜噜…', 'Bliss…');
  }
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
  const { level, pours, mood, guessed, early, interim, after, toy, mixed } = t.evidence;
  if (level === 1) {
    if (early) return say('温度计还没停稳就拿出来了。省略号表示读数还会变。', 'You took the thermometer out too soon. The dots mean the reading was still changing.');
    if (mood === 'cold') return say('这壶水太凉了！重拍时，三只壶都会重新装水。', 'That jug was cold! All three jugs get a fresh refill on each take.');
    if (guessed) return say('蒙的不算！三壶重新装水。这次要量过才算。', 'No guessing! Fresh water in all three. Measure the jug you pour.');
    return say('壶的颜色会骗人。等温度计的红柱停稳，才能读出水温。', 'Paint can fool you. Wait for the thermometer to settle to read the water temperature.');
  }
  if (level === 2) {
    if (pours[0].item === 'cup') return say('这一小杯很烫，可是水太少，浴缸几乎没变。', 'That cup was very hot. It held so little water that the bath barely warmed up.');
    if (mood === 'cold') return say('这壶水比浴缸里的还凉。红柱反而往下走了。', 'That water was cooler than the bath. The red column fell.');
    return say('这壶水没有小杯烫，但水量大，能给浴缸带来更多热。', 'The jug was less hot than the cup, but all that water brought more heat to the bath.');
  }
  if (level === 3 && interim != null) {
    const up = after > interim, small = pours[1].item === 'cup';
    if (mood === 'right') return up
      ? say('第二壶更热，红柱升回了绿格。', 'The second jug was hotter. The column rose into the green band.')
      : small ? say('只差一点，一小杯凉水就让红柱回到了绿格。', 'So close! A little cool water brought the column back into the band.')
      : say('第一壶太烫，大壶凉水把红柱拉回了绿格。', 'The first pour was too hot. A big jug of cool water brought it back.');
    if (mood === 'hot') return up
      ? say('红柱已经过了绿格，第二壶又让它升高了。', 'Already above the band! The second jug made the column rise even higher.')
      : say('这一小杯是凉的，可水太少，红柱只降了一点。', 'The cup was cool but held so little water that the column hardly fell.');
    if (up) return say('红柱升了一截，还没够到绿格。', 'The column rose but stopped short of the green band.');
    return interim > after && interim > 36
      ? say('这一大壶凉水让红柱一下子降过了头。', 'That big jug of cool water took the column too far down.')
      : say('两份水都凉，红柱又降了一点。', 'Both pours were cool. The column fell again.');
  }
  if (toy && toy.supply >= 36 && toy.supply < mixed) return say('水和石头鸭都很热。热从更热的水传给石头鸭，最后还是太烫。', 'Both were hot. The warmer water gave heat to the duck. They ended up too hot.');
  if (toy) return toy.supply > mixed
    ? say('这次石头鸭更热。热从石头鸭跑到水里，直到两边一样热。', 'This time the duck was hotter. Heat flowed from the stone to the water until they were equally warm.')
    : say('热从热水跑到冷石头上，直到两边一样热。', 'Heat flowed from the warm water to the cold stone until they reached the same temperature.');
  if (mood === 'hot') return say('火焰和电炉上都是大壶，带来的热太多，红柱越过了绿格。', 'The big jugs on the fire and stove brought too much heat to the bath.');
  if (mood === 'right') return say('小壶水少，同样的火，热得更快。', 'The small jug holds less water. On the same heat source it warms up faster.');
  const site = cause(t, f.review)?.site;
  if (site === 'blanket') return say('毯子里的水还是室温。毯子自己不发热，能让热水凉得慢一些。', 'The water stayed at room temperature. A blanket makes no heat. It slows cooling.');
  if (site === 'lamp') return say('这盏灯没开，灯罩也是凉的。壶里的水温没有变。', 'The lamp was off and cool. That jug stayed at room temperature.');
  if (site === 'sun') return say('阳光确实让水暖了一点。这么短的时间，浴缸还是太凉。', 'The Sun did warm the water a little. In this short time the bath stayed too cool.');
  if (pours.every(p => !isSource(p.site))) return say('三壶水和浴缸一样凉，倒进去红柱没动。', 'All three jugs were as cool as the bath. The column stayed put.');
  return say('只加热了一壶，混在一起还是太凉。', 'One jug got hot. When they mixed, the bath was still too cool.');
}

export function direction(b: Board, tries: number, missed: boolean, t?: Take, f?: Frame) {
  if (f && t) {
    if (f.phase === 'result') return discovery(t, f);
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
  if (b.level === 5) return say('开拍，石头鸭就下水。也能先挪动石头鸭，或把水壶放上架。', 'Action drops the duck in. You can move the duck or load the jug on the rack first.');
  if (b.level === 4) return Object.values(b.at).some(isSource)
    ? say('还能换位置。点「开拍」，时间快进，再把三壶水全倒进去。', 'Rearrange as you like. Tap Action to wait, then pour all three jugs.')
    : say('三壶都是室温。拖到下面选地方加热，开拍时三壶全倒。', 'Drag jugs down to choose where to warm them. All three will pour on Action.');
  if (full(b)) return say('点「开拍」就会倒水，也可以先换一换。', 'Tap Action to pour, or rearrange first.');
  if (missed) return say('倒水架还是空的。', 'The pouring rack is empty.');
  if (b.level === 3) return b.first
    ? say('红柱停在这里。再选一份水，第二次倒完就定了。', 'The column stopped here. Pick one more pour to finish the bath.')
    : say('可以倒两次。先选一份水上架，开拍试水温。', 'Two pours. Load the first one and tap Action for a toe test.');
  if (b.level === 2) return say('只能倒一次。把选好的壶或杯子拖上倒水架。', 'One pour only. Drag a jug or the cup onto the rack.');
  if (Object.keys(b.reads).length) return say('可以再量一壶，或者把量好的壶拖上倒水架。', 'Measure another, or move a jug you measured onto the rack.');
  return tries ? say('三只壶都重新装了水。把温度计拖进壶里量一量。', 'All three jugs have fresh water. Drag the thermometer into a jug.')
    : say('拖温度计量水温。选一壶放上倒水架。', 'Drag the thermometer to measure. Put one jug on the rack.');
}
