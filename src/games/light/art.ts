import { manifest, sprites, type Sheet, type Brush } from '../../kit/sprites';
import type { Point } from '../../sim/beam';

export async function atlas() {
  const bank = sprites();
  const base = new URL('assets/light/kit.json', document.baseURI);
  const kit = await manifest<
    Sheet & { levels: Record<number, string[]>; sharedUI: { manifest: string; ids: string[] } }
  >(base);
  const shared = new URL(kit.sharedUI.manifest, base),
    ui = await manifest<Sheet>(shared);
  return {
    ...bank,
    select: (n: number) =>
      bank.load([
        { base, sheet: kit, ids: kit.levels[n] },
        { base: shared, sheet: ui, ids: kit.sharedUI.ids },
      ]),
  };
}
export type Art = Awaited<ReturnType<typeof atlas>>;
export const at = (d: number, z = 0, h = 0): Point => ({ x: 209 + d + z, y: 595 - 0.104 * d + 0.285 * z - h });
export const minus = (a: Point, b: Point) => ({ x: a.x - b.x, y: a.y - b.y });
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
export interface View {
  width: number;
  height: number;
  scale: number;
  x: number;
  y: number;
}
export function room(art: Art) {
  const buffer = document.createElement('canvas');
  const b = buffer.getContext('2d', { alpha: false })!;
  const { draw } = art;
  return (c: Brush, v: View) => {
    if (buffer.width !== v.width || buffer.height !== v.height) {
      buffer.width = v.width;
      buffer.height = v.height;
      const left = v.x / v.scale,
        top = v.y / v.scale,
        stretch = Math.max((1024 + 2 * left) / 1358, 1);
      b.setTransform(v.scale, 0, 0, v.scale, v.x, v.y);
      b.fillStyle = '#101a2b';
      b.fillRect(-left, -top, 1024 + 2 * left, 768 + 2 * top);
      b.fillStyle = gradient(b, { x: 0, y: 0 }, { x: 0, y: 512 }, '#101a2b', '#1b344a', '#132339');
      b.fillRect(-left, -top, 1024 + 2 * left, 512 + top);
      draw(b, 'paneling', 512, 0, stretch, 1);
      draw(b, 'window', 153, 412, 0.88);
      draw(b, 'pilaster', 364, 462, 0.82, 0.97);
      draw(b, 'pilaster', 568, 451, 0.84, 0.97);
      draw(b, 'pilaster', 1011, 424, 0.93);
      draw(b, 'floor', 512, 465, stretch, Math.max(1, (303 + top) / 337));
      const veil = b.createRadialGradient(540, 364, 0, 540, 364, 690);
      veil.addColorStop(0, '#08112400');
      veil.addColorStop(0.62, '#0710240d');
      veil.addColorStop(1, '#060f22ae');
      b.fillStyle = veil;
      b.fillRect(-left, -top, 1024 + 2 * left, 768 + 2 * top);
    }
    c.save();
    c.resetTransform();
    c.drawImage(buffer, 0, 0);
    c.restore();
  };
}
