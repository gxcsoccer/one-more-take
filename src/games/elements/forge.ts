import { type Forge } from '../../sim/elements/forge';
import { cell, clamp, centre, type Point } from '../../sim/elements/lab';
import { M, type Field } from '../../sim/elements';
import { arc, dot, glow, type Brush, type Art } from './art';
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

function pad(c: Brush, p: Forge, q: Point, observed: boolean) {
  const f = p.field,
    i = f.at(Math.floor(q.x / cell), Math.floor(q.y / cell)),
    temp = f.temperature[i];
  const pulse = (1 + Math.sin(p.age * 4)) * 0.5;
  const color = temp < 22 ? '#884939' : thermalColor(temp);
  glow(c, q.x, q.y, 49, '255,169,70', clamp(temp / 225));
  dot(c, '#321d28', q.x, q.y, 21);
  dot(c, color, q.x, q.y, 18);
  arc(c, q.x, q.y, 17, '#ffe7aa', 2);
  arc(c, q.x, q.y, 10, observed ? '#b4ea68' : '#fff3b5', observed ? 4 : 2);
  if (!observed && p.level.obstacle) arc(c, q.x, q.y, 24 + pulse * 3, '#ffecb2a6', 2);
}

export function forge(c: Brush, art: Art, p: Forge) {
  const b = p.level.obstacle;
  if (b) {
    const q = centre(b);
    art.draw(c, 'stone-block', q.x, q.y, (b.w * cell) / 138, (b.h * cell) / 76);
    const ratio = p.stock / p.level.stock;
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
    c.fillText(String(p.stock), 146, 0);
    c.restore();
    if (p.stop && p.hint > p.age) arc(c, p.stop.x, p.stop.y, 26, '#ffb37d', 3);
  } else {
    for (let i = 0; i < 3; i++) {
      art.draw(c, 'stone-block', 74, 421 + i * 73, 1.6, 1);
      art.draw(c, 'stone-block', 924, 421 + i * 73, 2.45, 1);
    }
  }
  copper(c, p.field, p.strokes);
  pad(c, p, p.from, p.observed[0]);
  pad(c, p, p.to, p.observed[1]);
  if (!b) {
    const base = p.waxBase;
    if (p.shield === 2) {
      c.save();
      c.strokeStyle = '#baf5ffe6';
      c.lineWidth = 2;
      c.setLineDash([4, 7]);
      c.beginPath();
      c.roundRect(base.x - 91, base.y + 2, 182, 28, 6);
      c.stroke();
      c.restore();
      for (const d of [-1, 1])
        line(
          c,
          [
            { x: base.x + 85 * d, y: base.y - 24 },
            { x: base.x + 85 * d, y: base.y },
            { x: base.x + 44 * d, y: base.y },
          ],
          5,
          '#d5e2e4bb'
        );
    }
    art.draw(c, p.damaged ? 'wax-soft' : 'wax-figure', base.x, base.y);
    if (p.shield < 0 || p.grip?.lifted) {
      c.save();
      c.lineWidth = 2.4;
      c.setLineDash([9, 7]);
      c.strokeStyle = '#fff1a9dd';
      c.beginPath();
      c.roundRect(p.target.x - 99, p.target.y - 16, 198, 32, 5);
      c.stroke();
      c.restore();
    }
    const danger = clamp((p.waxHeat - 22) / 38);
    const pos = { x: base.x, y: base.y - 151 };
    dot(c, '#11293cce', pos.x, pos.y, 22);
    glow(c, pos.x, pos.y, 35, '255,103,42', danger * 0.62);
    arc(c, pos.x, pos.y, 18, '#ffffff6a', 3);
    arc(c, pos.x, pos.y, 18, p.damaged ? '#ff7746' : '#ffcd70', 4, danger);
    art.draw(c, p.damaged ? 'wax-soft' : 'wax-figure', pos.x, pos.y + 12, 0.19);
    for (let i = 0; i < 2; i++) {
      const q = p.mat(i);
      if (p.grip?.part === i) glow(c, q.x, q.y, 132, '249,230,176', 0.58, 0.35);
      art.draw(c, i ? 'plastic-mat' : 'rubber-mat', q.x, q.y);
    }
  }
}
