import { arc, dot, type Brush } from '../../kit/sprites';
import { clamp } from '../../sim/light/optics';
import { bullseye, type Run } from '../../sim/light/run';
import { path, stroke, type Art } from './art';

const mint = '#9bf5df',
  gold = '#ffe395',
  light = '#fdf1ce',
  coral = '#ffae83';
const track = '#637c90';

// Each pair depicts what to compare. The eye remembers each observation
// even if the player goes back to the original position.
const symbols: Record<Run<unknown>['comparison'], [string, string]> = {
  slide: ['M6 0H-6L-1 -5M-6 0L-1 5', 'M-6 0H6L1 -5M6 0L1 5'],
  height: ['M-6 6H6M0 6V-6L-4 -2M0 -6L4 -2', 'M-6 6H6M0 -6V2L-4 -2M0 2L4 -2'],
  turn: ['M-6 0A6 6 0 1 0 6 0A6 6 0 1 0 -6 0', 'M0 -6V6'],
  pair: ['M-6 0A6 6 0 1 0 6 0A6 6 0 1 0 -6 0', 'M-6 5V0A6 6 0 0 1 6 0V5H2V0A2 2 0 0 0 -2 0V5Z'],
  material: ['M-3 -5H3V5H-3ZM0 -5V5', 'M-4 -5H4V5H-4ZM-2 1L1 -2'],
  sight: ['M-6 4L5 -4H0M5 -4V1', 'M-6 4L0 -5L6 4H1M6 4V-1'],
  shade: ['M-5 1A5 5 0 1 0 5 1A5 5 0 1 0 -5 1M-6 -5L-5 -4M0 -7V-6M6 -5L5 -4', 'M-6 -5H6V5H-6ZM-5 3L-1 -1L2 2L5 0'],
};
export function badges(c: Brush, art: Art, p: Run<unknown>) {
  const result = p.result;
  const count = p.level.stages.length;
  const finished = p.index + (p.next || result ? 1 : 0);
  const current = p.started && !p.showing ? Math.max(p.best, p.accuracy) : 0;
  const aim = result ? p.precision : current;
  c.save();
  c.lineCap = c.lineJoin = 'round';
  for (let i = 0; i < 3; i++) {
    c.save();
    c.translate(22 + 80 * i, 21);
    const on = result?.stars[i] ?? (i === 2 ? p.compared : finished === count && (!i || p.precision >= bullseye));
    const color = result && !on ? coral : on ? gold : light;
    art.draw(c, on ? 'star-full' : 'star-empty', 31, 0, 0.67);
    if (!i) {
      arc(c, 0, 0, 13, track, 2.5);
      arc(c, 0, 0, 13, mint, 3, clamp(p.held));
      stroke(c, new Path2D('M-6 0L-1 5L7 -5'), finished || p.held ? mint : light, 2.6);
    } else if (i === 1) {
      arc(c, 0, 0, 13, color, 1.9);
      arc(c, 0, 0, 7, track, 1.8);
      const good = aim >= bullseye;
      const x = good ? 0 : 5 + 8 * clamp((bullseye - aim) / 0.4);
      dot(c, good ? mint : coral, x, -x * 0.38, 3.8);
    } else {
      stroke(c, new Path2D('M-14 0Q0 -18 14 0Q0 18 -14 0Z'), color, 2.2);
      arc(c, 0, 0, 4.5, p.observed.some(Boolean) ? mint : light, 2.3);
      if (p.compared) dot(c, mint, 0, 0, 3.5);
    }
    if (result) {
      c.textAlign = 'center';
      c.font = '600 14px ui-rounded,system-ui,sans-serif';
      c.fillStyle = color;
      const ratio = on ? ' / ' : ' < ';
      const label =
        i === 0
          ? count + ' / ' + count
          : i === 1
            ? Math.floor(100 * p.precision) + ratio + Math.round(100 * bullseye) + '%'
            : p.observed.filter(Boolean).length + ratio + '2';
      c.fillText(label, 15, 37, 78);
    } else if (i < 2) {
      for (let j = 0; j < count; j++) {
        const x = 15 + (j - (count - 1) / 2) * 12;
        const pass = i === 0 || (p.aims[j] ?? current) >= bullseye;
        const ink = j < finished ? (pass ? mint : coral) : j === p.index ? (pass && p.held ? mint : light) : track;
        if (i && !pass && j < finished)
          stroke(
            c,
            path(
              [
                { x: x - 3, y: 20 },
                { x: x + 3, y: 26 },
              ],
              false
            ),
            ink,
            2.6
          );
        else dot(c, ink, x, 23, j === p.index ? 3.6 : 2.7);
      }
    } else {
      symbols[p.comparison].forEach((shape, j) => {
        const seen = p.observed[j];
        c.save();
        c.translate(2 + j * 26, 23);
        dot(c, seen ? mint : '#213749', 0, 0, 10);
        stroke(c, new Path2D(shape), seen ? '#123448' : '#c3d2d8', 2);
        c.restore();
      });
    }
    c.restore();
  }
  c.restore();
}
