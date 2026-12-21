import { arc, dot, glow, tau, type Brush } from '../../kit/sprites';
import { flowerRadius, type Sight } from '../../sim/light/sight';
import { ease } from '../../sim/light/optics';
import { gradient, stroke } from './art';

// Night bloom. Only the flower head counts toward the illuminated
// area. The petals unfurl over two seconds after the shutter shades it.
export function flower(c: Brush, p: Sight) {
  const q = p.room.flower;
  if (!q) return;
  const open = ease(p.openness),
    r = flowerRadius,
    shaded = p.state.safe;
  c.save();
  c.translate(q.x, q.y);
  if (!shaded) glow(c, 0, 0, 96, '255,211,101', 0.74);
  dot(c, shaded ? '#102338ee' : '#d59848ed', 0, 0, r + 13);
  arc(c, 0, 0, r + 7, shaded ? '#6ca497' : '#dc7862', 2);
  arc(c, 0, 0, r + 7, '#74afa4', 3, open);
  c.save();
  if (shaded) c.globalAlpha *= 0.38;
  c.fillStyle = '#407c69';
  c.fill(new Path2D('M-2 21Q-32 32 -38 4Q-14 5 -2 21M1 17Q19 0 34 1Q31 25 1 17'));
  stroke(c, new Path2D('M0 33Q-2 20 2 3 M-22 14L0 25M0 20L23 9'), '#a5de96', 2);
  for (let i = 0; i < 10; i++) {
    c.save();
    c.translate(0, -6 * (1 - open));
    c.rotate(Math.PI * (1 - open));
    c.rotate((((i - 4.5) * tau) / 10) * (0.29 + 0.71 * open));
    c.scale(0.57 + 0.43 * open, i % 2 ? 0.88 : 1);
    const petal = new Path2D('M0 2C-8 -2 -15 -17 0 -34C15 -17 8 -2 0 2');
    c.fillStyle = gradient(
      c,
      { x: 0, y: -32 },
      { x: 0, y: 1 },
      shaded ? (i % 2 ? '#c4bcd9' : '#9fadd3') : '#fffde1',
      shaded ? '#9497bd' : '#fff1b9',
      shaded ? '#676599' : '#ebc18a'
    );
    c.fill(petal);
    stroke(c, petal, shaded ? '#dbd4ef' : '#fffdda', 1.2);
    stroke(c, new Path2D('M0 -5L0 -24'), shaded ? '#758cd0aa' : '#fefae8aa', 0.8);
    c.restore();
  }
  if (open > 0) {
    dot(c, '#df8932', 0, 0, 10 * open);
    dot(c, '#ffde64', 0, -1, 8 * open);
    for (let i = 0; i < 6; i++)
      dot(c, '#fff5bc', 4.7 * open * Math.cos((i * tau) / 6), 4.7 * open * Math.sin((i * tau) / 6) - 1, 1.6 * open);
  }
  c.restore();
  c.translate(34, 33);
  dot(c, shaded ? '#15655d' : '#ac402b', 0, 0, 18);
  arc(c, 0, 0, 18, '#fff5d1', 2);
  stroke(c, new Path2D(shaded ? 'M-8 0L-2 6L8 -6' : 'M-6 -6L6 6M6 -6L-6 6'), '#fff6d3', 4);
  c.restore();
}
