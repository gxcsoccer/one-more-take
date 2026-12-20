import {
  along,
  blade,
  bloomCost,
  capacity,
  clamp,
  flowSpeed,
  free,
  smooth,
  starMark,
  sun,
  tip,
  wetHeight,
  world,
  type Gold,
  type Leaf,
  type Plant,
  type Point,
  type Shoot,
} from '../../sim/grow';
import { arc, dot, glow, tau, type Art, type Brush } from './art';
type Ink = string | CanvasGradient;

// Trace one tapered contour. Beads and branch sockets use the original
// centreline distances even when a branch is leaning in the wind.
function ribbon(c: Brush, points: Point[], ink: Ink, base: number, end: number, shift = 0) {
  if (points.length < 2) return;
  const n = points.length - 1;
  const offsets = points.map((_, i) => {
    const a = points[Math.max(0, i - 1)],
      b = points[Math.min(n, i + 1)];
    const x = b.x - a.x,
      y = b.y - a.y;
    const r = (base + ((end - base) * i) / n) / (2 * (Math.hypot(x, y) || 1));
    return { x: -y * r, y: x * r };
  });
  c.beginPath();
  for (let i = 0; i <= n; i++) c.lineTo(points[i].x + shift + offsets[i].x, points[i].y + offsets[i].y);
  for (let i = n; i >= 0; i--) c.lineTo(points[i].x + shift - offsets[i].x, points[i].y - offsets[i].y);
  c.closePath();
  c.fillStyle = ink;
  c.fill();
}
function vein(c: Brush, points: Point[], gold = false, shift = 0) {
  if (points.length < 2) return;
  c.beginPath();
  for (const q of points) c.lineTo(q.x + shift, q.y);
  const widths = gold ? [4.1, 2.4, 1.05] : [4.8, 2.8, 1.25];
  const colors = gold ? ['#ba4e08', '#ffab0b', '#fff694'] : ['#16479f', '#079dea', '#8dfffe'];
  for (let i = 0; i < 3; i++) {
    c.strokeStyle = colors[i];
    c.lineWidth = widths[i];
    c.stroke();
  }
}
function drop(c: Brush, q: Point, gold: boolean, tail: Point, scale = 1) {
  const x = q.x,
    y = q.y;
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  const a = Math.atan2(tail.y - y, tail.x - x);
  glow(c, 0, 0, gold ? 14 : 13, gold ? '255,178,23' : '4,206,255', gold ? 0.42 : 0.38, 0.85);
  c.save();
  c.rotate(a);
  const radius = gold ? 4.8 : 4.2;
  c.beginPath();
  c.arc(0, 0, radius, 1.13, tau - 1.13);
  c.lineTo(gold ? 14 : 12, 0);
  c.closePath();
  c.fillStyle = gold ? '#ffbf19' : '#23d2ff';
  c.fill();
  c.lineWidth = 1;
  c.strokeStyle = gold ? '#ae4014' : '#084fac';
  c.stroke();
  c.restore();
  dot(c, gold ? '#fffaa0' : '#cbffff', -0.43, -0.51, gold ? 3.3 : 3.2);
  c.restore();
}
function pulse(c: Brush, art: Art, q: Point, seconds: number) {
  const k = smooth(seconds / 1.45);
  const size = 0.48 + 0.74 * k;
  art.draw(c, 'pulse', q.x, q.y, size, size, 1 - k);
}
function roots(c: Brush, p: Plant, art: Art) {
  const strain = p.wind * (1 - p.support);
  const soil = (q: Point) => ({
    x: q.x - 9 * strain * Math.sin(Math.min(1, q.y / 115) * Math.PI),
    y: q.y - 11 * strain * clamp(q.x / 60 + 0.4),
  });
  for (const r of p.roots) {
    const pts = r.path.filter((a) => a.s >= r.start).map(soil);
    ribbon(c, pts, '#120e269e', 13, 6);
    ribbon(c, pts, '#deb56c', 10.3, 3.3);
    ribbon(c, pts, '#ffdc88', 1.1, 0.63, -1.61);
    let i = 0;
    for (let s = r.start + 15; s < tip(r.path).s - 8; s += 22 + 4 * Math.sin(i * 11)) {
      const a = soil(along(r.path, s)),
        b = soil(along(r.path, s + 5));
      const k = i++ % 2 ? -1 : 1;
      const x = (b.y - a.y) * k,
        y = (a.x - b.x) * k;
      const hair = Array.from({ length: 9 }, (_, j) => {
        const u = j / 8;
        return {
          x: a.x + x * 5.3 * u + (b.x - a.x) * u * u,
          y: a.y + y * 3.15 * u + 9 * u * u + 2.2 * Math.sin(u * tau),
        };
      });
      ribbon(c, hair, '#e7c484', 1.7, 0);
    }
  }
  for (const w of p.water) {
    if (!w.route || w.stock <= 0) continue;
    const len = tip(w.route).s,
      marched = (p.age - w.since) * flowSpeed;
    const filled = w.route.filter((n) => n.s >= len - marched).map(soil);
    // Fine feeders keep contact with the retreating surface.
    const a = soil(tip(w.route)),
      y = w.y + w.ry * (1 - (2 * w.stock) / w.seconds);
    if (y > a.y) filled.push({ x: w.x, y: Math.min(y + 3, w.y + w.ry) });
    vein(c, filled);
    const wave = (p.age - w.since) / 0.16;
    if (wave <= 1) arc(c, a.x, a.y, 6 + 11 * smooth(wave), 'rgba(134,245,255,' + (1 - smooth(wave)) + ')', 2);
    for (let s = marched % 41; s < Math.min(marched + 0.01, len); s += 41) {
      drop(c, soil(along(w.route, len - s)), false, soil(along(w.route, len - s + 12)));
    }
  }
  for (const r of p.roots) {
    const q = soil(tip(r.path));
    const dim = (p.drag?.root === r && p.drag.blocked === 'sugar') || (p.dim === r && p.age - p.refusal < 0.56);
    art.draw(c, 'root-tip', q.x, q.y, 1, 1, dim ? 0.3 : 1);
    if (p.idle > 10) pulse(c, art, q, (p.idle - 10) % 1.45);
  }
}
function leafImage(c: Brush, art: Art, p: Plant, l: Leaf) {
  const b = blade(p, l);
  const key = 'leaf-' + p.level.leaf + '-';
  c.save();
  c.translate(b.anchor.x, b.anchor.y);
  c.rotate(b.angle * l.side);
  c.scale((l.side * b.reach) / 100, (b.reach / 100) * Math.max(0.01, smooth(l.open)));
  const shade = smooth(l.shade);
  if (shade < 1) art.draw(c, key + 'lit');
  if (shade > 0) art.draw(c, key + 'shaded', 0, 0, 1, 1, shade);
  if (l.droop > 0.26) art.draw(c, key + 'drooping', 0, 0, 1, 1, smooth((l.droop - 0.26) / 0.74));
  c.restore();
  if (l.wet && l.open > 0.12) {
    const base = { x: b.anchor.x - 4, y: b.anchor.y };
    const at = (t: number) => ({
      x: base.x + (b.x - base.x) * t,
      y: base.y + (b.y - base.y) * t + 2.8 * Math.sin(t * Math.PI),
    });
    vein(c, [base, at(0.34), at(0.63)]);
    const u = (p.age * 1.8 + l.joint.s * 0.022) % 1;
    drop(c, at(u * 0.83), false, at(u * 0.83 - 0.1), 0.74 * Math.sin(u * Math.PI));
  }
  if (l.lit && l.wet && l.open >= 1) {
    const a = { x: b.x + b.reach * 0.07 * l.side, y: b.y - b.reach * 0.14 };
    drop(c, a, true, { x: a.x + 2, y: a.y - 9 }, 0.39 + smooth(l.made) * 0.85);
    for (let i = 0; i < 4; i++) {
      const k = (p.age * 0.51 + i * 0.25) % 1;
      const x = b.x + Math.sin(i * 9) * b.reach * 0.28;
      const y = b.y - (0.23 + k * 0.21) * b.reach;
      const size = Math.sin(k * Math.PI);
      glow(c, x, y, 8, '255,236,106', size * 0.66);
      dot(c, '#fffdac', x, y, size * 1.75);
    }
  }
}
function goldAt(p: Plant, g: Gold, d: number) {
  const b = blade(p, g.leaf);
  if (d < g.reach) {
    const f = 1 - d / g.reach;
    return {
      x: b.anchor.x + 4 + f * (b.x - b.anchor.x - 4),
      y: b.anchor.y + (b.y - b.anchor.y) * f - 5 * Math.sin(f * Math.PI),
    };
  }
  const pos = world(p, along(g.leaf.shoot.path, g.leaf.joint.s + g.reach - d));
  return { x: pos.x + 4, y: pos.y };
}
function stem(c: Brush, art: Art, p: Plant, s: Shoot) {
  const pts = s.path.filter((q) => q.s >= s.start);
  const points = pts.map((q) => world(p, q));
  const apex = world(p, tip(s.path));
  const green = c.createLinearGradient(apex.x, apex.y, 0, 0);
  green.addColorStop(0, '#acdb46');
  green.addColorStop(0.55, '#5aaa56');
  green.addColorStop(1, '#3f8562');
  ribbon(c, points, '#14242c92', 24.7, 16.7);
  ribbon(c, points, '#19483b', 22, 14);
  ribbon(c, points, green, 17.6, 10.5, 0.32);
  ribbon(c, points, '#a4d768', 1, 0.8, 6.4);
  const wet = wetHeight(p);
  if (wet >= s.start) {
    vein(
      c,
      points.filter((_, i) => pts[i].s <= wet),
      false,
      -4
    );
    const at = (k: number) => {
      const q = world(p, along(s.path, k));
      return { x: q.x - 4, y: q.y };
    };
    for (let k = wet % 41; k <= Math.min(tip(s.path).s, wet); k += 41)
      if (k >= s.start) drop(c, at(k), false, at(k - 12));
  }
  const top = Math.max(
    0,
    ...p.gold.filter((g) => g.leaf.shoot === s || s === p.shoots[0]).map((g) => g.leaf.joint.s)
  );
  if (top)
    vein(
      c,
      points.filter((_, i) => pts[i].s <= top),
      true,
      4
    );
  // Marks stay at their original joints as the shoot extends.
  for (let k = 55; k < tip(s.path).s - 13; k += 62) {
    if (k < s.start) continue;
    const q = along(s.path, k),
      a = world(p, q);
    for (const side of [-1, 1])
      if (free(p, q, side)) {
        c.save();
        c.translate(a.x, a.y);
        c.rotate(-0.38 * side);
        c.scale(side, 1);
        art.draw(c, 'leaf-oval-lit', 0, 0, 0.27);
        glow(c, 23, 0, 12, '255,230,84', 0.74);
        dot(c, '#fff6a4', 23, 0, 2.6);
        c.restore();
      }
  }
  if (s.opened === undefined) {
    const dim = (p.drag?.shoot === s && p.drag.blocked) || (p.dim === s && p.age - p.refusal < 0.56);
    art.draw(c, 'shoot-tip', apex.x, apex.y, 1, 1, dim ? 0.3 : 1);
    if (dim) arc(c, apex.x, apex.y, 14, '#f7935a', 2);
    if (p.idle > 10) pulse(c, art, apex, (p.idle - 10) % 1.45);
  }
}

