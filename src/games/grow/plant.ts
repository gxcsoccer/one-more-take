import {
  along,
  blade,
  bloomCost,
  capacity,
  clamp,
  flowSpeed,
  buds,
  budPoint,
  darkness,
  secure,
  warningLead,
  seedReserve,
  warning,
  smooth,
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
import { arc, dot, glow, tau, storeNotch, type Art, type Brush } from './art';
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
    x: q.x + 9 * strain * Math.sin(Math.min(1, q.y / 115) * Math.PI),
    y: q.y - 11 * strain * clamp(q.x / 60 + 0.4),
  });
  for (const r of p.roots) {
    const pts = r.path.filter((a) => a.s >= r.start).map(soil);
    if (p.level.gust) {
      const held = secure(p);
      const force = clamp(warning(p) + p.wind * 3);
      c.save();
      c.globalAlpha *= held ? 0.74 : 0.26 + 0.7 * force;
      ribbon(c, pts, held ? '#adff86aa' : '#ff994baf', 23 + 7 * force, 14 + 5 * force);
      // Pairs of claws stay on the bending root, including on branches.
      for (let s = r.start + 34; s <= tip(r.path).s; s += 47) {
        const a = soil(along(r.path, s - 5)),
          b = soil(along(r.path, s));
        c.save();
        c.translate(b.x, b.y);
        c.rotate(Math.atan2(b.y - a.y, b.x - a.x));
        for (const side of [-1, 1]) {
          c.beginPath();
          c.moveTo(-10, side * 15);
          c.lineTo(1, side * 11);
          c.lineTo(5, side * 5);
          c.strokeStyle = held ? '#cdff86' : '#ffb956';
          c.lineWidth = held ? 3 : 2.4;
          c.stroke();
        }
        c.restore();
      }
      c.restore();
    }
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
    if (wave <= 1 && w.contact)
      arc(c, w.contact.x, w.contact.y, 6 + 11 * smooth(wave), 'rgba(134,245,255,' + (1 - smooth(wave)) + ')', 2);
    for (let s = marched % 41; s < Math.min(marched + 0.01, len); s += 41) {
      drop(c, soil(along(w.route, len - s)), false, soil(along(w.route, len - s + 12)));
    }
  }
  for (const r of p.roots) {
    const q = soil(tip(r.path));
    const dim = (p.drag?.root === r && p.drag.blocked === 'sugar') || (p.dim === r && p.age - p.refusal < 0.56);
    const dark = darkness(p);
    if (dark) dot(c, 'rgba(183,154,99,' + dark + ')', q.x, q.y, 5);
    art.draw(c, 'root-tip', q.x, q.y, 1, 1, (dim ? 0.3 : 1) * (1 - dark));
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
  const moon = darkness(p) * smooth(l.open);
  if (!l.lit && moon > 0) {
    c.save();
    c.globalAlpha *= moon;
    c.translate(b.x, b.y - 9);
    dot(c, '#15294bc9', 0, 0, 12);
    c.beginPath();
    c.arc(0, 0, 8.8, 0.2, 4.7);
    c.bezierCurveTo(-5, -2, 2, 5, 8.6, 1.8);
    c.fillStyle = '#fff4ba';
    c.fill();
    c.restore();
  }
  if (l.lit && l.wet && l.open >= 1) {
    const a = { x: b.x, y: b.y };
    drop(c, a, true, { x: a.x + 2, y: a.y - 9 }, smooth(l.made));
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
  if (s.opened === undefined) {
    const dim = (p.drag?.shoot === s && p.drag.blocked) || (p.dim === s && p.age - p.refusal < 0.56);
    const dark = darkness(p);
    if (dark) {
      c.save();
      c.globalAlpha *= dark;
      c.translate(apex.x, apex.y);
      c.beginPath();
      c.moveTo(0, -17);
      c.bezierCurveTo(18, -4, 6, 5, 0, 8);
      c.bezierCurveTo(-6, 5, -18, -4, 0, -17);
      c.fillStyle = '#54866b';
      c.fill();
      c.strokeStyle = '#79a086';
      c.lineWidth = 1.5;
      c.stroke();
      c.restore();
    }
    art.draw(c, 'shoot-tip', apex.x, apex.y, 1, 1, (dim ? 0.3 : 1) * (1 - dark));
    if (dim) arc(c, apex.x, apex.y, 14, '#f7935a', 2);
    if (p.idle > 10) pulse(c, art, apex, (p.idle - 10) % 1.45);
  }
}

function sockets(c: Brush, art: Art, p: Plant) {
  const dark = darkness(p);
  for (const b of buds(p)) {
    const a = world(p, b.joint);
    const low = p.store < 9;
    const k = low ? 0.5 + 0.5 * Math.sin(5.3 * p.age + b.joint.s * 0.06) : 0.21;
    c.save();
    c.translate(a.x, a.y);
    c.scale(b.side, 1);
    c.rotate(-0.36);
    const zoom = 1 + 0.13 * k;
    c.scale(zoom, zoom);
    if (dark < 1) glow(c, 18, -2, 14 + 10 * k, '255,233,94', (0.39 + 0.36 * k) * (1 - dark));
    for (const sign of [-1, 1]) {
      c.save();
      c.scale(1, sign);
      c.beginPath();
      c.moveTo(4, 0);
      c.bezierCurveTo(11, 9, 17, 8, 25, 0);
      c.quadraticCurveTo(13, -2, 4, 0);
      c.fillStyle = sign > 0 ? '#629634' : '#acd64a';
      c.fill();
      c.fillStyle = 'rgba(49,92,84,' + dark + ')';
      c.fill();
      c.strokeStyle = '#254a3b';
      c.lineWidth = 1;
      c.stroke();
      c.restore();
    }
    if (dark < 1) {
      c.globalAlpha *= 1 - dark;
      dot(c, '#ffea89', 23, 0, 2.7);
      if (low) arc(c, 20, 0, 11 + 7 * k, 'rgba(255,233,109,' + (1 - k) + ')', 1.7);
    }
    c.restore();
  }
  if (p.remind && !p.drag && !p.won) {
    const b = p.remind,
      t = p.age - b.at;
    if (t > 2.63) return;
    const start = budPoint(p, b),
      a = world(p, b.joint);
    const pull = smooth((t - 0.34) / 1.43),
      vis = smooth(t / 0.27) * (1 - smooth((t - 2.07) / 0.54));
    const length = 17 + 131 * pull;
    c.save();
    c.translate(a.x, a.y);
    c.rotate(-b.side * 0.27);
    art.draw(c, 'leaf-' + p.level.leaf + '-lit', 0, 0, (b.side * length) / 100, length / 100, 0.63 * vis * pull);
    c.restore();
    art.draw(c, 'hand', start.x + 124 * b.side * pull, start.y - 33 * pull, 1, 1, 0.85 * vis);
  }
}
function missing(c: Brush, amount: number) {
  c.save();
  c.beginPath();
  c.arc(0, 0, 20, 0, tau);
  c.fillStyle = '#133848e8';
  c.fill();
  c.lineWidth = 2;
  c.strokeStyle = '#ffe699';
  c.stroke();
  c.beginPath();
  c.moveTo(-8, -9);
  c.bezierCurveTo(-12, -3, -18, 6, -8, 7);
  c.bezierCurveTo(1, 6, -4, -3, -8, -9);
  c.fillStyle = '#ffce4d';
  c.fill();
  c.font = '700 17px ui-rounded, system-ui, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = '#fff9cb';
  c.fillText(String(Math.ceil(amount)), 7, 0);
  c.restore();
}
function bloom(c: Brush, art: Art, p: Plant, goal: Point, s?: Shoot) {
  if (!s || s.opened === undefined) {
    const light = sun(p);
    const backlit = 1 - smooth((Math.hypot(goal.x - light.x, goal.y - light.y) - 67) / 97);
    if (backlit > 0) {
      art.rim(c, goal.x, goal.y, backlit);
    }
    const ratio = clamp(p.store / bloomCost);
    const short = s && ratio < 1 && Math.hypot(tip(s.path).x - goal.x, tip(s.path).y - goal.y) < 29;
    const size = short ? 1.04 + 0.07 * Math.sin(p.age * 7) : 1;
    c.save();
    c.translate(goal.x, goal.y);
    c.globalAlpha *= 1 - 0.46 * darkness(p);
    c.scale(size, size);
    // A circular reveal stays inside the petal print. Reaching the
    // outline still needs the shoot and a full bloom's worth of sugar.
    if (ratio > 0) {
      c.save();
      c.beginPath();
      c.arc(0, 0, 52 * ratio, 0, tau);
      c.clip();
      art.draw(c, 'flower-4', 0, 0, 1, 1, 0.36 + backlit * 0.14);
      c.restore();
    }
    art.draw(c, 'flower-0');
    if (short) missing(c, bloomCost - p.store);
    c.restore();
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
export function seed(c: Brush, art: Art, p: Plant) {
  const time = p.age - p.refusal;
  const shake = (!reduced || !reduced.matches) && time < 0.22 ? 3 * Math.sin(time * 69) * (1 - time / 0.22) : 0;
  const deposit = p.age - p.income;
  const k = 1 + 0.09 * (deposit < 0.06 ? smooth(deposit / 0.06) : 1 - smooth((deposit - 0.06) / 0.12));
  c.save();
  c.translate(shake, 0);
  c.scale(k * 1.14, k * 1.14);
  art.draw(c, 'seed');
  arc(c, 0, 0, 15.8, '#804623', 1.9);
  arc(c, 0, 0, 15.8, '#fff1bf', 2.1, p.reserve / seedReserve);
  arc(c, 0, 0, 21, time < 0.24 ? '#ff7c48' : '#ffcf21', 4.45, p.store / capacity);
  storeNotch(c, art, p);
  c.save();
  c.rotate((tau * bloomCost) / capacity);
  c.beginPath();
  c.moveTo(-3.2, -27);
  c.lineTo(0, -17.6);
  c.lineTo(3.2, -27);
  c.strokeStyle = '#3b2e22';
  c.lineWidth = 1.9;
  c.closePath();
  c.stroke();
  c.fillStyle = '#fffde1';
  c.fill();
  c.restore();
  const paid = p.age - p.paidAt;
  if (paid < 0.36) {
    const u = smooth(paid / 0.36);
    dot(c, '#fff0ba', 14 + 20 * u, 4 - 31 * u, 4 * Math.sin(u * Math.PI));
  }
  c.fillStyle = '#fffae4';
  c.font = '600 17px ui-rounded,system-ui,sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillText(String(Math.floor(p.store + 1e-5)), 0, 0.48);
  c.restore();
}
const reduced = typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)');
function wind(c: Brush, p: Plant) {
  if (reduced && reduced.matches) return;
  if (!p.level.gust) return;
  const lead = warningLead(p);
  const t = (p.time + lead) % p.level.gust;
  if (p.time < p.level.gust - lead || t > lead + 1.94) return;
  for (let i = 0; i < (lead + 0.82) / 0.071; i++) {
    const u = (t - i * 0.071) / 1.12;
    if (u < 0 || u > 1) continue;
    const x = -660 + u * 1340,
      y = -39 - ((i * 137) % 335);
    const len = 58 + ((i * 53) % 86);
    c.save();
    const crest = p.level.rehearsal && i % 3 === 0;
    const streak = Array.from({ length: 12 }, (_, j) => ({ x: x + (len * j) / 11, y: y + 9 * Math.sin(j * 0.31) }));
    c.globalAlpha *= (crest ? 0.98 : 0.78) * Math.sin(Math.PI * u);
    if (crest) {
      ribbon(c, streak, '#0e4d594d', 5.6, 0.4);
      ribbon(
        c,
        streak.slice(0, 8).map((q) => ({ x: q.x - 16, y: q.y + 9 })),
        '#fffde9ed',
        2.3,
        0.35
      );
    }
    ribbon(c, streak, '#f4ffe4', crest ? 3.1 : 1.6, 0.18);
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
  sockets(c, art, p);
  if (p.fallen) {
    const { at, time } = p.fallen,
      u = clamp((p.age - time) / 2.16);
    c.save();
    c.translate(at.x + u * 257, at.y * (1 - u * u));
    c.rotate(u * 6.34);
    art.draw(c, 'leaf-' + p.level.leaf + '-shaded', -49, 0, 1, 1, 1 - u);
    c.restore();
  }
  for (const g of p.gold) {
    const d = ((p.age - g.start) / g.duration) * (g.leaf.joint.s + g.reach);
    if (d < g.reach) vein(c, [goldAt(p, g, 0), goldAt(p, g, g.reach * 0.52), goldAt(p, g, g.reach)], true);
    drop(c, goldAt(p, g, d), true, goldAt(p, g, Math.max(0, d - 14)));
  }
  if (ghost) return;
  for (let i = 0; i < p.level.goals.length; i++) bloom(c, art, p, p.level.goals[i], p.shoots[i]);
  seed(c, art, p);
  if (p.need && p.age - p.need.at < 0.67) {
    const { x, y, kind } = p.need;
    c.save();
    c.globalAlpha *= 1 - smooth((p.age - p.need.at - 0.24) / 0.43);
    const ink = kind === 'water' ? '#59e8ff' : kind === 'handle' ? '#fdf0ad' : '#ffad74';
    const radius = 16 + 12 * smooth((p.age - p.need.at) / 0.6);
    arc(c, x, y, radius, '#14344074', 5.7);
    arc(c, x, y, radius, ink, 2.7);
    if (kind !== 'handle') {
      const a = x + 32,
        b = y - 32;
      dot(c, '#10223cd9', a, b, 21);
      arc(c, a, b, 21, ink, 2);
      if (kind === 'water') drop(c, { x: a, y: b + 3 }, false, { x: a, y: b - 16 }, 1.9);
      else if (kind === 'rock') art.draw(c, 'rock-1', a, b, 0.33);
      else {
        art.draw(c, 'leaf-' + p.level.leaf + '-shaded', a - 14, b - 1, 0.31);
        if (kind === 'flat') {
          c.beginPath();
          c.moveTo(a - 12, b + 12);
          c.lineTo(a + 12, b - 12);
          c.lineWidth = 3;
          c.strokeStyle = ink;
          c.stroke();
        }
      }
    }
    c.restore();
  }
  if (p.shortAt && p.age - p.refusal < 0.58) {
    const t = (p.age - p.refusal) / 0.58;
    c.save();
    c.globalAlpha = 1 - t;
    arc(c, p.shortAt.x, p.shortAt.y, 14 + 12 * t, '#ffd26a', 2.8, 0.78, 0.04);
    drop(c, { x: p.shortAt.x + 23, y: p.shortAt.y - 22 }, true, { x: p.shortAt.x + 23, y: p.shortAt.y - 40 }, 1.7);
    c.restore();
  }
  if (p.ripple && p.age - p.ripple.at < 0.6) pulse(c, art, p.ripple, (p.age - p.ripple.at) * 2.4);
}
