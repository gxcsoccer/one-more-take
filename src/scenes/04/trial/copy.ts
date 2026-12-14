import { lang } from '../../../i18n';
import { settle } from '../../../sim/heat';
import { full, isSource, rack, type Board, type Frame, type Source, type Take } from './model';

export const say = (zh: string, en: string) => lang === 'zh' ? zh : en;
export const challenge = (b: Board) => [
  say('哪一壶水是热的？', 'Which jug is hot?'),
  say('最烫的就够吗？', 'Is the hottest enough?'),
  say('两壶一起倒！', 'Two at once!'),
  say('片场热水告急！', 'Out of hot water!'),
][b.level - 1];
export function demand(b: Board, tries: number) {
  const encore = tries % 3;
  if (encore === 1) return say('重拍！我的鳞片很贵！', 'Again! These scales cost a fortune!');
  if (encore === 2) return say('再来！只许泡绿格！', 'One more take! Green only!');
  return [
    say('大明星只泡绿格！', 'Green band only, darling!'),
    say('我的爪子可挑剔了！', 'My claws are very picky!'),
    say('这次可别烫着我！', 'Don’t cook the star!'),
    say('我还赶着去演海啸呢！', 'My tsunami scene is next!'),
  ][b.level - 1];
}
export const siteName = (id: Source) => ({
  sun: say('阳光下', 'Sunny sill'), stove: say('开着的电炉', 'Stove on'),
  fire: say('火焰上', 'Fire'), blanket: say('厚毯子', 'Thick blanket'), lamp: say('没开的灯', 'Lamp off'),
})[id];
function discovery(t: Take) {
  const { level, pours, mood, guessed } = t.evidence;
  if (level === 1) {
    if (mood === 'cold') return say('这壶水太凉了！重拍会给两只壶重新装水。', 'That jug was cold! Both jugs get a fresh refill on each take.');
    if (guessed) return say('猜中了！猜的不算一条过。', 'A lucky guess! No first-take stamp without a measurement.');
    return say('壶的颜色会骗人。等温度计的红柱停稳，才能读出水温。', 'Paint can fool you. Wait for the thermometer to settle to read the water temperature.');
  }
  if (level === 2) {
    if (pours[0].item === 'cup') return say('这一小杯很烫，可是水太少，浴缸几乎没变。', 'That cup was very hot. It held so little water that the bath barely warmed up.');
    if (mood === 'cold') return say('这壶水比浴缸里的还凉。红柱反而往下走了。', 'That water was cooler than the bath. The red column fell.');
    return say('这壶水没有小杯烫，但水量大，能给浴缸带来更多热。', 'The jug was less hot than the cup, but all that water brought more heat to the bath.');
  }
  if (level === 3) {
    if (mood === 'hot') return say('两份水一起倒，红柱冲过了绿格。特技费要加倍！', 'Together they sent the column above the band. My stunt fee just went up!');
    if (mood === 'cold') return say('这两份水混进去，浴缸比刚才还凉。', 'That pair cooled the bath even more.');
    return say('热水让浴缸升温，凉水又把温度拉低了一些。', 'The hot water raised the bath temperature. The cooler water held it down a little.');
  }
  if (mood === 'hot') return say('两大壶都变热了。它们带来的热太多，红柱越过了绿格。', 'Both big jugs got hot. They brought too much heat to the bath.');
  const used = (spot: Source) => pours.some(p => p.site === spot);
  if (mood === 'right') return used('sun')
    ? say('阳光慢慢加热了一壶。炉子和火焰在同样的时间里加热得更快。', 'Sunlight warmed one jug a little. The stove and fire heated water faster in the same time.')
    : say('火焰和开着的电炉都给了水热量。还有一壶保持了室温。', 'The fire and the lit stove heated two jugs. The other stayed at room temperature.');
  if (used('blanket')) return say('毯子里的水还是室温。毯子自己不发热，能让热水凉得慢一些。', 'The water stayed at room temperature. A blanket makes no heat. It slows cooling.');
  if (used('lamp')) return say('这盏灯没开，灯罩也是凉的。壶里的水温没有变。', 'The lamp was off and cool. That jug stayed at room temperature.');
  if (used('sun')) return say('阳光确实让水暖了一点。这么短的时间，浴缸还是太凉。', 'The Sun did warm the water a little. In this short time the bath stayed too cool.');
  if (pours.every(p => !isSource(p.site))) return say('三壶水和浴缸一样凉，倒进去红柱没动。', 'All three jugs were as cool as the bath. The column stayed put.');
  return say('只加热了一壶，混在一起还是太凉。', 'One jug got hot. When they mixed, the bath was still too cool.');
}

export function direction(b: Board, tries: number, missed: boolean, t?: Take, f?: Frame) {
  if (f && t) {
    if (f.phase === 'result') return discovery(t);
    if (f.phase === 'warm') return say('同样长的时间，哪几壶变热了？', 'Same time for all three. Which jugs got warmer?');
    if (f.phase === 'react') return '';
    return say('红柱会停在绿格里吗？', 'Will the red column stop inside the green band?');
  }
  if (b.probe && b.probe.age < settle) return say('等红柱停稳，再读温度。', 'Wait for the red column to settle before reading.');
  if (b.level === 4) return Object.values(b.at).some(isSource)
    ? say('还能换位置。点「开拍」，时间快进，再把三壶水全倒进去。', 'Rearrange as you like. Tap Action to wait, then pour all three jugs.')
    : say('三壶都是室温。拖到下面选地方加热，开拍时三壶全倒。', 'Drag jugs down to choose where to warm them. All three will pour on Action.');
  if (full(b)) return say('点「开拍」就会倒水，也可以先换一换。', 'Tap Action to pour, or rearrange first.');
  if (missed) return say('倒水架还没放满。', 'The pouring rack still has an empty space.');
  if (b.level === 3) return Object.keys(b.at).length < rack(3).length - 1
    ? say('把两份水放上倒水架，一起倒进浴缸。', 'Load two vessels on the rack. Both will pour at once.')
    : say('还差一份水。', 'One more to load.');
  if (b.level === 2) return say('只能倒一次。把选好的壶或杯子拖上倒水架。', 'One pour only. Drag a jug or the cup onto the rack.');
  if (Object.keys(b.reads).length) return say('可以再量另一壶，或者把选好的壶拖上倒水架。', 'Check the other jug, or drag your choice onto the rack.');
  return tries ? say('两只壶都重新装了水。把温度计拖进壶里量一量。', 'Both jugs have fresh water. Drag the thermometer into a jug.')
    : say('拖温度计量水温。选一壶放上倒水架。', 'Drag the thermometer to measure. Put one jug on the rack.');
}