function bloom(c: Brush, art: Art, p: Plant, goal: Point, s?: Shoot) {
  if (!s || s.opened === undefined) {
    const light = sun(p);
    const backlit = 1 - smooth((Math.hypot(goal.x - light.x, goal.y - light.y) - 67) / 97);
    if (backlit > 0) {
      const shade = c.createRadialGradient(goal.x, goal.y, 40, goal.x, goal.y, 82);
      shade.addColorStop(0, 'rgba(23,52,65,' + 0.61 * backlit + ')');
      shade.addColorStop(1, '#17344100');
      c.fillStyle = shade;
      c.fillRect(goal.x - 82, goal.y - 82, 164, 164);
    }
    art.draw(c, 'flower-0', goal.x, goal.y);
    return;
  }
  const a = world(p, tip(s.path));
  const t = p.age - s.opened;
  const pos = { x: goal.x + (a.x - goal.x) * smooth(t / 0.27), y: goal.y + (a.y - goal.y) * smooth(t / 0.27) };
  if (t < 1) {
    pulse(c, art, pos, t * 1.45);
    art.draw(c, 'flower-0', pos.x, pos.y, 1, 1, 1 - smooth(t / 0.39));
    if (!reduced || !reduced.matches)
      for (let i = 0; i < 26; i++) {
        const angle = i * 2.4,
          r = 27 + 72 * smooth(t + (i % 3) * 0.045);
        const x = pos.x + Math.cos(angle) * r,
          y = pos.y + Math.sin(angle) * r + t * t * 20;
        const a = Math.sin(t * Math.PI);
        glow(c, x, y, 8, '255,218,55', a * 0.76);
        dot(c, '#ffffce', x, y, 1.75 * a);
      }
  }
  for (let i = 1; i <= 4; i++) {
    const alpha = smooth((t - (i - 1) * 0.16) / 0.16) * (i === 4 ? 1 : 1 - smooth((t - i * 0.16) / 0.16));
    const size = 1 + 0.086 * Math.sin(Math.PI * smooth((t - 0.5) / 0.5));
    art.draw(c, 'flower-' + i, pos.x, pos.y, size, size, alpha);
  }
}
function seed(c: Brush, art: Art, p: Plant) {
  const time = p.age - p.refusal;
  const shake = (!reduced || !reduced.matches) && time < 0.22 ? 3 * Math.sin(time * 69) * (1 - time / 0.22) : 0;
  const deposit = p.age - p.income;
  const k = 1 + 0.09 * (deposit < 0.06 ? smooth(deposit / 0.06) : 1 - smooth((deposit - 0.06) / 0.12));
  c.save();
  c.translate(shake, 0);
  c.scale(k, k);
  art.draw(c, 'seed');
  arc(c, 0, 0, 21, time < 0.24 ? '#ff7c48' : '#ffcf21', 4.45, p.store / capacity);
  for (const m of [bloomCost, starMark]) {
    c.save();
    c.rotate((tau * m) / capacity);
    c.beginPath();
    c.moveTo(-3.2, -27);
    c.lineTo(0, -17.6);
    c.lineTo(3.2, -27);
    c.fillStyle = m === bloomCost ? '#fffde1' : '#ffaf13';
    c.fill();
    c.restore();
  }
  if (p.level.gust) {
    arc(c, 0, 0, 36, '#1a2946', 5, 0.39, 0.055);
    arc(c, 0, 0, 36, p.support >= 0.81 ? '#b9ed78' : '#f0ab5e', 3.35, p.support * 0.39, 0.055);
    c.save();
    c.rotate((0.055 + 0.39 * 0.81) * tau);
    dot(c, '#ffffe1', 36, 0, 2.2);
    c.restore();
  }
  c.fillStyle = '#fffae4';
  c.font = '600 19px ui-rounded,system-ui,sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(String(Math.floor(p.store + 1e-5)), 0, 0.48);
  c.restore();
}
const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)');
function wind(c: Brush, p: Plant) {
  if (reduced && reduced.matches) return;
  const t = p.time % p.level.gust;
  if (!p.level.gust || p.time < p.level.gust || t > 1.94) return;
  for (let i = 0; i < 21; i++) {
    const u = (t - (i % 7) * 0.21) / 0.54;
    if (u < 0 || u > 1) continue;
    const x = (i % 3) * 315 - 200 - u * 280,
      y = -39 - ((i * 137) % 282);
    const len = 58 + ((i * 53) % 86);
    c.save();
    c.globalAlpha *= 0.52 * Math.sin(Math.PI * u);
    ribbon(
      c,
      Array.from({ length: 10 }, (_, j) => ({ x: x + (len * j) / 9, y: y + 9 * Math.sin(j * 0.35) })),
      '#f4ffe4',
      1.4,
      0
    );
    c.restore();
  }
}

