import { arc, dot, glow, tau, type Brush } from '../../kit/sprites';
import { photoRadius, type Sight } from '../../sim/light/sight';
import { ease } from '../../sim/light/optics';
import { gradient, path, stroke } from './art';

// A circular colour print in an instant-film border. Its image area has
// exactly the same radius as the disc tested against the beam.
export function print(c: Brush, p: Sight) {
  const q = p.room.photo;
  if (!q) return;
  const r = photoRadius,
    wash = ease(p.bleached),
    ok = p.state.safe;
  c.save();
  c.translate(q.x, q.y);
  c.rotate(0.11);
  c.lineJoin = c.lineCap = 'round';
  const frame = new Path2D();
  frame.roundRect(-r - 8, -r - 8, r * 2 + 16, r * 2 + 27, 4);
  c.shadowColor = '#041325be';
  c.shadowBlur = 9;
  c.shadowOffsetY = 4;
  c.fillStyle = gradient(c, { x: -39, y: -39 }, { x: 44, y: 52 }, '#fffbdb', '#dbc694');
  c.fill(frame);
  c.shadowColor = 'transparent';
  c.save();
  const disc = new Path2D();
  disc.arc(0, 0, r, 0, tau);
  c.clip(disc);
  c.fillStyle = gradient(c, { x: 0, y: -r }, { x: 0, y: r }, '#11467e', '#ff916e', '#ffce74');
  c.fill(disc);
  dot(c, '#fff698', 13, -13, 10);
  c.fillStyle = '#446299';
  c.fill(new Path2D('M-40 9L-21 -6L-9 3L9 -3L15 4L38 -6V40H-40Z'));
  c.fillStyle = '#24506a';
  c.fill(new Path2D('M-38 3L-10 -19L17 12L38 7V38H-38Z'));
  c.fillStyle = '#ffe5b5';
  c.fill(new Path2D('M-23 -9L-10 -19L1 -6L-10 -11L-13 -8L-15 -10Z'));
  c.fillStyle = '#249d9e';
  c.fillRect(-r, 11, 2 * r, r - 11);
  stroke(c, new Path2D('M0 15H20 M-17 21H7 M-4 27H5'), '#f1eab6', 2);
  c.globalAlpha = wash * 0.95;
  c.fillStyle = '#fff6d9';
  c.fill(disc);
  c.restore();
  arc(c, 0, 0, r + 1, ok ? '#178383' : '#df8454', 2.7);
  if (!ok) {
    glow(c, 0, 0, 75, '255,164,58', 0.4);
    for (let j = 0; j < 10; j++) {
      const u = (tau * j) / 10;
      stroke(
        c,
        path(
          [63, 74].map((d) => ({ x: d * Math.cos(u), y: d * Math.sin(u) })),
          false
        ),
        '#ffc566',
        3.5
      );
    }
  }
  c.translate(34, 38);
  dot(c, ok ? '#15655d' : '#ac402b', 0, 0, 17);
  arc(c, 0, 0, 17, '#fff5d1', 2);
  stroke(c, new Path2D(ok ? 'M-8 0L-2 6L8 -6' : 'M-6 -6L6 6M6 -6L-6 6'), '#fff6d3', 4);
  c.restore();
}
