import { arc, dot, glow, tau, type Brush } from '../../kit/sprites';
import { flowerRadius, type Sight } from '../../sim/light/sight';
import { ease } from '../../sim/light/optics';
import { gradient, stroke } from './art';

// A single bloom in both states. When exposed the stem bends under
// the head. The radius used by the light test stays marked on the rim.
export function blossom(c: Brush, droop: number) {
  c.save();
  const x = 11 * droop,
    y = -9 + 18 * droop;
  c.fillStyle = '#488f73';
  c.fill(new Path2D('M-2 27Q-32 32 -36 10Q-15 8 -2 27M1 24Q16 5 33 6Q30 26 1 24'));
  c.beginPath();
  c.moveTo(0, 36);
  c.quadraticCurveTo(-15 * droop, -18, x, y);
  c.strokeStyle = '#bce897';
  c.lineWidth = 4;
  c.stroke();
  c.translate(x, y);
  c.rotate(droop * 0.58);
  const petal = new Path2D('M0 2C-9 -2 -11 -17 0 -26C11 -17 9 -2 0 2');
  for (let i = 0; i < 10; i++) {
    c.rotate(tau / 10);
    c.fillStyle = gradient(c, { x: 0, y: -26 }, { x: 0, y: 1 }, '#fff8ff', i % 2 ? '#efdbff' : '#d7ccff', '#9e85c1');
    c.fill(petal);
    stroke(c, petal, '#fffcf5', 1.1);
    stroke(c, new Path2D('M0 -5L0 -19'), '#a48dcc88', 0.9);
  }
  dot(c, '#cd7825', 0, 0, 8);
  dot(c, '#ffdb54', 0, -1, 6.7);
  for (let i = 0; i < 6; i++) dot(c, '#fff5bc', 4 * Math.cos((i * tau) / 6), 4 * Math.sin((i * tau) / 6) - 1, 1.2);
  c.restore();
}
export function flower(c: Brush, p: Sight) {
  const q = p.room.flower;
  if (!q) return;
  const open = ease(p.openness),
    shaded = p.state.safe;
  c.save();
  c.translate(q.x, q.y);
  dot(c, '#102338ee', 0, 0, flowerRadius + 13);
  if (!shaded) glow(c, 0, 0, 96, '255,211,101', 0.78);
  arc(c, 0, 0, flowerRadius + 7, shaded ? '#6ca497' : '#f3cb83', 2);
  arc(c, 0, 0, flowerRadius + 7, '#83d8bc', 3, open);
  c.save();
  if (shaded) c.globalAlpha *= 0.53;
  blossom(c, 1 - open);
  c.restore();
  if (p.picked !== undefined && !p.setup) {
    c.translate(34, 33);
    dot(c, shaded ? '#15655d' : '#ac402b', 0, 0, 18);
    arc(c, 0, 0, 18, '#fff5d1', 2);
    stroke(c, new Path2D(shaded ? 'M-8 0L-2 6L8 -6' : 'M-6 -6L6 6M6 -6L-6 6'), '#fff6d3', 4);
  }
  c.restore();
}