export function paint(c: Brush, art: Art, p: Plant, ghost = false) {
  c.lineJoin = 'round';
  c.lineCap = 'round';
  wind(c, p);
  roots(c, p, art);
  for (const s of p.shoots) stem(c, art, p, s);
  for (const l of p.leaves) leafImage(c, art, p, l);
  if (p.fallen) {
    const { at, time } = p.fallen,
      u = clamp((p.age - time) / 2.16);
    c.save();
    c.translate(at.x - u * 257, at.y * (1 - u * u));
    c.rotate(u * 6.34);
    art.draw(c, 'leaf-' + p.level.leaf + '-shaded', -49, 0, 1, 1, 1 - u);
    c.restore();
  }
  for (const g of p.gold) {
    const d = ((p.age - g.start) / g.duration) * (g.leaf.joint.s + g.reach);
    if (d < g.reach) vein(c, [goldAt(p, g, 0), goldAt(p, g, g.reach * 0.52), goldAt(p, g, g.reach)], true);
    drop(c, goldAt(p, g, d), true, goldAt(p, g, d - 14));
  }
  if (ghost) return;
  for (let i = 0; i < p.level.goals.length; i++) bloom(c, art, p, p.level.goals[i], p.shoots[i]);
  seed(c, art, p);
  if (p.shortAt && p.age - p.refusal < 0.58) {
    const t = (p.age - p.refusal) / 0.58;
    c.save();
    c.globalAlpha = 1 - t;
    arc(c, p.shortAt.x, p.shortAt.y, 14 + 12 * t, '#ffd26a', 2.8, 0.78, 0.04);
    c.restore();
  }
  if (p.ripple && p.age - p.ripple.at < 0.6) pulse(c, art, p.ripple, (p.age - p.ripple.at) * 2.4);
}
