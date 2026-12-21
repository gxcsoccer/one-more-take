import { guidance } from '../../kit/guidance';
import { between, ease, type Point } from '../../sim/body';
import type { Film } from './film';
import type { Places } from './set';
import { type Hands, unit, clipSpot, stroke } from './hands';
import { order } from './meal';
import { briefs, type Brief } from './film';
import { sample } from './sample';
import { tags } from './tags';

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
  const names = tags(ink);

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
  const images = { gold: sample('gold'), water: sample('water') };
  function ticket(at: Point, b: Brief, size: number, selected = false) {
    ink.save();
    ink.translate(at.x, at.y);
    ink.rotate(b === 'gold' ? -0.12 : 0.104);
    ink.scale(size, size);
    ink.fillStyle = '#232126';
    ink.shadowBlur = 5;
    ink.shadowOffsetY = 3;
    ink.shadowColor = '#0009';
    ink.beginPath();
    ink.roundRect(-39, -23, 78, 46, 4);
    ink.fill();
    ink.shadowBlur = ink.shadowOffsetY = 0;
    ink.drawImage(images[b], -36, -16, 72, 32);
    ink.fillStyle = selected ? cream : '#e1c7a3';
    for (let i = -3; i <= 3; i++) for (const y of [-21, 18]) ink.fillRect(i * 10 - 3, y, 6, 3);
    if (selected) {
      ink.strokeStyle = cream;
      ink.lineWidth = 2;
      ink.strokeRect(-40, -24, 80, 48);
    }
    ink.restore();
  }
  function placement(f: Film, q: Places, u: number) {
    const picked = f.moving;
    for (const [i, b] of briefs.entries()) {
      if (picked?.brief === b) continue;
      const anchor = clipSpot(f, q, b);
      if (!anchor) {
        ticket(q.film[i], b, u * 1.58, f.selected === b);
        continue;
      }
      const p = q.organs[order(f.pins[b]!)];
      const pin = between(p, anchor, 0.49);
      ink.save();
      ink.strokeStyle = '#d79949';
      ink.lineWidth = 4 * u;
      ink.beginPath();
      ink.moveTo(p.x, p.y);
      ink.lineTo(anchor.x, anchor.y);
      ink.stroke();
      ink.restore();
      ticket(anchor, b, Math.max(0.62, u * 0.89), b === f.selected);
      ring(pin, 4.6 * u, b === 'gold' ? golden : water, 5 * u);
    }
    if (picked) ticket({ x: picked.at.x, y: picked.at.y - 22 * u }, picked.brief, u * 1.22, true);
  }
  function gesture(f: Film, q: Places, u: number) {
    if (!f.play || f.grab || (f.food.inTransit && !f.food.swallowingNow)) return;
    const idle = f.stalled;
    if (idle < 12) return;
    const t = (idle - 12) % 5.62;
    if (t > 2.51) return;
    const alpha = ease(t / 0.4) * (1 - ease((t - 1.92) / 0.58));
    const tap = (p: Point) => guide.point(p, { x: p.x, y: p.y + 13 * u }, 0.5 - 0.5 * Math.cos(t * 8.31), alpha);
    if (f.slate && (f.borrowed || f.food.ended)) return tap(q.clap);
    if (f.mode === 'plan') {
      const p = q.film[f.selected === 'water' ? 1 : 0];
      guide.point(p, { x: p.x, y: p.y - 81 * u }, ease(t / 1.81), alpha);
      return;
    }
    const need = f.need,
      p = q.organs[order(need)];
    if (f.filming && (f.food.proof || f.food.waterProof)) return tap(f.lens === need ? q.shutter : p);
    if (f.food.ended) return tap(q.mouth);
    if (need === 'mouth' && f.food.ready) {
      guide.point(q.mouth, q.neck[0], ease((t - 0.39) / 1.27), alpha);
    } else if (need === 'gullet') {
      const zoom = f.lens === need;
      const x = zoom ? q.glass.x : p.x;
      const y = zoom
        ? q.glass.y + ((f.food.inGlass * 8.424 - 4.267) * q.radius) / 9.9 - 34 * u
        : Math.max(q.neck[0].y, q.lump.y - 21 * u);
      guide.point({ x, y }, { x, y: y + (zoom ? 134 : 85) * u }, ease((t - 0.37) / 1.51), alpha);
    } else if (need === 'stomach') {
      const zoom = f.lens === need;
      const centre = zoom ? q.glass : p;
      const r = (zoom ? 87 : 38) * u;
      const from = { x: centre.x + r * 0.74, y: centre.y - 0.17 * r };
      if (f.food.stomach.smooth) {
        guide.point(from, q.outlet[Number(zoom)], ease((t - 0.34) / 1.4), alpha);
      } else {
        const a = 5.86 * t;
        guide.point({ x: centre.x + Math.cos(a) * r, y: centre.y + Math.sin(a) * r * 0.53 }, undefined, 0, alpha);
      }
    } else if (need === 'small') {
      const a = { x: p.x - 35 * u, y: p.y };
      guide.point(a, { x: p.x + 47 * u, y: p.y }, 0.5 - 0.5 * Math.cos(t * 4.87), alpha);
    } else if (need === 'large') {
      if (f.food.movingDrop || f.bench) return;
      const [from, to] = stroke(q, f.food.pressing, f.lens === 'large');
      guide.point(from, to, ease((t - 0.37) / 1.43), alpha);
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
      if ((f.lens === 'small' && m.proof && f.wave === 1) || (f.lens === 'large' && m.waterProof)) {
        const a = { x: q.shutter.x + 45 * u, y: q.shutter.y - 46 * u };
        star(a, (10 + 7 * tick) * u);
        sparks(q.glass, q.radius * 0.91, m.spent / 0.91, 7);
      }
      ring(q.shutter, u * (59 + tick * 2), '#fff2b5', Math.max(1.6, 2.66 * u));
    } else if (f.slate) {
      sparks(q.clap, q.radius * 0.58, f.age / 1.36, 10);
      star({ x: q.clap.x - 76 * u, y: q.clap.y - 83 * u }, u * (7 + 6 * Math.sin(t * 3.56)));
    }
    if (m.part === 'mouth' && m.eaten) sparks(q.mouth, 58 * u, (m.mouth.age - m.mouth.lastBite) / 0.41, 7, water);
    if (m.part === 'large' && m.spent < 0.61) sparks(q.lump, 42 * u, m.spent / 0.61, 6, water);
    if (m.ended) sparks(q.lump, 59 * u, m.since / 0.71, 8);
    if (f.time - f.lastNeed < 1.45) sparks(q.lump, 53 * u, (t - f.lastNeed) / 1.45, 6);
    if (f.mode === 'plan') placement(f, q, u);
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
    names(f, q);
    if (!h.pin) gesture(f, q, u);
  }
  return { draw, clear };
}
