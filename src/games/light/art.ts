import type { Brush, Sprites } from '../../kit/sprites';
import type { View } from '../../kit/world-scene';
import type { Point } from '../../sim/beam';
export type Art = Pick<Sprites, 'draw' | 'images' | 'assets'>;
export const at = (d: number, z = 0, h = 0): Point => ({ x: 209 + d + z, y: 595 - 0.104 * d + 0.285 * z - h });

export function path(list: Point[], closed = true) {
  const p = new Path2D();
  for (const v of list) p.lineTo(v.x, v.y);
  if (closed) p.closePath();
  return p;
}
export function stroke(c: Brush, p: Path2D, color: string, w: number) {
  c.strokeStyle = color;
  c.lineWidth = w;
  c.stroke(p);
}
export function gradient(c: Brush, a: Point, b: Point, ...colors: string[]) {
  const g = c.createLinearGradient(a.x, a.y, b.x, b.y);
  colors.forEach((color, i) => g.addColorStop(i / (colors.length - 1), color));
  return g;
}
export function room(art: Art) {
  const buffer = document.createElement('canvas');
  const b = buffer.getContext('2d', { alpha: false })!;
  const { draw } = art;
  let previous: View | undefined;
  return (c: Brush, v: View, windowShift: number) => {
    if (previous !== v) {
      previous = v;
      buffer.width = v.width;
      buffer.height = v.height;
      const left = v.left / v.scale,
        top = v.top / v.scale,
        width = v.width / v.scale,
        height = v.height / v.scale,
        stretch = Math.max(width / 1358, 1);
      b.setTransform(v.scale, 0, 0, v.scale, v.left, v.top);
      b.fillStyle = '#101a2b';
      b.fillRect(-left, -top, width, height);
      b.fillStyle = gradient(b, { x: 0, y: 0 }, { x: 0, y: 512 }, '#101a2b', '#1b344a', '#132339');
      b.fillRect(-left, -top, width, 512 + top);
      draw(b, 'paneling', 512, 0, stretch, 1);
      draw(b, 'pilaster', 364, 462, 0.82, 0.97);
      draw(b, 'pilaster', 568, 451, 0.84, 0.97);
      draw(b, 'pilaster', 1011, 424, 0.93);
      draw(b, 'floor', 512, 465, stretch, Math.max(1, (height - top - 465) / 337));
      const veil = b.createRadialGradient(540, 364, 0, 540, 364, 690);
      veil.addColorStop(0, '#08112400');
      veil.addColorStop(0.62, '#0710240d');
      veil.addColorStop(1, '#060f22ae');
      b.fillStyle = veil;
      b.fillRect(-left, -top, width, height);
    }
    c.save();
    c.resetTransform();
    c.drawImage(buffer, 0, 0);
    c.restore();
    draw(c, 'window', 153 + windowShift, 412, 0.88);
  };
}
