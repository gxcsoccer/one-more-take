import { lang, t } from '../../i18n';
import type { Direction } from '../../sim/hat';
import type { Point } from './hands';
import type { effects } from './hud';
import { ease, lerp } from './pose';

export type Paint = ReturnType<typeof effects>['paint'];
const ice = '#95f8ff',
  hot = '#ff9852',
  ink = '#302037';

export function arrow({ line }: Paint, at: Point, dir: number, u: number, colour: string) {
  const { x, y } = at;
  for (const [w, color] of [
    [0.97, ink],
    [0.58, colour],
  ] as const) {
    line(w * u, color, x - dir * 2.65 * u, y, x, y);
    line(w * u, color, x - dir * 1.15 * u, y - 1.19 * u, x, y, x - dir * 1.15 * u, y + 1.19 * u);
  }
}

export function trail({ c, line }: Paint, from: Point, to: Point, dir: Direction, k: number) {
  c.save();
  c.setLineDash([1, 10 * k]);
  line(3.6 * k, dir > 0 ? hot : ice, from.x, from.y, to.x, to.y);
  c.restore();
}
export function teachingHand(p: Paint, from: Point, to: Point, dir: Direction, b: number, time: number, k: number) {
  if (b < 0 || b >= 2.72) return;
  const travel = ease((b - 0.21) / 1.58);
  const at = { x: lerp(from.x, to.x, travel), y: lerp(from.y, to.y, travel) };
  const { c, guide, power } = p;
  c.save();
  c.globalAlpha = ease(b / 0.18) * (1 - ease((b - 2.29) / 0.43));
  if (travel < 1) trail(p, at, to, dir, k);
  power(at, dir, time, k);
  c.restore();
  // Lift the hand away as soon as the pack lands. The token stays.
  if (travel < 1) guide.point(from, to, travel, ease(b / 0.18) * (1 - ease((b - 1.56) / 0.23)));
}

// Keep the transition on the stage. The falling top stick is timed
// to the physical clap, and the take number stays in the corner.
export function slate(p: Paint, act: 1 | 2, age: number, title = false) {
  if (age >= 2.8) return;
  const { c, line } = p;
  const k = Math.min(innerWidth / 520, innerHeight / 465, 1.48);
  const w = title ? 290 : 232;
  const fade = ease((2.8 - age) / 0.59);
  c.save();
  c.translate(innerWidth / 2, innerHeight * 0.43 - 18 * k * (1 - fade));
  c.scale(k, k);
  c.globalAlpha = fade;
  c.fillStyle = '#101c2b';
  c.strokeStyle = '#ffe198';
  c.lineWidth = 2;
  c.beginPath();
  c.roundRect(-w / 2, -36, w, 84, 7);
  c.fill();
  c.stroke();
  c.fillStyle = '#fff6d4';
  c.font = '850 26px system-ui,sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(title ? t('hat.return') : lang === 'zh' ? '正式开拍' : 'Rolling!', 0, 19, w - 34);
  c.fillStyle = '#ffc05b';
  c.font = '800 14px system-ui,sans-serif';
  c.textAlign = 'left';
  c.fillText('06  /  0' + act, -w / 2 + 13, -15);
  c.textAlign = 'right';
  c.fillText(title ? (lang === 'zh' ? '第二段' : 'Part 2') : lang === 'zh' ? '第 1 条' : 'Take 1', w / 2 - 13, -15);
  c.translate(-w / 2 + 2, -42);
  c.rotate(-0.34 * (1 - ease(age / 0.31)) - 0.04 * Math.sin(Math.PI * ease((age - 0.31) / 0.17)));
  line(13, '#161c29', 0, 0, w - 4, 0);
  c.lineCap = 'butt';
  for (let i = 7; i < w - 12; i += 23) line(10, '#fff4dc', i, -5, i + 6, 5);
  c.restore();
}
