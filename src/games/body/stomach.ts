import { clamp, point, ease, mix, between, type Point } from '../../sim/body';
import type { Stomach } from '../../sim/body/stomach';
import { arc, dot, glow, layer, path, tau, type Art, type Brush } from './art';

// Move a portion of the mixture around the lower curve and through the
// sphincter. The last portion leaves before the ring is allowed to close.
function leave(start: Point, exit: Point, t: number) {
  const path = [
    start,
    { x: 56, y: 70 },
    { x: 4, y: 99 },
    { x: -92, y: 103 },
    { x: exit.x + 13, y: exit.y - 26 },
    exit,
    { x: exit.x - 12, y: exit.y + 37 },
  ];
  const q = clamp(t) * (path.length - 1),
    i = Math.floor(q);
  return between(path[i], path[Math.min(i + 1, path.length - 1)], q - i);
}
export function chamber(art: Art) {
  const { draw, kit, reduce } = art;
  const { w, h, ax, ay, outlet } = kit.assets.stomach,
    exit = point(outlet!);
  let buffer: Brush | undefined;
  return (c: Brush, p: Stomach) => {
    const { origin, zoom, axis, radius, turns } = p.level;
    const z = p.progress,
      drain = p.out,
      open = p.opening,
      f = p.flow;
    const stir = reduce.matches ? 0 : p.strain;
    const a = (buffer ??= layer(w * 2, h * 2));
    a.setTransform(2, 0, 0, 2, ax * 2, ay * 2);
    a.clearRect(-ax, -ay, w, h);
    c.save();
    c.translate(origin.x, origin.y);
    c.scale(zoom, zoom);
    // The wall and its contents share the strain of the moving muscle.
    c.translate(axis.x, axis.y);
    c.rotate(Math.sin(f) * stir * 0.028);
    const stretch = 1 + 0.033 * stir * Math.cos(2 * f);
    c.scale(stretch, 1 / stretch);
    c.translate(-axis.x, -axis.y);
    draw(c, 'stomach', 0, 0);
    const blend = ease(z / 0.72);
    const surface = mix(7, -76, blend) + drain * 259;
    const tint = a.createLinearGradient(0, -110, 0, 146);
    tint.addColorStop(0, '#b4da7c');
    tint.addColorStop(0.48, '#93ae54');
    tint.addColorStop(1, '#615830');
    a.save();
    a.globalAlpha = 0.52 + 0.23 * blend;
    a.beginPath();
    a.moveTo(-ax, ay);
    for (let x = -ax; x <= ax; x += 5) {
      const y = surface + (4 + 12 * stir) * Math.sin(x * 0.021 - f) + (3 + 3 * stir) * Math.cos(x * 0.06 - f * 1.7);
      a.lineTo(x, y);
    }
    a.lineTo(ax, ay);
    a.closePath();
    a.fillStyle = tint;
    a.fill();
    a.strokeStyle = '#eeffd997';
    a.lineWidth = 2;
    a.stroke();
    a.restore();
    for (let i = 0; i < 38; i++) {
      const angle = i * 2.4 + f * (0.29 + 0.027 * (i % 6));
      const q = p.orbit(angle, 0.18 + ((i * 37) % 29) * 0.046);
      if (q.y > surface + 5) dot(a, '#edffce55', q.x, q.y, 0.9 + (i % 4) * 0.61);
    }
    for (let i = 0; i < 3; i++) {
      const t = f * 0.52 + (i * tau) / 3;
      arc(a, axis.x, axis.y, radius * (0.68 + i * 0.17), '#ebffb887', 1.9, stir * 0.26, t / tau);
    }
    const breakup = ease(z / 0.24),
      mash = ease((z - 0.33) / 0.62);
    const core = p.orbit(f * 0.46, 0.19 * breakup);
    draw(a, 'bolus', core.x, core.y, 1 - 0.38 * breakup, 1 - 0.38 * breakup, 1 - breakup);
    for (let i = 0; i < 16; i++) {
      const theta = i * 2.39 + f * (0.41 + (i % 5) * 0.028);
      const q = p.orbit(theta, (0.21 + ((i * 17) % 19) * 0.042) * breakup);
      a.save();
      a.translate(q.x, q.y);
      a.rotate(theta + f * 0.14);
      draw(
        a,
        'crumb-' + (i % 3),
        0,
        0,
        (0.42 + 0.096 * (i % 4)) * (1 - 0.54 * mash),
        0.5 * (1 - 0.5 * mash),
        breakup * (1 - mash)
      );
      a.restore();
    }
    for (let i = 0; i < 5; i++) {
      const pos = p.orbit(i * 2.55 + f * 0.42, 0.22 + 0.13 * i);
      const t = ease((drain - i * 0.071) / 0.67);
      const q = leave(pos, exit, t);
      a.save();
      a.translate(q.x, q.y);
      a.rotate(Math.sin(i + f) * 0.34 - 0.79 * t);
      draw(a, 'mash', 0, 0, 0.61 - 0.29 * t, 0.64 - 0.24 * t, mash * (1 - ease((t - 0.78) / 0.22)));
      a.restore();
    }
    for (const [i] of p.level.pockets.entries()) {
      if (p.dissolved.has(i)) continue;
      const q = p.pocket(i);
      a.save();
      a.globalAlpha = 1 - ease((z - 0.88) / 0.12);
      glow(a, q.x, q.y, 39, '186,240,90', 0.41);
      draw(a, 'juice', q.x, q.y, 0.58);
      arc(a, q.x, q.y, 29, '#daffb2aa', 1.35);
      a.restore();
    }
    a.save();
    a.globalCompositeOperation = 'destination-in';
    draw(a, 'stomach-mask');
    a.restore();
    c.drawImage(a.canvas, -ax, -ay, w, h);
    draw(c, 'stomach-lining');
    c.save();
    c.translate(exit.x, exit.y);
    c.rotate(0.29);
    if (p.smooth) glow(c, 0, 0, 64, '241,218,98', 0.37);
    c.beginPath();
    c.ellipse(0, 0, 42, 22, 0, 0, tau);
    c.fillStyle = '#482634';
    c.fill();
    draw(c, 'sphincter', 0, 0, 0.87, 0.85, 1 - open);
    draw(c, 'sphincter-open', 0, 0, 0.87, 0.85, open);
    if (open > 0) {
      for (let i = 0; i < 5; i++) {
        const t = clamp((drain - 0.4 - i * 0.075) / 0.3);
        if (t <= 0 || t >= 1) continue;
        draw(c, 'mash', 7 * Math.sin(t * 4), t * 62, 0.4, 0.49, Math.sin(t * Math.PI));
      }
    }
    c.restore();
    c.restore();
    if (!p.smooth) {
      // A broken circular stroke indicates the motion without choosing
      // clockwise or anticlockwise for the child.
      c.save();
      c.translate(origin.x + axis.x * zoom, origin.y + axis.y * zoom);
      for (let i = 0; i < p.sectors; i++) {
        const a = (tau * i) / p.sectors;
        const lit = p.swept.has(i);
        dot(
          c,
          lit ? '#ffe680' : '#ffefbeaa',
          radius * zoom * Math.cos(a),
          radius * zoom * Math.sin(a),
          lit ? 3.5 : 2
        );
      }
      c.restore();
    }
    for (let j = 0; j < turns; j++) {
      const x = origin.x + (j - (turns - 1) / 2) * 61,
        y = origin.y + 333;
      const u = clamp(z * turns - j);
      dot(c, '#0f2639', x, y, 21);
      arc(c, x, y, 20, '#9ebbbc77', 1.6);
      arc(c, x, y, 20, '#ffdb7f', 3, u);
      if (u === 1) draw(c, 'mash', x, y, 0.31);
      else {
        arc(c, x, y, 10, '#ceefda', 2, 0.81, -0.17);
        path(
          c,
          [
            { x: x - 3, y: y - 14 },
            { x: x - 7, y: y - 8 },
            { x, y: y - 6 },
          ],
          '#ceefda',
          2
        );
      }
    }
  };
}
