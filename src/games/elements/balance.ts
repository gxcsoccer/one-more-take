import type { Balance } from '../../sim/elements/balance';
import { glow, arc, dot, type Brush, type Art } from './art';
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
  if (p.balanced) glow(c, axle.x, axle.y - 55, 52, '255,243,119', 0.35);
  for (let i = 0; i < 2; i++) {
    const q = p.joint(i),
      b = p.ball(i);
    draw(c, 'pan', q.x, q.y);
    if (typeof p.grip?.part === 'number') glow(c, q.x, p.floor(i), 103, '255,211,97', 0.31, 0.32);
    const inflated = i === 0 && p.extra > 0;
    draw(c, inflated ? 'inflated' : 'soft-ball', b.x, b.y, 0.85, inflated ? p.ballHeight : 0.85);
    if (i === 0 && p.full) {
      c.save();
      if (p.resistance) glow(c, b.x, b.y, 99, '255,118,51', 0.45);
      arc(c, b.x, b.y, 62, p.resistance ? '#ffae62' : '#fff9aa', p.resistance ? 4 : 2);
      for (let j = 0; j < 5; j++) {
        const x = b.x + (j - 2) * 16;
        dot(c, '#163e4d', x, b.y + 7, 6.5);
        dot(c, '#ffe497', x, b.y + 7, 4.2);
      }
      c.restore();
    }
  }
  // One display on the instrument, anchored below both pans. Moving
  // labels used to overlap the loose weights at maximum deflection.
  const y = 595;
  c.beginPath();
  c.roundRect(288, y - 25, 448, 50, 25);
  c.fillStyle = '#113848db';
  c.fill();
  c.strokeStyle = '#a4e8df91';
  c.lineWidth = 2;
  c.stroke();
  const tint = p.balanced ? '#adffb4' : '#e7ffff';
  for (let i = 0; i < 2; i++) {
    const x = i === 0 ? 357 : 667;
    draw(c, 'balance-readout', x, y, 1);
    number(c, x, y, p.load(i), 24, tint, ' g');
  }
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = '750 32px system-ui';
  c.fillStyle = tint;
  c.fillText(p.load(0) === p.load(1) ? '=' : p.load(0) > p.load(1) ? '>' : '<', 512, y - 1);
  const a = art.assets.pump;
  // Only the handle and rod slide. The foot stays fixed to the bench.
  const top = pump.y - a.ay;
  c.save();
  c.beginPath();
  c.rect(pump.x - 70, top + 84, 140, a.h);
  c.clip();
  draw(c, 'pump', pump.x, pump.y);
  c.restore();
  c.save();
  c.beginPath();
  c.rect(pump.x - 70, top, 140, 89);
  c.clip();
  draw(c, 'pump', pump.x, pump.y + p.stroke);
  c.restore();
  if (!p.full) glow(c, p.pump.x, p.pump.y, 76, '255,199,63', p.grip?.part === 'pump' ? 0.38 : 0.22, 0.54);
  else if (p.resistance) {
    glow(c, p.pump.x, p.pump.y, 82, '255,101,41', 0.59, 0.67);
    c.fillStyle = '#ffae54';
    c.beginPath();
    c.roundRect(p.pump.x - 42, 471, 84, 7, 4);
    c.fill();
    number(c, p.pump.x, 392, p.extra, 26, '#fff6c1', ' g');
  }
  for (let i = 0; i < 5; i++) {
    const x = pump.x + (i - 2) * 20;
    dot(c, '#123947', x, pump.y + 42, 8);
    dot(c, i < p.extra ? '#ffda7d' : '#718fa1', x, pump.y + 42, 5.5);
  }
  const u = (p.age - p.pulse) / 0.85;
  if (p.pulse >= 0 && u < 1) {
    c.save();
    c.globalAlpha *= Math.min(1, (1 - u) * 4);
    c.fillStyle = '#113645da';
    c.beginPath();
    c.roundRect(pump.x - 42, 366 - 29 * u, 84, 41, 20);
    c.fill();
    c.fillStyle = '#fff0ac';
    c.font = '650 23px ui-rounded, system-ui, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('+1 g', pump.x, 386 - 29 * u);
    c.restore();
  }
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
      z = 0.59 + 0.03 * v;
    if (p.grip?.part === i) glow(c, q.x, q.y - 32, 75, '255,170,78', 0.34);
    draw(c, 'weight', q.x, q.y, z);
    number(c, q.x, q.y - 33 * z, v, 19, '#562513', ' g');
  }
  c.restore();
}
