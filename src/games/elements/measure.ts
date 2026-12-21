import type { Cups } from '../../sim/elements/compare';
import { clamp, smooth } from '../../sim/elements/lab';
import { arc, dot, glow, type Art, type Brush } from './art';
import { degrees, halo, number, temperature, liquidGlass } from './instruments';

// Compare the water with a fixed temperature band. Keep the endpoint
// and its distance from the band visible until the child adjusts it.
function scale(c: Brush, p: Cups) {
  const t = p.result,
    [lo, hi] = p.level.mark;
  const pos = (value: number) => 639 - 9 * (value - 10);
  const y = pos(t);
  c.save();
  c.translate(769, 0);
  c.beginPath();
  c.roundRect(-91, 349, 256, 314, 34);
  c.fillStyle = '#0b213be0';
  c.fill();
  c.lineWidth = 1.5;
  c.strokeStyle = '#b4dcf54d';
  c.stroke();
  const g = c.createLinearGradient(0, 639, 0, 378);
  for (const value of [10, 18, 26, 32, 39]) g.addColorStop((value - 10) / 29, 'rgb(' + temperature(value) + ')');
  c.beginPath();
  c.roundRect(-9, 378, 18, 261, 9);
  c.fillStyle = g;
  c.fill();
  c.fillStyle = '#f3d55446';
  c.fillRect(-88, pos(hi), 245, pos(lo) - pos(hi));
  for (let i = 10; i <= 39; i++) {
    const h = i === lo || i === hi;
    c.fillStyle = h ? '#ffdd75' : i % 5 ? '#d4f9fa4a' : '#acccde';
    c.fillRect(h ? -82 : i % 5 ? -19 : -26, pos(i) - 1, h ? 235 : i % 5 ? 7 : 14, h ? 2.8 : 1.5);
  }
  for (const v of [lo, hi]) {
    const sign = v === lo ? 1 : -1;
    number(c, -56, pos(v) + sign * 17, v, 19, '#ffdd75', '°C');
  }
  const tint = p.ready ? (p.inBand ? '#aaffbd' : t < lo ? '#87ddff' : '#ff9559') : '#e0f7ff';
  if (p.ready && !p.inBand) {
    c.save();
    c.setLineDash([4, 5]);
    c.strokeStyle = tint;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(62, y);
    c.lineTo(62, pos(t < lo ? lo : hi));
    c.stroke();
    c.restore();
  }
  dot(c, '#142c3a', 0, y, 10);
  dot(c, tint, 0, y, 6);
  c.beginPath();
  c.moveTo(10, y);
  c.lineTo(73, y);
  c.strokeStyle = tint;
  c.lineWidth = 2.6;
  c.stroke();
  c.beginPath();
  c.roundRect(69, y - 19, 84, 38, 18);
  c.fillStyle = '#10273a';
  c.fill();
  c.strokeStyle = tint;
  c.lineWidth = 1.7;
  c.stroke();
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = tint;
  c.font = '700 20px ui-rounded, system-ui';
  c.fillText(t.toFixed(1) + '°C', 111, y + 1);
  c.restore();
}
function tap(c: Brush, art: Art, p: Cups) {
  const { x, y } = p.level.tap;
  const fill = p.reserve / p.supply;
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(x - 77, y);
  c.lineTo(x, y);
  c.lineTo(x, y - 69);
  c.lineTo(x + 139, y - 69);
  c.lineTo(x + 139, y - 48);
  for (const [w, color] of [
    [24, '#152f41'],
    [18, '#75a7b6'],
    [9, '#d3f9ff'],
  ] as const) {
    c.lineWidth = w;
    c.strokeStyle = color;
    c.stroke();
  }
  if (p.running) {
    c.lineWidth = 13;
    c.strokeStyle = '#66cdff';
    c.beginPath();
    c.moveTo(x + 139, y - 47);
    c.quadraticCurveTo(x + 168, y - 25, x + 168, p.surface + 5);
    c.stroke();
    c.strokeStyle = '#e4ffff';
    c.lineWidth = 3;
    c.stroke();
  }
  if (fill > 0) glow(c, x, y, 79, '94,214,255', p.running ? 0.7 : 0.26);
  dot(c, '#0e263c', x, y, 40);
  arc(c, x, y, 40, fill ? '#a2e5ff' : '#648797', 3);
  art.draw(c, p.running ? 'gate-open' : 'gate', x, y, 0.91);
  c.beginPath();
  c.roundRect(x - 88, y + 55, 176, 64, 17);
  c.fillStyle = '#0d2338ed';
  c.fill();
  art.draw(c, 'droplet', x - 68, y + 82, 0.77);
  number(c, x - 10, y + 75, p.reserve, 19, '#c6fbff', ' ml');
  number(c, x + 55, y + 76, p.level.cold, 16, '#93caff', '°C');
  c.fillStyle = '#516a7a';
  c.fillRect(x - 49, y + 94, 114, 10);
  c.fillStyle = '#70ddff';
  c.fillRect(x - 49, y + 94, 114 * fill, 10);
  c.fillStyle = '#fff6ad';
  c.fillRect(x + 7, y + 89, 3, 19);
  art.draw(c, p.reserve >= p.comparison[1] ? 'star-full' : 'star-empty', x - 32, y + 133, 0.46);
  number(c, x + 16, y + 134, p.comparison[1], 19, '#ffe495', ' ml');
  if (p.running || p.age < p.tapHint) {
    const phase = p.running ? p.age : 0.5 * (p.tapHint - p.age);
    arc(c, x, y, 48, '#ffdb72', 5, Math.min(1, phase));
    if (!p.running) art.draw(c, 'hand', x + 10, y + 4, 0.75);
  }
  c.restore();
}

