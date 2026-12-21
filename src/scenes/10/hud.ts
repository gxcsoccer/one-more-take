import { guidance } from '../../kit/guidance';
import { between, clamp, ease, type Point } from '../../sim/body';
import type { Film } from './film';
import type { Places } from './set';
import { type Hands, unit } from './hands';
import { order } from './meal';

const cream = '#fff9ce',
  golden = '#ffbf43',
  water = '#9af5ff';
const turn = 2 * Math.PI;
export function effects(root: HTMLElement) {
  const canvas = document.createElement('canvas');
  canvas.className = 'cookie-effects';
  root.append(canvas);
  const ink = canvas.getContext('2d')!;
  const guide = guidance(root, () => false);

  function star(p: Point, r: number, tint = cream) {
    ink.save();
    ink.translate(p.x, p.y);
    ink.fillStyle = tint;
    ink.shadowColor = '#ffc343';
    ink.shadowBlur = r * 0.76;
    ink.beginPath();
    for (let i = 0; i < 4; i++) {
      ink.moveTo(0, -r);
      ink.quadraticCurveTo(0.06 * r, -0.06 * r, r, 0);
      ink.lineTo(0, 0);
      ink.closePath();
      ink.rotate(Math.PI / 2);
    }
    ink.fill();
    ink.restore();
  }
  function glow(p: Point, r: number, tint = '#ffd04f') {
    const paint = ink.createRadialGradient(p.x, p.y, 0.02, p.x, p.y, r);
    paint.addColorStop(0, tint + 'ed');
    paint.addColorStop(0.21, tint + '8a');
    paint.addColorStop(1, tint + '00');
    ink.fillStyle = paint;
    ink.fillRect(p.x - r, p.y - r, r * 2, r * 2);
  }
  function ring(p: Point, r: number, color = cream, w = 2) {
    ink.beginPath();
    ink.arc(p.x, p.y, r, 0, turn);
    ink.lineWidth = w;
    ink.strokeStyle = color;
    ink.stroke();
  }
  function sparks(p: Point, r: number, t: number, count: number, tint = cream) {
    if (t >= 1 || t < 0) return;
    for (let i = 0; i < count; i++) {
      const a = i * 2.39;
      const d = r * (0.26 + 0.11 * (i % 5) + 0.37 * t);
      star(
        { x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d - t * 12 },
        r * (0.05 + 0.055 * (i % 3)) * Math.sin(t * Math.PI),
        tint
      );
    }
  }
  function refusal(f: Film, q: Places, u: number) {
    if (!f.fault) return;
    const { at, why, time } = f.fault;
    const t = f.time - time;
    const cause = why === 'wait' ? q.clap : why === 'shutter' ? q.shutter : q.bite;
    ink.save();
    ink.globalAlpha = 1 - ease((t - 1.11) / 0.55);
    const r = Math.max(18, u * 24);
    const y = clamp(at.y - r * (1.65 + 0.58 * t), r * 1.26 + innerHeight * 0.07, innerHeight - r);
    const x = clamp(at.x + r * 0.46, r, innerWidth - r);
    if (why === 'missing' || why === 'teeth' || why === 'wait') {
      const hit = between(at, cause, ease(t / 0.73));
      hit.y -= Math.sin(Math.PI * clamp(t / 0.73)) * r * 1.86;
      glow(hit, r * 1.35);
      star(hit, r * 0.47);
      if (t > 0.66) ring(cause, r * (1.32 + (t - 0.66) * 0.65), golden, Math.max(2, 3 * u));
    }
    ink.translate(x, y);
    ink.scale(r, r);
    ink.fillStyle = '#183840';
    ink.strokeStyle = golden;
    ink.lineWidth = 0.084;
    ink.beginPath();
    ink.arc(0, 0, 1, 0, turn);
    ink.fill();
    ink.stroke();
    ink.fillStyle = cream;
    ink.strokeStyle = cream;
    ink.lineCap = 'round';
    ink.lineWidth = 0.108;
    if (why === 'teeth' || why === 'rock') {
      const gap = 0.175 + 0.13 * Math.cos(t * 16);
      for (let i = -1; i <= 1; i++)
        for (const y of [-1, 1]) {
          ink.beginPath();
          ink.roundRect(i * 0.366 - 0.16, y * gap, 0.315, y * 0.34, 0.075);
          ink.fill();
        }
      if (why === 'rock') {
        ink.strokeStyle = '#ff765d';
        ink.lineWidth = 0.16;
        ink.beginPath();
        ink.moveTo(-0.53, 0.55);
        ink.lineTo(0.56, -0.53);
        ink.stroke();
      }
    } else if (why === 'behind' || why === 'brush') {
      const y = why === 'behind' ? 0.32 : 0;
      if (why === 'behind') ink.rotate(-Math.PI / 2);
      ink.lineWidth = 0.13;
      ink.beginPath();
      ink.moveTo(-0.63, -y);
      ink.lineTo(0.63, -y);
      ink.moveTo(-0.63, -y);
      ink.lineTo(-0.36, -0.29 - y);
      ink.moveTo(-0.63, -y);
      ink.lineTo(-0.36, 0.29 - y);
      ink.stroke();
      ink.fillStyle = golden;
      ink.beginPath();
      ink.arc(0.22 * Math.cos(t * 8), 0.38, 0.179, 0, turn);
      ink.fill();
    } else if (why === 'busy' || why === 'wait') {
      ink.fillRect(-0.42, -0.45, 0.28, 0.9);
      ink.fillRect(0.14, -0.45, 0.28, 0.9);
    } else {
      ink.beginPath();
      ink.arc(0, 0, 0.49, 0, turn);
      ink.stroke();
      ink.beginPath();
      ink.moveTo(-0.36, 0.36);
      ink.lineTo(0.36, -0.36);
      ink.stroke();
    }
    ink.restore();
  }
  function gesture(f: Film, q: Places, u: number) {
    if (!f.bench || f.grab) return;
    if (f.demonstrating) {
      const a = f.age;
      if (a > 0.35 && a < 2.49)
        guide.point(
          q.mouth,
          { x: q.mouth.x + 26 * u, y: q.mouth.y + 25 * u },
          1 - ease((a - 0.72) / 0.99),
          clamp((a - 0.35) * 2.4) * (1 - ease((a - 1.8) / 0.62))
        );
      return;
    }
    const idle = f.idle;
    if (idle < 1.8) return;
    const t = (idle - 1.8) % 4.72;
    if (t > 2.51) return;
    const alpha = ease(t / 0.4) * (1 - ease((t - 1.92) / 0.58));
    const away = Math.floor((idle - 1.8) / 4.72) % 2 === 0;
    if (f.slate && away) {
      guide.point(q.clap, { x: q.clap.x + 27 * u, y: q.clap.y - 31 * u }, 1 - ease(t / 1.41), alpha);
      return;
    }
    const need = f.need,
      p = q.organs[order(need)];
    if (f.food.readyToPass) {
      guide.point(q.edge[2], q.edge[6], ease((t - 0.31) / 1.48), alpha);
    } else if (need === 'gullet') {
      const from = { x: p.x, y: q.lump.y - 21 * u };
      guide.point(from, { x: p.x, y: from.y + 66 * u }, ease((t - 0.51) / 1.31), alpha);
    } else if (need === 'stomach' || need === 'small') {
      const a = { x: p.x - 35 * u, y: p.y };
      guide.point(
        a,
        { x: p.x + 47 * u, y: p.y + (need === 'small' ? 0 : 19 * u) },
        0.5 - 0.5 * Math.cos(t * 4.87),
        alpha
      );
    } else if (need === 'large') {
      guide.point(q.edge[1], q.edge[6], ease((t - 0.31) / 1.48), alpha);
    } else {
      guide.point(p, { x: p.x + 8 * u, y: p.y + 16 * u }, 0.5 + 0.5 * Math.sin(t * 8.31), alpha);
    }
  }
  function clear() {
    ink.setTransform(1, 0, 0, 1, 0, 0);
    ink.clearRect(0, 0, canvas.width, canvas.height);
    guide.clear();
  }
  function draw(f: Film, h: Hands, q: Places) {
    clear();
    const w = innerWidth,
      d = Math.min(2, devicePixelRatio || 1);
    if (canvas.width !== Math.round(w * d) || canvas.height !== Math.round(innerHeight * d)) {
      canvas.width = Math.round(w * d);
      canvas.height = Math.round(innerHeight * d);
    }
    ink.setTransform(d, 0, 0, d, 0, 0);
    const u = unit(q),
      m = f.food,
      t = f.time;
    if (f.wind < 0.095) {
      const p = between(q.frame[1], q.frame[2], 0.5),
        r = q.lead;
      ink.save();
      ink.globalAlpha = 0.54;
      ink.lineCap = 'round';
      ink.strokeStyle = '#ffe59d';
      ink.lineWidth = Math.max(2, u * 2.38);
      ink.setLineDash([0.45 * u, 8 * u]);
      ink.lineDashOffset = -t * 12;
      ink.beginPath();
      ink.moveTo(p.x, p.y);
      ink.bezierCurveTo(p.x + 66 * u, p.y, r.x - 55 * u, r.y + 24 * u, r.x, r.y);
      ink.stroke();
      ink.restore();
    }
    if (f.filming) {
      const tick = 0.5 + 0.5 * Math.sin(t * 5.24);
      if (f.lens === 'small' && m.proof) {
        const a = { x: q.shutter.x + 45 * u, y: q.shutter.y - 46 * u };
        star(a, (10 + 7 * tick) * u);
        sparks(q.glass, q.radius * 0.91, m.spent / 0.91, 7);
      }
      ring(q.shutter, u * (59 + tick * 2), '#fff2b5', Math.max(1.6, 2.66 * u));
    } else if (f.slate) {
      sparks(q.letter, q.radius * 0.58, f.age / 1.36, 10);
      star({ x: q.clap.x - 76 * u, y: q.clap.y - 83 * u }, u * (7 + 6 * Math.sin(t * 3.56)));
    }
    if (m.part === 'mouth' && m.eaten) sparks(q.mouth, 58 * u, (m.mouth.age - m.mouth.lastBite) / 0.41, 7, water);
    if (m.part === 'large' && m.spent < 0.61) sparks(q.lump, 42 * u, m.spent / 0.61, 6, water);
    if (m.ended) sparks(q.lump, 59 * u, m.since / 0.71, 8);
    if (f.time - f.lastNeed < 1.45) sparks(q.lump, 53 * u, (t - f.lastNeed) / 1.45, 6);
    if (h.pin && h.hand?.dragging) {
      const a = h.pin,
        r = 24 * u;
      ink.save();
      ink.translate(a.x, a.y);
      ink.rotate(-0.14);
      ink.fillStyle = '#ffd659';
      ink.fillRect(-r, -r, r * 2, r * 2);
      ink.fillStyle = '#352226';
      ink.font = '900 ' + r * 1.7 + 'px system-ui';
      ink.textAlign = 'center';
      ink.fillText('?', 0, 0.64 * r);
      ink.restore();
    }
    if (f.flash > 0.001) {
      const a = f.flash;
      ink.save();
      ink.globalAlpha = a;
      glow(q.flash, q.radius * 1.76, '#fff8cc');
      star(q.flash, q.radius * 0.81);
      ink.fillStyle = 'rgba(255,253,226,' + 0.46 * a + ')';
      ink.fillRect(0, 0, w, innerHeight);
      ink.restore();
    }
    if (!h.held) gesture(f, q, u);
    refusal(f, q, u);
  }
  return { draw, clear };
}
