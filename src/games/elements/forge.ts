import { type Forge } from '../../sim/elements/forge';
import { cell, clamp, centre, type Point } from '../../sim/elements/lab';
import { M, type Field } from '../../sim/elements';
import { arc, dot, glow, type Brush, type Art } from './art';
import { degrees, number } from './instruments';
import { thermalColor } from './paint';

export function line(c: Brush, points: Point[], width: number, color: string | CanvasGradient) {
  if (!points.length) return;
  c.beginPath();
  c.moveTo(points[0].x, points[0].y);
  if (points.length === 1) c.lineTo(points[0].x + 0.02, points[0].y);
  for (let i = 1; i < points.length; i++) c.lineTo(points[i].x, points[i].y);
  c.lineWidth = width;
  c.strokeStyle = color;
  c.lineJoin = c.lineCap = 'round';
  c.stroke();
}

// Keep the painted centreline smooth. Every colour stop reads the metal
// at that position. An interrupted line is rendered as separate strokes.
export function copper(c: Brush, f: Field, paths: Point[][], width = 37) {
  c.save();
  for (const path of paths) line(c, path, width + 4, '#492d2c');
  for (const path of paths) {
    line(c, path, width, '#eba066');
    for (let i = 1; i < path.length; i++) {
      const a = path[i - 1],
        b = path[i];
      const n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.y - a.y) / cell));
      const g = c.createLinearGradient(a.x, a.y, b.x, b.y);
      for (let k = 0; k <= n; k++) {
        const t = k / n,
          x = Math.floor((a.x + (b.x - a.x) * t) / cell),
          y = Math.floor((a.y + (b.y - a.y) * t) / cell);
        const j = f.at(x, y);
        const temp = f.material[j] === M.Metal ? f.temperature[j] : 20;
        g.addColorStop(t, temp < 25 ? '#c97643' : thermalColor(temp));
      }
      line(c, [a, b], width - 4, g);
    }
  }
  c.translate(0, -width * 0.27);
  for (const path of paths) line(c, path, 2.3, '#ffeed874');
  c.translate(0, width * 0.55);
  for (const path of paths) line(c, path, 4, '#361f2729');
  c.restore();
}

function pad(c: Brush, p: Forge, q: Point) {
  const f = p.field,
    i = f.at(Math.floor(q.x / cell), Math.floor(q.y / cell)),
    temp = f.temperature[i];
  const pulse = (1 + Math.sin(p.age * 4)) * 0.5;
  const color = temp < 22 ? '#884939' : thermalColor(temp);
  glow(c, q.x, q.y, 49, '255,169,70', clamp(temp / 225));
  dot(c, '#321d28', q.x, q.y, 21);
  dot(c, color, q.x, q.y, 18);
  arc(c, q.x, q.y, 17, '#ffe7aa', 2);
  arc(c, q.x, q.y, 10, '#fff3b5', 2);
  if (p.level.obstacle && p.idle > 8 && p.tried.size === 0 && !p.holding)
    arc(c, q.x, q.y, 24 + pulse * 3, '#ffecb2a6', 2);
}

function material(c: Brush, art: Art, p: Forge, i: number) {
  const q = p.mat(i);
  c.save();
  c.translate(q.x, q.y);
  if (p.grip?.part === i) glow(c, 0, 0, 150, '255,228,153', 0.45, 0.38);
  art.draw(c, i === 1 ? 'metal-mat' : 'cork-mat');
  if (p.shield === i && i === 1 && p.waxHeat > 25)
    glow(c, 0, 0, 126, '255,110,23', clamp((p.waxHeat - 25) / 42), 0.32);
  c.restore();
}

