import type { Balance } from '../../sim/elements/balance';
import { glow, arc, type Brush, type Art } from './art';
import { number } from './instruments';

export function balance(c: Brush, art: Art, p: Balance) {
  const { axle, pump, weights } = p.level;
  const { draw } = art;
  const tip = p.valve;
  const hose = () => {
    c.beginPath();
    c.moveTo(pump.x + 20, pump.y - 26);
    c.bezierCurveTo(227, 691, tip.x - 202, tip.y - 48, tip.x, tip.y);
    c.lineCap = 'round';
    c.lineWidth = 12;
    c.strokeStyle = '#11364a';
    c.stroke();
    c.lineWidth = 6;
    c.strokeStyle = '#65a7ab';
    c.stroke();
  };
  c.save();
  draw(c, 'fulcrum', axle.x, axle.y);
  c.save();
  c.translate(axle.x, axle.y);
  c.rotate(p.angle);
  draw(c, 'beam');
  c.restore();
  if (p.seen && p.load(0) === p.load(1)) glow(c, axle.x, axle.y - 55, 52, '255,243,119', 0.35);
  for (let i = 0; i < 2; i++) {
    const q = p.joint(i),
      b = p.ball(i);
    draw(c, 'pan', q.x, q.y);
    if (typeof p.grip?.part === 'number') glow(c, q.x, p.floor(i), 103, '255,211,97', 0.31, 0.32);
    const inflated = i === 0 && p.extra >= 2;
    draw(c, inflated ? 'inflated' : 'soft-ball', b.x, b.y, 0.85);
    const y = p.floor(i) + 84;
    draw(c, 'balance-readout', q.x, y, 0.92);
    number(c, q.x, y, p.load(i), 29, '#d8ffff');
  }
  const a = art.assets.pump;
  // Only the handle and rod slide. The foot stays fixed to the bench.
  const top = pump.y - a.ay;
  c.save();
  c.beginPath();
  c.rect(pump.x - 70, top + 78, 140, a.h);
  c.clip();
  draw(c, 'pump', pump.x, pump.y);
  c.restore();
  c.save();
  c.beginPath();
  c.rect(pump.x - 70, top, 140, 90);
  c.clip();
  draw(c, 'pump', pump.x, pump.y + p.stroke);
  c.restore();
  if (p.extra < 4) glow(c, p.pump.x, p.pump.y, 76, '255,199,63', p.grip?.part === 'pump' ? 0.38 : 0.22, 0.54);
  hose();
  if (p.extra) {
    glow(c, tip.x, tip.y, 42, '255,217,106', 0.33);
    draw(c, p.open ? 'open' : 'hatch', tip.x, tip.y, 0.69);
    if (p.open)
      for (let i = 0; i < 3; i++) {
        const k = (p.age * 2 + i / 3) % 1;
        arc(c, tip.x - 31 - k * 48, tip.y - 12 - k * 26, 5 + k * 4, 'rgba(219,255,255,' + (1 - k) + ')', 2);
      }
  }
  for (let i = 0; i < weights.length; i++) {
    const q = p.weight(i),
      v = weights[i].g,
      z = v === 4 ? 0.66 : 0.53;
    if (p.grip?.part === i) glow(c, q.x, q.y - 32, 75, '255,170,78', 0.34);
    draw(c, 'weight', q.x, q.y, z);
    number(c, q.x, q.y - 33 * z, v, 20, '#562513');
  }
  c.restore();
}
