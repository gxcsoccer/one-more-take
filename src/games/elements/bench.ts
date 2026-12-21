import { number } from './instruments';
import { States } from '../../sim/elements/states';
import { Expand } from '../../sim/elements/expand';
import { IceLab } from '../../sim/elements/bridge';
import { Sources, Cups, Mixing } from '../../sim/elements/compare';
import { Delivery } from '../../sim/elements/sort';
import type { Demonstration } from './demonstrate';
import { Bridge } from '../../sim/elements/bridge';
import { smooth, centre, clamp, type Lab } from '../../sim/elements/lab';
import { arc, dot, glow, layer, scenery, type Art, type Brush } from './art';
import type { View } from '../../kit/world-scene';
function peak(c: Brush, x: number, y: number, span: number, color: string) {
  const g = c.createRadialGradient(x, y, 0, x, y, span);
  g.addColorStop(0, color);
  g.addColorStop(1, 'transparent');
  c.fillStyle = g;
  c.fillRect(x - span, y - span, 2 * span, span * 2);
}

export function bench(art: Art) {
  const { draw } = art;
  const backdrop = layer(1, 1);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let previous = 0;
  function landscape(c: Brush, v: View, p: Lab) {
    const { width, height, left, top, scale } = v;
    if (backdrop.canvas.width !== width || backdrop.canvas.height !== height || previous !== p.level.id) {
      previous = p.level.id;
      backdrop.canvas.width = width;
      backdrop.canvas.height = height;
      const b = backdrop;
      b.setTransform(scale, 0, 0, scale, left, top);
      const g = b.createLinearGradient(0, 0, 0, 468);
      for (const [k, color] of art.kit.sky) g.addColorStop(k, color);
      b.fillStyle = '#101f32';
      b.fillRect(-left / scale, -top / scale, width / scale, height / scale);
      b.fillStyle = g;
      b.fillRect(-left / scale, -top / scale, width / scale, 468 + top / scale);
      peak(b, 180, 304, 338, '#ff773441');
      peak(b, 840, 295, 300, '#38f3ff1c');
      const stretch = Math.max(1, width / scale / 1358);
      for (const id of ['high-clouds', 'alpine', 'pines']) draw(b, id, 512, 0, stretch, 1);
      if (p.level.cliffs) {
        const [l, r] = p.level.cliffs;
        draw(b, 'crag-warm', l.x, l.y, Math.max(1, (l.x + left / scale) / 390), Math.max(1, (614 - l.y) / 246));
        draw(
          b,
          'crag-cold',
          r.x,
          r.y,
          Math.max(1, (1024 - r.x + left / scale) / 390),
          Math.max(1, (614 - r.y) / 246)
        );
      }
      draw(b, 'bench', 512, 612, stretch, 1);
    }
    scenery(c, backdrop.canvas, left);
  }
  function fire(c: Brush, t: number, boost: number) {
    const beat = 0.5 + 0.3 * Math.sin(t * 8) + 0.2 * Math.sin(t * 14);
    c.save();
    c.globalCompositeOperation = 'screen';
    if (!reduced.matches) draw(c, 'heat-halo', 195, 308, 1, 1, 0.64 + 0.11 * beat);
    c.restore();
    draw(c, 'burner', 198, 394, 1, 0.68);
    const cycle = [0, 1, 2, 1],
      frame = t * 10;
    const index = Math.floor(frame) % 4,
      blend = smooth(((frame % 1) - 0.65) / 0.35);
    const size = 1 + 0.012 * beat + 0.22 * smooth(boost);
    draw(c, 'flame-' + cycle[index], 196, 392, 1, size, 1 - blend * 0.63);
    if (blend) draw(c, 'flame-' + cycle[(index + 1) % 4], 196, 392, 1, size, blend);
    c.save();
    if (!reduced.matches)
      for (let i = 1; i <= 26; i++) {
        const f = (t * (0.36 + (i % 5) * 0.08) + i * 0.719) % 1;
        c.globalAlpha = Math.sin(f * Math.PI) * 0.88;
        const x = 194 + 92 * Math.sin(i * 12.41) + 12 * Math.cos(f * 5 + i);
        const y = 368 - 220 * f + 19 * Math.sin(i * 2.56);
        c.strokeStyle = i % 3 ? '#fffbbc' : '#ffae3e';
        c.lineWidth = (i % 2) + 1;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x + 1.4, y - 4 - (i % 5));
        c.stroke();
      }
    c.restore();
  }
  function surfaces(c: Brush, p: Bridge) {
    const glowSlot = p.grip && p.grip.part !== 'probe' && p.grip.lifted;
    if (p.bar === -1) {
      const pos = centre(p.level.slot);
      c.save();
      c.translate(pos.x, pos.y);
      c.beginPath();
      c.roundRect(-211, -21, 422, 42, 6);
      c.fillStyle = glowSlot ? '#ffe38540' : '#fff7d40e';
      c.fill();
      if (!glowSlot) c.setLineDash([11, 9]);
      c.strokeStyle = glowSlot ? '#fff4b7' : '#fff2ceab';
      c.lineWidth = glowSlot ? 3 : 2;
      c.stroke();
      c.restore();
      for (const bar of p.level.bars) draw(c, 'rests', bar.rack.x, bar.rack.y + 22);
      for (const sign of [-1, 1]) {
        const x = pos.x + 211 * sign;
        glow(c, x, pos.y, 40, '255,206,82', 0.34);
        arc(c, x, pos.y, 5.7, '#fff3ba', 2);
        dot(c, '#ffdd77', x, pos.y, 3);
      }
    } else draw(c, 'rests', 512, 615);
  }
  function fuel(c: Brush, p: Bridge) {
    const { x, y } = p.level.burner;
    const edge = x - 114;
    c.save();
    c.beginPath();
    c.roundRect(edge - 18, y - 132, 36, 140, 14);
    c.fillStyle = '#122537de';
    c.fill();
    c.lineWidth = 2;
    c.strokeStyle = '#ffdc946e';
    c.stroke();
    const full = 128 * p.fuel;
    if (full > 0) {
      const wax = c.createLinearGradient(edge - 13, 0, edge + 13, 0);
      wax.addColorStop(0, '#e57d42');
      wax.addColorStop(0.4, '#fff2ac');
      wax.addColorStop(1, '#e3a369');
      c.fillStyle = wax;
      c.beginPath();
      c.roundRect(edge - 12, y + 2 - full, 24, full, 6);
      c.fill();
    }
    const mark = y + 2 - (128 * p.level.save) / 100;
    c.fillStyle = '#fff4d0';
    c.fillRect(edge - 21, mark, 42, 2.7);
    draw(c, 'star-empty', edge - 32, mark, 0.42);
    number(c, edge, y - 153, Math.floor(p.fuel * 100), 22, '#fff0b7', '%');
    c.restore();
  }
  return (c: Brush, p: Lab, v: View) => {
    landscape(c, v, p);
    if (p instanceof Bridge) {
      surfaces(c, p);
      fuel(c, p);
    }
    if (p.level.burner && (!(p instanceof States) || p.showBurner)) {
      c.save();
      const { x, y } = p.level.burner;
      c.translate(x, y);
      const ratio = p instanceof Bridge ? 1 : 0.78;
      c.scale(ratio, ratio);
      c.translate(-196, -392);
      if (p.burnerOn) fire(c, p.age, p.boost);
      else {
        draw(c, 'burner', 198, 394, 1, p.won || (p instanceof IceLab && p.unlocked) ? 0.26 : 0.68);
        if ((p instanceof IceLab && p.unlocked) || (p instanceof States && (p.failed || p.ready))) {
          c.restore();
          return;
        }
        const k = reduced.matches ? 0 : 0.5 + 0.5 * Math.sin(p.age * 4);
        glow(c, 196, 348, 79, '255,157,32', 0.18 + k * 0.25);
        dot(c, '#1b3042', 196, 348, 33);
        arc(c, 196, 348, 29, '#ffdd93', 3);
        draw(c, 'flame-0', 196, 370, 0.3, 0.3, 0.95);
        arc(c, 196, 348, 34 + 8 * k, '#ffcd887a', 2.1);
      }
      c.restore();
    }
  };
}

