import { Bridge } from '../../sim/elements/bridge';
import { centre, clamp, type Lab } from '../../sim/elements/lab';
import { arc, dot, glow, layer, type Art, type Brush } from './art';
export interface View {
  width: number;
  height: number;
  scale: number;
  left: number;
  top: number;
}
export const ease = (t: number) => {
  const u = clamp(t);
  return u * u * (3 - 2 * u);
};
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
    c.save();
    c.resetTransform();
    c.drawImage(backdrop.canvas, 0, 0);
    c.restore();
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
      blend = ease(((frame % 1) - 0.65) / 0.35);
    const size = 1 + 0.012 * beat + 0.22 * ease(boost);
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
  return (c: Brush, p: Lab, v: View) => {
    landscape(c, v, p);
    if (p instanceof Bridge) surfaces(c, p);
    if (p.level.burner) {
      c.save();
      const { x, y } = p.level.burner;
      c.translate(x, y);
      const ratio = p instanceof Bridge ? 1 : 0.78;
      c.scale(ratio, ratio);
      c.translate(-196, -392);
      fire(c, p.age, p.boost);
      c.restore();
    }
  };
}

export function tutorial(c: Brush, art: Art, p: Lab, show: boolean) {
  if (p.refusal && p.hint > p.age) {
    const { where, icon } = p.refusal;
    const k = clamp(1 - (p.hint - p.age) / 0.72);
    c.save();
    c.globalAlpha *= 1 - ease(k);
    arc(c, where.x, where.y, 18 + 15 * k, '#ffb07a', 3);
    if (icon && art.assets[icon]) {
      const a = art.assets[icon],
        s = 47 / Math.max(a.w, a.h);
      const x = clamp(where.x + 42, 30, 990),
        y = clamp(where.y - 43, 81, 708);
      dot(c, '#11374ddf', x, y, 29);
      art.draw(c, icon, x + (a.ax - a.w / 2) * s, y + (a.ay - a.h / 2) * s, s);
    }
    c.restore();
  }
  if (!(p instanceof Bridge)) {
    if (p.won || p.grip) return;
    const points = p.guide();
    if (!points.length) return;
    const demo = p.age - p.introduction;
    const t = demo < 3.25 ? demo : p.age;
    if (demo < 3.25 || (show && !p.started && t < 3.25)) {
      const progress = ease((t - 0.54) / 1.8) * Math.max(0, points.length - 1);
      const n = Math.floor(progress);
      const a = points[n],
        b = points[n + 1] ?? a;
      const visible = ease((t - 0.08) / 0.26) * (1 - ease((t - 2.56) / 0.5));
      const x = a.x + (b.x - a.x) * (progress - n),
        y = a.y + (b.y - a.y) * (progress - n);
      if (t > 0.2 && t < 0.93) arc(c, x, y, 5 + 20 * ease((t - 0.2) / 0.73), '#fff1ae', 2);
      art.draw(c, 'hand', x, y, 1, 1, 0.88 * visible);
    } else if (p.hint > t || p.idle > 10) {
      const phase = p.hint > t ? 1 - (p.hint - t) / 0.6 : ((p.idle - 10) / 1.65) % 1;
      art.draw(c, 'pulse', points[0].x, points[0].y, 0.66 + phase, 0.66 + phase, 1 - phase);
    }
    return;
  }
  if (p.won || p.grip) return;
  const t = p.age,
    r = p.level.bars[1].rack;
  if (show && !p.started && t < 3.3) {
    const lift = ease((t - 0.58) / 1.65),
      q = centre(p.level.slot);
    const visible = ease((t - 0.12) / 0.28) * (1 - ease((t - 2.52) / 0.7));
    const x = r.x + (q.x - r.x) * lift,
      y = r.y + (q.y - r.y) * lift;
    if (lift > 0) art.draw(c, 'wood', x, y, 1, 1, 0.55 * visible);
    if (t > 0.3 && t < 0.96) arc(c, x + 113, y, 7 + 18 * ease((t - 0.3) / 0.66), '#fff1ae', 2.5);
    art.draw(c, 'hand', x + 113, y, 1, 1, 0.85 * visible);
  } else if (p.hint > t || p.idle > 10) {
    const phase = p.hint > t ? 1 - (p.hint - t) / 0.6 : ((p.idle - 10) / 1.65) % 1;
    for (let i = 0; i < p.racks.length; i++) {
      if (p.bar === i) continue;
      const q = p.position(i);
      art.draw(c, 'pulse', q.x, q.y, 0.55 + phase, 0.55 + phase, 1 - phase);
    }
  }
}
