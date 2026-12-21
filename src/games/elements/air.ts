import type { Air } from '../../sim/elements/air';
import { smooth, clamp, mix } from '../../sim/elements/lab';
import { arc, glow, layer, type Art, type Brush } from './art';
import { jet, pourGlass } from './pour';
import { number } from './instruments';

export function divingBell(art: Art, glass: ReturnType<typeof pourGlass>) {
  const { draw } = art;
  const b = layer(676, 820);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  function airGauge(c: Brush, p: Air, x: number, y: number) {
    const [kept, target] = p.comparison;
    const met = kept >= target;
    c.save();
    c.translate(x, y);
    c.fillStyle = '#0a2c41f2';
    c.beginPath();
    c.roundRect(-100, -41, 200, 87, 26);
    c.fill();
    draw(c, 'bubble', -66, -9, 1.46);
    number(c, 0, -8, kept, 30, met ? '#e5ffff' : '#ffc67a', '%');
    draw(c, met && p.docked ? 'star-full' : 'star-empty', 65, -9, 0.74);
    c.fillStyle = '#3f5e6e';
    c.fillRect(-74, 19, 148, 9);
    c.fillStyle = met ? '#6bebef' : '#f8ac69';
    c.fillRect(-74, 19, (148 * kept) / 100, 9);
    c.fillStyle = '#fff4be';
    c.fillRect(-76 + (148 * target) / 100, 14, 4, 19);
    c.restore();
  }
  function diving(c: Brush, p: Air) {
    const { x, y } = p.centre;
    const { landing, outside } = p.level;
    draw(c, 'landing', landing.x, landing.y);
    if (!p.docked && !p.wet) {
      const ready = p.tilt === 0;
      c.save();
      c.translate(landing.x, landing.y);
      c.setLineDash([9, 9]);
      c.strokeStyle = ready ? '#fff4ad' : '#cbebf6a8';
      c.lineWidth = ready ? 3 : 2.2;
      c.beginPath();
      c.moveTo(-p.lip, 0);
      c.lineTo(-108, -325);
      c.quadraticCurveTo(-106, -364, -76, -364);
      c.lineTo(76, -364);
      c.quadraticCurveTo(106, -364, 108, -325);
      c.lineTo(p.lip, 0);
      c.stroke();
      c.setLineDash([]);
      for (const dx of [-p.lip, p.lip]) {
        glow(c, dx, 0, 43, '255,215,107', ready ? 0.43 : 0.18);
        arc(c, dx, 0, 16, ready ? '#ffdf7c' : '#ffe6a6b5', 2.4);
      }
      c.restore();
    }
    const a = p.tilt,
      line = p.line - y;
    const lip = art.assets['bell-mask'];
    b.setTransform(2, 0, 0, 2, 2 * lip.ax, 2 * lip.ay);
    b.clearRect(-lip.ax, -lip.ay, lip.w, lip.h);
    b.save();
    b.rotate(-a);
    b.beginPath();
    b.rect(-480, line - 820, 960, 820);
    b.clip();
    b.rotate(a);
    draw(b, 'bell-air');
    b.restore();
    b.save();
    b.rotate(-a);
    b.fillStyle = '#0064ac41';
    b.fillRect(-480, line, 960, 640);
    b.fillStyle = '#adfff35b';
    b.fillRect(-480, line - 4.2, 960, 8.4);
    b.fillStyle = '#dffff2';
    b.fillRect(-480, line - 1.2, 960, 2.4);
    b.restore();
    b.globalCompositeOperation = 'destination-in';
    draw(b, 'bell-mask');
    b.globalCompositeOperation = 'source-over';

    c.save();
    c.translate(x, y);
    c.rotate(a);
    draw(c, 'bell-back');
    c.drawImage(b.canvas, -lip.ax, -lip.ay, lip.w, lip.h);
    c.restore();
    const q = p.boat;
    // Split the string artwork at the centre. Only the cord stretches,
    // never the hanging boat, as the two attachment heights separate.
    const strings = art.images['boat-strings'];
    const sx = strings.naturalWidth / 190,
      sy = strings.naturalHeight / 196;
    for (const [i, { x, hook, foot }] of p.cords.entries()) {
      const dx = i ? -53 : -42;
      c.drawImage(strings, i * 95 * sx, 0, 95 * sx, 18 * sy, x + dx, hook - 10, 95, 18);
      c.drawImage(
        strings,
        i * 95 * sx,
        18 * sy,
        95 * sx,
        178 * sy,
        x + dx,
        hook + 8,
        95,
        Math.max(1, foot - hook - 8)
      );
    }
    if (!p.wet) glow(c, q.x, q.y + 11, 132, '255,195,86', 0.35);
    draw(c, 'paper-boat', q.x, q.y, 1, 1, p.wet ? 0.58 : 1);
    if (p.wet) {
      c.save();
      c.beginPath();
      c.rect(0, p.line, 1024, 600);
      c.clip();
      draw(c, 'paper-boat', q.x, q.y, 1, 1, 0.3);
      c.restore();
    }
    c.save();
    c.translate(x, y);
    c.rotate(a);
    draw(c, 'bell-front');
    if (!p.wet && !p.docked) {
      glow(c, 0, -376, 42, '255,225,143', p.grip ? 0.38 : 0.24);
      arc(c, 0, -376, 18, '#fff5abde', 2.4);
      arc(c, 0, -376, 4.5, '#fff5ab', 5);
    }
    c.restore();
    const corner = p.corner;
    if (corner) {
      c.save();
      c.translate(corner.x, corner.y);
      const k = reduced.matches ? 0.5 : 0.5 + 0.5 * Math.sin(6 * p.age);
      glow(c, 0, 0, 70, '255,96,40', 0.6 + 0.32 * k);
      arc(c, 0, 0, 22 + 5 * k, '#ffe5b2', 4);
      const sign = Math.sign(p.tilt);
      c.lineCap = 'round';
      c.lineWidth = 6;
      c.strokeStyle = '#ff8649';
      c.beginPath();
      for (let i = -1; i <= 1; i++) {
        c.moveTo(sign * 33, i * 17);
        c.lineTo(sign * (50 - 5 * Math.abs(i)), i * 26);
      }
      c.stroke();
      c.restore();
    }
    airGauge(c, p, 156, 159);
    if (!p.docked && !p.wet) {
      // Trace the direct route to the seat, also after a tilted try.
      const [from, to] = p.guide();
      const d = Math.hypot(to.x - from.x, to.y - from.y);
      if (d > 27) {
        c.save();
        c.translate(from.x, from.y);
        c.rotate(Math.atan2(to.y - from.y, to.x - from.x));
        c.lineCap = 'round';
        c.lineJoin = 'round';
        c.shadowColor = '#12334f';
        c.shadowBlur = 5;
        const dest = Math.min(d, 94);
        c.beginPath();
        c.moveTo(12, 0);
        c.lineTo(dest, 0);
        c.moveTo(dest - 12, -10);
        c.lineTo(dest, 0);
        c.lineTo(dest - 12, 10);
        c.lineWidth = 8;
        c.strokeStyle = '#16405faa';
        c.stroke();
        c.lineWidth = 4;
        c.strokeStyle = '#fff6b4';
        c.stroke();
        c.restore();
      }
    }
    if (!reduced.matches)
      for (const [i, q] of p.sides.entries()) {
        const top = p.local({ x: (i ? 1 : -1) * 109, y: -358 });
        if (q.y >= outside && top.y <= outside) {
          const x = mix(q.x, top.x, (q.y - outside) / (q.y - top.y));
          const t = p.age - p.entry[i];
          const size = p.entry[i] < 0 ? 0.48 : 0.45 + 0.29 * smooth(t / 0.18);
          draw(c, 'ripple', x, outside, size, 0.61, 0.86);
        }
      }
    for (const b of p.bubbles) {
      const age = p.age - b.start;
      const top = (b.origin.y - outside) / b.speed;
      const u = clamp(age / 0.09);
      const s = (b.radius / 15) * smooth(u);
      const drift = reduced.matches ? 0 : 6 * Math.sin((age * Math.PI * 2) / 0.65);
      draw(
        c,
        'bubble',
        b.origin.x + drift,
        Math.max(outside, b.origin.y - b.speed * age),
        s,
        s,
        1 - smooth((age - top) / 0.14)
      );
    }
  }

  function funnel(c: Brush, p: Air) {
    const pos = { ...p.level.bottle, angle: 0 },
      { stopper, inlet, vent } = p;
    const left = stopper.x + 26;
    const surface = p.waterline;
    c.save();
    const { nozzle, tap } = p;
    if (!p.won) {
      const { x, y } = p.redive;
      c.save();
      c.translate(x, y);
      c.fillStyle = p.grip?.part === 'redive' ? '#135364' : '#123547dc';
      c.beginPath();
      c.arc(0, 0, 83, 0, Math.PI * 2);
      c.fill();
      arc(c, 0, 0, 82, '#c9ece7', 3);
      draw(c, 'bell-back', 0, 54, 0.31);
      draw(c, 'paper-boat', 0, 2, 0.32);
      draw(c, 'bell-front', 0, 54, 0.31);
      draw(c, 'replay', 63, 46, 0.95);
      c.restore();
      airGauge(c, p, x, y - 146);
    }
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(222, tap.y);
    c.lineTo(nozzle.x, tap.y);
    c.lineTo(nozzle.x, nozzle.y);
    c.strokeStyle = '#154759';
    c.lineWidth = 26;
    c.stroke();
    c.strokeStyle = p.reservoir ? '#71eaff' : '#97c8cb';
    c.lineWidth = 16;
    c.stroke();
    c.beginPath();
    c.roundRect(134, 82, 116, 110, 18);
    c.fillStyle = '#163f4fd9';
    c.fill();
    c.strokeStyle = '#cdffff';
    c.lineWidth = 4;
    c.stroke();
    const h = (96 * p.reservoir) / p.level.sample;
    if (h > 0) {
      const water = c.createLinearGradient(0, 89, 0, 185);
      water.addColorStop(0, '#72faff');
      water.addColorStop(1, '#087eba');
      c.fillStyle = water;
      c.beginPath();
      c.roundRect(141, 185 - h, 102, h, 11);
      c.fill();
    }
    if (!p.pouring) glow(c, tap.x, tap.y, 77, '255,202,89', 0.62);
    draw(c, p.pouring ? 'open' : 'hatch', tap.x, tap.y, 1.08);
    c.restore();
    jet(c, p.incoming, p.age, stopper.y + (p.funnelLine - 50) * p.funnelScale);
    // Every marker removed here is drawn travelling through the vent.
    for (let i = p.escaped.length; i < p.specks; i++) {
      const x = pos.x + ((i * 59) % 170) - 85;
      const y = mix(pos.y - 178, surface - 19, ((i * 31) % 154) / 154);
      draw(c, 'gas-speck', x, y + Math.sin(i + 1.26 * p.age) * 3, 0.89);
    }
    glass(c, p.bottle, pos, p.volume);
    jet(c, p.stream, p.age, p.waterline);
    if (p.landedAt >= 0 && p.age - p.landedAt < 0.22) {
      const u = (p.age - p.landedAt) / 0.22;
      draw(c, 'ripple', pos.x, p.waterline, 0.15 + u * 0.3, 0.5, 1 - u);
    }
    const z = p.funnelScale;
    c.save();
    c.translate(inlet.x, stopper.y - 50 * z);
    c.scale(z, z);
    if (p.sample > 0) {
      const y = p.funnelLine;
      c.save();
      c.beginPath();
      for (const q of p.throat) c.lineTo(q.x, q.y);
      c.closePath();
      c.clip();
      const g = c.createLinearGradient(0, y, 0, 44);
      g.addColorStop(0, '#42effb');
      g.addColorStop(1, '#0085c4');
      c.fillStyle = g;
      c.fillRect(-100, y, 200, 150);
      c.fillStyle = '#dafffd';
      c.fillRect(-100, y, 200, 2.6);
      c.restore();
    }
    draw(c, 'funnel');
    c.restore();
    draw(c, 'vent', left + 64, stopper.y - 85);
    draw(c, 'stopper', stopper.x, stopper.y, 1.3);
    if (p.canVent && !p.open) glow(c, vent.x, vent.y, 88, '255,205,87', 0.62);
    draw(c, p.open ? 'open' : 'hatch', vent.x, vent.y, 1.1);
    if (p.blocked) {
      c.save();
      c.translate(inlet.x, stopper.y + 43);
      c.lineCap = 'round';
      c.lineJoin = 'round';
      for (let i = 0; i < 3; i++) {
        const u = reduced.matches ? i / 3 : (p.age * 1.35 + i / 3) % 1;
        c.globalAlpha *= 0.98;
        c.strokeStyle = '#ffe382';
        c.lineWidth = 5.8;
        const y = 38 - u * 55;
        c.beginPath();
        c.moveTo(-11, y + 8);
        c.lineTo(0, y);
        c.lineTo(11, y + 8);
        c.stroke();
      }
      c.restore();
    }
    for (const time of p.escaped) {
      const k = (p.age - time) * 309;
      if (k <= 0 || k > 394) continue;
      const x = left + clamp(k - 138, 0, 125);
      const y = stopper.y - Math.min(138, k) - Math.max(0, k - 263);
      const fade = 1 - smooth((k - 318) / 76);
      glow(c, x, y, 21, '255,203,78', 0.6 * fade);
      draw(c, 'gas-speck', x, y, 2.2, 2.2, fade);
      arc(c, x, y, 9, 'rgba(255,227,118,' + fade + ')', 2.5);
    }
  }
  return (c: Brush, p: Air) => {
    const t = p.blend;
    c.save();
    const alpha = c.globalAlpha;
    if (t < 1) {
      c.globalAlpha = alpha * (1 - t);
      diving(c, p);
    }
    if (t > 0) {
      c.globalAlpha = alpha * t;
      funnel(c, p);
    }
    c.restore();
  };
}
