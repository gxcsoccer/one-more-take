import { clamp, day, lap, rocks, shadow, smooth, sun, wall, type Plant, type Pocket } from '../../sim/grow';

export type Brush = CanvasRenderingContext2D;
type Ink = string | CanvasGradient;
const tau = Math.PI * 2;
export function oval(c: Brush, fill: Ink, x: number, y: number, rx: number, ry = rx, turn = 0) {
  c.beginPath(); c.ellipse(x, y, rx, ry, turn, 0, tau);
  c.fillStyle = fill; c.fill();
}
export function path(c: Brush, ink: Ink, shape: string, width = 0) {
  const form = new Path2D(shape);
  if (width) { c.strokeStyle = ink; c.lineWidth = width; c.stroke(form); }
  else { c.fillStyle = ink; c.fill(form); }
}
export function haze(c: Brush, x: number, y: number, r: number, color: string) {
  const light = c.createRadialGradient(x, y, 0, x, y, r);
  light.addColorStop(0, color);
  light.addColorStop(1, color.slice(0, 7) + '00');
  oval(c, light, x, y, r);
}
export function glint(c: Brush, x: number, y: number, scale: number, ink = '#fffcc5') {
  c.save(); c.translate(x, y); c.scale(scale, scale);
  path(c, ink, 'M0 -1 Q.095 -.11 .76 0 Q.095 .11 0 1 Q-.095 .11 -.76 0 Q-.095 -.11 0 -1Z');
  c.restore();
}
function band(c: Brush, top: number, bottom: number, ...colors: string[]) {
  const g = c.createLinearGradient(0, top, 0, bottom);
  colors.forEach((v, i) => g.addColorStop(i / (colors.length - 1), v));
  return g;
}
function noise(seed: number) {
  return () => ((seed = Math.imul(seed, 1664525) + 1013904223 | 0) >>> 0) / 4294967296;
}
export type View = { w: number; h: number; scale: number };
function backdrop(c: Brush, v: View) {
  const { w } = v;
  const rand = noise(782);
  function rolling(y: number, arc: number, shift: number, color: string, baseline: number, trees = false) {
    function edge(x: number) {
      return y + arc * (0.72 * Math.sin(x * 0.009 + shift) + 0.26 * Math.cos(x * 0.018 + shift) + 0.11 * Math.sin(x * 0.029 + shift));
    }
    c.beginPath();
    c.moveTo(-w, baseline);
    for (let x = -w; x <= w + 4; x += 4) c.lineTo(x, edge(x));
    c.lineTo(w + 4, baseline);
    c.fillStyle = color; c.fill();
    if (trees) for (let x = -w; x < w; x += 3 + rand() * 10) {
      const size = 4 + rand() * 11;
      oval(c, color, x, edge(x), size, size * (0.62 + rand() * 0.7));
    }
  }
  // Distant land and a glint of water leave a quiet field behind the shoot.
  rolling(-138, 78, 2.12, '#c2ddbc', 0);
  rolling(-128, 58, 0.85, '#98d1b3', 0);
  rolling(-113, 49, 1.52, '#6ebfb0', 0, true);
  c.fillStyle = band(c, -60, 0, '#b7efe0', '#69c8bb'); c.fillRect(-w, -60, w * 2, 64);
  for (let i = 0; i < 87; i++) oval(c, '#f3ffd59c', w * (2 * rand() - 1), -59 + rand() * 48, 2 + rand() * 29, 0.4 + rand());
  rolling(-47, 46, 1.04, '#569e83', 0, true);
  rolling(-26, 21, 0.9, '#78b658', 0);
  for (let i = 0; i < w / 2; i++) {
    const x = (rand() * 2 - 1) * w;
    if (Math.abs(x) < 155 || (x > wall.x - 8 && x < wall.x + 162)) continue;
    const y = -rand() * (13 + 36 * clamp((Math.abs(x) - 160) / 270));
    oval(c, ['#407f66', '#9bc955', '#b6d452', '#41865e'][i % 4], x, y / 2, 2.5 + rand() * 4, 6 - y / 2, (rand() - 0.5) * 0.85);
    if (rand() < 0.08) {
      oval(c, '#ffdf82', x, y, 2.5);
      oval(c, '#fff7c9', x + 2, y - 1, 2);
    }
  }
  // A freestanding garden wall. The near edge is the occluder in the sim.
  c.save(); c.translate(wall.x, wall.y);
  const height = -wall.y;
  c.fillStyle = '#ad664f';
  c.fillRect(1, 5, 155, height);
  for (let row = 0; row < 6; row++) {
    const length = row % 2 ? [52, 103] : [98, 57];
    let x = 1;
    for (const n of length) {
      const y = row * 33 + 16;
      c.beginPath(); c.roundRect(x, y, n - 1, 31.8, 3);
      c.fillStyle = ['#ec995e','#de8758','#ee9d65','#e9915e','#d97f54'][(row + n) % 5];
      c.fill();
      c.fillStyle = '#ffd69155'; c.fillRect(x + 1, y + 1, n - 3, 2.1);
      for (let i = 0; i < 7; i++) oval(c, '#ac5a4930', x + 4 + (n - 9) * rand(), y + 4 + 23 * rand(), 1 + rand() * 2.5, 1 + rand());
      x += n;
    }
  }
  path(c, '#ad58435c', 'M1 16H156V31L1 22Z');
  path(c, '#ad584374', 'M132 4H156V212H132Z');
  c.beginPath(); c.roundRect(0, 0, 161, 17, 4); c.fillStyle = '#faaf73'; c.fill();
  c.fillStyle = '#ffcf8d'; c.fillRect(2, 1, 157, 4);
  for (const [x, len] of [[86, 32],[146, 83],[126, 46]]) {
    c.save(); c.translate(x, -3);
    for (let i = len; i > 0; i -= 12) {
      oval(c, '#447d52', 0, i + 4, 8, 12, 0.36);
      oval(c, '#6da04a', -6, i, 9, 5, -0.6);
      oval(c, '#87b447', 5, i - 3, 6, 11, -0.94);
    }
    c.restore();
  }
  for (let x = 57; x < 166; x += 4) {
    const r = 8 + 6 * rand(); oval(c, x % 3 ? '#81b23b' : '#a9cc43', x, -3, r, r * 0.76);
  }
  c.restore();
  // Warm layers of cut earth, rounded gravel and mica.
  c.fillStyle = band(c, 0, 240, '#98513c', '#6c3436', '#45293b');
  c.fillRect(-w, 0, w * 2, v.h);
  for (const [i, y] of [24, 89, 147, 215].entries()) {
    rolling(y, 17, i + 1, ['#59283b55','#b0563426','#3a1e3b44','#2f1f3644'][i], v.h);
  }
  for (let i = 0; i < w * 1.39; i++) {
    const x = (rand() * 2 - 1) * w, y = rand() * 242, r = rand() ** 3 * 5.3 + 0.74;
    oval(c, ['#ffb15b2e','#35193266','#f29a7133','#ffc0702f','#241b332b'][i % 5], x, y, r, r * (0.5 + rand() * 0.37), rand() - 0.5);
    if (i % 15 === 0) glint(c, x, y, 2.8 + 2.5 * rand(), '#ffcf8cb3');
  }
  for (const r of rocks) {
    c.save(); c.translate(r.x, r.y); c.scale(r.rx / 40, r.ry / 30);
    oval(c, '#371a32aa', 0, 7, 41, 28);
    path(c, '#53465b', 'M-40 2L-28 -20L-11 -28L17 -26L36 -12L40 6L20 26L-13 29L-33 18Z');
    path(c, '#756075', 'M-40 2L-28 -20L-11 -28L17 -26L36 -12L27 6L-8 12Z');
    path(c, '#9b8591', 'M-40 2L-28 -20L-11 -28L17 -26L28 -17L-13 -12Z');
    path(c, '#8b7281', 'M-40 2L-13 -12L-8 12L-33 18Z');
    path(c, '#c3a49b', 'M-32 -13L-11 -28L17 -26L-9 -22Z');
    oval(c, '#5f4b60', 10, -4, 4.6, 3, -0.4);
    oval(c, '#5f4b60', 18, -9, 2, 1.6);
    c.restore();
  }
  for (let x = -w; x < w; x += 2) {
    const y = 2 * Math.sin(x * 0.061);
    oval(c, '#6d352ea3', x, y + 7, 12, 4 + rand() * 5);
    oval(c, '#508138', x, y + 0.8, 9, 5.5);
    oval(c, '#c0df55', x, y - 2, 7, 4.5);
    if (rand() > 0.68) oval(c, '#bbdd50', x, y - 6, 1.9, rand() * 7, rand() - 0.5);
  }
}

