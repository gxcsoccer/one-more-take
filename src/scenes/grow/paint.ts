import {
  along, blade, bloomCost, capacity, clamp, flowSpeed, free, goal, smooth, starMark,
  tip, wetHeight, world, type Plant, type Point,
} from '../../sim/grow';
import { glint, haze, oval, path, type Brush } from './land';

const tau = 2 * Math.PI;
function disk(c: Brush, x: number, y: number, r: number, ink: string, width: number, end = 1, start = 0) {
  c.beginPath(); c.arc(x, y, r, (start - 0.25) * tau, (end - 0.25) * tau);
  c.strokeStyle = ink; c.lineWidth = width; c.stroke();
}
function thread(c: Brush, points: Point[], ink: string, width: number, shift = 0) {
  c.beginPath();
  for (const q of points) c.lineTo(q.x + shift, q.y);
  c.lineWidth = width; c.strokeStyle = ink; c.stroke();
}
function bead(c: Brush, x: number, y: number, size: number, gold: boolean) {
  haze(c, x, y, size * 3.8, gold ? '#ffcd14ad' : '#05e2ff9a');
  oval(c, gold ? '#b56616' : '#0073b2', x, y, size + 0.87);
  oval(c, gold ? '#ffc819' : '#26deff', x, y - 0.37, size);
  oval(c, gold ? '#fffccc' : '#e2ffff', x - 0.27 * size, y - 0.4 * size, size * 0.42);
}
function pulse(c: Brush, p: Plant, a: Point, root: boolean, r = 1) {
  const wave = 0.5 - 0.5 * Math.cos(p.age * 4);
  haze(c, a.x, a.y, (25 + wave * 5) * r, root ? '#67f9ffa6' : '#f9ff6a');
  if (p.idle > 10 || p.drag?.kind === (root ? 'root' : 'shoot')) {
    c.save(); c.globalAlpha = (1 - wave) * 0.9;
    disk(c, a.x, a.y, (13 + wave * 20) * r, '#feffdd', 2.2);
    c.restore();
  }
  oval(c, root ? '#89fbff' : '#eeff72', a.x, a.y, 7 * r);
  oval(c, '#fffeee', a.x - 0.67, a.y - 0.65, (3.61 + wave * 1.16) * r);
}
function roots(c: Brush, p: Plant) {
  for (const root of p.roots) {
    const pts = root.path.filter(a => a.s >= root.start);
    thread(c, pts, '#662d29', 13.1);
    thread(c, pts, '#f3b56e', 10.4);
    thread(c, pts, '#ffe3a6', 6.3);
    for (let i = 4; i < pts.length - 2; i += 4) {
      const a = pts[i], prev = pts[i - 2], k = i % 8 ? -1 : 1;
      const x = (a.y - prev.y) * k, y = (prev.x - a.x) * k;
      c.beginPath(); c.moveTo(a.x, a.y); c.quadraticCurveTo(a.x + x, a.y + y, a.x + x * 1.63, a.y + y * 1.63 + 5.41);
      c.lineWidth = 2; c.strokeStyle = '#ffdc9e'; c.stroke();
    }
  }
  for (const w of p.water) {
    if (!w.route || w.stock <= 0) continue;
    const len = tip(w.route).s, marched = (p.age - w.since) * flowSpeed;
    const filled = w.route.filter(n => n.s >= len - marched);
    thread(c, filled, '#25cbfa', 4.5);
    for (let s = marched % 41; s < Math.min(marched + 0.01, len); s += 41) {
      const q = along(w.route, len - s);
      bead(c, q.x, q.y, 4.12, false);
    }
  }
  if (!p.won) for (const root of p.roots) pulse(c, p, tip(root.path), true);
  const bump = p.bump;
  if (bump && p.age - bump.at < 0.28) glint(c, bump.x, bump.y, 13.5 - 40 * (p.age - bump.at), '#ffab86');
}
function sugar(c: Brush, p: Plant) {
  const v = p.store / capacity, pulse = clamp(1 - 2 * (p.age - p.flash));
  c.save();
  haze(c, 0, 0, 54 + 8 * Math.cos(p.age * 3), '#ffe52990');
  const zoom = 1 + pulse * 0.09;
  c.scale(zoom, zoom);
  oval(c, '#5f391c', 0, 2.71, 29, 28);
  oval(c, '#ffe097', 0, 0, 28);
  oval(c, '#804129', 0, 0, 24.51);
  c.lineCap = 'butt';
  disk(c, 0, 0, 21.4, '#532f23', 5.55);
  disk(c, 0, 0, 21.4, pulse > 0 ? '#fff3e3' : '#ffcd15', 5.55, v);
  for (const mark of [bloomCost, starMark]) {
    c.save(); c.rotate(tau * mark / capacity);
    path(c, mark === starMark ? '#fffbdc' : '#ffb864', 'M-3 -28L0 -19L3 -28Z');
    c.restore();
  }
  c.fillStyle = '#fffbd3'; c.font = '800 19px ui-rounded, system-ui, sans-serif';
  c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText(String(Math.floor(p.store + 0.001)), 0, 0.4);
  c.restore();
}