export function tutorial(c: Brush, art: Art, p: Lab, demo?: Demonstration) {
  if (demo) {
    if (demo.lab.refusal) tutorial(c, art, demo.lab);
    const q = demo.cursor;
    if (q) {
      if (demo.contact) arc(c, q.x, q.y, 19, '#fff3ae', 2.5);
      art.draw(c, 'hand', q.x, q.y, 1, 1, 0.92 * demo.fade);
    }
    return;
  }
  if (p.refusal && p.hint > p.age) {
    const { where, icon } = p.refusal;
    const k = clamp(1 - (p.hint - p.age) / 0.72);
    c.save();
    c.globalAlpha *= 1 - smooth(k);
    arc(c, where.x, where.y, 18 + 15 * k, '#ffb07a', 3);
    if (icon && art.assets[icon]) {
      const a = art.assets[icon],
        s = 60 / Math.max(a.w, a.h);
      const x = clamp(where.x + (where.x > 888 ? -70 : 70), 38, 986),
        y = clamp(where.y + (where.y < 143 ? 73 : -73), 92, 690);
      dot(c, '#11374df5', x, y, 38);
      arc(c, x, y, 38, '#ffb680', 2);
      art.draw(c, icon, x + (a.ax - a.w / 2) * s, y + (a.ay - a.h / 2) * s, s);
    }
    c.restore();
  }
  if (p.won || p.holding) return;
  const points = p.guide();
  if (!points.length) return;
  if (p instanceof Delivery) {
    const q = points[0];
    const phase = (p.idle - 8) % 2;
    const h = points[1] ? smooth((phase - 0.22) / 1.16) * (points[1].y - q.y) : 10 * Math.sin(phase * 4);
    art.draw(c, 'hand', q.x + 7, q.y + h, 1, 1, 1 - smooth((phase - 1.5) * 2));
    return;
  }
  const heat =
    p instanceof IceLab ||
    p instanceof Sources ||
    p instanceof Cups ||
    p instanceof Mixing ||
    p instanceof Expand ||
    p instanceof States;
  if (heat && p.idle < 8) return;
  const prompt = heat ? 8 : 10;
  const t = heat ? Infinity : p.age - p.introduction;
  if (t < 3.25) {
    const progress = smooth((t - 0.54) / 1.8) * Math.max(0, points.length - 1);
    const n = Math.floor(progress);
    const a = points[n],
      b = points[n + 1] ?? a;
    const visible = smooth((t - 0.08) / 0.26) * (1 - smooth((t - 2.56) / 0.5));
    const x = a.x + (b.x - a.x) * (progress - n),
      y = a.y + (b.y - a.y) * (progress - n);
    if (t > 0.2 && t < 0.93) arc(c, x, y, 5 + 20 * smooth((t - 0.2) / 0.73), '#fff1ae', 2);
    art.draw(c, 'hand', x, y, 1, 1, 0.88 * visible);
  } else if (p.hint > p.age || p.idle > prompt) {
    const phase = p.hint > p.age ? clamp(1 - (p.hint - p.age) / 0.72) : ((p.idle - prompt) / 1.65) % 1;
    const pulse = (q: { x: number; y: number }) =>
      art.draw(c, 'pulse', q.x, q.y, 0.58 + phase, 0.58 + phase, 1 - phase);
    pulse(points[0]);
  }
}
