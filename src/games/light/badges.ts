import { arc, dot, type Brush } from '../../kit/sprites';
import { clamp } from '../../sim/light/optics';
import type { Run, Symbol } from '../../sim/light/run';
import { stroke } from './art';

const mint = '#9bf5df',
  cream = '#fff2c7',
  coral = '#ffab82',
  track = '#587081';

export function shortfall(p: Run<unknown>, i: number) {
  if (i === 1) return p.predictions + ' / ' + p.needed;
  if (i === 2) return p.observed.filter(Boolean).length + ' / ' + p.observed.length;
  return p.index + 1 + ' / ' + p.level.stages.length;
}
export function question(c: Brush, color: string) {
  stroke(c, new Path2D('M-6 -5C-6 -13 7 -13 7 -5C7 0 0 -1 0 4'), color, 2.8);
  dot(c, color, 0, 9, 1.8);
}
export function eye(c: Brush, color: string) {
  stroke(c, new Path2D('M-12 0Q0 -16 12 0Q0 16 -12 0Z'), color, 2.1);
  dot(c, color, 0, 0, 3.8);
}
export function icon(c: Brush, p: Run<unknown>, i: number) {
  const color = p.result && !p.result.stars[i] ? coral : cream;
  c.lineCap = c.lineJoin = 'round';
  c.translate(0, p.result ? 0 : -4);
  if (i === 2) eye(c, p.compared ? mint : color);
  else if (i === 1) question(c, p.predictions >= p.needed ? mint : color);
  else {
    arc(c, 0, 0, 11, track, 2.5);
    arc(c, 0, 0, 11, mint, 2.8, clamp(p.held));
    stroke(c, new Path2D('M-5 0L-1 4L6 -4'), p.index || p.held ? mint : color, 2.4);
  }
  if (p.result) return;
  const n = i === 2 ? p.observed.length : p.level.stages.length;
  for (let j = 0; j < n; j++) {
    const hit = i === 2 ? p.observed[j] : i === 1 ? p.guesses[j] : j < p.index || (j === p.index && !!p.next);
    const x = 11 + (j - (n - 1) / 2) * 11;
    dot(c, hit ? mint : i === 1 && hit === false ? coral : track, x, 17, 3);
    if (i !== 2 && j === p.index) arc(c, x, 17, 4.8, cream, 1.3);
  }
}
// The same dots appear on the result card. The first prediction
// remains visible after a wrong choice or an unanswered stage.
export function detail(c: Brush, p: Run<unknown>) {
  c.lineJoin = c.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const samples = i === 2 ? p.observed : i === 1 ? p.guesses : p.level.stages.map(() => true);
    samples.forEach((hit, j) => {
      const x = 68 * (i - 1) + (j - (samples.length - 1) / 2) * 15;
      dot(c, hit ? mint : coral, x, -7, 5.5);
      if (!hit) stroke(c, new Path2D('M' + (x - 2) + ' -9l4 4m0 -4l-4 4'), '#552727', 1.6);
    });
  }
}

const arrows: Partial<Record<Symbol, number>> = {
  left: Math.PI,
  right: 0,
  raise: -Math.PI / 2,
  'lamp-left': Math.PI,
  'lamp-right': 0,
  'card-left': Math.PI,
  'disc-left': Math.PI,
  'disc-right': 0,
  'screen-left': Math.PI,
  'screen-right': 0,
};
export function mark(c: Brush, s: Symbol, ink: string) {
  const line = (d: string, w = 2.5) => stroke(c, new Path2D(d), ink, w);
  const solid = (d: string) => {
    c.fillStyle = ink;
    c.fill(new Path2D(d));
  };
  c.lineCap = c.lineJoin = 'round';
  const direction = arrows[s];
  if (direction !== undefined) {
    if (s.startsWith('lamp') || s === 'raise') {
      line('M-10 4V-6L3 -11V-3ZM-4 3V8M-9 8H1M7 -9L11 -11M7 -5H12M6 -1L10 1', 1.9);
    } else if (s.startsWith('card')) {
      solid('M-4 -12H4V7H-4Z');
      line('M-8 8H8');
    } else if (s.startsWith('disc')) dot(c, ink, 0, -3, 10);
    else if (s.startsWith('screen')) line('M-11 -11L11 -7V8L-11 4ZM-8 5V8M8 8V10', 2);
    c.save();
    if (s === 'raise') c.translate(14, 0);
    else if (s !== 'left' && s !== 'right') c.translate(0, 14);
    c.rotate(direction);
    line('M-10 0H10M5 -5L10 0L5 5');
    c.restore();
  } else if (s === 'smaller' || s === 'larger') {
    line('M-13 12H13', 1.7);
    c.setLineDash([2, 3]);
    line('M-9 8V-13H9V8', 1.3);
    c.setLineDash([]);
    const n = s === 'larger' ? 24 : 9;
    c.fillStyle = ink;
    c.fillRect(-5, 10 - n, 10, n);
  } else if (s === 'disc') dot(c, ink, 0, 0, 12);
  else if (s === 'spire') solid('M-12 12V1L-6 -3L0 -14L6 -3L12 1V12Z');
  else if (s === 'fork') solid('M-12 12V-12H-5V1H5V-12H12V12Z');
  else if (s === 'edge') line('M0 -13V13', 3.7);
  else if (s === 'apart' || s === 'joined') {
    const gap = s === 'apart' ? 9 : 4;
    arc(c, -gap, -2, 6, ink, 2);
    c.save();
    c.translate(gap, 0);
    line('M-5 6V0A5 5 0 0 1 5 0V6');
    c.restore();
  } else if (s === 'opaque' || s === 'frost' || s === 'glass') {
    const box = 'M-10 -12H10V12H-10Z';
    line(box, 1.7);
    if (s === 'opaque') solid(box);
    else if (s === 'frost') line('M-7 -4L-1 -10M-7 4L6 -9M-5 10L7 -2M3 10L7 6', 2.2);
    else line('M-5 -4L-1 -8M-4 0L4 -8', 1.7);
  } else if (s === 'pale' || s === 'mid' || s === 'dark') {
    c.fillStyle = '#ffebbb';
    c.fillRect(-14, -14, 28, 28);
    c.fillStyle = s === 'dark' ? '#17273b' : s === 'mid' ? '#918e80' : '#d6cca8';
    c.fillRect(-7, -10, 14, 20);
  } else if (s === 'vessel') solid('M-7 -13H7Q1 -6 9 1Q13 9 6 13H-6Q-13 9 -9 1Q-1 -6 -7 -13Z');
  else if (s === 'sphere') {
    arc(c, 0, 0, 12, ink, 2.6);
    line('M-9 5Q-2 10 9 5', 1.4);
  } else if (s === 'seen' || s === 'hidden' || s === 'blocked') {
    eye(c, ink);
    if (s !== 'seen') line('M-11 12L11 -12', 3);
    if (s === 'blocked') line('M-15 -7V9', 3);
  } else if (s === 'open' || s === 'closed') {
    c.save();
    line('M0 4V14', 1.6);
    c.translate(0, -2);
    if (s === 'open')
      for (let i = 0; i < 6; i++) {
        c.rotate(Math.PI / 3);
        dot(c, ink, 0, -8, 4);
      }
    else solid('M0 7Q-10 3 0 -12Q10 3 0 7Z');
    c.restore();
  }
}