const leafShape = 'M0 0C19 -31 52 -37 100 0C64 33 23 38 0 0Z';
function leaflet(c: Brush, at: Point, angle: number, size: number, thickness: number, lit: boolean, wet: boolean) {
  c.save();
  c.translate(at.x, at.y); c.rotate(angle); c.scale(size / 100, thickness);
  const edge = !wet ? '#735c30' : lit ? '#197140' : '#155354';
  const top = !wet ? '#c7b049' : lit ? '#b6ec38' : '#528777';
  const under = !wet ? '#989341' : lit ? '#57b735' : '#307769';
  path(c, edge, leafShape, 5.7);
  path(c, top, leafShape);
  path(c, under, 'M0 0 Q50 -4 100 0 C64 33 23 38 0 0Z');
  path(c, lit && wet ? '#eaff82' : '#cae699a1', 'M6 0 Q44 -3 90 0 M29 -1 Q36 -12 49 -17 M54 -1 L69 -11 M41 0 Q48 10 57 13', 2.35);
  c.restore();
}
function canopy(c: Brush, p: Plant) {
  for (const l of p.leaves) {
    const b = blade(p, l);
    const angle = b.angle * l.side;
    const stretch = smooth(l.open);
    leaflet(c, b.anchor, angle, l.side * b.reach, Math.max(0.05, stretch * (1 - 0.25 * l.droop)), l.lit, l.wet);
    if (l.wet) {
      const u = ((p.age * 2.2 + l.joint.s * 0.022) % 1);
      const q = { x: b.anchor.x + (b.x - b.anchor.x) * u, y: b.anchor.y + (b.y - b.anchor.y) * u };
      bead(c, q.x, q.y, 3.21 * Math.sin(u * Math.PI), false);
    }
    const ago = p.age - l.lastDrop;
    if (ago < 0.84) {
      c.save(); c.globalAlpha = clamp((0.84 - ago) * 3.1);
      const x = b.x + l.side * (0.51 * b.reach), y = b.y - 12 - 26 * ago;
      c.font = '900 18px ui-rounded, system-ui, sans-serif';
      c.lineWidth = 3.44; c.strokeStyle = '#98620f'; c.fillStyle = '#fff292';
      c.textAlign = 'center'; c.strokeText('+1', x, y); c.fillText('+1', x, y);
      glint(c, x - 16, y - 7, 5.4); c.restore();
    }
  }
  if (p.fallen) {
    const { time, at } = p.fallen, duration = p.age - time;
    const u = clamp(duration / 2.24);
    c.save(); c.globalAlpha = 1 - u;
    leaflet(c, { x: at.x - 230 * u, y: at.y * (1 - u * u) }, -7.8 * u, 76, 0.86, true, true);
    c.restore();
  }
}
function shoot(c: Brush, p: Plant) {
  const pathAt = p.stem.map(q => world(p, q));
  thread(c, pathAt, '#175f46', 20);
  thread(c, pathAt, '#54b435', 15.4);
  thread(c, pathAt, '#b2dc43', 8.21, -2.18);
  const height = wetHeight(p), top = tip(p.stem);
  if (height > 0) {
    const wet = pathAt.filter((_, i) => p.stem[i].s <= height);
    thread(c, wet, '#0782b6', 4.9, -3.54);
    thread(c, wet, '#53f4ff', 2.51, -3.54);
    for (let s = height % 41; s <= Math.min(top.s, height); s += 41) {
      const q = world(p, along(p.stem, s));
      bead(c, q.x - 3.66, q.y, 4.19, false);
    }
  }
  // Tiny paired buds belong to the stem. A lateral pull opens either side.
  if (!p.won) for (let s = top.s - 22; s >= 37; s -= 55) {
    const joint = along(p.stem, s), a = world(p, joint);
    for (const side of [-1,1]) {
      if (!free(p, joint, side)) continue;
      if (s < top.s - 23) {
        oval(c, '#daf98f', a.x + 8 * side, a.y, 3.2, 2.35, -0.35 * side);
        continue;
      }
      leaflet(c, a, -0.32 * side, 31 * side, 0.36, true, true);
      pulse(c, p, { x: a.x + 27 * side, y: a.y - 9 }, false, 0.62);
    }
  }
  canopy(c, p);
  for (const g of p.gold) {
    const f = clamp((p.age - g.start) / g.duration), b = blade(p, g.leaf);
    const d = f * (g.leaf.joint.s + 60);
    const q = d < 60 ? { x: b.x + (b.anchor.x + 4 - b.x) * d / 60, y: b.y + (b.anchor.y - b.y) * d / 60 }
      : world(p, along(p.stem, g.leaf.joint.s + 60 - d));
    bead(c, q.x + (d >= 60 ? 4 : 0), q.y, 5.15, true);
  }
  const apex = world(p, top);
  if (!p.won) {
    oval(c, '#166a41', apex.x, apex.y, 12.5, 15.23);
    oval(c, '#a7d821', apex.x, apex.y, 9.75, 12.31);
    pulse(c, p, { x: apex.x, y: apex.y - 4 }, false, 1.15);
  }
}

