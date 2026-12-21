import { clamp, smooth, mix, type Lab, type Point } from '../../sim/elements/lab';
import { Solids } from '../../sim/elements/solids';
import { Pour } from '../../sim/elements/pour';
import { Air } from '../../sim/elements/air';
import { Pressure } from '../../sim/elements/pressure';
import { Balance } from '../../sim/elements/balance';
import { Delivery } from '../../sim/elements/sort';
import { arc, dot, type Brush, type Art } from './art';
import { arrow, chalk, cutaway, gold, hand, ink, line, mint, water } from './preview';

type Hole = 'hex' | 'tile' | 'wedge';
type Sample = 'pass-stone' | 'pass-water' | 'pass-air';
export type MatterAction =
  | Hole
  | Sample
  | 'pause'
  | 'high'
  | 'small'
  | 'lift'
  | 'tilt'
  | 'close'
  | 'water-stop'
  | 'rebound'
  | 'left-pan'
  | 'vent';

export function matterFinds(p: Lab): [MatterAction, Point][] | undefined {
  if (p instanceof Solids) return p.level.slots.map((s) => [s.id, s.at]);
  if (p instanceof Pour)
    return p.relay
      ? [
          ['pause', p.home()],
          ['high', p.mouth],
        ]
      : [
          ['small', p.stones[1].at],
          ['lift', { x: 620, y: 335 }],
        ];
  if (p instanceof Air)
    return [
      ['tilt', p.high],
      ['close', p.vent],
    ];
  if (p instanceof Pressure)
    return [
      ['water-stop', p.handle(2)],
      ['rebound', p.handle(0)],
    ];
  if (p instanceof Balance)
    return [
      ['left-pan', p.ball(0)],
      ['vent', p.valve],
    ];
  if (p instanceof Delivery)
    return [
      ['pass-stone', p.level.gate],
      ['pass-water', p.level.gate],
      ['pass-air', p.level.gate],
    ];
}

function drop(c: Brush, x: number, y: number, r: number) {
  c.beginPath();
  c.moveTo(x, y - r * 1.75);
  c.bezierCurveTo(x + 0.35 * r, y - r, x + r, y - 0.6 * r, x + r, y);
  c.arc(x, y, r, 0, Math.PI);
  c.bezierCurveTo(x - r, y - 0.6 * r, x - r * 0.35, y - r, x, y - r * 1.75);
  c.fillStyle = water;
  c.fill();
  dot(c, chalk, x - r * 0.4, y - r * 0.13, 0.2 * r);
}
function hole(c: Brush, id: Hole, r: number) {
  c.beginPath();
  if (id === 'tile') c.roundRect(-r, -r, 2 * r, 2 * r, 0.18 * r);
  else if (id === 'wedge') {
    c.moveTo(0, -r * 1.12);
    c.lineTo(r * 1.17, r);
    c.lineTo(-r * 1.17, r);
  } else {
    for (let i = 0; i < 6; i++)
      c.lineTo(1.12 * r * Math.cos((i * Math.PI) / 3), 1.12 * r * Math.sin((i * Math.PI) / 3));
  }
  c.closePath();
}
function pause(c: Brush, x: number, y: number, h: number) {
  for (const s of [-1, 1]) line(c, gold, 0.3 * h, x + 0.32 * h * s, y - h / 2, x + 0.32 * h * s, y + h / 2);
}
function rock(c: Brush, x: number, y: number, r: number) {
  c.save();
  c.translate(x, y);
  c.scale(r, r);
  c.beginPath();
  c.moveTo(-1, 0);
  c.lineTo(-0.46, -0.82);
  c.lineTo(0.45, -0.74);
  c.lineTo(0.93, 0.15);
  c.lineTo(0.5, 0.75);
  c.lineTo(-0.65, 0.69);
  c.closePath();
  c.fillStyle = '#819bb0';
  c.fill();
  c.strokeStyle = '#e6f3ff';
  c.lineWidth = 0.22;
  c.stroke();
  line(c, '#c7e3ed', 0.22, -0.57, -0.13, -0.25, -0.44, 0.16, -0.43);
  c.restore();
}
function sample(c: Brush, id: Sample, x: number, y: number, r: number) {
  if (id === 'pass-stone') rock(c, x, y, r);
  else if (id === 'pass-water') drop(c, x, y, r * 0.73);
  else {
    for (let i = 0; i < 8; i++) {
      const k = Math.sqrt(i / 8) * r * 0.78;
      dot(c, gold, x + k * Math.sin(i * 2.4), y + k * Math.cos(i * 2.4), r * 0.19);
    }
  }
}
function knob(c: Brush, x: number, y: number, r: number, k: number) {
  c.save();
  c.translate(x, y);
  c.rotate((k * Math.PI) / 2);
  dot(c, ink, 0, 0, 0.87 * r);
  arc(c, 0, 0, 0.87 * r, chalk, 0.13 * r);
  line(c, k > 0.5 ? mint : '#ffa055', 0.5 * r, -r, 0, r, 0);
  dot(c, ink, 0, 0, 0.13 * r);
  c.restore();
}

