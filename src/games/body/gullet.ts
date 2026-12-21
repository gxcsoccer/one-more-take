import type { Gullet } from '../../sim/body/gullet';
import { arc, dot, glow, path, type Art, type Brush } from './art';

export function gullet(c: Brush, art: Art, p: Gullet) {
  const { length, origin, bands, exit } = p.level;
  const { draw, kit } = art;
  const { ax, ay, w, h } = kit.assets.gullet;
  const img = art.images.gullet,
    scale = img.naturalWidth / w;
  c.save();
  c.translate(origin.x, origin.y);
  c.rotate(p.angle);
  c.scale(p.scale, p.scale);
  c.translate(0, -length / 2);
  // Contract only the annulus under the moving fingers. Source rows
  // overlap slightly to avoid seams when the tube lies on its side.
  for (let row = 0; row < h; ) {
    const step = Math.min(4, h - row),
      sy = row - ay;
    const half = 1 - 0.38 * p.tightness(sy + step * 0.5);
    c.drawImage(img, 0, row * scale, w * scale, step * scale, -ax * half, sy, w * half, step + 0.65);
    row += step;
  }
  c.globalAlpha = p.visible;
  c.save();
  c.setLineDash([6, 5]);
  c.strokeStyle = '#ffeab189';
  c.lineWidth = 2;
  c.beginPath();
  c.ellipse(0, exit, 30, 40, 0, 0, 2 * Math.PI);
  c.stroke();
  c.restore();
  for (const s of bands) {
    const lit = p.lit.includes(s);
    for (const d of [-1, 1]) {
      dot(c, '#452438', d * 83, s, 8);
      arc(c, d * 83, s, 8, '#ffeab1b0', 1.3);
      if (lit) {
        glow(c, d * 83, s, 28, '255,204,71', 0.42);
        dot(c, '#ffe382', d * 83, s, 6);
      }
    }
    if (s > p.distance) {
      c.save();
      c.globalAlpha *= art.reduce.matches ? 0.7 : 0.6 + 0.25 * Math.cos(p.age * 4 - s * 0.013);
      path(
        c,
        [
          { x: -12, y: s - 4 },
          { x: 0, y: s + 4 },
          { x: 12, y: s - 4 },
        ],
        '#ffe6a4',
        3.5
      );
      c.restore();
    }
  }
  const force = p.tightness(p.ring),
    press = !!p.finger;
  const pulse = art.reduce.matches ? 0 : (1 + Math.sin(p.age * 3)) * 0.5;
  const arrived = p.distance >= exit;
  if (arrived) glow(c, 0, exit, 82, '255,196,42', 0.5);
  draw(c, 'bolus', 0, p.distance, 0.9 - 0.05 * force, 0.83 + 0.04 * force);
  if (!arrived || press) {
    if (press) glow(c, 0, p.ring, 90, '255,206,75', 0.36, 0.7);
    draw(c, 'squeeze', 0, p.ring, 1.03 - 0.21 * force, 0.92, press ? 1 : 0.8 + pulse * 0.18);
    for (const d of [-1, 1]) {
      const x = d * (120 - 8 * force - 5 * pulse);
      path(
        c,
        [
          { x: x + d * 9, y: p.ring - 8 },
          { x, y: p.ring },
          { x: x + d * 9, y: p.ring + 8 },
        ],
        '#fff8b7',
        3
      );
    }
  }
  c.restore();
}
