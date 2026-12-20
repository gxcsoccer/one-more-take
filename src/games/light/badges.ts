import { arc, dot, tau, type Brush } from '../../kit/sprites';
import { clamp } from '../../sim/light/optics';
import { bullseye, type Run } from '../../sim/light/run';
import { path, stroke, type Art } from './art';

const mint = '#9bf5df',
  gold = '#ffe395',
  light = '#fdf1ce',
  coral = '#ffae83';
const track = '#637c90';

// The same icons and scales are used during play and on the result slip.
// Check = all stages, target = tightest band in every stage, stopwatch =
// one quick stage. Dots below the first two follow the actual stages.
export function badges(c: Brush, art: Art, p: Run<unknown>) {
  const result = p.result;
  const count = p.level.stages.length;
  const finished = p.index + (p.next || result ? 1 : 0);
  const current = p.started && !p.showing ? Math.max(p.best, p.accuracy) : 0;
  const aim = result ? p.precision : current;
  const quick = p.fastest <= p.budget;
  const time = result || quick ? p.fastest : p.playing;
  c.save();
  c.lineCap = c.lineJoin = 'round';
  for (let i = 0; i < 3; i++) {
    c.save();
    c.translate(22 + 80 * i, 21);
    const on = result?.stars[i] ?? (i === 2 ? quick : finished === count && (!i || p.precision >= bullseye));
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
      arc(c, 0, 1, 12, color, 2);
      stroke(c, new Path2D('M-3 -15H3M0 -14V-11'), color, 2.5);
      const fraction = clamp(time / p.budget);
      const a = tau * (fraction - 0.25);
      const ink = time <= p.budget ? mint : coral;
      arc(c, 0, 1, 9, ink, 2.4, fraction);
      stroke(
        c,
        path(
          [
            { x: 0, y: 1 },
            { x: 9 * Math.cos(a), y: 1 + 9 * Math.sin(a) },
          ],
          false
        ),
        ink,
        2
      );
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
            : (on ? Math.floor(time) + ' / ' + Math.ceil(p.budget) : Math.ceil(time) + ' > ' + Math.floor(p.budget)) +
              ' s';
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
      c.fillStyle = quick ? gold : time <= p.budget ? light : coral;
      c.font = '600 13px ui-rounded,system-ui,sans-serif';
      c.textAlign = 'center';
      c.fillText(Math.floor(time) + ' / ' + Math.ceil(p.budget) + ' s', 15, 28, 70);
    }
    c.restore();
  }
  c.restore();
}
