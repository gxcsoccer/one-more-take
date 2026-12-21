import { arc, dot, type Brush } from '../../kit/sprites';
import { clamp } from '../../sim/light/optics';
import type { Run, Symbol } from '../../sim/light/run';
import { stroke } from './art';

const mint = '#9bf5df',
  cream = '#fff2c7',
  coral = '#ffab82',
  track = '#587081';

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
  if (p.result || i === 2) return;
  const n = p.level.stages.length;
  for (let j = 0; j < n; j++) {
    const hit = i === 1 ? p.guesses[j] : j < p.index || (j === p.index && !!p.next);
    const x = 11 + (j - (n - 1) / 2) * 11;
    dot(c, hit ? mint : i === 1 && hit === false ? coral : track, x, 17, 3);
    if (j === p.index) arc(c, x, 17, 4.8, cream, 1.3);
  }
}
export function predictions(c: Brush, p: Run<unknown>) {
  c.save();
  c.translate(0, -4);
  question(c, cream);
  p.guesses.forEach((v, i) => dot(c, v ? mint : coral, (i - (p.guesses.length - 1) / 2) * 9, 17, 3.2));
  c.restore();
}

const arrows: Partial<Record<Symbol, number>> = {
  left: Math.PI,
  right: 0,
  raise: -Math.PI / 2,
  'lamp-left': Math.PI,
  'lamp-right': 0,
  'card-left': Math.PI,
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
    } else if (s.startsWith('screen')) line('M-11 -11L11 -7V8L-11 4ZM-8 5V8M8 8V10', 2);
    c.save();
    if (s === 'raise') c.translate(14, 0);
    else if (s !== 'left' && s !== 'right') c.translate(0, 14);
    c.rotate(direction);
    line('M-10 0H10M5 -5L10 0L5 5');
    c.restore();
  } else if (s === 'pair-in' || s === 'pair-out') {
    dot(c, ink, -9, -6, 5.2);
    line('M4 0V-5A5 5 0 0 1 14 -5V0', 2.6);
    for (const sign of [-1, 1]) {
      c.save();
      c.translate(sign * 8, 8);
      c.scale(sign * (s === 'pair-in' ? -1 : 1), 1);
      line('M-6 0H5M1 -4L5 0L1 4', 2.4);
      c.restore();
    }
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
  else if (s === 'face') {
    arc(c, 0, 0, 11, ink, 2.5);
    line('M-6 2L1 -5M-2 5L5 -2', 1.7);
  } else if (s === 'edge') line('M0 -13V13', 3.7);
  else if (s === 'spread') {
    dot(c, ink, -10, -6, 4.8);
    line('M5 0V-5A5 5 0 0 1 15 -5V0', 3);
    line('M-4 8H-15L-11 4M-15 8L-11 12M4 8H15L11 4M15 8L11 12', 2);
  } else if (s === 'apart' || s === 'joined') {
    const joined = s === 'joined';
    dot(c, ink, joined ? 0 : -9, joined ? -6 : -3, 6.6);
    c.save();
    c.translate(joined ? 0 : 8, joined ? 7 : 4);
    line('M-6 5V0A6 6 0 0 1 6 0V5', 4.3);
    c.restore();
  } else if (s === 'opaque' || s === 'frost' || s === 'glass') {
    const box = 'M-10 -12H10V12H-10Z';
    line(box, 1.7);
    if (s === 'opaque') {
      c.fillStyle = '#09121f';
      c.fill(new Path2D(box));
      stroke(c, new Path2D(box), '#ffce69', 2.8);
    } else if (s === 'frost') line('M-7 -4L-1 -10M-7 4L6 -9M-5 10L7 -2M3 10L7 6', 2.2);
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
  } else if (s === 'by-lamp' || s === 'by-shield') {
    if (s === 'by-shield') {
      c.fillStyle = '#deb575';
      c.fillRect(-12, -12, 5, 24);
      line('M-15 -8H-13M-15 -3H-13M-15 2H-13', 1.5);
    } else {
      line('M-15 -4V-10L-7 -13V-7ZM-11 -5V0M-14 0H-8M-4 -11H1M-4 -7L0 -5', 1.7);
      line('M-11 11V4M-14 7L-11 4L-8 7', 1.8);
    }
    c.save();
    c.translate(6, 4);
    for (let i = 0; i < 6; i++) {
      c.rotate(Math.PI / 3);
      dot(c, '#d9c9ff', 0, -5, 3);
    }
    dot(c, ink, 0, 0, 2.6);
    c.restore();
  }
}
