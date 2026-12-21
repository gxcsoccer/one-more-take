import { clamp, ease, mix } from '../../sim/body';
import { arc, arrow, dot, droplet, number, path, tau, type Brush } from './art';

const gold = '#ffe27e',
  tissue = '#ee9c83',
  mint = '#b8f6eb',
  inner = '#844856';

// A cutaway, separate from the live organ. Only progress inside this
// drawing changes during a preview. There is no finger or hit location.
export function example(c: Brush, id: string, t: number) {
  const u = ease((t - 0.11) / 1.44);
  c.fillStyle = '#071d2c95';
  c.fillRect(-4096, -4096, 9216, 9216);
  c.translate(512, 375);
  c.scale(1.4, 1.4);
  c.beginPath();
  c.roundRect(-179, -132, 358, 264, 48);
  c.fillStyle = '#102e41f5';
  c.fill();
  c.setLineDash([6, 8]);
  c.lineWidth = 2.5;
  c.strokeStyle = mint;
  c.stroke();
  c.setLineDash([]);
  c.globalAlpha *= 0.9;
  if (id === 'grind' || id === 'wet' || id === 'swipe') {
    const chew = id === 'swipe' ? 0 : Math.sin(Math.PI * u * (id === 'wet' ? 6 : 3)) ** 2;
    const shift = id === 'grind' ? Math.sin(tau * u) * 28 : 0;
    path(
      c,
      [
        { x: -128, y: -62 },
        { x: 59, y: -62 },
        { x: 111, y: -34 },
        { x: 111, y: 73 },
      ],
      tissue,
      15
    );
    path(
      c,
      [
        { x: -128 + shift, y: 63 - chew * 32 },
        { x: 42 + shift, y: 63 - chew * 32 },
      ],
      tissue,
      18
    );
    for (const sign of [-1, 1])
      for (let i = -2; i < 2; i++) {
        c.beginPath();
        c.roundRect(-48 + i * 29 + (sign === 1 ? shift : 0), sign < 0 ? -64 : 30 - chew * 24, 26, 34, 9);
        c.fillStyle = '#fff0ca';
        c.fill();
      }
    if (id === 'swipe') {
      const q = ease(u / 0.76);
      dot(c, gold, mix(-55, 77, q), mix(0, 65, ease((u - 0.7) / 0.3)), 19);
      c.save();
      c.translate(-1, 0);
      c.scale(2.5, 2.5);
      arrow(c, 0, 0, 0, mint, 24);
      c.restore();
      path(
        c,
        [
          { x: 52, y: 17 },
          { x: 52, y: 73 },
        ],
        tissue,
        9
      );
    } else {
      const n = Math.floor(u * 5) + 1;
      for (let i = 0; i < n; i++) dot(c, gold, -40 + shift * 0.38 + (i - (n - 1) / 2) * 16, 0, 23 / Math.sqrt(n));
      if (id === 'wet') {
        for (let i = 0; i < 6; i++)
          droplet(c, -91 + 34 * i, -99, 12, i + 1 <= Math.round(u * 6) ? '#83e9ff' : '#376674');
        number(c, Math.round(u * 6), 119, -98, mint, 23);
      } else {
        c.save();
        c.translate(0, 99);
        c.scale(2, 2);
        arrow(c, 0, 0, 0, mint, 55);
        arrow(c, 0, 0, Math.PI, mint, 55);
        c.restore();
      }
    }
    return;
  }
  if (id === 'down' || id === 'right') {
    if (id === 'down') c.rotate(Math.PI / 2);
    const x = mix(-91, 94, u);
    for (const sign of [-1, 1]) {
      const points = Array.from({ length: 61 }, (_, i) => {
        const dx = -114 + i * 3.8;
        return { x: dx, y: sign * (43 - 23 * ease(1 - Math.abs(dx - x + 42) / 35)) };
      });
      path(c, points, inner, 23);
      path(c, points, tissue, 12);
      for (const station of [-45, 45]) {
        dot(c, x >= station ? gold : '#406b70', station, sign * 72, 8);
        arc(c, station, sign * 72, 9, mint, 1.8);
      }
    }
    dot(c, gold, x, 0, 24);
    arc(c, x - 41, 0, 26, mint, 3);
    c.save();
    c.scale(2, 2);
    arrow(c, 0, 49, 0, mint, 60);
    c.restore();
    return;
  }
  if (id === 'upper' || id === 'lower') {
    const sign = id === 'upper' ? -1 : 1;
    for (const side of [-1, 1]) {
      path(
        c,
        [
          { x: -135, y: side * 81 },
          { x: 135, y: side * 81 },
        ],
        side === sign ? '#d34853' : '#713e50',
        26
      );
      for (let i = 0; i < 6; i++)
        dot(c, side === sign ? '#ff8477' : '#995653', ((i * 47 + u * 108) % 267) - 133, side * 81, 7);
      path(
        c,
        [
          { x: -135, y: side * 28 },
          { x: 135, y: side * 28 },
        ],
        tissue,
        9
      );
    }
    for (let i = 0; i < 2; i++) {
      const phase = clamp((u - i * 0.38) / 0.53);
      dot(c, gold, -64 + i * 77 + 55 * ease((phase - 0.6) / 0.4), sign * 81 * ease(phase / 0.64), 10);
    }
    return;
  }
  if (id === 'clockwise' || id === 'anticlockwise' || id === 'mixed') {
    const sign = id === 'anticlockwise' ? -1 : 1;
    dot(c, inner, 0, 0, 92);
    arc(c, 0, 0, 94, tissue, 12);
    if (id === 'mixed')
      for (let i = 0; i < 3; i++) {
        const a = (i * tau) / 3 + 0.42;
        const d = 64 - 46 * ease(3 * u - i);
        droplet(c, Math.sin(a) * d, -Math.cos(a) * d, 14, '#aeec96');
      }
    c.scale(sign, 1);
    for (let i = 0; i < 9; i++) {
      const a = u * tau + i * 2.4;
      dot(c, gold, (22 + i * 5) * Math.cos(a), (22 + i * 5) * Math.sin(a), 4 + i * 0.5);
    }
    arc(c, 0, 0, 76, mint, 3, u);
    c.rotate(u * tau);
    c.translate(0, -76);
    c.scale(2, 2);
    arrow(c, 0, 0, 0, mint, 10);
  }
}
