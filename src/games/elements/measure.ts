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
  c.translate(732, 0);
  c.beginPath();
  c.roundRect(-55, 349, 219, 314, 34);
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
  c.fillRect(-48, pos(hi), 203, pos(lo) - pos(hi));
  for (let i = 10; i <= 39; i++) {
    const h = i === lo || i === hi;
    c.fillStyle = h ? '#ffdd75' : i % 5 ? '#d4f9fa4a' : '#acccde';
    c.fillRect(h ? -43 : i % 5 ? -19 : -26, pos(i) - 1, h ? 196 : i % 5 ? 7 : 14, h ? 2.8 : 1.5);
  }
  for (const v of [lo, hi]) {
    const sign = v === lo ? 1 : -1;
    number(c, 38, pos(v) + sign * 17, v, 19, '#ffdd75', '°C');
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
    const done = p.won ? smooth((p.age - p.won.at) / 0.6) : 0;
    if (done < 1) {
      c.save();
      c.globalAlpha *= 1 - done;
      scale(c, p);
      c.restore();
    }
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
    if (done) {
      c.save();
      c.globalAlpha *= done;
      c.beginPath();
      c.roundRect(cup.x - 134, p.base + 16, 268, 52, 26);
      c.fillStyle = '#132b3f';
      c.fill();
      c.font = '700 23px ui-rounded,system-ui';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = '#adffdb';
      c.fillText(p.result.toFixed(1) + '°C', cup.x - 69, p.base + 42);
      c.fillStyle = '#ffdf7d';
      c.fillText(p.level.mark.join('–') + '°C', cup.x + 50, p.base + 42);
      c.restore();
    }
    if (!p.draining && done < 1) {
      c.save();
      c.beginPath();
      c.globalAlpha *= 1 - done;
      c.roundRect(cup.x - 61, p.base + 17, 122, 41, 21);
      c.fillStyle = '#102a3aeb';
      c.fill();
      number(c, cup.x, p.base + 38, p.volume, 22, '#ecffff', ' ml');
      c.restore();
    }
    if (p.canRetry) {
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
      if (p.observedSites.has(i)) degrees(c, x - 50, 165, a.temp);
      else if (p.chosen < 0) {
        c.setLineDash([6, 5]);
        arc(c, x, y, 53, p.grip?.part === 'probe' ? '#fffdb0' : '#ddfcff8c', 2.3);
      }
      c.restore();
      if (i !== j && holding !== i) metal(i);
      if (i === j) draw(c, a.id, x - 51, 202, 0.39 * size(i));
    }
    if (holding >= 0) metal(holding);
    if (j >= 0 && !p.draining && p.fall === 1) degrees(c, cup.x, 406, p.objectHeat(j));
  };
}