function pool(c: Brush, w: Pocket, t: number) {
  c.save(); c.translate(w.x, w.y);
  const k = w.stock / w.max, rx = w.rx, ry = w.ry;
  if (k > 0) haze(c, 0, 0, rx * 1.58, '#00cfff5c');
  oval(c, '#271f38', 0, -1, rx + 3, ry + 3);
  oval(c, '#442c38', 0, 1, rx + 1, ry + 1);
  if (k > 0) {
    c.save();
    c.beginPath(); c.ellipse(0, 0, rx, ry, 0, 0, tau); c.clip();
    const y = ry * (0.98 - 1.93 * k);
    c.fillStyle = band(c, y, ry, '#35e6fb', '#079fea', '#2354bd');
    c.fillRect(-rx, y, rx * 2, ry * 2);
    oval(c, '#70f5fc', 0, y + 1, rx, 3);
    oval(c, '#e1ffff', Math.cos(t * 1.7) * rx * 0.37, y + 2, rx * 0.31, 1.32);
    for (let i = 1; i < 10; i++) {
      const f = (t * 0.39 + i * 1.719) % 1;
      const x = rx * (0.81 * Math.cos(i * 2.03) + 0.05 * Math.sin(i + t));
      oval(c, '#c2ffffc7', x, (ry - y) * (1 - f) + y, 0.88 + 2 * f);
    }
    c.restore();
    if (k > 0.1) glint(c, -rx * 0.37, y + 5, 4.5 + 2.32 * Math.sin(t * 3));
  }
  c.restore();
}

