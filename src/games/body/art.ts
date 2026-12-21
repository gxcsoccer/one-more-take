import type { View } from '../../kit/world-scene';
import { worldArt, arc, dot, tau, type Brush, type WorldSheet, type Sprite, type Stops } from '../../kit/sprites';
import { point, type Pair, type Point, type Region } from '../../sim/body';
export { arc, dot, tau, glow, type Brush } from '../../kit/sprites';
export type Stamp = Sprite & {
  regions?: Record<string, Pair>;
  hinge?: Pair;
  radius?: number;
  place?: Pair;
  inlet?: Pair;
  outlet?: Pair;
  digits?: Pair;
  icon?: Pair;
  distal?: Pair;
  mouth?: Pair;
  shoulder?: Pair;
  hip?: Pair;
  gut?: Pair;
  chest?: Pair;
  cup?: Pair;
  transfer?: Pair;
  goal?: number;
};
export interface Kit extends WorldSheet {
  assets: Record<string, Stamp>;
  paths: Record<string, Pair[]>;
  field: Stops;
}
export async function bodyArt(id: number) {
  const bank = await worldArt<Kit>('body', id);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  function icon(c: Brush, id: string, x: number, y: number, size: number, alpha = 1) {
    const a = bank.assets[id],
      s = size / Math.max(a.w, a.h);
    bank.draw(c, id, x + s * (a.ax - a.w / 2), y + s * (a.ay - a.h / 2), s, s, alpha);
  }
  return { ...bank, reduce, icon };
}
export type Art = Awaited<ReturnType<typeof bodyArt>>;
export function layer(w = 1, h = 1) {
  const obj = document.createElement('canvas');
  obj.width = w;
  obj.height = h;
  return obj.getContext('2d')!;
}
export function path(c: Brush, points: Point[], ink: string, width: number) {
  c.beginPath();
  c.moveTo(points[0].x, points[0].y);
  for (let n = 1; n < points.length; n++) c.lineTo(points[n].x, points[n].y);
  c.strokeStyle = ink;
  c.lineWidth = width;
  c.lineJoin = c.lineCap = 'round';
  c.stroke();
}
export function number(c: Brush, n: number, x: number, y: number, color = '#fff4ce', size = 23) {
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = '600 ' + size + 'px system-ui';
  c.fillStyle = color;
  c.fillText(String(n), x, y);
}
export function origin(kit: Kit, region: Region) {
  const q = point(kit.assets.torso.regions![region]);
  return { x: 138 + q.x * 0.825, y: 350 + q.y * 0.825 };
}

export function atlas(art: Art) {
  const g = layer();
  let previous = '';
  const { kit, draw } = art;
  function map(c: Brush, region: Region, turn = 0) {
    const pin = origin(kit, region);
    const angle = -Math.PI * 0.5 * turn,
      scale = 1 - 0.47 * turn;
    const dx = (pin.x - 138) * scale,
      dy = (pin.y - 350) * scale;
    const x = 138 + 24 * turn,
      y = 350 + 34 * turn;
    const p = {
      x: x + dx * Math.cos(angle) - dy * Math.sin(angle),
      y: y + dx * Math.sin(angle) + dy * Math.cos(angle),
    };
    const rings = region === 'small' || region === 'large' || region === 'stomach';
    const r = rings ? 66 : region === 'gullet' ? 46 : 36;
    c.save();
    c.globalAlpha = 0.23;
    c.fillStyle = '#286764';
    c.beginPath();
    c.moveTo(p.x, p.y);
    c.lineTo(438, 169);
    c.lineTo(454, 621);
    c.fill();
    c.restore();
    for (const sign of [-1, 1]) {
      const from = { x: p.x + r * 0.6, y: p.y + r * sign * 0.78 };
      path(c, [from, { x: 420, y: 376 + sign * 220 }], '#e0eebb60', 1.25);
    }
    c.save();
    c.translate(x, y);
    c.rotate(angle);
    draw(c, 'torso', 0, 0, 0.825 * scale);
    draw(c, 'digestive-map', 0, 0, 0.825 * scale);
    c.restore();
    draw(c, 'locator', p.x, p.y, r / 78);
    arc(c, p.x, p.y, r, '#ffdb75bd', 1.4);
    dot(c, '#ffd775', p.x + r, p.y, 2.3);
  }
  function drawStatic(v: View, region: Region) {
    const { width, height, scale, left, top } = v;
    g.canvas.width = width;
    g.canvas.height = height;
    g.setTransform(scale, 0, 0, scale, left, top);
    const field = g.createLinearGradient(0, -top / scale, 0, (height - top) / scale);
    for (const [t, col] of kit.field) field.addColorStop(t, col);
    g.fillStyle = field;
    g.fillRect(-left / scale, -top / scale, width / scale, height / scale);
    for (let x = 16 - 28 * Math.ceil(left / (28 * scale)); x < 1024 + left / scale; x += 28) {
      for (let y = 17 - 28 * Math.ceil(top / (28 * scale)); y < (height - top) / scale; y += 28)
        dot(g, '#e8ffe91b', x, y, 0.85);
    }
    const detail = region !== 'runner' && region !== 'joint';
    if (detail && region !== 'gullet') map(g, region);
    const cx = detail ? 640 : 512,
      cy = 387;
    const r = region === 'small' || region === 'large' ? 351 : 322;
    arc(g, cx, cy, r, '#c0f8ec19', 1);
    for (let i = 0; i < 80; i++) {
      const theta = (i * tau) / 80;
      const at = (d: number) => ({ x: cx + Math.cos(theta) * (r + d), y: cy + Math.sin(theta) * (r + d) });
      path(g, [at(-2), at(i % 5 === 0 ? 4 : 1)], i % 5 === 0 ? '#d8fff53b' : '#d8fff523', 1);
    }
  }
  return (c: Brush, v: View, region: Region, turn = 0) => {
    const key = [v.width, v.height, v.scale, v.top, region].join('-');
    if (key !== previous) {
      drawStatic(v, region);
      previous = key;
    }
    c.save();
    c.resetTransform();
    c.drawImage(g.canvas, 0, 0);
    c.restore();
    if (region === 'gullet') map(c, region, turn);
  };
}

export function droplet(c: Brush, x: number, y: number, size: number, ink: string) {
  c.save();
  c.translate(x, y);
  c.scale(size / 10, size / 10);
  c.beginPath();
  c.moveTo(0, -11);
  c.bezierCurveTo(-2, -7, -8, -2, -8, 3);
  c.bezierCurveTo(-8, 12, 8, 12, 8, 3);
  c.bezierCurveTo(8, -2, 2, -7, 0, -11);
  c.fillStyle = ink;
  c.fill();
  arc(c, 0, 3, 5, '#fffce3b8', 1.6, 0.18, 0.29);
  c.restore();
}
export function arrow(c: Brush, x: number, y: number, a: number, ink: string, span = 19) {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  path(
    c,
    [
      { x: -span / 2, y: 0 },
      { x: span / 2, y: 0 },
    ],
    ink,
    2.5
  );
  path(
    c,
    [
      { x: span / 2 - 5, y: -5 },
      { x: span / 2, y: 0 },
      { x: span / 2 - 5, y: 5 },
    ],
    ink,
    2.5
  );
  c.restore();
}
