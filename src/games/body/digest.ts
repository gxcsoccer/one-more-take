import { clamp, ease, mix, point } from '../../sim/body';
import { type Mouth } from '../../sim/body/digest';
import { dot, glow, type Art, type Brush } from './art';

export function mouth(c: Brush, art: Art, p: Mouth) {
  const { draw, kit, reduce } = art;
  const { origin, zoom, opening, bite } = p.level;
  const close = p.contact;
  const now = p.age;
  const phase = p.swallowing < 0 ? 0 : ease((now - p.swallowing) / 0.55);
  const swallow = p.travel;
  const afterBite = now - p.lastBite;
  const pulse = reduce.matches ? 0 : 0.5 + 0.5 * Math.sin(now * 4);
  const wet = clamp(p.wet / p.level.soft);
  c.save();
  c.translate(origin.x, origin.y);
  c.scale(zoom, zoom);
  const shade = c.createRadialGradient(4, 40, 4, 4, 40, 264);
  shade.addColorStop(0, '#09183196');
  shade.addColorStop(1, '#09183100');
  c.fillStyle = shade;
  c.fillRect(-260, -225, 530, 530);
  draw(c, 'oral-cavity', 0, 0);
  // The throat is behind the tongue. Its dashed seat first shows the size
  // of the bolus that can pass, then lights up for the backward swipe.
  const x = opening.x,
    y = opening.y;
  const blocked = 1 - ease((now - p.lastRejected) / 0.55);
  c.save();
  c.globalAlpha = 1 - phase;
  if (p.ready) glow(c, x, y, 66, '255,180,42', 0.26 + 0.16 * pulse);
  c.beginPath();
  c.roundRect(x - 32, y - 52, 64, 105, 31);
  c.fillStyle = p.ready ? '#ffba472a' : '#471d2c60';
  c.fill();
  c.setLineDash([7, 7]);
  c.strokeStyle = blocked > 0 ? '#ff9a74' : p.ready ? '#ffed9e' : '#fff3c589';
  c.lineWidth = p.ready ? 2.7 : 1.7;
  c.stroke();
  if (!p.ready) draw(c, 'bolus', x, y, 0.7, 0.7, 0.16);
  c.restore();
  draw(c, 'tongue', -4 - 12 * swallow, 73 - close * 26 - swallow * 6, 0.93 + 0.02 * swallow, 0.82 + swallow * 0.04);
  if (p.ready && !p.won && p.swallowing < 0) {
    for (let k = 0; k < 7; k++) {
      const f = ((k + (reduce.matches ? 0 : now * 3)) / 7) % 1;
      const trailX = mix(bite.x + 42, x, f);
      const trailY = mix(bite.y, y, f) - 16 * Math.sin(f * Math.PI);
      const alpha = clamp(Math.sin(f * Math.PI));
      c.save();
      c.globalAlpha = 0.38 + 0.62 * alpha;
      dot(c, '#ffe884', trailX, trailY, 1.9 + alpha * 1.6);
      c.restore();
    }
  }
  const food = p.position;
  const shrink = 1 - 0.19 * p.amount;
  const fade = 1 - ease((phase - 0.65) / 0.35);
  c.save();
  c.globalAlpha = fade;
  // Meet the cutting edges at y = −47 and y = 2. Each sprite has
  // different transparent margins, including during the cross-fade.
  const compress = close * (1 - swallow);
  const size = shrink * (p.handling ? 0.97 : 1);
  const lateral = shrink * (1 + 0.055 * close);
  const into = clamp((p.wet - (p.level.enough - 1)) / 0.94);
  const id = !p.chews ? 'bite' : p.chews < 3 ? 'bite-split' : 'bite-chewed';
  function biteLayer(key: string, up: number, down: number, alpha: number) {
    const sy = 49 / (up + down);
    draw(c, key, food.x, mix(food.y, -47 + up * sy, compress), lateral * 0.96, mix(0.96 * size, sy, compress), alpha);
  }
  if (id === 'bite') biteLayer(id, 48, 43, 1 - into);
  else if (id === 'bite-split') biteLayer(id, 40, 36, 1 - into);
  else biteLayer(id, 33, 30, 1 - into);
  if (into > 0) biteLayer('bolus', 48, 47, into);
  c.translate(food.x, mix(food.y, -22, compress));
  c.scale(lateral, mix(size, 0.56, compress));
  if (p.wet > 0 && p.swallowing < 0) {
    c.lineWidth = 2.6;
    c.lineCap = 'round';
    c.strokeStyle = '#beffffd2';
    c.globalAlpha *= wet;
    c.beginPath();
    c.moveTo(-25, -8);
    c.quadraticCurveTo(-23, -30, -8, -32);
    c.stroke();
  }
  c.restore();
  c.save();
  draw(c, 'teeth-upper', 6, -66);
  const hinge = point(kit.assets.jaw.hinge!);
  c.translate(9 + hinge.x, 73 + hinge.y);
  c.rotate(close * 0.258);
  draw(c, 'jaw', -hinge.x, -hinge.y);
  c.restore();
  if (p.swallowing < 0) {
    const dropT = clamp((afterBite - 0.05) / 0.37);
    if (afterBite < 0.45 && dropT > 0) {
      for (let i = 0; i < 3; i++) {
        const t = clamp(dropT * 1.2 - i * 0.095);
        draw(
          c,
          'saliva',
          bite.x + 48 * (i - 1) + 5 * Math.sin(4 * t),
          -60 + t * 59,
          0.45,
          0.56,
          Math.sin(t * Math.PI)
        );
      }
    }
    if (p.chews > 0 && afterBite >= 0.1 && afterBite < 0.44 && !reduce.matches) {
      const f = (afterBite - 0.1) / 0.34;
      for (let i = 0; i < 6; i++) {
        const dir = i % 2 ? 1 : -1;
        const x = food.x + dir * (32 + 14 * (i % 3) + Math.sin(f * Math.PI) * (5 + (i % 5)));
        draw(
          c,
          'crumb-' + (i % 3),
          x,
          food.y + 14 - 19 * close - 11 * Math.sin(f * Math.PI + i * 0.8),
          0.16 + 0.045 * (i % 3),
          0.17,
          1 - ease((f - 0.58) / 0.42)
        );
      }
    }
  }
  c.restore();
  // Each closing motion releases the next bead, filled only when it wets the bite.
  c.save();
  c.translate(origin.x, origin.y + 296);
  const n = p.level.soft;
  for (let i = 0; i < n; i++) {
    const x = 39 * (i - (n - 1) / 2) + (i < p.level.enough ? -8 : 8),
      fill = clamp(p.wet - i);
    if (fill > 0) glow(c, x, 1, 23, '113,251,255', fill * 0.25);
    c.save();
    c.translate(x, 0);
    c.beginPath();
    c.moveTo(0, -11);
    c.bezierCurveTo(-5, -5, -15, 6, -4, 10);
    c.bezierCurveTo(12, 14, 11, 1, 0, -11);
    c.strokeStyle = fill ? '#d3fcff' : '#bbdddf92';
    c.lineWidth = 1.5;
    c.closePath();
    c.stroke();
    if (fill) draw(c, 'saliva', 0, 0, 0.59, 0.59, fill);
    c.restore();
  }
  c.beginPath();
  c.moveTo(39, -12);
  c.lineTo(39, 12);
  c.strokeStyle = p.ready ? '#ffe79c' : '#d3eceb68';
  c.lineWidth = 1.6;
  c.stroke();
  c.restore();
}
