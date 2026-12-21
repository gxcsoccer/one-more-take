import type { WorldFind } from '../../kit/world-finds';
import type { Lab, Point } from '../../sim/elements/lab';
import { States } from '../../sim/elements/states';
import { Expand } from '../../sim/elements/expand';
import { Bridge } from '../../sim/elements/bridge';
import { Forge } from '../../sim/elements/forge';
import { Cups, Mixing, Sources } from '../../sim/elements/compare';
import { sun } from './sources';
import { matterFinds, matterIcon, type MatterAction } from './matter-preview';
import { type Brush, type Art } from './art';

type Find = [icon: string, where: Point];
function choices(p: Lab): Find[] {
  if (p instanceof Bridge)
    return [
      ['metal', p.position(0)],
      ['wood', p.position(1)],
    ];
  if (p instanceof Forge)
    return p.level.statue
      ? [
          ['cork-mat', p.mat(0)],
          ['metal-mat', p.mat(1)],
        ]
      : [
          ['above', { x: 477, y: 232 }],
          ['below', { x: 477, y: 450 }],
        ];
  if (p instanceof States)
    return [
      ['copper-cell', p.level.dock],
      ['rubber-mat', p.level.seat],
    ];
  if (p instanceof Expand)
    return [
      ['ring', p.hotPlate],
      ['ball', p.level.ring],
    ];
  if (p instanceof Mixing) return p.level.feeds.map((f) => ['inlet' + f.temp, f.valve]);
  if (p instanceof Cups) return p.level.items.map((a, i) => [i === 2 ? 'small-copper' : a.id, a.at]);
  if (p instanceof Sources)
    return [
      ['sun', p.level.heaters[0]],
      ['stove', p.level.heaters[1]],
    ];
  return [];
}

function drawPicture(c: Brush, a: Art, id: string) {
  if (id === 'ring') {
    a.draw(c, 'ring-back', 0, 0, 0.2);
    a.draw(c, 'ring-front', 0, 0, 0.2);
  } else if (id.startsWith('inlet')) {
    const t = Number(id.slice(5));
    c.save();
    c.fillStyle = t === 38 ? '#ffbf4b' : t === 58 ? '#ed7430' : '#d94036';
    c.beginPath();
    c.roundRect(-12, -9, 24, 18, 3);
    c.fill();
    a.draw(c, 'tank', 0, 10, 0.093, 0.108);
    c.font = '800 13px ui-rounded,system-ui';
    c.fillStyle = '#153247';
    c.textBaseline = 'middle';
    c.textAlign = 'center';
    c.fillText(t + '°', 0, 0);
    c.restore();
  } else if (id === 'sun') sun(c, 0, 0, 13);
  else if (id === 'small-copper') a.draw(c, 'copper-block', 0, 0, 0.118);
  else if (id === 'nail') {
    c.save();
    c.rotate(-0.46);
    a.draw(c, 'nail', 0, 0, 0.18, 0.25);
    c.restore();
  } else if (id === 'stove') {
    a.draw(c, 'flame-0', 0, 5, 0.085, 0.075);
    a.draw(c, 'hot-plate', 0, 7, 0.13);
  } else if (id === 'above' || id === 'below') {
    const y = id === 'above' ? -10 : 10;
    a.draw(c, 'stone-block', 0, 0, 0.101, 0.14);
    c.beginPath();
    c.moveTo(-13, 2);
    c.lineTo(-11, 2);
    c.lineTo(-11, y);
    c.lineTo(11, y);
    c.lineTo(11, 2);
    c.lineTo(13, 2);
    c.strokeStyle = '#ffa462';
    c.lineJoin = 'round';
    c.lineCap = 'round';
    c.lineWidth = 3.2;
    c.stroke();
  } else if (['metal', 'wood', 'metal-mat', 'cork-mat', 'rubber-mat'].includes(id)) {
    c.save();
    c.rotate(-0.49);
    const s = a.assets[id];
    a.draw(c, id, 0, 0, 27 / s.w, 12 / s.h);
    c.restore();
  } else {
    const b = a.assets[id],
      z = 29 / Math.max(b.w, b.h);
    a.draw(c, id, (b.ax - b.w / 2) * z, (b.ay - b.h / 2) * z, z);
    if (['cup', 'bottle', 'bowl', 'flask'].includes(id)) {
      c.fillStyle = '#80e8ff';
      c.fillRect(-6, 4, 12, 2);
    }
  }
}
export function discoveries(
  art: Art,
  p: Lab,
  preview: (i: number, action?: MatterAction) => (c: Brush) => void
): WorldFind[] {
  const matter = matterFinds(p);
  return (matter ?? choices(p)).map(([glyph, mark], id) => ({
    id,
    mark,
    get found() {
      return p.observedSites.has(id);
    },
    drawIcon(c) {
      if (matter) matterIcon(c, matter[id][0]);
      else drawPicture(c, art, glyph);
    },
    onPreview() {
      return preview(id, matter?.[id][0]);
    },
  }));
}
