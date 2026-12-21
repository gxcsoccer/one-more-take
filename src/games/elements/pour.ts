import { dt } from '../../sim/elements';
import { type Pour, type Pose, type Vessel, type Drop, dropY } from '../../sim/elements/pour';
import { below } from '../../sim/elements/geometry';
import { smooth, clamp } from '../../sim/elements/lab';
import { arc, dot, glow, layer, type Brush, type Art } from './art';
import { number, sequence, pipeRim, halo } from './instruments';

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
    c.moveTo(first.from.x, Math.min(waterline, dropY(first, time + dt), first.acceleration ? waterline : y + 26));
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
    if (d.id !== 'cylinder') {
      if (amount > 0 && !p.pouring) badge(c, q.x + radius + 86, q.y + 21, amount);
      return;
    }
    if (p.stopMark && active) {
      const split = q.y + d.scale * d.line(p.halfway);
      const high = q.y + d.scale * d.line(p.halfway + p.allowance);
      const low = q.y + d.scale * d.line(p.halfway - p.allowance);
      const activeBand = Math.abs(p.delivered - p.halfway) <= p.allowance;
      c.fillStyle = activeBand ? '#e2ff8a94' : '#ffe3804a';
      c.fillRect(q.x - radius, high, width, low - high);
      draw(c, p.bonus ? 'star-full' : 'star-empty', q.x + radius + 25, split, 0.49);
      badge(c, q.x + radius + 108, split, p.halfway, true);
      if (p.pouring) {
        const landing = q.y + d.scale * d.line(p.delivered);
        c.fillStyle = activeBand ? '#f4ff9e' : '#fff4cf';
        c.fillRect(q.x - radius - 9, landing, width + 18, 3);
      }
    }
    if (!active && amount < 0.5) return;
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
    c.save();
    // The platform is below the glass foot, including during assembly.
    c.fillStyle = '#13314bcf';
    c.beginPath();
    c.roundRect(q.x - 108, q.y + 13, 216, 16, 8);
    c.fill();
    c.fillStyle = '#ffa644';
    c.fillRect(q.x - 99, q.y + 15, 198, 3);
    if (stone && p.rockAt >= 0) draw(c, 'stone', p.rock.x, p.rock.y, p.stoneScale(p.rockId));
    glass(c, p.cylinder, q, p.indicated);
    scale(c, p, p.cylinder, q, p.indicated, stone);
    if (stone) {
      const mark = q.y + p.cylinder.scale * p.cylinder.line(p.level.goalMark!);
      c.fillStyle = '#ffe79a';
      c.fillRect(q.x - 58, mark, 116, 3);
      badge(c, q.x + 135, mark - 31, p.level.goalMark!, true);
      // First choice is the prediction. Keep the untried rock and the
      // empty socket in view until the child accepts a measurement.
      const active = p.grip?.part;
      const asking = p.prediction < 0;
      if (p.rockAt < 0) halo(c, q.x, p.rim.y - 42, 122, 74, !!active);
      if (asking) {
        badge(c, 246, 154, p.level.goalMark!, true);
        draw(c, 'star-empty', 172, 154, 0.71);
        dot(c, '#16374b', 326, 154, 23);
        c.fillStyle = '#ffdd86';
        c.font = '800 31px system-ui';
        c.textAlign = 'center';
        c.textBaseline = 'middle';
        c.fillText('?', 326, 154);
      }
      for (const [i, s] of p.stones.entries()) {
        const { x, y } = s.at;
        const selected = p.prediction === i || (asking && active === 'stone' + i);
        dot(c, '#14354696', x, y, 66);
        c.setLineDash(selected ? [] : [7, 8]);
        arc(c, x, y, 65, selected ? '#ffdf81' : '#d9edf2', selected ? 5 : 2);
        c.setLineDash([]);
        if (selected) draw(c, p.tried.has(i) && p.bonus ? 'star-full' : 'star-empty', x - 55, y - 49, 0.8);
        if (i === p.rockId) continue;
        if (active === 'stone' + i || (p.pulse && p.rockAt < 0)) glow(c, x, y, 93, '255,203,92', 0.5);
        const a = p.stone(i);
        draw(c, 'stone', a.x, a.y, p.stoneScale(i));
      }
      if (p.rockAt >= 0) {
        const t = p.age - p.rockAt;
        const { x, y } = p.rock;
        const z = p.stoneScale(p.rockId);
        if (y > p.basinY - 21) draw(c, 'stone', x, y, z, z, 0.62);
        ripple(c, t - 0.54, q.x, p.basinY);
        if (t > 0.86 && active !== 'lift' && !p.won) {
          c.save();
          c.translate(q.x, q.y - 95 + 5 * Math.sin(p.age * 4));
          c.beginPath();
          c.moveTo(-13, 0);
          c.lineTo(0, -13);
          c.lineTo(13, 0);
          c.lineWidth = 8;
          c.strokeStyle = '#16394c';
          c.lineCap = c.lineJoin = 'round';
          c.stroke();
          c.lineWidth = 4;
          c.strokeStyle = '#fffad2';
          c.stroke();
          c.restore();
        }
        if (p.displacement >= p.stoneVolume - 0.01) {
          c.save();
          c.translate(265, 640);
          c.fillStyle = '#0e3348de';
          c.beginPath();
          c.roundRect(-194, -39, 388, 78, 25);
          c.fill();
          number(c, -135, 1, p.indicated, 23, '#c2faff', ' ml');
          number(c, -12, 1, p.tank, 23, '#ffe493', ' ml');
          c.fillStyle = '#f4faf7';
          c.fillRect(-83, -1, 18, 3);
          for (const dy of [-4, 4]) c.fillRect(42, dy, 18, 3);
          draw(c, 'stone', 91, 0, z * 0.63);
          number(c, 149, 1, p.displacement, 24, '#aaffc9', ' ml');
          c.restore();
        }
        if (p.fits && !p.won) {
          c.save();
          c.translate(p.confirm.x, p.confirm.y);
          glow(c, 0, 0, 87, '251,238,147', 0.53 + 0.15 * Math.sin(5 * p.age));
          dot(c, active === 'confirm' ? '#1f7856' : '#156647', 0, 0, 50);
          arc(c, 0, 0, 49, '#faffbf', 4);
          c.lineCap = c.lineJoin = 'round';
          c.strokeStyle = '#faffdb';
          c.lineWidth = 8;
          c.beginPath();
          c.moveTo(-21, 1);
          c.lineTo(-5, 17);
          c.lineTo(24, -16);
          c.stroke();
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
        if (i !== p.index || (!p.grip && p.pose().x === p.home(i).x)) {
          const pos = p.home(i),
            ml = i === p.index ? p.amount : p.level.supply[i];
          const x = pos.x + d.scale * d.width + 16;
          c.save();
          c.fillStyle = '#103545d9';
          c.beginPath();
          c.roundRect(x - 6, pos.y - d.height * d.scale - 7, 32, d.height * d.scale + 14, 8);
          c.fill();
          for (let n = 20; n <= d.capacity; n += 20) {
            const v = pos.y + d.line(n) * d.scale;
            c.fillStyle = n <= ml + 1e-6 ? '#8efffb' : '#f7fffea1';
            c.fillRect(x, v - 1, n % 100 === 0 ? 22 : 12, 2);
          }
          if (ml > 0.5) badge(c, x + 78, pos.y + d.line(ml) * d.scale, ml);
          c.restore();
        }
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
    if (p.relay && !p.grip?.lifted && !p.pouring && p.transfer === 1 && p.amount > 0.5 && p.pose().x === p.home().x) {
      const q = p.home();
      badge(c, q.x + source.width + 68, q.y + source.line(p.amount), p.amount);
    }
    glass(c, source, p.pose(), p.amount, true);
    if (p.canReturn) {
      // The empty jug is a return control: let the child choose when to
      // try another vessel, even after finding the correct amount.
      const q = p.handle();
      if (p.phase === 'short') glow(c, q.x, q.y, 85, '255,196,68', 0.49 + 0.21 * Math.sin(6 * p.age));
      c.save();
      c.translate(q.x, q.y);
      c.fillStyle = '#132f47e6';
      c.beginPath();
      c.arc(0, 0, 27, 0, Math.PI * 2);
      c.fill();
      c.beginPath();
      c.arc(0, 1, 15, Math.PI * 0.71, Math.PI * 2.95);
      c.moveTo(-16, -10);
      c.lineTo(-16, 4);
      c.lineTo(-4, 1);
      c.lineWidth = 3.6;
      c.lineCap = c.lineJoin = 'round';
      c.strokeStyle = '#ffde89';
      c.stroke();
      c.restore();
    }
    if (p.grip?.lifted && typeof p.grip.part === 'number' && !p.pouring) {
      const a = p.spout,
        b = p.mouth;
      const d = Math.hypot(b.x - a.x, b.y - 55 - a.y);
      if (d > 35) {
        c.save();
        c.translate(a.x, a.y);
        c.rotate(Math.atan2(b.y - 55 - a.y, b.x - a.x));
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(d, 0);
        c.lineTo(d - 15, 10);
        c.moveTo(d, 0);
        c.lineTo(d - 15, -10);
        c.lineCap = 'round';
        c.lineWidth = 7;
        c.strokeStyle = '#0b3437a6';
        c.stroke();
        c.lineWidth = 3;
        c.strokeStyle = '#fffbb2';
        c.stroke();
        c.restore();
      }
    }
    if (p.stream.length) jet(c, p.stream, p.age, p.destinationY);
    if (decant) {
      jet(c, p.drain, p.age, p.basinY);
      if (p.splashed >= 0) ripple(c, p.age - p.splashed, p.vat.x, p.basinY);
    }
  };
}
