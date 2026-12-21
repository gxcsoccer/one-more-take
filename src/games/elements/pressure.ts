import type { Pressure } from '../../sim/elements/pressure';
import { smooth, clamp, mix } from '../../sim/elements/lab';
import { arc, dot, glow, type Art, type Brush } from './art';
import { number } from './instruments';

function cable(c: Brush, p: Pressure) {
  const { x, y } = p.load,
    high = y - 114;
  const l = p.handle(0),
    r = p.handle(2);
  const axle = 113;
  c.beginPath();
  c.moveTo(l.x, l.y - 6);
  c.arcTo(l.x, axle, x - 19, axle, 18);
  c.arcTo(x - 19, axle, x - 19, high, 18);
  c.arc(x, high, 19, Math.PI, 0, true);
  c.arcTo(x + 19, axle, r.x, axle, 18);
  c.arcTo(r.x, axle, r.x, r.y - 6, 18);
  c.lineTo(r.x, r.y - 6);
  c.lineWidth = 6;
  c.strokeStyle = '#173d4e';
  c.stroke();
  c.strokeStyle = '#ffdc8f';
  c.lineWidth = 2.6;
  c.stroke();
  for (const [i, q] of [
    [l.x + 18, axle + 18],
    [x - 37, axle + 18],
    [x + 37, axle + 18],
    [r.x - 18, axle + 18],
    [x, high],
  ]) {
    dot(c, '#204553', i, q, 17.4);
    arc(c, i, q, 15, '#92c5c3', 3);
    dot(c, '#d88a37', i, q, 6);
  }
}

