import { guidance } from '../../kit/guidance';
import { temperatures, type Direction, parts } from '../../sim/hat';
import { clamp, ease, lerp } from './pose';
import { takeDuration, type Trick, type Part } from './rules';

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
    glow(x, y, 69 * u, color);
    dot(x, y, 29 * u, dir > 0 ? '#d34124ad' : '#1549aaad');
    arc(x, y, 31 * u, color, 4.1 * u);
    sign(x, y, dir, u * 17, white);
    for (let i = 0; i < 9; i++) {
      const t = (time * 1.4 + i * 0.347) % 1,
        a = i * 2.39 + time * dir,
        r = (26 + 28 * t) * u;
      glint(
        x + r * Math.cos(a),
        y + r * Math.sin(a) - 8 * t * u,
        (1 + Math.sin(Math.PI * t) * 4.4) * u,
        i % 2 ? white : color
      );
    }
  }
  function guideStroke(from: Point, to: Point, dir: Direction, u: number, age: number) {
    const t = ease((age - 0.22) / 1.03),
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
  function sign(x: number, y: number, dir: Direction, r: number, tint: string) {
    c.save();
    c.translate(x, y);
    for (let i = 0; i < (dir > 0 ? 8 : 6); i++) {
      line(Math.max(1.25, r * 0.15), tint, 0, dir > 0 ? -0.68 * r : 0, 0, -r);
      if (dir < 0) line(r * 0.105, tint, -0.24 * r, -r * 0.76, 0, -r * 0.57, 0.24 * r, -r * 0.76);
      c.rotate(dir > 0 ? Math.PI / 4 : Math.PI / 3);
    }
    if (dir > 0) dot(0, 0, r * 0.44, tint);
    c.restore();
  }
  function badge(f: Feedback, u: number, time: number) {
    const { x, y } = f.at;
    const r = 29 * u;
    const px = Math.min(innerWidth - r - 5, Math.max(r + 5, x + (x > innerWidth * 0.6 ? -2 : 2) * r));
    const py = y > innerHeight * 0.09 + r * 3 ? y - 1.8 * r : y + 1.8 * r;
    c.save();
    c.globalAlpha = ease((f.until - time) / 0.36);
    line(2 * u, white, x, y, px, py);
    dot(px, py, r, '#142034');
    arc(px, py, r, white, 2 * u);
    if (f.why === 'moving') {
      arc(px, py, 17 * u, gold, 2.5 * u);
      line(3 * u, white, px, py - 12 * u, px, py, px + u * 14 * Math.cos(time * 5), py + u * 14 * Math.sin(time * 5));
    } else {
      sign(px - 12 * u, py, 1, u * 10, hot);
      sign(px + 12 * u, py, -1, u * 10, cold);
      if (f.why === 'taken') line(3 * u, white, px - 15 * u, py + 16 * u, px + 15 * u, py - 16 * u);
    }
    c.restore();
  }
  function gauges(game: Trick, hands: Hands, q: Positions, u: number, vals: number[]) {
    // The water has a real printed sign. At phone sizes enlarge that
    // same sign in place, never add another reading in the air.
    if (u < 0.48) {
      const { x, y } = q.sign;
      c.save();
      c.translate(x, y);
      c.fillStyle = '#ffe6ad';
      c.strokeStyle = '#9d6429';
      c.lineWidth = 1.9;
      c.beginPath();
      c.roundRect(-30, -12, 60, 24, 3);
      c.fill();
      c.stroke();
      c.fillStyle = '#2c1723';
      c.font = '850 17px ui-rounded,system-ui';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(Math.round(vals[3]) + '°C', 0, 1);
      c.restore();
    }
    if (!game.active) return;
    const fingers = [...hands.active.values()];
    const touching = (i: Part) => fingers.some((f) => f.on === i);
    const recent = parts
      .filter((i) => i !== 3 && game.sign[i] && (touching(i) || game.time - game.struck[i] < 3.6))
      .sort((a, b) => Number(touching(b)) - Number(touching(a)) || game.struck[b] - game.struck[a]);
    const size = Math.max(0.6, u),
      w = 64 * size,
      h = 25 * size;
    const minY = Math.max(0.072 * innerHeight, 0.5 * innerHeight - 0.321 * innerWidth) + h + 5;
    const maxY = q.heat.y - u * 76 - h;
    const labels: Point[] = [];
    for (const i of recent.slice(0, 2)) {
      const at = q.parts[i],
        pad = Math.max(28, (i === 2 ? 94 : 63) * u);
      const xDist = pad + w + 5,
        yDist = pad + h;
      const dy = [-46, -75, -31, 0, -62][i] * u;
      const candidates = [
        [xDist, dy],
        [-xDist, dy],
        [xDist, 0],
        [-xDist, 0],
        [xDist, yDist],
        [-xDist, yDist],
        [0, -yDist],
        [0, yDist],
        [xDist, -yDist],
        [-xDist, -yDist],
      ];
      const blocks = (p: Point, a: Point, rx: number, ry = rx) =>
        Math.abs(p.x - a.x) < w + rx && Math.abs(p.y - a.y) < h + ry;
      const clear = ([x, y]: number[]) => ({ x: clampX(at.x + x, w), y: Math.min(maxY, Math.max(minY, at.y + y)) });
      const options = candidates
        .map(clear)
        .filter(
          (p) =>
            !labels.some((l) => blocks(p, l, w + 5, h + 5)) &&
            !fingers.some((f) => blocks(p, f.at, Math.max(23, 36 * size)))
        );
      const point =
        options.find(
          (p) =>
            !blocks(p, q.head, 70 * u) &&
            !blocks(p, q.sign, 65 * u, 36 * u) &&
            !parts.some((item) => blocks(p, q.parts[item], 29 * u)) &&
            !(game.final && blocks(p, q.clock, 100 * u))
        ) ??
        options.find((p) => !blocks(p, at, 20 * u)) ??
        options[0];
      if (!point) continue;
      labels.push(point);
      const { x, y } = point,
        t = vals[i],
        paint = colour(t >= 20 ? 1 : -1);
      c.save();
      c.globalAlpha = touching(i) ? 1 : 1 - ease((game.time - game.struck[i] - 2.75) / 0.82);
      const edge = Math.max(0.15, Math.min(0.76, (29 * size) / Math.max(1, distance(at, point))));
      line(2.8 * size, paint, lerp(at.x, x, edge), lerp(at.y, y, edge), x, y);
      c.translate(x, y);
      c.fillStyle = '#111b2df5';
      c.strokeStyle = paint;
      c.lineWidth = 3.5 * size;
      c.beginPath();
      c.roundRect(-w, -h, 2 * w, 2 * h, h * 0.78);
      c.fill();
      c.stroke();
      c.fillStyle = white;
      c.font = '800 ' + size * 32 + 'px ui-rounded,system-ui';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(Math.round(t) + '°C', 0, 1, 2 * w - 6);
      c.restore();
    }
  }
  function clampX(x: number, r: number) {
    return Math.max(r + 3, Math.min(innerWidth - r - 3, x));
  }
  function heatHaze(at: Point, u: number, time: number, strength: number) {
    const { x, y } = at;
    c.save();
    for (let j = 0; j < 6; j++) {
      const age = (time * 0.71 + j * 0.413) % 1;
      const xx = x + u * (j * 28 - 68 + 11 * Math.sin(time * 3 + j));
      const yy = y - u * (28 + age * 139);
      c.globalAlpha = strength * 0.59 * Math.sin(Math.PI * age);
      glow(xx, yy, u * (19 + age * 34), '#fff4ca');
      c.beginPath();
      c.moveTo(xx, yy);
      c.bezierCurveTo(xx - u * 28, yy - 19 * u, xx + u * 32, yy - u * 27, xx + u * 4, yy - u * 50);
      c.strokeStyle = '#ffebde';
      c.lineWidth = (4 + age * 4) * u;
      c.stroke();
    }
    c.restore();
  }
  function coldMotes(a: Point, t: number, u: number, power: number) {
    c.save();
    for (let i = 0; i < 9; i++) {
      const n = (t * 0.79 + i * 0.688) % 1;
      c.globalAlpha = power * Math.sin(Math.PI * n) * 0.9;
      sign(
        a.x + u * (15 * i - 62 + Math.sin(t * 2 + i) * 7),
        a.y + u * (-74 + n * 97),
        -1,
        (6 + 5 * (i % 2)) * u,
        '#d1fbff'
      );
    }
    c.restore();
  }
  function sparks(a: Point, n: number, u: number, color: string, count = 14) {
    if (n <= 0 || n >= 1) return;
    c.save();
    c.globalAlpha = 1 - ease(n);
    for (let i = 0; i < count; i++) {
      const angle = i * 2.396,
        radius = (35 + 16 * (i % 5)) * u * n;
      glint(
        a.x + Math.cos(angle) * radius,
        a.y + Math.sin(angle) * radius - 12 * u * n,
        u * (4 + 5 * (i % 2)),
        i % 3 ? color : white
      );
    }
    c.restore();
  }
  function squirt(a: Point, b: Point, t: number, u: number) {
    if (t <= 0 || t >= 1) return;
    for (let i = 0; i < 29; i++) {
      const n = 2.1 * t - i * 0.037;
      if (n < 0 || n > 1) continue;
      const x = lerp(a.x, b.x, n) + Math.sin(i * 3) * u * 5;
      const y = lerp(a.y, b.y, n) - 380 * u * n * (1 - n) + Math.cos(i * 5) * 5 * u;
      dot(x, y, u * (6 + (i % 4)), '#f9465d');
      dot(x - 2 * u, y - 2 * u, u * 2.6, '#ffdfa8');
    }
    if (t > 0.46) sparks(b, (t - 0.46) / 0.54, u, '#ff4956');
  }
  function fallingStars(burst: number, at: Point, u: number) {
    if (burst <= 0 || burst >= 1) return;
    c.save();
    c.globalAlpha = 1 - ease((burst - 0.68) / 0.32);
    for (let j = 0; j < 89; j++) {
      const f = clamp(burst * 1.29 - (j % 9) * 0.037),
        r = (6 + (j % 6)) * u;
      const x = at.x + u * f * (Math.sin(j * 2.399) * (590 + (j % 12) * 61) - 575);
      const y = at.y + u * f * (1610 * f - 1045 - (j % 10) * 72);
      c.save();
      c.translate(x, y);
      c.rotate(f * (5 + (j % 4)) + j * 0.993);
      c.fillStyle = [gold, '#fe6456', '#42c8ff', '#fcfcdf', '#ffa826'][j % 5];
      if (j % 4 === 0) glint(0, 0, r * 1.4, c.fillStyle);
      else c.fillRect(-r * 0.56, -r / 2, r * (0.8 + 0.37 * Math.cos(f * 20)), r * 1.3);
      c.restore();
    }
    c.restore();
  }
  function clock(q: Positions, game: Trick, gamePose: Hands['show']['pose'], u: number) {
    const { timer, hoist } = gamePose;
    if (timer <= 0 || hoist > 0.84) return;
    const { x, y } = q.clock,
      r = 52 * u;
    const hue = timer > 12 ? gold : '#ff935d';
    dot(x, y, r * 0.93, '#2a1920');
    arc(x, y, r, hue, 4 * u, game.remaining / takeDuration);
    c.font = '850 ' + Math.max(15, 52 * u) + 'px ui-rounded,system-ui';
    c.fillStyle = white;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(String(timer), x, y + 2 * u);
  }
  function draw(game: Trick, h: Hands, q: Positions) {
    c.clearRect(0, 0, canvas.width / ratio, canvas.height / ratio);
    guide.clear();
    const t = game.time,
      p = h.show.pose;
    const u = scale(q),
      size = Math.max(0.68, u),
      motion = reduced.matches ? 0 : 1;
    const [ring, liquid, air, tray] = q.parts;
    const vals = temperatures(p.s);
    if (p.curtain < 0.05) {
      for (const i of parts) {
        const a = q.parts[i],
          power = clamp(Math.abs(vals[i] - 20) / 20);
        if (power > 0.03) {
          c.save();
          c.globalAlpha = 0.41 * power;
          glow(a.x, a.y, (i === 3 ? 122 : 82) * u, colour(vals[i] < 20 ? -1 : 1));
          c.restore();
          if (motion && vals[i] < 18) coldMotes(a, t + i, u, power);
        }
      }
      if (p.s.water > 20) heatHaze(tray, u, t, clamp((p.s.water - 20) / 16));
      if (p.shiver > 0) coldMotes(q.duck, t, u * 1.6, p.shiver);
      if (p.jam > 0) {
        const x = ring.x,
          y = ring.y - 17 * u;
        const dx = u * (59 - p.jam * 21);
        for (const d of [-1, 1]) {
          line(5 * u, '#ffdc88', x + d * dx, y, x + d * (dx + 15 * u), y - 9 * u);
          line(4 * u, white, x + d * dx, y + 8 * u, x + d * (dx + 17 * u), y + 13 * u);
        }
      }
      if (p.s.gas > 20) {
        const pressure = clamp((p.s.gas - 20) / 21);
        for (let j = 0; j < 9; j++) {
          const d = (t * 1.47 + j * 0.65) % 1;
          const x = air.x + u * ((j % 3) - 1) * 24;
          const y = lerp(air.y + u * 61, q.duct.y, d);
          c.save();
          c.globalAlpha = pressure * Math.sin(Math.PI * d);
          arc(x, y, u * (4 + (j % 3)), white, u * 2);
          c.restore();
        }
      }
      if (p.s.ice > 0 && p.s.ice < 1) {
        const x = tray.x + u * (p.s.ice - 0.5) * 217;
        const brine = tray.x + u * (p.s.ice * 0.5) * 217;
        for (let i = 0; i < 3; i++) {
          const age = (i / 3 + t * 1.1) % 1;
          c.save();
          c.globalAlpha = 1 - age;
          c.beginPath();
          c.ellipse(brine, tray.y + 18 * u, Math.min(19, 66 * (1 - p.s.ice)) * u * age, 8 * u * age, 0, 0, full);
          c.strokeStyle = cold;
          c.lineWidth = 2 * u;
          c.stroke();
          c.restore();
        }
        for (let i = 0; i < 5; i++)
          glint(
            x + u * 4 * Math.sin(t * 13 + i),
            tray.y + u * (i * 18 - 29),
            u * (3 + Math.sin(t * 7 + i) * 2.2),
            '#c3faff'
          );
      }
      squirt(q.vent, q.duck, p.spray, u);
      if (p.blow > 0.29 && p.blow < 0.82) sparks(tray, (p.blow - 0.29) / 0.53, u * 1.76, cold, 25);
      if (game.dropped !== undefined) sparks(q.pin, (t - game.dropped - 0.37) / 0.57, u, gold);
      if (game.coupled !== undefined) {
        const age = t - game.coupled;
        sparks(q.fork, age / 0.62, u, gold);
        const elbow = { x: liquid.x, y: air.y + 77 * u };
        if (age < 0.38) trail(q.fork, elbow, age / 0.32, u);
        if (age >= 0.32 && age < 1) trail(elbow, air, (age - 0.32) / 0.45, u);
      }
      if (game.lifted !== undefined) sparks(q.brim, (t - game.lifted) / 0.81, 1.67 * u, gold);

      if (p.loose > 0.86) sparks(q.fork, (p.loose - 0.86) / 0.14, u * 0.62, '#f99943');
      if (p.star > 0) sparks(q.star, clamp(h.show.glint), 1.63 * u, gold);
      if (p.applause > 0 && motion) {
        fallingStars(p.burst, q.star, u);
        sparks(q.brim, p.burst * 2.61, u * 3.12, gold, 37);
        sparks(q.star, (p.burst - 0.36) * 2.12, u * 2.82, gold, 22);
      }
      gauges(game, h, q, u, vals);
      clock(q, game, p, u);
      if (game.demo >= 0 && game.demo <= 1.95) guideStroke(q.heat, air, 1, size, game.demo);
      if (game.active && game.demo < 0) {
        const dir = h.show.selected,
          at = dir > 0 ? q.heat : q.cold;
        const r = Math.max(21, u * 74);
        arc(at.x, at.y, r, '#331821bf', Math.max(7, 10 * u));
        arc(at.x, at.y, r, colour(dir), Math.max(4.2, 6.3 * u));
        glint(at.x + r * Math.sin(t * 2), at.y + r * Math.cos(t * 2), u * 11);
        // The other pad answers in the toy. No arrows, target outlines
        // or repeated demonstration once the child has the controls.
        if (game.counterweight && motion) {
          const b = game.counterweight > 0 ? q.heat : q.cold;
          const pulse = (game.idle - 1.1) % 2.15;
          if (pulse < 1) {
            c.save();
            c.globalAlpha = 0.79 * Math.sin(pulse * Math.PI);
            glow(b.x, b.y, r * 1.72, colour(game.counterweight));
            for (let i = 0; i < 5; i++) {
              const a = (i * full) / 5 + t * 0.56;
              glint(b.x + Math.cos(a) * r, b.y + Math.sin(a) * r, 9 * u);
            }
            c.restore();
          }
        }
      }
    }
    for (const id of traces.keys()) if (!h.active.has(id)) traces.delete(id);
    for (const f of h.active.values()) {
      const trace = traces.get(f.id) ?? [];
      trace.push(f.at);
      if (trace.length > 13) trace.shift();
      traces.set(f.id, trace);
      if (motion) trace.forEach((e, i) => dot(e.x, e.y, size * (i + 1) * 0.6, colour(f.dir) + '83'));
      power(f.at, f.dir, t, size);
    }
    for (const f of h.feedback) badge(f, size, t);
  }
  return {
    draw,
    clear: () => {
      guide.clear();
      traces.clear();
      c.clearRect(0, 0, innerWidth, innerHeight);
    },
  };
}