const petal = 'M0 -12C-11 -15 -21 -48 -4 -54C14 -60 22 -28 0 -12Z';
function flower(c: Brush, p: Plant) {
  const done = p.won, after = done ? p.age - done.age : 0;
  const opening = smooth(after / 0.68);
  const q = p.won ? world(p, tip(p.stem)) : goal;
  c.save(); c.translate(q.x, q.y);
  if (!done) c.globalAlpha = 0.67 + 0.12 * Math.sin(p.age * 2.73);
  haze(c, 0, 0, done ? 111 : 74, done ? '#fcff8bde' : '#fffabd60');
  if (done) {
    const u = Math.min(1, after * 0.56);
    for (let i = 0; i < 42; ++i) {
      c.save();
      const a = tau * i * 0.618, r = (81 + i % 5 * 30) * Math.pow(u, 0.61);
      c.translate(Math.cos(a) * r, Math.sin(a) * r + 130 * u * u);
      c.rotate(a + u * i);
      glint(c, 0, 0, 10 * (1 - u), ['#fff18a','#ff8751','#fffce3'][i % 3]);
      c.restore();
    }
    const k = 0.1 + opening * 1.12 + 0.19 * Math.sin(Math.PI * opening);
    c.scale(k, k); c.rotate(0.41 * (1 - opening));
  }
  for (let i = 0; i < 9; i++) {
    c.rotate(tau / 9);
    if (done) {
      path(c, '#bc4d37', petal, 3.78);
      path(c, i % 2 ? '#ff7855' : '#ff9860', petal);
      path(c, '#ffca7d', 'M-9 -40Q-8 -55 3 -51Q-6 -48 -9 -40Z');
      path(c, '#e65641', 'M-1 -16L1 -38L5 -19Z');
    } else {
      path(c, '#fffbdc44', petal);
      path(c, '#fffdf2', petal, 2.44);
    }
  }
  oval(c, done ? '#ffd339' : '#fffae330', 0, 0, 17.5);
  disk(c, 0, 0, 17.9, done ? '#ac5625' : '#fffeed', 2.85);
  if (done) {
    for (let i = 0; i < 13; i++) {
      const d = Math.sqrt(i * 12);
      oval(c, i % 2 ? '#ed8928' : '#ffe875', d * Math.sin(i * 2.4), d * Math.cos(i * 2.4), 2.32);
    }
  } else {
    disk(c, 0, 0, 13.7, '#ffdc4a', 3.58, clamp(p.store / bloomCost));
    glint(c, 0, 0, 7.24);
  }
  c.restore();
}
function air(c: Brush, p: Plant) {
  const t = p.time % 20;
  if (p.time < 20 || t > 2.21) return;
  c.save();
  c.globalAlpha = 0.61 * Math.sin(Math.PI * t / 2.21);
  for (let i = 0; i < 14; i++) {
    c.save();
    c.translate(620 - (t * 604 + i * 317) % 1330, -38 - i * 21);
    c.scale(0.5 + i % 4 * 0.22, 1);
    path(c, '#fffde2', 'M0 0Q-140 0 -151 -4 C-180 -14 -141 -39 -141 -13', 2.72);
    c.restore();
  }
  c.restore();
}
function finger(c: Brush, q: Point, alpha: number) {
  c.save(); c.translate(q.x, q.y); c.globalAlpha = alpha;
  disk(c, 0, 0, 15, '#fffbe1', 2.3);
  c.rotate(-0.48);
  const hand = 'M-6 27L-6 2Q-6 -11 5 -6Q8 -4 8 3L8 18Q17 14 20 22Q28 19 32 27Q42 26 42 37L40 58Q36 70 29 72L11 72Q-1 67 -10 53L-22 38Q-25 29 -15 29L-6 36Z';
  path(c, '#36485a79', hand, 5);
  path(c, '#fffdef', hand);
  path(c, '#afa99a', 'M8 18V29M20 22V31M32 27V35', 1.65);
  c.restore();
}
export function plant(c: Brush, p: Plant, ghost?: Point & { alpha: number }) {
  c.lineCap = 'round'; c.lineJoin = 'round';
  if (!p.won) flower(c, p);
  roots(c, p);
  air(c, p);
  shoot(c, p);
  sugar(c, p);
  if (p.won) flower(c, p);
  if (ghost) finger(c, ghost, ghost.alpha);
}