export function pistons(c: Brush, art: Art, p: Pressure) {
  const { base, chambers } = p.level;
  const { draw } = art;
  cable(c, p);
  draw(c, 'volume-mark', p.load.x, p.goal, 1, 1, p.latched ? 1 : 0.8);
  draw(c, p.bonus ? 'star-full' : 'star-empty', p.load.x - 49, p.highMark, 0.55);
  c.fillStyle = '#ffdda3';
  c.fillRect(p.load.x - 31, p.highMark - 1.5, 62, 3);
  draw(c, 'weight', p.load.x, p.load.y);
  if (p.latched && !p.open) glow(c, p.load.x, p.load.y - 48, 87, '255,180,75', 0.37);
  for (let i = 0; i < 3; i++) {
    const top = p.face(i),
      x = chambers[i];
    const water = i === 2;
    const d = water ? 0 : clamp((p.density(i) - 1.35) / 5.1);
    c.save();
    c.beginPath();
    c.roundRect(x - 107, top, 214, base - top - 7, [0, 0, 12, 12]);
    c.clip();
    if (water) {
      const grad = c.createLinearGradient(0, top, 0, base);
      grad.addColorStop(0, '#66effc');
      grad.addColorStop(0.3, '#2bafd9');
      grad.addColorStop(1, '#0663a8');
      c.fillStyle = grad;
    } else {
      c.fillStyle =
        'rgba(' +
        Math.round(mix(210, 147, d)) +
        ',' +
        Math.round(mix(231, 114, d)) +
        ',' +
        Math.round(mix(153, 62, d)) +
        ',' +
        mix(0.13, 0.5, d) * Math.min(1, p.density(i)) +
        ')';
    }
    c.fillRect(x - 107, top, 214, base - top);
    c.restore();
    draw(c, 'chamber', x, base);
    if (i === 1) {
      c.fillStyle = '#32727d';
      c.fillRect(x - 109, top - 17, 218, 17);
      c.fillStyle = '#bee6df';
      c.fillRect(x - 108, top - 15, 216, 3);
    }
  }
  const { x, y } = p.opening;
  draw(c, 'link', x, y, (chambers[1] - chambers[0] - 208) / 156, 1.16);
  const edge = chambers[0] + 107,
    far = chambers[1] - 107;
  for (let n = 0; n < p.dots; n++) {
    const t = p.tracers[n],
      i = +(t > 1);
    const u = (0.5 + 0.754877666 * n) % 1,
      v = (0.5 + 0.56984029 * n) % 1;
    const dx = chambers[i] + (u - 0.5) * 186 + Math.sin(n * 17 + p.age * 1.3) * 5;
    const dy = mix(p.face(i) + 11, base - 17, v) + Math.cos(n + p.age * 1.58) * 3;
    const wire = mix(edge, far, clamp((t - 0.75) * 2));
    const travel = smooth(Math.min(t, 2 - t) / 0.75);
    draw(
      c,
      'gas-speck',
      mix(dx, wire, travel),
      mix(dy, y + Math.sin(n + p.age * 4) * 5, travel),
      mix(1.17, 0.88, travel)
    );
  }
  if (p.latched && !p.open) glow(c, x, y, 68, '255,186,67', 0.38);
  draw(c, p.open ? 'open' : 'hatch', x, y);
  for (const i of [0, 2]) {
    const pos = p.handle(i);
    if (i === 0 && !p.latched) glow(c, pos.x, pos.y, 76, '255,182,93', p.grip?.part === i ? 0.38 : 0.2, 0.74);
    draw(c, 'piston', pos.x, p.face(i));
    if (i === 2 && p.blockedAt >= 0) {
      const h = p.grip?.part === 2 ? 1 : 1 - smooth((p.age - p.blockedAt) / 1.08);
      if (h > 0) {
        c.save();
        c.globalAlpha = h;
        c.lineWidth = 5;
        c.strokeStyle = '#b4ffff';
        c.beginPath();
        c.roundRect(pos.x - 106, p.face(i) + 2, 212, 280, 12);
        c.stroke();
        for (const side of [-1, 1]) {
          const x = pos.x + side * 80,
            y = p.face(i) + 56;
          c.beginPath();
          c.moveTo(x, y + 19);
          c.lineTo(x, y - 16);
          c.moveTo(x - 11, y - 6);
          c.lineTo(x, y - 18);
          c.lineTo(x + 11, y - 6);
          c.stroke();
        }
        glow(c, pos.x, pos.y, 99, '255,166,91', 0.38, 0.75);
        c.restore();
      }
    }
  }
  // Once connected the brace spans the complete air space. Local
  // readings on each jar stay visible above it, including the new jar.
  const tag = (x: number, y: number, n: number, wide = false) => {
    c.fillStyle = '#063349eb';
    c.beginPath();
    c.roundRect(x - (wide ? 73 : 56), y - 21, wide ? 146 : 112, 42, 20);
    c.fill();
    number(c, x, y + 1, n, wide ? 25 : 21, wide ? '#ffdc8a' : '#d4fafc', ' ml');
  };
  // The star measures the *decrease* in volume. Put that interval
  // between the start and stop marks, away from the remaining volume.
  if (!p.open) {
    c.save();
    const mark = p.top + p.level.stroke * p.unit;
    const x = p.opening.x - 9;
    const met = p.rows >= p.level.stroke;
    c.lineCap = c.lineJoin = 'round';
    c.strokeStyle = '#133448e8';
    c.lineWidth = 9;
    c.beginPath();
    c.moveTo(chambers[0] + 94, p.top);
    c.lineTo(x, p.top);
    c.lineTo(x, mark);
    c.lineTo(chambers[0] + 64, mark);
    c.moveTo(x - 11, mark - 19);
    c.lineTo(x, mark);
    c.lineTo(x + 11, mark - 19);
    c.stroke();
    c.strokeStyle = met ? '#92ffd3' : '#ffdd86';
    c.lineWidth = 3.6;
    c.stroke();
    if (p.rows > 0) {
      c.strokeStyle = '#9cffed';
      c.lineWidth = 5;
      c.beginPath();
      c.moveTo(x, p.top);
      c.lineTo(x, p.face(0));
      c.stroke();
    }
    draw(c, p.bonus ? 'star-full' : 'star-empty', x - 2, mark - 38, 0.74);
    c.fillStyle = '#183647f7';
    c.beginPath();
    c.roundRect(x - 60, p.top - 62, 120, 46, 19);
    c.fill();
    number(c, x, p.top - 38, p.level.stroke * 10, 24, '#ffe287', ' ml');
    if (p.rows > 0 && !met) tag(x, p.top + 78, p.rows * 10);
    c.restore();
  }
  tag(chambers[2], base + 42, p.ml(2));
  if (p.open) {
    c.save();
    c.lineWidth = 3;
    c.lineJoin = 'round';
    c.strokeStyle = '#fff2bd';
    c.beginPath();
    c.moveTo(x, y - 39);
    c.lineTo(x, y - 85);
    c.stroke();
    tag(x, y - 96, p.pipeVolume);
    c.beginPath();
    for (const i of [0, 1]) {
      const x = chambers[i];
      c.moveTo(x, base + 31);
      c.lineTo(x, base + 61);
      c.lineTo(p.opening.x, base + 61);
    }
    if (p.ready) c.stroke();
    tag(chambers[0], base + 19, p.ml(0));
    tag(chambers[1], base + 19, p.ml(1));
    if (p.ready) tag(p.opening.x, base + 67, p.gasVolume, true);
    c.restore();
  } else {
    tag(chambers[0], base + 42, p.gasVolume);
    tag(chambers[1], base + 42, 0);
  }
}