export function matterIcon(c: Brush, id: MatterAction) {
  c.save();
  c.lineCap = c.lineJoin = 'round';
  switch (id) {
    case 'tile':
    case 'wedge':
    case 'hex':
      c.translate(0, 4);
      hole(c, id, 8.9);
      c.lineWidth = 2.3;
      c.strokeStyle = chalk;
      c.stroke();
      drop(c, -6, -10, 4.8);
      arrow(c, 3, -12, 3, 2, water, 2.6);
      break;
    case 'pause':
    case 'high':
      line(c, chalk, 2, -13, -6, -8, -13, 0, -8, -5, -2, -13, -6);
      line(c, water, 2.6, -5, -3, -5, id === 'high' ? 10 : 0);
      c.fillStyle = water;
      c.fillRect(-10, 9, 14, 4);
      line(c, chalk, 2, -11, 5, -11, 13, 5, 13, 5, 5);
      if (id === 'pause') {
        dot(c, water, -5, 5, 1.6);
        pause(c, 8, -5, 11);
      } else arrow(c, 11, 10, 11, -12);
      break;
    case 'small':
    case 'lift': {
      const up = id === 'lift';
      c.fillStyle = water;
      c.fillRect(-12, 4, 15, 9);
      line(c, chalk, 2, -12, -3, -12, 13, 4, 13, 4, -3);
      rock(c, -4, up ? 0 : -8, up ? 6 : 4.4);
      arrow(c, 10, up ? 8 : -11, 10, up ? -12 : 9);
      break;
    }
    case 'tilt':
      c.rotate(0.48);
      line(c, chalk, 2.6, -7, 10, -6, -11, 8, -11, 10, 10);
      for (const [x, y, d] of [
        [-10, 6, 2.4],
        [-13, 0, 1.5],
      ])
        arc(c, x, y, d, water, 1.8);
      break;
    case 'close':
      line(c, water, 2.7, -5, -13, -5, 10);
      knob(c, -5, -4, 7.6, 0);
      dot(c, water, -5, 13, 1.6);
      pause(c, 9, 0, 10);
      break;
    case 'water-stop':
    case 'rebound': {
      const gas = id === 'rebound';
      if (gas) sample(c, 'pass-air', -5, 6, 7.5);
      else {
        c.fillStyle = water;
        c.fillRect(-12, 1, 15, 11);
      }
      line(c, chalk, 2, -12, -3, -12, 13, 3, 13, 3, -3);
      line(c, chalk, 3, -12, 0, 3, 0);
      line(c, chalk, 3, -4.5, 0, -4.5, -11);
      line(c, chalk, 3.5, -10, -11, 1, -11);
      arrow(c, 10, gas ? 9 : -11, 10, gas ? -12 : 4);
      if (!gas) line(c, water, 3, 7, 10, 13, 10);
      break;
    }
    case 'left-pan':
      line(c, chalk, 2.5, -12, 9, 13, 2);
      line(c, chalk, 2.4, 0, 6, 0, 13, -4, 13, 4, 13);
      dot(c, gold, -8, -3, 3);
      line(c, gold, 7, -10, 3, -6, 2);
      arrow(c, 6, -12, -4, -7);
      break;
    case 'vent':
      dot(c, '#ec813b', 0, 6, 8.6);
      line(c, chalk, 2, -4, -3, 4, -3);
      for (const [x, y, r] of [
        [1, -8, 2.4],
        [-6, -12, 1.8],
        [7, -13, 1.5],
      ])
        arc(c, x, y, r, water, 1.8);
      break;
    default:
      sample(c, id, 0, -6.8, 7.3);
      for (const s of [-1, 1]) line(c, chalk, 4.6, 8.8 * s, 7, 12.6 * s, 7);
      arrow(c, 0, 2, 0, 13);
  }
  c.restore();
}
function pour(c: Brush, art: Art, id: 'pause' | 'high' | 'tip-back', t: number) {
  const back = id === 'tip-back',
    high = id === 'high';
  const tip = smooth((t - 0.1) / 0.24) - smooth((t - 0.55) / 0.19);
  const poured = smooth((t - 0.26) / 0.35);
  const undo = back ? smooth((t - 0.82) / 0.13) : 0;
  const fraction = poured - undo;
  const x = mix(-14, 15, tip);
  const y = mix(1, high ? -12 : -3, tip);
  const theta = (back ? 1.57 : 1.12) * tip;
  const full = 15 - fraction * (back ? 15 : 8);
  c.fillStyle = water;
  c.fillRect(1, 27 - fraction * 16, 29, fraction * 16);
  line(c, chalk, 2, 0, 6, 0, 28, 31, 28, 31, 6);
  if (t > 0.26 && t < 0.61) {
    const a = clamp((t - 0.26) / 0.07);
    const end = mix(y, 27 - 16 * fraction, a);
    line(c, water, 2.4, x, y, x, end);
    line(c, chalk, 0.8, x - 0.3, y, x - 0.3, end);
  }
  c.save();
  c.translate(x, y);
  c.rotate(theta);
  line(c, chalk, 1.8, -21, 2, -28, 2, -28, 14, -21, 14);
  c.save();
  c.beginPath();
  c.rect(-21, 0, 21, 18);
  c.clip();
  c.rotate(-theta);
  c.fillStyle = water;
  if (full > 0) c.fillRect(-37, (18 - full) * Math.cos(theta) - 6 * Math.sin(theta), 74, 39);
  c.restore();
  line(c, chalk, 2, -21, 0, -21, 18, 0, 18, 0, 0);
  c.restore();
  const hx = x - 28 * Math.cos(theta) - 10 * Math.sin(theta);
  const hy = y - 28 * Math.sin(theta) + 10 * Math.cos(theta);
  if (t < 0.57) hand(c, art, hx, hy, t > 0.1);
  if (high && t < 0.7) arrow(c, 38, 5, 38, -15);
  if (!high && !back && t > 0.55) pause(c, 35, -14, 11);
  if (back && t > 0.7) {
    art.draw(c, 'replay', -25, 8, 0.255);
    hand(c, art, -24, 9, t > 0.79 && t < 0.89);
  }
}