function castle(c: Brush, art: Art, p: Forge) {
  const base = p.waxBase,
    u = p.slump;
  const id =
    u < 0.14
      ? p.waxHeat >= 44
        ? 'wax-warm'
        : 'wax-figure'
      : u < 0.4
        ? 'wax-warm'
        : u < 0.61
          ? 'wax-slump'
          : 'wax-soft';
  art.draw(c, id, base.x, base.y);
  const danger = clamp((p.waxHeat - 20) / 40);
  const y = base.y - 159;
  dot(c, '#172b40ec', base.x, y, 22);
  arc(c, base.x, y, 18, '#f9e7ba44', 4);
  arc(c, base.x, y, 18, danger > 0.8 ? '#ff7042' : '#ffc054', 4, danger);
  art.draw(c, p.damaged ? 'wax-soft' : 'wax-figure', base.x, y + 12, 0.185);
  const hot = clamp((p.hottest - 18) / 42);
  if (!p.damaged && hot > 0) glow(c, base.x, base.y - 13, 86, '255,159,62', hot * 0.55, 0.48);
  if (p.damaged) glow(c, base.x, base.y - 41, 90, '255,101,39', 0.4);
  degrees(c, base.x + 82, y, p.waxHeat);
  c.save();
  c.translate(base.x - 54, y - 41);
  c.fillStyle = '#13283ade';
  c.beginPath();
  c.roundRect(-37, -16, 212, 32, 16);
  c.fill();
  c.fillStyle = p.hottest <= p.safe ? '#7be6ce' : '#ff975e';
  c.fillRect(-5, -4, 102 * hot, 8);
  c.fillStyle = '#ffdc89';
  c.fillRect(-6 + (102 * (p.safe - 18)) / 42, -9, 3, 18);
  art.draw(c, p.hottest <= p.safe ? 'star-full' : 'star-empty', -21, 0, 0.38);
  number(c, 140, 0, p.safe, 18, '#fff6d4', '°C');
  c.fillStyle = '#fff6d4';
  c.font = '600 18px system-ui';
  c.fillText('≤', 101, 6);
  c.restore();
}

