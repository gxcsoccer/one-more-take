import { guidance } from '../../kit/guidance';
import type { Direction } from '../../sim/hat';
import { clamp, ease, lerp } from './pose';
import type { Trick, Part } from './rules';
import { repeat } from './rules';
import type { Positions } from './set';
import { type Feedback, type Hands, type Point, scale, distance } from './hands';

const gold = '#ffe399',
  white = '#fffae0',
  hot = '#ff9146',
  cold = '#71edff';
const full = 2 * Math.PI;
const colour = (dir: number) => (dir === 1 ? hot : cold);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

export function effects(parent: HTMLElement) {
  const canvas = document.createElement('canvas');
  canvas.className = 'hat-particles';
  parent.append(canvas);
  const c = canvas.getContext('2d')!;
  const guide = guidance(parent, () => false);
  guide.say('');
  guide.clear();
  const traces = new Map<number, Point[]>();
  let ratio = 1;
  function fit() {
    ratio = Math.min(devicePixelRatio, 2);
    canvas.width = innerWidth * ratio;
    canvas.height = innerHeight * ratio;
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.lineCap = 'round';
    c.lineJoin = 'round';
  }
  fit();
  window.addEventListener('resize', fit);
  function dot(x: number, y: number, r: number, color: string) {
    c.beginPath();
    c.arc(x, y, r, 0, full);
    c.fillStyle = color;
    c.fill();
  }
  function line(width: number, color: string, ...points: number[]) {
    c.beginPath();
    c.moveTo(points[0], points[1]);
    for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
  }
  function arc(x: number, y: number, r: number, color: string, width: number, u = 1, start = -Math.PI / 2) {
    if (u <= 0) return;
    c.beginPath();
    c.arc(x, y, r, start, start + full * u);
    c.lineWidth = width;
    c.strokeStyle = color;
    c.stroke();
  }
  function glint(x: number, y: number, r: number, tint = white) {
    c.beginPath();
    c.moveTo(x, y - r);
    c.quadraticCurveTo(x + 0.08 * r, y - 0.11 * r, x + 0.79 * r, y);
    c.quadraticCurveTo(x + 0.08 * r, y + 0.11 * r, x, y + r);
    c.quadraticCurveTo(x - 0.08 * r, y + 0.11 * r, x - 0.79 * r, y);
    c.quadraticCurveTo(x - 0.08 * r, y - 0.11 * r, x, y - r);
    c.fillStyle = tint;
    c.fill();
  }
  function glow(x: number, y: number, r: number, tint: string) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, tint + 'b8');
    g.addColorStop(0.35, tint + '78');
    g.addColorStop(1, tint + '00');
    c.fillStyle = g;
    c.fillRect(x - r, y - r, 2 * r, 2 * r);
  }
  function power(at: Point, dir: Direction, time: number, u: number) {
    const { x, y } = at,
      color = colour(dir);
    glow(x, y, 53 * u, color);
    arc(x, y, 27 * u, color, 2.3 * u);
    for (let i = 0; i < 9; i++) {
      const t = (time * 1.4 + i * 0.347) % 1,
        a = i * 2.39 + time * dir,
        r = (14 + 26 * t) * u;
      glint(
        x + r * Math.cos(a),
        y + r * Math.sin(a) - 8 * t * u,
        (1 + Math.sin(Math.PI * t) * 4.4) * u,
        i % 2 ? white : color
      );
    }
  }
  function guideStroke(from: Point, to: Point, dir: Direction, u: number, age: number) {
    const t = ease((age - 0.26) / 1.16),
      alpha = ease(age / 0.22) * (1 - ease((age - 1.68) / 0.24));
    if (alpha <= 0) return;
    const x = lerp(from.x, to.x, t),
      y = lerp(from.y, to.y, t);
    c.save();
    c.globalAlpha = alpha;
    if (t > 0) {
      c.setLineDash([1, 10 * u]);
      line(2.6 * u, colour(dir), from.x, from.y, x, y);
      c.setLineDash([]);
    }
    power({ x, y }, dir, age, u);
    c.restore();
    guide.point(from, to, t, alpha);
  }
  function highlight(at: Point, hue: string, r: number, t: number, alpha = 1) {
    c.save();
    c.translate(at.x, at.y);
    c.globalAlpha = clamp(alpha);
    c.shadowColor = '#491a08';
    c.shadowBlur = r * 0.13;
    for (let i = 0; i < 4; i++) {
      const a = ((i + 0.32) * Math.PI) / 2;
      const radius = r * (1 + 0.05 * Math.sin(t * 4));
      arc(0, 0, radius, '#4e1a1577', Math.max(3.5, r * 0.097), 0.097, a);
      arc(0, 0, radius, hue, Math.max(2.25, r * 0.061), 0.095, a);
    }
    const a = t * 1.48;
    glint(Math.cos(a) * r, Math.sin(a) * r, r * 0.19, white);
    c.restore();
  }
  function trail(at: Point, to: Point, t: number, u: number) {
    const arcHeight = Math.min(80 * u, 0.28 * distance(at, to));
    for (let j = 0; j < 9; j++) {
      const q = t - j * 0.016;
      if (q < 0 || q > 1) continue;
      const x = lerp(at.x, to.x, q),
        y = lerp(at.y, to.y, q) - arcHeight * 4 * q * (1 - q);
      if (!j) {
        glow(x, y, u * 24, gold);
        glint(x, y, 10 * u);
      } else dot(x, y, (3.8 - j * 0.34) * u, gold);
    }
  }
  function badge(f: Feedback, q: Positions, t: number, u: number) {
    const { at, why, part } = f;
    const r = Math.max(20, 31 * u),
      x = Math.min(innerWidth - r - 3, Math.max(r + 3, at.x + (at.x > innerWidth * 0.66 ? -1 : 1) * 1.71 * r));
    const y = at.y > r * 3.65 + innerHeight * 0.08 ? at.y - 1.8 * r : at.y + 1.8 * r;
    c.save();
    c.globalAlpha = ease((f.until - t) / 0.29);
    line(2.5, '#ffdaa4', at.x, at.y, x, y);
    arc(at.x, at.y, r * 0.62, '#ffac79', 2);
    c.translate(x, y);
    c.scale(r / 28, r / 28);
    dot(0, 0, 27, '#221e32');
    arc(0, 0, 26, '#ffba82', 2.4);
    if (why === 'moving') {
      arc(0, 0, 14, gold, 2.2);
      line(2.5, white, 0, -10, 0, 0, 10 * Math.cos(5 * t), 10 * Math.sin(5 * t));
    } else if (why === 'limits') {
      for (let i = -1; i < 2; i++) dot(i * 12, -5, 4.3, gold);
      line(3, white, 12, 9, -11, 9, -5, 4);
      line(3, white, -11, 9, -5, 14);
    } else if (why === 'taken') {
      arc(-6, 0, 8, hot, 3);
      arc(6, 0, 8, cold, 3);
      line(2.5, white, -12, 13, 12, -13);
    } else if (part === 0) {
      arc(0, 0, 12, gold, 5);
    } else if (part === 1) {
      line(5, '#f64c54', 0, -14, 0, 8);
      dot(0, 9, 6, '#ff6061');
      line(2, gold, -7, -14, 7, -14);
    } else if (part === 2) {
      for (const y of [-7, 0, 7]) {
        c.beginPath();
        c.moveTo(-13, y);
        c.bezierCurveTo(-7, y - 8, 4, y + 7, 13, y);
        c.strokeStyle = cold;
        c.lineWidth = 2.3;
        c.stroke();
      }
    } else if (part === 3) {
      for (let i = 0; i < 3; i++) {
        line(2.2, white, 0, -16, 0, 16);
        line(2.2, white, -4, -12, 0, -8, 4, -12);
        c.rotate(Math.PI / 3);
      }
    } else {
      dot(-9, 0, 8, hot);
      dot(9, 0, 8, cold);
    }
    c.restore();
    if (part !== undefined) trail({ x, y }, q.parts[part], 1.5 * (1 - (f.until - t)), u);
  }
  // The tray has its own mechanical readout, including the 0 °C plateau.
  function gauge(game: Trick, h: Hands, q: Positions, i: Exclude<Part, 3>, u: number) {
    if (!game.sign[i]) return;
    const at = q.parts[i],
      delta = game.time - game.struck[i];
    const live = [...h.active.values()].some((f) => f.on === i && !f.block);
    if (delta > 1.45 && !live) return;
    const p = h.show.pose;
    const tint = colour(game.sign[i]);
    const x = at.x + u * [130, 119, 146][i],
      y = at.y - u * [69, 82, 9][i];
    c.save();
    c.globalAlpha = live ? 1 : 1 - ease((delta - 1.07) / 0.38);
    c.translate(Math.max(64 * u, Math.min(innerWidth - 64 * u, x)), Math.max(innerHeight * 0.08 + 34 * u, y));
    c.scale(u, u);
    c.fillStyle = '#1c1928ef';
    c.strokeStyle = tint;
    c.lineWidth = 2;
    c.beginPath();
    c.roundRect(-56, -23, 112, 46, 19);
    c.fill();
    c.stroke();
    c.font = '750 23px ui-rounded,system-ui';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillStyle = white;
    c.fillText(Math.round([p.s.ring, p.s.liquid, p.s.gas][i]) + '°C', 0, 1);
    c.restore();
  }
  function draw(game: Trick, h: Hands, q: Positions) {
    c.clearRect(0, 0, canvas.width / ratio, canvas.height / ratio);
    guide.clear();
    const t = game.time,
      u = Math.max(0.63, scale(q)),
      r = Math.max(21, scale(q) * 63),
      motion = reduced.matches ? 0 : 1;
    const source = (dir: Direction) => (dir === 1 ? q.heat : q.cold);
    if (game.active) {
      if (!game.toy) {
        const active = q.parts[game.part],
          age = game.age;
        const tint = game.fits ? '#a4ffdb' : gold;
        if (age < 1.16) trail(q.icons[game.cue], active, ease(age / 1.13), u);
        highlight(active, tint, r * [1.34, 0.79, 1.18, 1.06][game.part], motion * t);
      }
      if (game.firstTouch !== undefined) {
        const chosen = h.show.selected,
          at = source(chosen);
        arc(at.x, at.y, r * 1.02, colour(chosen), 2.8 * u, 0.94, -2.9);
      }
      const delay = game.toy ? 3.1 : 8;
      if (!h.held && (game.firstTouch === undefined || game.idle >= delay)) {
        const phase = game.firstTouch === undefined ? t : game.idle - delay;
        const cycle = Math.floor(phase / 3.55),
          dir = cycle % 2 ? -1 : 1;
        const part = game.toy ? (dir === 1 ? 1 : 2) : game.part;
        guideStroke(source(dir), q.parts[part], dir, u, (phase % 3.55) - 0.46);
      }
    }
    for (const id of traces.keys()) if (!h.active.has(id)) traces.delete(id);
    for (const f of h.active.values()) {
      if (f.toy || f.block) continue;
      const trace = traces.get(f.id) ?? [];
      trace.push(f.at);
      if (trace.length > 13) trace.shift();
      traces.set(f.id, trace);
      if (motion) trace.forEach((e, i) => dot(e.x, e.y, u * (i + 1) * 0.52, colour(f.dir) + '83'));
      power(f.at, f.dir, t, u);
      if (f.on !== undefined && Number.isFinite(f.next)) {
        const ready = game.fits && game.last > 0.36;
        arc(f.at.x, f.at.y, u * 41, ready ? '#a7ffdd' : white, 4 * u, clamp(1 - (f.next - t) / repeat));
        if (ready) {
          const x = f.at.x,
            y = f.at.y - (54 + 8 * Math.sin(t * 6)) * u;
          line(4 * u, '#c1ffdf', x - 11 * u, y + 9 * u, x, y, x + 11 * u, y + 9 * u);
        }
      }
    }
    if (game.active || game.mode === 'align') for (const i of [0, 1, 2] as const) gauge(game, h, q, i, u);
    if (h.show.glint > 0)
      for (let i = 0; i < 16; i++) {
        const a = i * 2.4 + t,
          r1 = h.show.glint * u * (68 + i * 7);
        glint(q.star.x + Math.cos(a) * r1, q.star.y + Math.sin(a) * r1, u * h.show.glint * (4 + (i % 6)), gold);
      }
    for (const f of h.feedback) badge(f, q, t, u);
  }
  return {
    draw,
    clear: () => {
      guide.clear();
      c.clearRect(0, 0, innerWidth, innerHeight);
    },
  };
}
