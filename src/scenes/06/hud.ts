import { engravings, transfer } from './plates';
import { guidance } from '../../kit/guidance';
import { temperatures, type Direction, parts } from '../../sim/hat';
import { clamp, ease, lerp } from './pose';
import { takeDuration, showReason, type Trick, type Part } from './rules';

import type { Positions } from './set';
import { type Feedback, type Hands, type Point, scale, distance, nameplates } from './hands';

const gold = '#ffe399',
  white = '#fffae0',
  hot = '#ff9146',
  cold = '#71edff';
const full = 2 * Math.PI;
const colour = (dir: number) => (dir === 1 ? hot : cold);
const reduced = matchMedia('(prefers-reduced-motion: reduce)');

export function effects(parent: HTMLElement, film: HTMLCanvasElement) {
  const canvas = document.createElement('canvas');
  canvas.className = 'hat-particles';
  parent.append(canvas);
  const c = canvas.getContext('2d')!;
  const plates = engravings(c);
  const guide = guidance(parent, () => false);
  guide.say('');
  guide.clear();
  // Keep the frame where the foot landed. Read the real camera and
  // splashes together, once, before the canvas is cleared for the next shot.
  const detail = document.createElement('canvas');
  detail.width = 732;
  detail.height = 558;
  let taken = -100;
  function closeUp(q: Positions, u: number, game: Trick, hit: number) {
    if (
      !game.thinIce ||
      hit < 0.17 ||
      hit > 4 ||
      game.s.ice === 1 ||
      game.lastContact[3] > game.impact ||
      game.resetting
    )
      return;
    const pool = q.parts[3];
    if (taken !== game.impact) {
      if (hit > 0.4) return;
      taken = game.impact;
      const shot = detail.getContext('2d')!;
      const x = pool.x - 151 * u,
        y = pool.y - 163 * u;
      const crop = (image: HTMLCanvasElement) => {
        const rect = image.getBoundingClientRect();
        const sx = image.width / rect.width,
          sy = image.height / rect.height;
        shot.drawImage(
          image,
          (x - rect.left) * sx,
          (y - rect.top) * sy,
          302 * u * sx,
          230 * u * sy,
          0,
          0,
          detail.width,
          detail.height
        );
      };
      shot.clearRect(0, 0, detail.width, detail.height);
      crop(film);
      crop(canvas);
    }
    const f = ease((hit - 0.17) / 0.21) * (1 - ease((hit - 3.63) / 0.37));
    const k = u * (1 + f * 0.94),
      w = 302 * k,
      h = 230 * k;
    const x = Math.min(innerWidth - w - 12, pool.x - w * 0.5),
      y = pool.y - h * 0.64;
    c.save();
    c.globalAlpha = f;
    c.lineWidth = 8 * u;
    c.strokeStyle = gold;
    c.shadowColor = '#050918c9';
    c.shadowBlur = 24 * u;
    c.beginPath();
    c.roundRect(x, y, w, h, 25 * u);
    c.stroke();
    c.clip();
    c.shadowBlur = 0;
    c.drawImage(detail, x, y, w, h);
    c.restore();
  }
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
      alpha = ease(age / 0.22) * (1 - ease((age - 3.94) / 0.42));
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
    if (t === 1) {
      arc(x, y, 44 * u, white, 5 * u, clamp((age - 1.25) * 1.5));
      if (age > 1.9) spotlight(to, 0.36 + Math.sin(age * 8) * 0.092, 1.39 * u, colour(dir));
    }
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
      c.fillText(game.s.fill <= 1e-9 ? '—' : Math.round(vals[3]) + '°C', 0, 1);
      c.restore();
    }
    if (!game.active && !game.holdingAir && !game.playback) return;
    const fingers = [...hands.active.values()];
    const touching = (i: Part) => fingers.some((f) => f.on === i);
    const recent = parts
      .filter(
        (i) =>
          i !== 3 &&
          game.sign[i] &&
          (touching(i) ||
            game.time - game.lastContact[i] < 3.6 ||
            ((i === 2 || (i === 1 && !q.reverse)) && Math.abs(vals[i] - 20) > 0.49))
      )
      .sort((a, b) => Number(touching(b)) - Number(touching(a)) || game.lastContact[b] - game.lastContact[a]);
    const size = Math.max(0.6, u),
      w = 64 * size,
      h = 31 * size;
    const minY = Math.max(0.18 * innerHeight, 0.5 * innerHeight - 0.233 * innerWidth) + h + 5;
    const maxY = q.heat.y - u * 76 - h;
    const tags = nameplates(q);
    const labels: Point[] = [];
    const transfers = parts
      .filter((i) => game.sign[i] && game.time - game.lastContact[i] <= 0.82)
      .map((i) => transfer(q, i, u));
    if (q.reverse && game.journey.ice && game.time - game.journey.contact <= 0.82)
      transfers.push(transfer(q, 'key', u));
    for (const i of recent.slice(0, 2)) {
      const at = i === 1 && q.reverse ? q.reverse.steam : q.parts[i],
        pad = Math.max(28, (i === 2 ? 94 : 63) * u);
      const xDist = pad + w + 5,
        yDist = pad + h;
      const dy = [-46, -75, -149, 0, -62][i] * u;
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
          (pt) =>
            !blocks(pt, tags.ring, 66 * u, 23 * u) &&
            (q.reverse || !blocks(pt, tags.piston, 66 * u, 23 * u)) &&
            !blocks(pt, tags.air, 53 * u, 24 * u) &&
            ((q.reverse && !q.reverse.spouting) || !blocks(pt, tags.column, (q.reverse ? 88 : 62) * u, 24 * u)) &&
            !transfers.some((tag) => blocks(pt, tag, 73 * u, 25 * u))
        )
        .filter(
          (p) =>
            !labels.some((l) => blocks(p, l, w + 5, h + 5)) &&
            !fingers.some((f) => blocks(p, f.at, Math.max(23, 36 * size)))
        );
      const point =
        options.find(
          (p) =>
            !blocks(p, q.head, 70 * u) &&
            !blocks(p, q.bell, 68 * u, 98 * u) &&
            !(i === 2 && blocks(p, q.mark, 77 * u, 30 * u)) &&
            !blocks(p, q.lock, 53 * u) &&
            !blocks(p, q.gate, 56 * u) &&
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
      c.globalAlpha = 1;
      const edge = Math.max(0.15, Math.min(0.76, (29 * size) / Math.max(1, distance(at, point))));
      line(2.8 * size, paint, lerp(at.x, x, edge), lerp(at.y, y, edge), x, y);
      c.translate(x, y);
      c.fillStyle = '#111b2d';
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
      c.fillText(Math.round(t) + '°C', 0, -5 * size, 2 * w - 6);
      const r = w * 0.74;
      const ramp = c.createLinearGradient(-r, 0, r, 0);
      ramp.addColorStop(0, cold);
      ramp.addColorStop(0.2, white);
      ramp.addColorStop(1, hot);
      c.fillStyle = ramp;
      c.fillRect(-r, 16 * size, 2 * r, 4 * size);
      line(2.4 * size, gold, -0.6 * r, 12 * size, -0.6 * r, 24 * size);
      dot(r * (t / 50 - 1), 18 * size, 5 * size, white);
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
  function chase(path: Point[], fraction: number, u: number, color: string, reverse = false) {
    if (fraction < 0 || fraction > 1.36) return;
    c.save();
    for (let i = 18; i >= 0; i--) {
      const f = fraction - i * 0.014;
      if (f < 0 || f > 1) continue;
      const n = (reverse ? 1 - f : f) * (path.length - 1);
      const a = Math.min(path.length - 2, Math.floor(n));
      const x = lerp(path[a].x, path[a + 1].x, n - a),
        y = lerp(path[a].y, path[a + 1].y, n - a);
      c.globalAlpha = 1 - i / 20;
      if (!i) {
        glow(x, y, 88 * u, color);
        glint(x, y, 37 * u, white);
      } else dot(x, y, (9 - 0.37 * i) * u, color);
    }
    c.restore();
  }
  function spotlight(at: Point, f: number, u: number, color: string) {
    if (f <= 0 || f >= 1) return;
    const amp = Math.sin(Math.PI * f);
    c.save();
    c.globalAlpha = amp;
    glow(at.x, at.y, 102 * u, color);
    for (let j = 0; j < 6; j++) {
      const a = (j * full) / 6 + f * 1.46;
      glint(
        at.x + Math.cos(a) * 57 * u,
        at.y + Math.sin(a) * 53 * u,
        (14 + 6 * Math.cos(a * 2)) * u,
        j % 2 ? white : color
      );
    }
    c.restore();
  }
  function business(game: Trick, q: Positions, h: Hands, u: number) {
    const t = game.time,
      p = h.show.pose;
    const [, liquid, air, tray, ball] = q.parts;
    const red = '#ff6357';
    if (q.reverse) {
      const r = q.reverse;
      const j = game.journey;
      const a = j.age;
      if (game.mode === 'return') {
        const target =
          j.leg === 'grip'
            ? q.parts[0]
            : j.leg === 'melt' || j.leg === 'release'
              ? r.key
              : j.leg === 'lower'
                ? air
                : tray;
        if (!game.final && j.active && j.leg !== 'drop' && j.leg !== 'slip') {
          const k = game.idle % 8;
          const tint = j.leg === 'melt' || j.leg === 'boil' ? hot : cold;
          trail(q.tip, target, (k - 0.38) / 0.93, u * 1.58);
          spotlight(target, (k - 0.28) / 4.56, 1.64 * u, tint);
          if (j.leg === 'grip') chase(r.gripPath, (k - 1.78) / 1.58, u * 1.11, gold);
        }
        if (j.leg === 'melt') sparks(r.receiver, a / 0.79, u * 1.47, gold);
        if (j.leg === 'release') {
          sparks(r.key, (a % 2.1) / 0.92, u * 1.27, gold);
          if (!game.final && game.idle % 8 < 4.3) {
            const k = Math.sin((Math.PI * (game.idle % 8)) / 4.3);
            guide.point({ x: r.key.x, y: r.key.y - 25 * u }, r.key, k, k);
          }
        }
        if (j.leg === 'drop') sparks(r.receiver, (a - 0.51) / 0.53, u * 1.45, gold);
        if (j.leg === 'boil') sparks(r.key, a / 0.87, u * 1.33, gold);
        if (j.leg === 'drop' && a > 0.96 && a < 3.28) {
          glow(r.key.x, r.key.y, 82 * u, gold);
          sparks(r.key, (a - 2.78) / 0.58, u * 1.71, gold);
        }
        if (p.shake > 0) {
          const age = t - game.protest;
          sparks(q.duck, age / 0.8, u * 1.29, white, 7);
          if (game.sign[3] < 0 && t - game.struck[3] < 1) coldMotes(tray, t, u * 1.4, p.shake);
          if (j.direction < 0 && j.ice && t - j.contact < 1) coldMotes(r.key, t, u * 1.45, p.shake);
        }
        if (j.leg === 'slip') {
          sparks(r.receiver, (a - 0.54) / 0.74, u * 2, gold, 23);
          // Leave the key and the reaching claw in view.
          if (a > 0.69 && a < 2.7) {
            const jolt = Math.sin(((a - 0.69) * Math.PI) / 2.01);
            for (const side of [-1, 1]) {
              const x = r.receiver.x + side * 58 * u,
                y = r.receiver.y;
              line(5 * u, red, x, y, x + side * (15 + 9 * jolt) * u, y - 14 * u);
              line(5 * u, gold, x + side * 5 * u, y + 14 * u, x + side * (22 + 8 * jolt) * u, y + 14 * u);
            }
          }
          chase(r.gripPath, (a - 0.58) / 1.26, u * 1.21, gold, true);
        }
        if ((p.s.boiling && j.leg === 'boil') || j.leg === 'sail') {
          chase(r.pipe, (t * 1.54) % 1.6, u * 1.2, white);
          glow(r.level.x, r.level.y, u * 56, cold);
        }
        if (p.steam > 0) {
          const { x, y } = r.steam;
          // Only heat ripples near the exits. The first visible droplets
          // form higher up, as the vapour mixes with cooler air.
          const base = { x: tray.x + 31 * u, y: q.surface.y };
          shimmer(r.steam, u, t, p.steam);
          shimmer(base, u, t, p.steam);
          const drift = clamp((base.x - q.belly.x + 48 * u) / (288 * u));
          for (let i = 0; i < 22; i++) {
            const d = (i * 0.41 + t * 1.39) % 1;
            c.save();
            c.globalAlpha = p.steam * Math.sin(d * Math.PI) * 0.46;
            glow(x + Math.sin(d * 5 + i) * 54 * d * u, y - (101 + d * 102) * u, (25 + d * 40) * u, '#efffff');
            // The second jet launches the duck. Keep the gap even when
            // both feet are still low or have flown past the boiler.
            c.globalAlpha *= 0.67;
            glow(
              base.x + (Math.cos(i + 6 * d) * (12 + 24 * d) - 107 * drift * d) * u,
              base.y - (111 + 49 * d) * u,
              (23 + 32 * d) * u,
              '#f4ffff'
            );
            c.restore();
          }
          sparks(q.brim, (a - 1.77) / 0.93, u * 2.6, gold, 29);
          sparks(q.star, a / 0.91, u * 2.1, white, 26);
          c.save();
          c.font = 'bold ' + 68 * u + 'px serif';
          c.fillStyle = gold;
          c.fillText('♫', x + 64 * u, y + u * Math.sin(t * 11) * 14);
          c.restore();
        }
        if (j.leg === 'home') sparks(q.brim, (a - 1.02) / 1.68, u * 2.31, gold, 34);
      }
    }
    if (game.mode === 'want' && game.jumpAge < 0) {
      // The first glance takes in all three obstacles and both cables,
      // even if the player never triggers a refusal.
      const light = Math.sin(Math.PI * clamp(game.age / 1.94));
      for (const [points, tint] of [
        [q.gold, gold],
        [q.red, red],
      ] as const) {
        c.save();
        c.globalAlpha = light * 0.71;
        c.shadowColor = tint;
        c.shadowBlur = 17 * u;
        line(6 * u, tint, ...points.flatMap((pt) => [pt.x, pt.y]));
        c.restore();
        chase(points, (game.age - 0.17) / 1.32, u * 1.17, tint, true);
      }
      spotlight(tray, game.age / 1.86, u * 1.36, cold);
      spotlight(q.lock, (game.age - 0.12) / 1.76, u * 1.15, gold);
      spotlight(q.gate, (game.age - 0.23) / 1.69, u * 1.23, red);
      trail(q.tip, q.star, (game.age - 0.42) / 0.81, u * 1.45);
      spotlight(q.star, (game.age - 0.38) / 1.64, u * 1.43, gold);
    }
    if (game.mode === 'miss' && game.postMiss < 0) {
      const reason = game.stoppedAt;
      const target =
        reason === 'lake'
          ? q.parts[3]
          : reason === 'air'
            ? air
            : reason === 'key' && q.reverse
              ? q.reverse.key
              : reason === 'bell'
                ? q.gate
                : q.reverse
                  ? q.parts[0]
                  : q.lock;
      const a = game.postMiss + showReason;
      const tint = reason === 'lake' ? cold : gold;
      c.save();
      c.globalAlpha = 0.87 * p.point;
      c.lineCap = 'round';
      c.setLineDash([1, 13 * u]);
      c.lineDashOffset = -32 * a * u;
      line(5 * u, gold, q.tip.x, q.tip.y, target.x, target.y);
      c.restore();
      trail(q.tip, target, ((a - 0.22) % 1.35) / 1.2, u * 1.72);
      spotlight(target, 0.08 + 0.73 * ease(a / showReason), u * 1.94, tint);
      if (!q.reverse && reason === 'lock') chase(q.gold, (a - 0.59) / 2.8, u * 1.4, tint);
      if (reason === 'bell') chase(q.red, (a - 0.59) / 2.8, u * 1.4, red);
    }
    const hit = t - game.impact;
    if (game.obstacle === 'lake') {
      const gap = game.thinIce ? q.edge : tray;
      sparks(gap, hit / 0.78, u * 1.81, cold, 26);
      if (hit > 0 && hit < 3.75 && game.s.ice < 1 && game.lastContact[3] <= game.impact) {
        // The wave crest breaks at the edge; the ripples keep spreading
        // through the held reaction, even after the duck springs back.
        c.save();
        for (let i = 0; i < 3; i++) {
          const ripple = (hit * 0.96 + i / 3) % 1;
          c.globalAlpha = (1 - ripple) * ease((3.75 - hit) / 0.35);
          c.beginPath();
          c.ellipse(gap.x, gap.y + 12 * u, (14 + 77 * ripple) * u, (5 + 34 * ripple) * u, 0, 0, full);
          c.lineWidth = 4 * u;
          c.strokeStyle = '#e6ffff';
          c.stroke();
        }
        c.restore();
        const crest = 4 * clamp(hit / 0.62) * (1 - clamp(hit / 0.62));
        if (crest > 0) {
          c.save();
          c.translate(gap.x - (game.thinIce ? 15 * u : 0), gap.y + 12 * u);
          c.scale(u, u * crest * (game.thinIce ? 0.69 : 1));
          for (const side of [-1, 1]) {
            c.save();
            c.scale(side, 1);
            if (game.thinIce && side === 1) c.scale(0.38, 0.63);
            c.fillStyle = '#38ceff';
            c.strokeStyle = '#efffff';
            c.lineWidth = 4;
            c.beginPath();
            c.moveTo(0, 0);
            c.quadraticCurveTo(33, -14, 32, -59);
            c.quadraticCurveTo(43, -9, 75, -76);
            c.quadraticCurveTo(54, -17, 89, -28);
            c.quadraticCurveTo(47, 15, 0, 0);
            c.fill();
            c.stroke();
            c.restore();
          }
          c.restore();
        }
        for (let i = 0; i < 19; i++) {
          const f = hit * 1.42 - (i % 5) * 0.083;
          if (f < 0 || f > 1) continue;
          const x = gap.x + (i % 2 ? 1 : -1) * u * (31 + f * (60 + i * 3));
          const y = tray.y - 4 * f * (1 - f) * (44 + (i % 7) * 16) * u;
          dot(x, y, u * (6 + (i % 5)), cold);
          dot(x - u, y - 2 * u, 3 * u, white);
        }
      }
    } else if (game.obstacle) sparks(game.obstacle === 'lock' ? q.lock : q.gate, hit / 0.51, u * 1.25, gold);
    if (game.showingNeed) {
      const age = game.now - game.askAt;
      const target =
        game.cue === 'lock' ? q.lock : game.cue === 'bell' ? q.gate : game.cue === 'lake' ? q.surface : air;
      const tint = game.cue === 'bell' ? red : game.cue === 'lake' ? cold : gold;
      if (game.playing && age < 4.75) trail(q.tip, target, ((age - 0.25) % 1.65) / 1.19, u * 1.57);
      spotlight(target, (age - 0.16) / 4.63, 1.49 * u, tint);
      // Show a full drag after a stall, never in a filmed take.
      if (game.mode === 'live' && game.idle >= 8 && age >= 0 && age < 4.5) {
        const chill = game.cue === 'lake' || game.cue === 'lock';
        const dest = game.cue === 'lake' ? tray : game.cue === 'lock' ? ball : game.cue === 'bell' ? liquid : air;
        guideStroke(chill ? q.cold : q.heat, dest, chill ? -1 : 1, Math.max(0.68, u), age);
      }
      if (game.cue === 'lock' || game.cue === 'bell') {
        const lock = game.cue === 'lock';
        chase(lock ? q.gold : q.red, (age - 0.91) / 1.17, u, tint);
        if (lock) trail(q.plate, ball, (age - 2.05) / 0.37, u * 1.25);
        else trail(q.bell, liquid, (age - 2.05) / 0.37, u * 1.25);
        spotlight(lock ? ball : liquid, (age - 1.52) / 3.68, u * 1.25, tint);
      }
    }
    const closing = t - game.closing;
    if (closing < 1.95) {
      chase(q.red, closing / 1.36, u * 1.3, red, true);
      sparks(q.gate, (closing - 1.06) / 0.86, u * 1.3, red);
    }
    if (game.dropped !== undefined) sparks(q.plate, (t - game.dropped - 0.39) / 0.68, u, gold);
    if (game.unlocked !== undefined) {
      const age = t - game.unlocked;
      chase(q.gold, age / 0.68, u, gold, true);
      sparks(q.lock, (age - 0.58) / 0.6, u, gold);
      sparks(q.star, (age - 1.1) / 0.72, 1.29 * u, gold);
    }
    if (game.rang !== undefined) {
      const age = t - game.chime;
      chase(q.red, age / 0.69, u, red, true);
      sparks(q.bell, age / 0.71, u, gold);
      if (p.gate < 0.99) sparks(q.gate, (age - 0.56) / 0.72, u, red);
      if (age < 2.45) {
        c.save();
        c.font = 'bold ' + 63 * u + 'px serif';
        c.fillStyle = gold;
        c.strokeStyle = '#5e1c16';
        c.lineWidth = 5 * u;
        for (let i = 0; i < 5; i++) {
          const f = (age - i * 0.221) / 1.56;
          if (f < 0 || f > 1) continue;
          const x = q.bell.x + u * (41 + 122 * f),
            y = q.bell.y - u * (14 + 97 * f + 18 * Math.sin(6 * f + i));
          const note = i % 2 ? '♪' : '♫';
          c.globalAlpha = Math.sin(f * Math.PI);
          c.strokeText(note, x, y);
          c.fillText(note, x, y);
        }
        c.restore();
      }
    }
    sparks(tray, (t - game.frozen) / 0.91, 1.77 * u, cold);
    if (p.vent > 0) {
      sparks(q.brim, (t - game.vent) / 0.81, 1.82 * u, gold);
      c.save();
      for (let j = 0; j < 20; j++) {
        const d = (t * 1.75 + j * 0.17) % 1;
        const x = air.x + (j % 2 ? 1 : -1) * u * (56 + 112 * d);
        const y = air.y - u * (28 + 91 * d + (j % 5) * 7);
        c.globalAlpha = p.vent * Math.sin(d * Math.PI) * 0.8;
        glow(x, y, (17 + 27 * d) * u, white);
        dot(x, y, (4 + d * 10) * u, white);
      }
      c.restore();
    }
    if (p.fan > 0) {
      c.save();
      for (let i = 0; i < 27; i++) {
        const d = (t * 0.71 + i * 0.434) % 1;
        const target = [tray, air, liquid, ball, q.plate][i % 5];
        const x = lerp(q.fan.x, target.x, d),
          y = lerp(q.fan.y, target.y, d) + u * (16 * Math.sin(8 * d + i) + ((i % 9) - 4) * 12);
        const slant = (q.fan.y - target.y) / Math.max(1, q.fan.x - target.x);
        c.globalAlpha = 0.69 * p.fan * Math.sin(Math.PI * d);
        line(3 * u, white, x, y, x + 37 * u, y + 37 * u * slant - 2 * u, x + 60 * u, y + 60 * u * slant - 10 * u);
      }
      c.restore();
    }
  }
  function clock(q: Positions, game: Trick, gamePose: Hands['show']['pose'], u: number) {
    const { timer, expired } = gamePose;
    if (timer <= 0 && !expired) return;
    const { x, y } = q.clock,
      r = 52 * u;
    const hue = timer > 12 ? gold : '#ff935d';
    dot(x, y, r * 0.93, '#2a1920');
    arc(x, y, r, hue, expired ? 8 * u : 4 * u, expired ? 1 : game.remaining / takeDuration);
    c.font = '850 ' + Math.max(15, 52 * u) + 'px ui-rounded,system-ui';
    c.fillStyle = white;
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(expired ? '0' : timer < 1 ? '<1' : String(timer), x, y + 2 * u);
  }
  function launchLine(at: Point, u: number, temp: number) {
    c.save();
    const { x, y } = at;
    const ink = temp >= 49.98 ? '#fffef2' : gold;
    line(4 * u, ink, x - 42 * u, y, x - 8 * u, y);
    line(4 * u, ink, x - 16 * u, y - 7 * u, x - 8 * u, y, x - 16 * u, y + 7 * u);
    c.restore();
  }
  function shimmer(at: Point, u: number, t: number, amount: number) {
    c.save();
    c.lineWidth = 2.3 * u;
    c.strokeStyle = '#ffe6a9';
    for (let j = -1; j <= 1; j++) {
      const x = at.x + 19 * j * u,
        y = at.y - 12 * u,
        bend = Math.sin(t * 9 + j * 2) * 13 * u;
      c.globalAlpha = amount * (0.29 + 0.14 * Math.sin(t * 6 + j));
      c.beginPath();
      c.moveTo(x, y);
      c.bezierCurveTo(x - bend, y - 20 * u, x + bend, y - 35 * u, x, y - 59 * u);
      c.stroke();
    }
    c.restore();
  }
  function boiling(surface: Point, u: number, t: number) {
    c.save();
    for (let i = 0; i < 33; i++) {
      const phase = (t * (0.81 + (i % 5) * 0.09) + i * 0.429) % 1;
      const x = surface.x + (Math.sin(i * 4.53) * 81 + 7 * Math.sin(phase * 9.4)) * u;
      const y = surface.y + u * (Math.cos(i * 11.39) * 25 + 13 - 21 * phase * phase);
      const radius = u * (4 + (i % 7) + phase * 6);
      c.globalAlpha = 0.83 * Math.sin(Math.PI * phase);
      arc(x, y, radius, white, 2.4 * u);
      dot(x - radius * 0.28, y - radius * 0.39, radius * 0.21, white);
    }
    c.restore();
  }
  function vapour(surface: Point, u: number, time: number) {
    // The first few centimetres are clear; droplets appear as the jet cools.
    c.save();
    for (let i = 0; i < 25; i++) {
      const v = (i * 0.43 + time * (0.64 + 0.052 * (i % 6))) % 1;
      c.globalAlpha = Math.sin(v * Math.PI) * 0.58;
      glow(
        surface.x + (38 * Math.sin(i * 6.79) + v * 26 * Math.cos(i + v * 6)) * u,
        surface.y - (89 + v * 115) * u,
        (19 + 42 * v) * u,
        '#faffff'
      );
    }
    c.restore();
  }
  function condenser(q: Positions, u: number, t: number) {
    const { x, y } = q.surface;
    c.save();
    c.translate(x, y - 158 * u);
    c.scale(u, u);
    c.lineCap = 'round';
    // A domed metal lid with a dark handle and a rolled rim. The drops
    // grow on the underside before detaching and rippling the surface.
    const metal = c.createLinearGradient(-93, -20, 104, 4);
    ['#345568', '#9fd6e4', '#f4ffff', '#93cadd', '#4a859b', '#274353'].forEach((s, i) =>
      metal.addColorStop(i / 5, s)
    );
    c.strokeStyle = '#193447';
    c.lineWidth = 5;
    c.fillStyle = metal;
    c.beginPath();
    c.moveTo(-101, 6);
    c.bezierCurveTo(-74, -64, 74, -64, 101, 6);
    c.closePath();
    c.fill();
    c.stroke();
    c.strokeStyle = '#f2ffff';
    c.lineWidth = 5;
    c.beginPath();
    c.moveTo(-79, -12);
    c.quadraticCurveTo(-60, -34, -32, -34);
    c.stroke();
    line(10, '#392526', 0, -48, 0, -60);
    c.beginPath();
    c.roundRect(-23, -74, 46, 20, 9);
    c.fillStyle = '#593622';
    c.fill();
    c.strokeStyle = gold;
    c.lineWidth = 3;
    c.stroke();
    c.beginPath();
    c.ellipse(0, 6, 108, 17, 0, 0, full);
    c.fillStyle = '#316078';
    c.fill();
    c.lineWidth = 8;
    c.strokeStyle = '#193447';
    c.stroke();
    c.lineWidth = 4;
    c.strokeStyle = '#eaffff';
    c.stroke();
    for (let i = 0; i < 5; i++) {
      const f = (t * 0.76 + i * 0.39) % 1,
        k = (i - 2) / 2;
      const travel = clamp((f - 0.52) / 0.48) ** 2;
      const px = k * 76,
        py = lerp(20 - 6 * k * k, 158, travel);
      const r = 2 + 9 * ease(f / 0.47);
      c.save();
      c.translate(px, py);
      c.beginPath();
      c.moveTo(0, -r * 0.87);
      c.bezierCurveTo(r * 0.35, 0, r, 0, r, 0.72 * r);
      c.arc(0, 0.72 * r, r, 0, Math.PI);
      c.quadraticCurveTo(-r, 0, 0, -r * 0.87);
      c.fillStyle = '#0aaaf2';
      c.strokeStyle = '#a5f9ff';
      c.lineWidth = 2.2;
      c.fill();
      c.stroke();
      dot(-r * 0.31, 0.48 * r, r * 0.33, 'white');
      c.restore();
      if (f < 0.17) {
        c.globalAlpha = 1 - f / 0.17;
        c.beginPath();
        c.ellipse(px, 158, 3 + 157 * f, 1 + 48 * f, 0, 0, full);
        c.stroke();
        c.globalAlpha = 1;
      }
    }
    c.restore();
  }
  function draw(game: Trick, h: Hands, q: Positions) {
    c.clearRect(0, 0, canvas.width / ratio, canvas.height / ratio);
    guide.clear();
    const t = game.time,
      p = h.show.pose;
    const u = scale(q),
      size = Math.max(0.68, u),
      motion = reduced.matches ? 0 : 1;
    const [ring, , air, tray] = q.parts;
    const vals = temperatures(p.s);
    if (p.curtain < 0.05) {
      for (const i of parts) {
        const a = q.parts[i],
          power = clamp(Math.abs(vals[i] - 20) / 20);
        if (power > 0.03) {
          c.save();
          c.globalAlpha = (i === 4 ? 0.095 : 0.41) * power;
          glow(a.x, a.y, (i === 3 ? 122 : 82) * u, colour(vals[i] < 20 ? -1 : 1));
          c.restore();
          if (motion && vals[i] < 18) coldMotes(a, t + i, u, power);
        }
      }
      if (p.s.water > 29 && !p.steam && !p.s.boiling) heatHaze(q.surface, u, t, 0.43 * clamp((p.s.water - 29) / 64));
      if (p.s.boiling) {
        boiling(q.surface, u, t);
        shimmer(q.surface, u, t, 0.92);
        if (!q.reverse) vapour(q.surface, u, t);
      }
      if (!q.reverse && p.s.condensing) condenser(q, u, t);
      if (!q.reverse && p.s.ball < 12) {
        for (const side of [-1, 1])
          for (const j of [-1, 0, 1])
            glint(q.parts[4].x + side * (16 + 3 * j) * u, q.parts[4].y + j * 12 * u, u * 4.3, '#e1ffff');
      }
      if (!game.toy && !game.returning && !game.resetting) launchLine(q.mark, u, p.s.gas);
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
      if (Math.abs(p.s.gas - 20) > 0.49 && game.time - game.lastContact[2] > 0.88 && !game.resetting) {
        // Once the source leaves, the chamber exchanges heat with
        // the room. Show the direction while its thermometer returns.
        const out = p.s.gas > 20;
        c.save();
        for (const side of [-1, 1])
          for (let i = 0; i < 5; i++) {
            const n = (t * 0.68 + i * 0.2) % 1,
              f = out ? n : 1 - n;
            const x = air.x + side * (64 + 77 * f) * u,
              y = air.y + u * (22 * Math.sin(5 * n + i) - 35 * n);
            c.globalAlpha = Math.sin(Math.PI * n);
            dot(x, y, 6 * u, '#fea745');
            dot(x, y, 3 * u, white);
          }
        c.restore();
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
        const { x, y } = q.edge;
        const brine = q.surface.x;
        // A bright, jagged cut through the frosted top and the deep blue
        // front face; the remaining water ripples on the other side.
        if (!p.fracture && !game.jumping && !game.holdingAir) {
          const path = [
            x,
            y - 47 * u,
            x + 3 * u,
            y - 41 * u,
            x - 3 * u,
            y - 16 * u,
            x,
            y + 2 * u,
            x - 4 * u,
            y + 27 * u,
            x + u,
            y + 58 * u,
            x + u,
            y + 80 * u,
          ];
          line(9 * u, '#177294', ...path);
          line(4 * u, '#ecffff', ...path);
        }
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
            y + u * (i * 24 - 45),
            u * (3 + Math.sin(t * 7 + i) * 2.2),
            '#c3faff'
          );
      }
      squirt(q.vent, q.duck, p.spray, u);
      business(game, q, h, u);
      plates.heat(game, q, u);
      plates.labels(game, q, u);
      if (p.star > 0) sparks(q.star, clamp(h.show.glint), 1.63 * u, gold);
      if (p.applause > 0 && motion) {
        fallingStars(p.burst, q.star, u);
        sparks(q.brim, p.burst * 2.61, u * 3.12, gold, 37);
        sparks(q.star, (p.burst - 0.36) * 2.12, u * 2.82, gold, 22);
      }
      gauges(game, h, q, u, vals);
      clock(q, game, p, u);
      plates.award(q, p, u);
      if (game.obstacle === 'lake' && p.fracture) closeUp(q, u, game, t - game.impact);
      if (game.demo >= 0) guideStroke(q.heat, air, 1, size, game.demo);
      if (game.lookAgain >= 0) {
        const tried = game.discoveries;
        if (!tried[2]) guideStroke(q.heat, air, 1, size, game.lookAgain);
        else if (!tried[3]) guideStroke(q.cold, tray, -1, size, game.lookAgain);
        else guideStroke(q.heat, q.vial, 1, size, game.lookAgain);
      }
      if (p.slateTap) {
        const wave = p.tapAge % 1.31;
        trail(q.tip, q.clap, wave / 0.92, u * 1.62);
        spotlight(q.clap, 0.33 + 0.12 * Math.sin(6 * wave), 1.49 * u, gold);
        const up = { x: q.clap.x - 18 * u, y: q.clap.y - 86 * u };
        const push = ease((wave - 0.19) / 0.46) * ease((1.31 - wave) / 0.29);
        guide.point(q.clap, up, 1 - push, p.slateTap);
        if (wave > 0.67) sparks(q.clap, (wave - 0.67) / 0.64, u * 1.71, gold, 14);
      }
      if (game.active && game.demo < 0) {
        const dir = h.show.selected,
          at = dir > 0 ? q.heat : q.cold;
        const r = Math.max(21, u * 74);
        arc(at.x, at.y, r, '#331821bf', Math.max(7, 10 * u));
        arc(at.x, at.y, r, colour(dir), Math.max(4.2, 6.3 * u));
        glint(at.x + r * Math.sin(t * 2), at.y + r * Math.cos(t * 2), u * 11);
        // The other pad answers the child's last experiment.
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
      const nearSign = (at: Point) => Math.abs(at.x - q.sign.x) < 128 * u && Math.abs(at.y - q.sign.y) < 84 * u;
      const finger = nearSign(f.at) ? { x: f.at.x, y: q.sign.y - 96 * u } : f.at;
      if (motion)
        trace.forEach((e, i) => {
          if (!nearSign(e)) dot(e.x, e.y, size * (i + 1) * 0.6, colour(f.dir) + '83');
        });
      if (!f.spent) power(finger, f.dir, t, size);
      else if (f.carried && (p.ready || game.celebrating)) {
        power(finger, f.dir, t, size);
        if (p.slateTap) trail(f.at, q.clap, (p.tapAge % 0.97) / 0.84, size * 1.46);
      }
      if (f.carried && !f.spent && f.on === undefined && (typeof f.hover === 'number' || f.hover === 'key'))
        arc(finger.x, finger.y, 44 * size, white, 5 * size, h.dwell(f));
    }
    if (game.toy) for (const f of h.feedback) badge(f, size, game.now);
  }
  return {
    paint: {
      c,
      guide,
      chase,
      boiling,
      vapour,
      plaque: plates.plaque,
      arc,
      line,
      power,
      dot,
      glint,
      glow,
      sparks,
      shimmer,
      heatHaze,
      coldMotes,
      fallingStars,
    },
    draw,
    clear: () => {
      guide.clear();
      taken = -100;
      traces.clear();
      c.clearRect(0, 0, innerWidth, innerHeight);
    },
  };
}
