import { dt } from '../../sim/elements';
import { type Pour, type Pose, type Vessel, type Drop, dropY } from '../../sim/elements/pour';
import { below } from '../../sim/elements/geometry';
import { smooth, clamp } from '../../sim/elements/lab';
import { glow, layer, type Brush, type Art } from './art';
import { number, sequence, pipeRim, readingCue, halo } from './instruments';

export function pourGlass(art: Art) {
  const b = layer(740, 640),
    { draw } = art;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  return (c: Brush, v: Vessel, q: Pose, amount: number, handle = false, sway = 0) => {
    const { id, scale } = v;
    const { w, h, ax, ay } = art.assets[id];
    const a = q.angle;
    c.save();
    c.translate(q.x, q.y);
    c.rotate(a);
    c.scale(scale, scale);
    if (handle) {
      c.save();
      c.scale(-1, 1);
      const [a, b] = v.mounting();
      // Sprite terminals are at (3,0) and (3,91) from its anchor.
      c.transform(0.93, 0, (b.x - a.x) / 91, (b.y - a.y) / 91, a.x - 3 * 0.93, a.y);
      draw(c, 'jug-grip');
      c.restore();
    }
    if (amount > 0.000001) {
      const y = v.line(amount, a);
      const section = below(v.outline(a), y);
      const edges = section.filter((p) => Math.abs(p.y - y) < 0.0001).map((p) => p.x);
      const x0 = Math.min(...edges),
        x1 = Math.max(...edges);
      b.setTransform(2, 0, 0, 2, ax * 2, ay * 2);
      b.clearRect(-ax, -ay, w, h);
      b.save();
      b.rotate(-a);
      const mid = (x0 + x1) / 2;
      if (!reduced.matches && sway && Number.isFinite(mid)) {
        b.translate(mid, y);
        b.rotate(Math.atan2(sway, Math.max(38, 0.5 * (x1 - x0))));
        b.translate(-mid, -y);
      }
      const grad = b.createLinearGradient(0, y, 0, y + 202);
      grad.addColorStop(0, '#68f9faef');
      grad.addColorStop(0.22, '#21bfeee0');
      grad.addColorStop(1, '#005cbfe8');
      b.fillStyle = grad;
      b.fillRect(-475, y, 950, 600);
      b.strokeStyle = '#dffff9';
      b.lineWidth = 2.6;
      b.beginPath();
      b.moveTo(-475, y);
      b.lineTo(475, y);
      b.stroke();
      if (x1 - x0 > 6)
        for (const [x, sign] of [
          [x0, 1],
          [x1, -1],
        ]) {
          b.beginPath();
          b.moveTo(x - sign * 2, y - 5);
          b.quadraticCurveTo(x + 2 * sign, y, x + sign * 9, y);
          b.stroke();
        }
      b.restore();
      b.globalCompositeOperation = 'destination-in';
      draw(b, id + '-mask');
      b.globalCompositeOperation = 'source-over';
      c.drawImage(b.canvas, 0, 0, w * 2, h * 2, -ax, -ay, w, h);
    }
    draw(c, id);
    c.restore();
  };
}
// Paint each unbroken run as a whole, then its highlight. Separate drops
// continue on the same trajectory after the player has righted the jug.
export function jet(c: Brush, drops: Drop[], time: number, waterline: number) {
  if (!drops.length) return;
  c.save();
  c.lineCap = 'round';
  c.lineJoin = 'round';
  let start = 0;
  while (start < drops.length) {
    let end = start;
    while (end + 1 < drops.length && drops[end + 1].start - drops[end].start < dt * 1.5) end++;
    const first = drops[start];
    const y = dropY(first, time);
    c.beginPath();
    c.moveTo(first.from.x, Math.min(waterline, dropY(first, time + dt), y + 26));
    let total = 0;
    for (let i = start; i <= end; i++) {
      const q = drops[i];
      total += q.amount;
      c.lineTo(q.from.x, dropY(q, time));
    }
    const width = clamp(4 + Math.sqrt(total / (end - start + 1)) * 6, 4, 15);
    c.strokeStyle = '#069adfee';
    c.lineWidth = width;
    c.stroke();
    c.strokeStyle = '#cdfaff';
    c.lineWidth = width * 0.31;
    c.stroke();
    start = end + 1;
  }
  c.restore();
}
export function liquidBench(art: Art, glass: ReturnType<typeof pourGlass>) {
  const { draw } = art;
  const badge = (c: Brush, x: number, y: number, ml: number, goal = false) => {
    c.save();
    c.beginPath();
    c.roundRect(x - 50, y - 21, 100, 42, 19);
    c.fillStyle = goal ? '#413721ef' : '#0c3046e6';
    c.fill();
    number(c, x, y, ml, 22, goal ? '#ffe493' : '#c2faff', ' ml');
    c.restore();
  };
  function scale(c: Brush, p: Pour, d: Vessel, q: Pose, amount: number, active = true) {
    const target = p.level.target;
    const y = q.y + d.scale * d.line(target);
    const radius = d.scale * d.width;
    const width = 2 * radius;
    draw(c, 'volume-mark', q.x, y, (width + 35) / 139, 1);
    const x = q.x + radius + 86;
    badge(c, x, y, target, true);
    const g = active && p.gauges.find((v) => v.x === x && v.y === y);
    if (g) readingCue(c, p, g);
    if (d.id !== 'cylinder') return;
    const top = q.y + d.line(amount) * d.scale;
    c.save();
    c.fillStyle = '#b6ffff';
    c.fillRect(q.x - radius - 30, top - 1, 31, 2);
    badge(c, q.x - radius - 83, top, amount);
    if (p.phase === 'short' || amount > target + 0.01) {
      const gap = q.x - radius - 16;
      c.strokeStyle = p.phase === 'short' ? '#ffac75' : '#c2ffc8';
      c.lineWidth = 4;
      c.beginPath();
      c.moveTo(gap - 8, top);
      c.lineTo(gap + 8, top);
      c.moveTo(gap, top);
      c.lineTo(gap, y);
      c.moveTo(gap - 8, y);
      c.lineTo(gap + 8, y);
      c.stroke();
    }
    c.restore();
  }
  function ripple(c: Brush, at: number, x: number, y: number) {
    if (at < 0 || at > 0.22) return;
    const size = (6 + 20 * smooth(at / 0.22)) / 74;
    draw(c, 'ripple', x, y, size, size, 1 - at / 0.22);
  }
  function well(c: Brush, p: Pour) {
    const q = p.vat;
    const stone = p.phase === 'stone';
    // A second, graduated tank receives the measured batch. Its base
    // remains visible as the upper cylinder clears the mouth.
    c.save();
    c.fillStyle = '#13314bcf';
    c.beginPath();
    c.roundRect(q.x - 108, q.y - 18, 216, 35, 15);
    c.fill();
    c.fillStyle = '#ffa644';
    c.fillRect(q.x - 99, q.y + 1, 198, 4);
    if (stone && p.rockAt >= 0) draw(c, 'stone', p.rock.x, p.rock.y, 0.86);
    glass(c, p.cylinder, q, p.indicated);
    scale(c, p, p.cylinder, q, p.indicated, stone);
    if (stone) {
      if (p.rockAt < 0) {
        const { x, y } = p.rock;
        const active = p.grip?.part === 'stone';
        const top = q.y - p.cylinder.height;
        halo(c, q.x, top - 42, 106, 76, !!active && Math.abs(q.x - x) < 106);
        if (active || p.pulse) glow(c, x, y, 92, '255,221,101', 0.52);
        draw(c, 'stone', x, y, 0.86);
      } else {
        const t = p.age - p.rockAt;
        const { x, y } = p.rock;
        if (y > p.basinY - 21) draw(c, 'stone', x, y, 0.86, 0.86, 0.62);
        ripple(c, t - 0.54, q.x, p.basinY);
        if (p.displacement >= 19.99) {
          c.save();
          c.translate(277, 408);
          c.fillStyle = '#0e3348de';
          c.beginPath();
          c.roundRect(-104, -94, 208, 185, 25);
          c.fill();
          number(c, 16, -60, p.indicated, 26, '#c2faff', ' ml');
          number(c, 16, -16, p.tank, 26, '#ffe493', ' ml');
          c.fillStyle = '#f4faf7';
          c.fillRect(-77, -18, 20, 4);
          c.fillRect(-85, 11, 170, 2);
          draw(c, 'stone', -59, 50, 0.56);
          number(c, 16, 52, p.displacement, 28, '#aaffc9', ' ml');
          c.restore();
        }
      }
    }
    c.restore();
  }
  return (c: Brush, p: Pour) => {
    const { dest, source, receiver } = p;
    if (p.relay) sequence(c, art, [...p.level.shapes, 'cylinder'], p.index + Number(!!p.won), 701);
    else if (p.phase !== 'stone') {
      for (const [i, d] of p.dishes.entries()) {
        if (i !== p.index) glass(c, d, p.home(i), p.level.supply[i], true);
      }
    }
    if (p.phase === 'fill' || p.phase === 'stone') {
      c.save();
      c.globalAlpha = p.assembled;
      well(c, p);
      c.restore();
    }
    if (p.phase === 'stone') return;
    const decant = p.phase === 'fill' || p.phase === 'return' || p.phase === 'home';
    c.save();
    c.globalAlpha = p.transfer;
    glass(c, dest, receiver, p.received);
    if (dest.id === 'flask') pipeRim(c, p.mouth.x, p.mouth.y, dest.lip.x, p.pouring);
    scale(c, p, dest, receiver, p.received);
    if (!decant && p.phase === 'pour' && (p.pulse || p.grip?.lifted)) {
      const { x, y } = p.mouth;
      const w = dest.lip.x * 2;
      const k = 0.5 + 0.5 * Math.sin(p.age * 5);
      glow(c, x, y, 78 + k * 26, '255,235,97', 0.3 + k * 0.29, 0.31);
      halo(c, x, y, w + 28, 35, p.pouring);
    }
    if (p.received > 0) ripple(c, p.landed < 0 ? -1 : p.age - p.landed, receiver.x, p.destinationY);
    c.restore();
    if (decant) {
      if (!p.gate && p.phase === 'fill')
        glow(c, p.valve.x, p.valve.y, 65, '255,198,98', 0.45 + 0.17 * Math.sin(p.age * 5));
      draw(c, p.gate ? 'open' : 'hatch', p.valve.x, p.valve.y, 1.06, 1.06, p.assembled);
    }
    if (p.grip && typeof p.grip.part === 'number') {
      const { x, y } = p.handle();
      glow(c, x, y, 87, '255,231,113', 0.4);
    }
    if (p.relay && !p.grip?.lifted && !p.pouring) {
      const g = p.gauges[0];
      if (g) {
        badge(c, g.x, g.y, p.amount);
        readingCue(c, p, g);
      }
    }
    glass(c, source, p.pose(), p.amount, true);
    if (p.stream.length) jet(c, p.stream, p.age, p.destinationY);
    if (decant) {
      jet(c, p.drain, p.age, p.basinY);
      if (p.splashed >= 0) ripple(c, p.age - p.splashed, p.vat.x, p.basinY);
    }
  };
}