export function matterPreview(c: Brush, art: Art, id: MatterAction | 'tip-back', progress: number) {
  cutaway(c, progress, (t) => {
    const u = smooth((t - 0.12) / 0.57);
    switch (id) {
      case 'hex':
      case 'tile':
      case 'wedge': {
        c.save();
        c.translate(8, 7);
        hole(c, id, 17);
        c.strokeStyle = chalk;
        c.lineWidth = 2.1;
        c.stroke();
        const x = mix(-29, 0, u),
          y = mix(-24, 0, u);
        drop(c, x, y, 7);
        if (t < 0.68) hand(c, art, x + 2, y + 3);
        if (t > 0.63)
          for (let i = 0; i < 3; i++) {
            const k = clamp((t - 0.63 - i * 0.05) / 0.2);
            dot(c, water, -4 + 4 * i, 28 * k, 2.3);
          }
        c.restore();
        break;
      }
      case 'tip-back':
      case 'pause':
      case 'high':
        pour(c, art, id, t);
        break;
      case 'small':
      case 'lift': {
        const up = id === 'lift';
        const v = up ? 1 - u : u;
        const x = up ? 0 : mix(-27, 0, smooth((t - 0.09) / 0.28));
        const y = up ? mix(-23, 15, v) : mix(-21, 16, smooth((t - 0.37) / 0.36));
        const level = mix(6, up ? -2 : 2, smooth((y + 4) / 14));
        c.fillStyle = water;
        c.fillRect(-14, level, 28, 26 - level);
        line(c, chalk, 2, -15, -11, -15, 26, 15, 26, 15, -11);
        for (let i = 0; i < 6; i++) line(c, chalk, 1, 10, -7 + i * 5, 14, -7 + i * 5);
        rock(c, x, y, up ? 8 : 5.6);
        if (up || t < 0.42) hand(c, art, x + 2, y + 1, t > 0.1);
        arrow(c, up ? -26 : 26, up ? 14 : -17, up ? -26 : 26, up ? -19 : 10);
        break;
      }
      case 'tilt': {
        const a = 0.61 * u;
        c.fillStyle = '#157ba6';
        c.fillRect(-55, -3, 110, 45);
        line(c, chalk, 1.3, -55, -3, 55, -3);
        c.save();
        c.translate(0, 18);
        c.rotate(a);
        line(c, chalk, 2.7, -19, 1, -16, -39, 16, -39, 19, 1);
        c.restore();
        for (let i = 0; i < 4; i++) {
          const k = clamp((t - 0.39 - i * 0.11) / 0.22);
          if (k > 0 && k < 1)
            arc(c, -19 * Math.cos(a) - 4 * k, mix(18 - 19 * Math.sin(a), -2, k), 1.9 + k, '#a1ffff', 1.15);
        }
        arrow(c, -9, -27, 14, -27);
        hand(c, art, 39 * Math.sin(a), 18 - 39 * Math.cos(a));
        break;
      }
      case 'close': {
        const k = smooth((t - 0.43) / 0.15);
        line(c, chalk, 3, -32, -22, -5, -22, -5, 1);
        if (k < 1) line(c, water, 2.7, -5, 1, -5, 24);
        c.fillStyle = water;
        c.fillRect(-22, 22 - 6 * k, 34, 6 + 6 * k);
        line(c, chalk, 2, -23, 7, -23, 28, 13, 28, 13, 7);
        knob(c, -5, -11, 9, 1 - k);
        if (t > 0.58) pause(c, 27, -9, 13);
        if (t < 0.71) hand(c, art, -3, -9, t > 0.39 && t < 0.6);
        break;
      }
      case 'water-stop':
      case 'rebound': {
        const gas = id === 'rebound';
        const push = smooth((t - 0.1) / 0.35);
        const release = smooth((t - 0.52) / 0.29);
        const top = -5 + (gas ? 16 * (push - release) : 0);
        if (gas) {
          for (let i = 0; i < 24; i++) {
            const x = -15 + ((i * 0.618) % 1) * 29;
            const y = mix(top + 2, 24, (0.32 + i * 0.75) % 1);
            dot(c, gold, x, y, 1.22);
          }
        } else {
          c.fillStyle = water;
          c.fillRect(-17, -5, 34, 31);
        }
        line(c, chalk, 2, -18, -10, -18, 27, 18, 27, 18, -10);
        line(c, mint, 3, -17, top, 17, top);
        line(c, chalk, 3, 0, top, 0, top - 18);
        line(c, '#f7a75c', 4.5, -10, top - 19, 10, top - 19);
        if (t < 0.55) hand(c, art, 4, top - 18, t > 0.1);
        if (gas && t > 0.5) arrow(c, -30, 12, -30, -14);
        else arrow(c, -30, -23, -30, -4);
        break;
      }
      case 'left-pan': {
        const dy = 9 * smooth((t - 0.63) / 0.23);
        line(c, chalk, 2, 0, 7, 0, 26, -9, 26, 9, 26);
        line(c, chalk, 2.8, -28, 7 + dy, 28, 7 - dy);
        for (const s of [-1, 1]) {
          const x = s * 28,
            y = 7 - s * dy;
          line(c, mint, 3, x - 11, y, x + 11, y);
        }
        dot(c, gold, 0, 7, 2.8);
        const x = mix(6, -28, u),
          y = mix(-18, 5, u) + dy;
        art.draw(c, 'weight', x, y, 0.155);
        if (t < 0.67) hand(c, art, x, y - 10);
        if (t > 0.67) arrow(c, -45, 0, -45, 14);
        break;
      }
      case 'vent': {
        const k = smooth((t - 0.23) / 0.12);
        dot(c, '#db6b38', 0, 9, 17);
        arc(c, 0, 9, 17, '#ffbc72', 1.7);
        for (let i = 0; i < 6; i++) {
          const f = clamp((t - 0.26 - i * 0.09) / 0.23);
          if (f === 0) dot(c, ink, -10 + 4 * i, 10, 1.62);
          else if (f < 1) arc(c, Math.sin(i * 2.2) * f * 12, -14 - 17 * f, 1.5 + f, water, 1);
        }
        knob(c, 0, -9, 5, k);
        if (t < 0.55) hand(c, art, 0, -9, t > 0.17 && t < 0.34);
        break;
      }
      default: {
        const stop = id === 'pass-stone';
        for (const s of [-1, 1]) {
          line(c, chalk, 8, s * 12, 5, s * 32, 5);
          line(c, gold, 2.3, s * 9, 1, s * 9, 9);
        }
        const x = mix(-30, 0, smooth((t - 0.08) / 0.34));
        const y = mix(-21, stop ? -7 : 22, smooth((t - 0.36) / 0.44));
        const tight = smooth((t - 0.42) / 0.14) - smooth((t - 0.74) / 0.16);
        c.save();
        c.translate(x, y);
        if (!stop) c.scale(1 - 0.39 * tight, id === 'pass-air' ? 1 : 1 + 0.55 * tight);
        sample(c, id, 0, 0, 12);
        c.restore();
        if (t < 0.46) hand(c, art, x + 5, y + 5);
        arrow(c, 24, -21, 24, -6);
        break;
      }
    }
  });
}