// The same scale and threshold for both samples. At each arrival,
// stop that clock and leave the temperature and glow live.
function race(c: Brush, art: Art, p: Forge) {
  c.save();
  const finish = p.won ? clamp((p.age - p.won.at) * 2.5) : 0;
  c.translate(498 - 78 * finish, 632);
  c.scale(1 - finish * 0.19, 1 - finish * 0.19);
  c.fillStyle = '#0b263bed';
  c.beginPath();
  c.roundRect(-325, -69, 650, 138, 32);
  c.fill();
  c.lineWidth = 2;
  c.strokeStyle = '#ffeaba59';
  c.stroke();
  for (const [i, beam] of [p.beam!, p.control!].entries()) {
    const y = i ? 29 : -29,
      start = -199,
      end = start + beam.length * 208;
    const arrival = i ? p.otherArrival : p.arrival;
    const success = arrival !== undefined;
    if (i === 0) art.draw(c, 'copper-cell', -286, y, 0.8);
    else art.draw(c, p.bonus ? 'star-full' : 'star-empty', -286, y, 0.55);
    const g = c.createLinearGradient(start, 0, end, 0);
    beam.temperatures.forEach((v, j) =>
      g.addColorStop(j / (beam.temperatures.length - 1), v >= 24 ? thermalColor(v) : '#c77b48')
    );
    const points = [
      { x: start, y },
      { x: end, y },
    ];
    line(c, points, 20, '#442a26');
    line(c, points, 15, g);
    dot(c, success ? '#b2ffde' : '#623e32', end, y, 11);
    arc(c, end, y, 10, '#ffe6ab', 2);
    degrees(c, 189, y, beam.tip);
    number(
      c,
      278,
      y,
      arrival !== undefined ? arrival / 100 : p.elapsed,
      21,
      success ? '#b2ffde' : '#fff2c7',
      ' s',
      2
    );
  }
  c.fillStyle = '#fff1cc';
  c.font = '600 17px system-ui';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(p.threshold + '°C', -244, 0);
  c.translate(-401, -10);
  dot(c, '#0b263bf2', 0, 0, 46);
  arc(c, 0, 0, 39, '#664f43', 7);
  arc(c, 0, 0, 39, p.fuel > 0.22 ? '#ffc974' : '#f37754', 7, p.fuel);
  art.draw(c, 'flame-0', 0, 19, 0.25);
  c.restore();
}
export function forge(c: Brush, art: Art, p: Forge) {
  const b = p.level.obstacle;
  if (b) {
    const q = centre(b);
    art.draw(c, 'stone-block', q.x, q.y, (b.w * cell) / 138, (b.h * cell) / 76);
    if (p.beam && p.control) race(c, art, p);
    else {
      const left = Math.max(0, p.stock - (p.draft?.cells.size ?? 0));
      const ratio = left / p.level.stock;
      c.save();
      c.translate(512, 641);
      c.beginPath();
      c.roundRect(-182, -38, 364, 76, 38);
      c.fillStyle = '#0a2236d6';
      c.fill();
      art.draw(c, 'copper-cell', -147, 0);
      c.beginPath();
      c.roundRect(-114, -10, 230, 20, 10);
      c.fillStyle = '#0005';
      c.fill();
      c.strokeStyle = '#f3da9644';
      c.lineWidth = 1.3;
      c.stroke();
      if (ratio > 0) {
        const g = c.createLinearGradient(0, -7, 0, 7);
        g.addColorStop(0, '#ffda81');
        g.addColorStop(1, '#b96039');
        c.beginPath();
        c.roundRect(-111, -7, 224 * ratio, 14, 7);
        c.fillStyle = g;
        c.fill();
      }
      c.font = '650 19px ui-rounded,system-ui';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = ratio ? '#ffdf9a' : '#ff956f';
      c.fillText(String(left), 146, 0);
      c.restore();
    }
    const d = p.draft ?? (p.wiping ? p.wipe!.plan : undefined);
    if (d) {
      c.save();
      const wipe = !p.draft;
      const x = wipe ? 1024 * clamp((p.age - p.wipe!.at) / 0.48) : 0;
      if (wipe) {
        c.beginPath();
        c.rect(x, 0, 1024 - x, 768);
        c.clip();
        c.globalAlpha = 0.78;
      }
      // Use the same three-cell radius as Rod.sample, and one ghost
      // along the whole stroke. A stripe marks the invalid length.
      line(c, d.points, cell * 6 + 3, '#392a29cb');
      line(c, d.points, cell * 6, '#ffbe778f');
      line(c, d.points, cell * 6 - 6, '#ffdda278');
      line(c, d.points, 2, '#fffbcd');
      for (const path of d.invalid) {
        const a = path[0];
        c.beginPath();
        c.moveTo(a.x, a.y);
        for (const q of path) c.lineTo(q.x, q.y);
        c.lineWidth = cell * 6;
        c.strokeStyle = '#e85246ce';
        c.lineCap = 'butt';
        c.lineJoin = 'round';
        c.stroke();
        c.lineWidth = 3.6;
        c.strokeStyle = '#ffedc7';
        c.setLineDash([9, 9]);
        c.stroke();
        c.setLineDash([]);
      }
      if (wipe) {
        const wipeY = d.nearest({ x, y: centre(b).y }).y;
        glow(c, x, wipeY, 38, '255,224,153', 0.75);
        c.fillStyle = '#fff4cb';
        c.fillRect(x, wipeY - 29, 4, 58);
      } else {
        const q = d.points[d.points.length - 1];
        arc(c, q.x, q.y, cell * 3, d.invalid.length ? '#ff7969' : '#ffecb7', 2.4);
      }
      c.restore();
    }
    if (p.rod) copper(c, p.field, [p.rod.points]);
  } else {
    for (let i = 0; i < 3; i++) {
      art.draw(c, 'stone-block', 74, 421 + i * 73, 1.6, 1);
      art.draw(c, 'stone-block', 924, 421 + i * 73, 2.45, 1);
    }
    copper(c, p.field, [[p.from, p.to]]);
    castle(c, art, p);
    if (!p.damaged && (p.shield < 0 || p.grip?.lifted)) {
      c.save();
      c.setLineDash([10, 5]);
      c.strokeStyle = '#fff3a4';
      c.lineWidth = 2.75;
      c.beginPath();
      c.roundRect(p.target.x - 101, p.target.y - 17, 202, 34, 7);
      c.stroke();
      c.restore();
    }
    for (let i = 0; i < 2; i++) if (p.grip?.part !== i) material(c, art, p, i);
    if (typeof p.grip?.part === 'number') material(c, art, p, p.grip.part);
  }
  if (!p.rod) {
    pad(c, p, p.from);
    pad(c, p, p.to);
  }
  degrees(c, 174, 431, p.left);
  degrees(c, 756, 431, p.right);
}