function cloud(c: Brush, x: number, y: number, k: number) {
  c.save(); c.translate(x, y); c.scale(k, k);
  path(c, '#fffad9aa','M-92 0Q-91 -8 -49 -9Q-30 -31 -17 -24C-5 -65 48 -57 49 -24Q69 -27 78 -10Q116 -10 119 0Z');
  oval(c, '#fffad980', 58, 9, 33, 2);
  oval(c, '#fffad980', -101, -4, 7, 2);
  c.restore();
}
export function landscape(v: View) {
  const layer = document.createElement('canvas');
  const { w, h, scale } = v;
  layer.width = Math.ceil(2 * w * scale); layer.height = Math.ceil(h * scale);
  const brush = layer.getContext('2d')!;
  const top = -h * 2 / 3;
  brush.setTransform(scale, 0, 0, scale, w * scale, -top * scale);
  backdrop(brush, v);
  return (c: Brush, p: Plant) => {
    const light = sun(p.time), t = p.age;
    const phase = p.time % lap;
    const dusk = smooth((phase - day + 3) / 3) * (1 - smooth((phase - lap + 1.65) / 1.65));
    c.fillStyle = band(c, top, 0, '#4dbbdb', '#a4e7dc', '#fff2b1');
    c.fillRect(-w, top, 2 * w, h);
    if (dusk < 1) {
      c.save(); c.globalAlpha = 1 - dusk;
      haze(c, light.x, light.y, 157, '#ffdfa9ec');
      oval(c, '#fff8afb0', light.x, light.y, 57 + Math.sin(t) * 1.7);
      oval(c, '#fff391', light.x, light.y, 46);
      oval(c, '#fffdd8', light.x, light.y - 3, 42);
      c.restore();
    }
    for (const [x, y, k] of [[-322,-228,0.67], [-136,-383,0.43], [283,-298,0.73], [555,-392,0.9], [-573,-332,0.68]])
      cloud(c, ((x + 880 + t * 2 * k) % 1760) - 880, y, k);
    c.drawImage(layer, -w, top, 2 * w, h);
    if (light.x > wall.x) {
      const left = wall.x - (-wall.y * (light.x - wall.x)) / (wall.y - light.y);
      c.fillStyle = '#213f774d';
      c.beginPath(); c.moveTo(wall.x, wall.y);
      c.lineTo(wall.x, 6); c.lineTo(left - 5, 6); c.lineTo(left, shadow(p.time, left)); c.closePath(); c.fill();
    }
    for (let i = 0; i < 32; i++) {
      const y = -14 - ((i * 137.2 + t * 7) % 203);
      const x = w * Math.sin(i * 9.653) + Math.sin(t + i) * 18;
      oval(c, '#fff9c485', x, y, 0.81 + (i % 4) * 0.42);
    }
    if (dusk > 0) {
      c.save(); c.globalAlpha = dusk;
      c.fillStyle = band(c, top, 192, '#152459f5', '#323779b9', '#3426605e');
      c.fillRect(-w, top, 2 * w, h);
      for (let i = 0; i < 35; i++) glint(c, w * Math.cos(i * 3.53), -199 - (i * 157 % 251), 2.6 + 1.8 * Math.sin(t * 4 + i));
      c.translate(-264, -350);
      path(c, '#fff8bd', 'M-1 -31 A32 32 0 1 0 31 1 A28 28 0 0 1 -1 -31Z');
      c.restore();
    }
    for (const w of p.water) pool(c, w, t);
  };
}
