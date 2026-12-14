import { lang } from '../../../i18n';
import { settle } from '../../../sim/heat';
import type { Board, Frame, Place, Prop, Take } from './model';

export const say = (zh: string, en: string) => lang === 'zh' ? zh : en;
export const challenge = (b: Board) => [
  say('哪一壶水是热的？', 'Which jug holds hot water?'),
  say('哪里能把水变热？', 'What can heat the water?'),
  say('一小杯够吗？', 'Will one cup do?'),
][b.level - 1];
export function name(id: Place | Prop) {
  return ({
    cradle: say('倒水架', 'Pouring stand'), sun: say('阳光下', 'Sunny sill'),
    stove: say('开着的电炉', 'Stove on'), fire: say('火焰上', 'Fire'),
    blanket: say('厚毯子', 'Thick blanket'), lamp: say('没开的灯', 'Lamp off'),
    plain: say('白壶', 'Plain jug'), red: say('红壶', 'Red jug'), cup: say('小杯', 'Cup'),
    probe: say('温度计', 'Thermometer'),
  })[id];
}
function discovery(t: Take) {
  const { level, item, site, readings } = t.evidence;
  if (level === 1) {
    if (item === 'red') return readings.red != null
      ? say('你量到红壶里只有 20°C。红色的壶不一定热。', 'You measured 20°C in the red jug. Red paint can fool you.')
      : say('红壶没让水变暖。再来一次，用温度计量一量。', 'The red jug did not warm the bath. Try the thermometer on the next take.');
    if (!Object.keys(readings).length) return say('猜对啦！红色的壶不一定热。用温度计才能量出水温。', 'A lucky pick! Red paint can fool you. A thermometer tells you how hot the water is.');
    return say('红色的壶不一定热。用温度计量一量，才能知道水温。', 'Red paint can fool you. Measure the water with a thermometer to find out.');
  }
  if (site === 'blanket') return say('毯子自己不发热。它能让热水凉得慢一些。', 'A blanket can slow the cooling of hot water. It makes no heat of its own.');
  if (site === 'lamp') return say('这盏灯没开，也是凉的。亮闪闪的外壳不会给水加热。', 'The lamp is off and cool. A shiny shade alone cannot heat the water.');
  if (site === 'sun') return say('阳光照在壶上，水慢慢变热了。太阳是热源。', 'Sunshine slowly warmed the water. The Sun is a source of heat.');
  if (site === 'fire') return say('火焰把热传给了壶里的水。火焰是热源。', 'Heat passed from the fire to the water through the jug.');
  if (site === 'stove') return say('热从开着的电炉传到壶里，水就变热了。', 'Heat passed from the hot stove through the jug to the water.');
  return say('温度一样高，可是大壶的水多，带来的热也多。', 'Both held equally hot water. The big jug held more water, so it transferred more heat.');
}
export function direction(b: Board, selected?: Prop, missed?: boolean, t?: Take, f?: Frame) {
  if (f && t) {
    switch (f.phase) {
      case 'result': return discovery(t);
      case 'warm': return say('时间快进……看壶里的水温变了吗？', 'Time passes… Watch the temperature in the jug.');
      case 'lift': return say('水壶就位，准备倒水！', 'Here comes the jug!');
      case 'pour': case 'settle': return say('看浴缸上的红柱。它会停在绿格里吗？', 'Watch the red column. Will it stop in the green band?');
      case 'jump': return say('水温停稳了。大明星，请入浴！', 'Steady now. In you go, superstar!');
    }
  }
  if (selected === 'probe') return say('把温度计放进想量的那壶水里。', 'Dip the thermometer into either jug.');
  if (selected || missed) {
    if (b.level === 2) return say('把水壶拖到下面五个地方中的一个。', 'Put the jug on one of the five spots below.');
    return say('把选好的壶或杯子拖到倒水架上。', 'Drag your choice onto the pouring stand.');
  }
  if (b.probe && b.probe.age < settle) return say('等红柱停稳，再读温度。', 'Wait for the red column to settle before reading it.');
  if (b.picked) return b.level === 2
    ? say('点「开拍」，快进看看水温，再整壶倒进浴缸。', 'Tap Action to fast-forward, then pour the whole jug.')
    : say('点「开拍」，倒进去！也可以先换一个。', 'Tap Action to pour it all in, or swap your choice.');
  if (b.level === 2) return say('壶里的水和房间一样凉。把壶拖到能加热的地方。', 'The water starts at room temperature. Drag the jug where it will warm up.');
  if (b.level === 3) return say('两边都是 60°C。选一杯或一壶，拖上倒水架。', 'Both read 60°C. Drag the cup or the big jug onto the stand.');
  const n = Object.keys(b.reads).length;
  if (n === 1) return say('可以再量另一壶，也可以把选好的壶拖上倒水架。', 'Measure the other jug, or drag your choice onto the stand.');
  if (n === 2) return say('两壶都量好了。把热水壶拖上倒水架。', 'Both readings are in. Drag the hotter jug onto the stand.');
  return say('把温度计拖进壶里，量一量水温。', 'Drag the thermometer into a jug to check its temperature.');
}