export function measurement(art: Art, glass: ReturnType<typeof liquidGlass>) {
  const { draw } = art;
  return (c: Brush, p: Cups) => {
    const { cup, items } = p.level;
    const size = (i: number) => (i === 0 ? 1 : Math.sqrt((items[i].w * items[i].h) / 84));
    function metal(i: number) {
      const { x, y } = p.item(i),
        t = p.objectHeat(i),
        k = clamp((t - 24) / 62);
      if (k > 0) glow(c, x, y, 130 * size(i), '255,118,23', 0.58 * k, 0.64);
      draw(c, items[i].id, x, y, 1.14 * size(i));
      if (k > 0) glow(c, x - 12, y, 91 * size(i), '255,146,64', 0.57 * k, 0.24);
    }
    scale(c, p);
    tap(c, art, p);
    c.save();
    const j = p.chosen;
    if (j >= 0) {
      c.globalAlpha *= 1 - p.draining;
      metal(j);
    }
    const depth = (p.base - p.surface) / 1.8;
    glass(c, 'cup', cup.x, p.base, 1.8, depth, p.water, p.age, (b) => {
      if (j < 0) return;
      const { x, y } = p.item(j);
      b.save();
      b.beginPath();
      b.rect(-76, -depth, 152, depth);
      b.clip();
      b.globalAlpha = 0.7 * smooth(p.fall * 2) * (1 - p.draining);
      draw(b, items[j].id, (x - cup.x) / 1.8, (y - p.base) / 1.8, (1.14 * size(j)) / 1.8);
      b.restore();
    });
    c.restore();
    if (!p.draining) {
      c.save();
      c.beginPath();
      c.roundRect(cup.x - 61, p.base + 17, 122, 41, 21);
      c.fillStyle = '#102a3aeb';
      c.fill();
      number(c, cup.x, p.base + 38, p.volume, 22, '#ecffff', ' ml');
      c.restore();
    }
    if (p.canRetry && !p.won) {
      const q = p.restart;
      glow(c, q.x, q.y, 83, '255,166,58', 0.4);
      draw(c, 'replay', q.x, q.y, 1.03);
    }
    const holding = typeof p.grip?.part === 'number' ? p.grip.part : -1;
    if (holding >= 0)
      halo(
        c,
        cup.x,
        cup.y,
        246,
        246,
        Math.abs(p.item(holding).x - cup.x) < 126 && Math.abs(p.item(holding).y - cup.y) < 136
      );
    for (const [i, a] of items.entries()) {
      const { x, y } = a.at;
      c.save();
      c.beginPath();
      const feet = y + (i === 0 ? 14 : 43 * size(i));
      c.roundRect(x - 108, feet, 216, 20, 9);
      const mat = c.createLinearGradient(0, feet, 0, feet + 20);
      mat.addColorStop(0, '#a9c8cd');
      mat.addColorStop(0.32, '#557889');
      mat.addColorStop(1, '#203c4b');
      c.fillStyle = mat;
      c.fill();
      if (p.measured.has(i) && i !== j && i !== p.waiting && p.measuring !== i)
        degrees(c, x - 57, 161, p.objectHeat(i), 1);
      if (p.asking || p.prediction === i) {
        const q = p.question(i);
        dot(c, p.asking ? '#133049' : '#58411e', q.x, q.y, 27);
        arc(c, q.x, q.y, 26, '#ffe782', 2.6);
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.font = '800 30px system-ui';
        c.fillStyle = '#fff3ae';
        if (p.warmest >= 0) c.fillStyle = p.warmest === i ? '#beffbe' : '#ffb594';
        c.fillText(p.warmest < 0 ? '?' : p.warmest === i ? '✓' : '×', q.x, q.y + 2);
      }
      if (p.trials[i] !== undefined) {
        const high = p.warmest === i;
        const x1 = x + 28;
        c.beginPath();
        c.roundRect(x1 - 74, 86, 148, 46, 23);
        c.fillStyle = '#0d2537';
        c.fill();
        c.strokeStyle = high ? '#ffdd78' : '#64ccec';
        c.lineWidth = high ? 4 : 1.5;
        c.stroke();
        draw(c, 'droplet', x1 - 50, 109, 0.69);
        number(c, x1 + 10, 109, p.trials[i]!, 21, high ? '#ffe08b' : '#d4fbff', '°C', 1);
      }
      c.restore();
      if (i !== j && holding !== i) metal(i);
      if (i === j) draw(c, a.id, x, 222, 0.39 * size(i));
    }
    if (p.asking) {
      c.save();
      c.translate(p.measuring === 1 ? 349 : 512, 108);
      if (p.waiting >= 0) glow(c, 0, 0, 134, '255,219,100', 0.6);
      c.fillStyle = '#102e44eb';
      c.beginPath();
      c.roundRect(-114, -31, 228, 62, 29);
      c.fill();
      draw(c, 'droplet', -89, 0, 0.82);
      number(c, -46, 0, 120, 18, '#bdebff', ' ml');
      c.fillStyle = '#ffdf83';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.font = 'bold 28px system-ui';
      c.fillText('↑ °C ?', 51, 1);
      c.restore();
    }
    if (holding >= 0 && holding !== p.waiting) metal(holding);
    if (j >= 0 && !p.draining && p.fall === 1) degrees(c, cup.x, 406, p.objectHeat(j), 1);
  };
}
