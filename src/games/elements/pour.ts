import { dt } from '../../sim/elements';
import { type Pour, type Pose, type Vessel, type Drop, dropY } from '../../sim/elements/pour';
import { below } from '../../sim/elements/geometry';
import { smooth, clamp } from '../../sim/elements/lab';
import { glow, layer, type Brush, type Art } from './art';
import { number, sequence } from './instruments';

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
  const mark = (c: Brush, d: Vessel, q: Pose, target: number) => {
    const y = q.y + d.scale * d.line(target);
    const width = 2 * d.scale * d.width;
    draw(c, 'volume-mark', q.x, y, (width + 55) / 139, 1);
    const x = q.x + width / 2 + 61;
    c.save();
    c.fillStyle = '#142c38bf';
    c.beginPath();
    c.roundRect(x - 33, y - 20, 66, 40, 20);
    c.fill();
    number(c, x, y, target, 23, '#ffefae');
    c.restore();
  };
  const read = (c: Brush, v: Vessel, q: Pose, a: number) => {
    const x = q.x - v.scale * v.width - 64,
      y = q.y + v.line(a) * v.scale;
    c.save();
    c.fillStyle = '#0d354bcc';
    c.beginPath();
    c.roundRect(x - 34, y - 20, 68, 40, 20);
    c.fill();
    c.fillStyle = '#adffff';
    c.fillRect(x + 35, y - 1, 31, 2);
    number(c, x, y, a, 22, '#e8ffff');
    c.restore();
  };
  return (c: Brush, p: Pour) => {
    const { dest, source, receiver, vat, basin } = p;
    const finish = dest.id === 'cylinder';
    if (p.relay) {
      sequence(c, art, [...p.level.shapes, 'cylinder'], p.index + (p.won ? 1 : 0), 701);
    } else {
      for (const [i, dish] of p.dishes.entries()) {
        if (i !== p.index) glass(c, dish, p.home(i), p.level.supply[i], true);
        if (p.tried.has(i)) draw(c, 'cylinder', 392, p.home(i).y - 24, 0.22);
      }
    }
    if (p.measuring && basin) {
      c.save();
      c.globalAlpha = p.assembled;
      glass(c, basin, vat, p.tank);
      mark(c, basin, vat, p.level.target);
      jet(c, p.drain, p.age, p.basinY);
      const t = p.age - p.splashed;
      if (p.splashed >= 0 && t < 0.22) {
        const size = (6 + 20 * smooth(t / 0.22)) / 74;
        draw(c, 'ripple', vat.x, p.basinY, size, size, 1 - t / 0.22);
      }
      if (p.tank > 0) read(c, basin, vat, p.tank);
      c.restore();
    }
    c.save();
    c.globalAlpha *= p.transfer;
    glass(c, dest, receiver, p.received);
    mark(c, dest, receiver, p.level.target);
    if (finish) read(c, dest, receiver, p.received);
    c.restore();
    if (p.measuring) {
      if (!p.gate) glow(c, p.valve.x, p.valve.y, 63, '255,198,98', 0.43);
      draw(c, p.gate ? 'open' : 'hatch', p.valve.x, p.valve.y, 1.17);
    }
    const age = p.age - p.released;
    const slosh = clamp(p.velocity, -4, 4) * (1 - smooth(age / 0.46)) * Math.cos((age * 2 * Math.PI) / 0.46);
    const jitter = Math.abs(p.received - p.level.target) < 5 ? 1 : 4;
    const at = p.age - p.landed;
    if (p.landed >= 0 && at < 0.22 && p.received > 0) {
      const size = (6 + 20 * smooth(at / 0.22)) / 74;
      draw(c, 'ripple', p.receiver.x, p.destinationY, size, size, 1 - at / 0.22);
    }
    if (p.flying) jet(c, p.stream, p.age, p.destinationY);
    if (p.grip && typeof p.grip.part === 'number') {
      const { x, y } = p.handle();
      glow(c, x, y, 87, '255,231,113', 0.36);
    }
    glass(c, source, p.pose(), p.amount, true, clamp(slosh, -jitter, jitter));
  };
}
