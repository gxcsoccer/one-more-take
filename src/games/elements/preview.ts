import { clamp, smooth } from '../../sim/elements/lab';
import type { Art, Brush } from './art';

export const chalk = '#d6f9fb',
  gold = '#ffdb79',
  water = '#37c9fc',
  ink = '#123047',
  mint = '#90ffdc';

export function line(c: Brush, color: string, width: number, ...xy: number[]) {
  c.beginPath();
  c.moveTo(xy[0], xy[1]);
  for (let i = 2; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1]);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}

export function arrow(c: Brush, x: number, y: number, toX: number, toY: number, color = gold, width = 2.3) {
  const theta = Math.atan2(toY - y, toX - x);
  const d = Math.min(5.5, 0.37 * Math.hypot(toY - y, toX - x));
  line(c, color, width, x, y, toX, toY);
  c.save();
  c.translate(toX, toY);
  c.rotate(theta);
  line(c, color, width, -d, -d * 0.8, 0, 0, -d, d * 0.8);
  c.restore();
}

export function hand(c: Brush, a: Art, x: number, y: number, contact = true) {
  a.draw(c, 'hand', x, y, 0.19, 0.19, contact ? 0.96 : 0.47);
}

// A two-second model on a small slate. The scene underneath is frozen
// by the shared HUD. No lab, level state or input reaches the drawing.
export function cutaway(c: Brush, progress: number, draw: (u: number) => void) {
  const u = clamp(progress);
  c.save();
  c.globalAlpha *= smooth(u / 0.06) * (1 - smooth((u - 0.93) / 0.07));
  c.fillStyle = '#09253881';
  c.fillRect(-4096, -4096, 9216, 9216);
  c.translate(512, 375);
  c.scale(5.5, 5.5);
  c.lineJoin = c.lineCap = 'round';
  c.beginPath();
  c.roundRect(-53, -37, 106, 74, 10);
  c.fillStyle = '#102e42fa';
  c.fill();
  c.setLineDash([1.6, 1.8]);
  c.lineWidth = 0.74;
  c.strokeStyle = '#b6e8e4';
  c.stroke();
  c.setLineDash([]);
  c.clip();
  draw(u);
  c.restore();
}
