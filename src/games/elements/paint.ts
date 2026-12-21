import { M, type Box, type Field } from '../../sim/elements';
import { turn, type Bridge, type IceLab } from '../../sim/elements/bridge';
import { degrees } from './instruments';
import { smooth, clamp } from '../../sim/elements/lab';
import { glow, layer, dot, tau, type Art, type Brush } from './art';

// One lookup per lattice sample. Colours interpolate along the same
// temperature ramp for wood and metal. Opacity lets the grain show.
const stops = [
  [-12, 33, 56, 72, 205],
  [17, 71, 40, 35, 85],
  [20, 103, 45, 36, 70],
  [40, 133, 51, 34, 182],
  [78, 169, 64, 35, 209],
  [116, 249, 104, 28, 227],
  [155, 255, 165, 42, 239],
  [177, 255, 222, 99, 246],
  [195, 255, 250, 209, 255],
];
const palette = new Uint8ClampedArray(256 * 4);
for (let i = 0; i < 256; i++) {
  const t = i - 24;
  let n = 1;
  while (n < stops.length - 1 && stops[n][0] < t) n++;
  const a = stops[n - 1],
    b = stops[n];
  const k = clamp((t - a[0]) / (b[0] - a[0]));
  for (let j = 1; j <= 4; j++) palette[4 * i + j - 1] = a[j] + (b[j] - a[j]) * k;
}

export function painting(art: Art) {
  const map = layer(160, 120),
    texture = map.createImageData(160, 120);
  const beam = layer(876, 116);
  const previous = new Float32Array(320),
    signal = new Float32Array(320);
  let last: Bridge | undefined,
    stamp = 0,
    delta = 0;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');

  function update(f: Field, b: Box) {
    const data = texture.data;
    for (let y = b.y; y < b.y + b.h; y++)
      for (let x = b.x; x < b.x + b.w; x++) {
        const i = f.at(x, y),
          j = 4 * i;
        const t = f.temperature[i];
        const k = 4 * clamp(Math.round(t) + 24, 0, 255);
        data[j] = palette[k];
        data[j + 1] = palette[k + 1];
        data[j + 2] = palette[k + 2];
        data[j + 3] = palette[k + 3];
      }
    map.putImageData(texture, 0, 0, b.x, b.y, b.w, b.h);
  }
  function tintBeam(b: Box) {
    beam.clearRect(0, 0, 876, 116);
    beam.drawImage(map.canvas, b.x, b.y, b.w, b.h, 14, 16, 848, 84);
    beam.globalCompositeOperation = 'destination-in';
    beam.drawImage(art.images['metal-mask'], 0, 0, 876, 116);
    beam.globalCompositeOperation = 'source-over';
  }
  function expansion(c: Brush, f: Field, b: Box) {
    update(f, b);
    tintBeam(b);
    art.draw(c, 'metal');
    c.drawImage(beam.canvas, -219, -29, 438, 58);
    c.save();
    c.globalCompositeOperation = 'soft-light';
    art.draw(c, 'metal', 0, 0, 1, 1, 0.29);
    c.restore();
  }
  function bar(c: Brush, p: Bridge, index: number) {
    const b = p.box(index),
      f = p.field,
      q = p.position(index);
    const wood = p.level.bars[index].material === M.Wood;
    const picked = p.grip?.part === index;
    if (picked) glow(c, q.x, q.y, 305, '255,226,142', 0.21, 0.25);
    update(f, b);
    c.save();
    c.translate(q.x, q.y);
    tintBeam(b);
    if (index === p.bar && !reduced.matches) {
      c.save();
      c.globalCompositeOperation = 'screen';
      for (let x = 0; x < b.w; x += 6) {
        const temp = f.temperature[f.at(b.x + x, b.y + 3)];
        const a = clamp((temp - 32) / 130);
        if (a > 0) glow(c, -210 + x * 6.4, 0, 71, '255,165,49', a * 0.44, 0.99);
      }
      c.restore();
    }
    const sprite = wood ? 'wood' : 'metal';
    art.draw(c, sprite);

    c.drawImage(beam.canvas, -219, -29, 438, 58);
    c.globalCompositeOperation = 'soft-light';
    art.draw(c, sprite, 0, 0, 1, 1, wood ? 0.4 : 0.28);
    c.globalCompositeOperation = 'source-over';
    if (wood && p.scorch > 0) {
      // Char the grain at the exposed end without changing the shared
      // temperature colours along the centre of the beam.
      c.save();
      c.globalAlpha *= Math.sqrt(p.scorch);
      c.fillStyle = '#552e23';
      for (const side of [-1, 1]) {
        c.beginPath();
        c.moveTo(-210, side * 18);
        for (let j = 0; j <= 10; j++)
          c.lineTo(-210 + j * (1.3 + p.scorch * 2.6), side * (12 + 0.6 * j + Math.sin(4 * j) * 2));
        c.fill();
      }
      c.restore();
    }
    // Show only positive changes on the same physical bar. A beam
    // taken off the stove keeps conducting towards its cooler end.
    const dx = 422 / b.w;
    for (let i = 0; i < b.w; i++) {
      const k = index * 160 + i,
        t = f.temperature[f.at(b.x + i, b.y + 3)];
      if (delta > 0) {
        const heating = clamp((t - previous[k]) / delta / 30);
        const rate = heating > signal[k] ? 0.08 : 0.18;
        signal[k] += (heating - signal[k]) * smooth(Math.sqrt(delta / rate));
      }
      previous[k] = t;
      if (signal[k] > 0.01 && !reduced.matches) {
        c.fillStyle = 'rgba(255,250,166,' + 0.32 * signal[k] + ')';
        c.fillRect(-211 + i * dx, -20, dx + 0.24, 1.6);
        c.fillRect(-211 + i * dx, 18, dx + 0.24, 1.6);
      }
    }
    if (index === p.bar && !wood && p.started && !p.won && !picked && (p.firing || !p.unlocked)) {
      // A strip in the copper follows the actual melt. The lift mark
      // lights only when the far end has also heated through.
      c.save();
      c.translate(0, 14);
      const width = 254;
      const mark = -width / 2 + width * p.liftMark;
      c.lineCap = 'round';
      c.strokeStyle = '#4c2a1c';
      c.lineWidth = 10;
      c.beginPath();
      c.moveTo(-width / 2, 0);
      c.lineTo(width / 2, 0);
      c.stroke();
      c.strokeStyle = p.liftCue ? '#8bffe0' : '#ffe98c';
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(-width / 2, 0);
      c.lineTo(-width / 2 + p.liquid * width, 0);
      c.stroke();
      dot(c, '#59321f', mark, 0, 10);
      dot(c, p.liftCue ? '#9affdb' : '#fff6ba', mark, 0, 6);
      if (p.liftCue) {
        glow(c, mark, 0, 62, '127,254,211', 0.82);
        const y = -98 + (reduced.matches ? 0 : 7 * Math.sin(6 * p.age));
        dot(c, '#134344', mark, -98, 42);
        art.draw(c, 'hand', mark - 7, y - 2, 0.8);
        c.beginPath();
        c.moveTo(mark - 19, -129);
        c.lineTo(mark, -148);
        c.lineTo(mark + 19, -129);
        c.lineJoin = 'round';
        c.strokeStyle = '#bcffe4';
        c.stroke();
      }
      c.restore();
    }
    if (picked) {
      c.beginPath();
      c.roundRect(-213, -22, 426, 44, 6);
      c.strokeStyle = '#fff4bf';
      c.lineWidth = 2;
      c.stroke();
    }
    c.restore();
  }
  const beads: { x: number; top: number; at: number; hit?: number }[] = [];
  let wet: IceLab | undefined,
    lastDrip = -1;
  function frozen(c: Brush, p: IceLab) {
    if (p !== wet) {
      wet = p;
      beads.length = 0;
      lastDrip = -1;
    }
    c.save();
    c.translate(0, p.level.key.y - 338);
    const x = p.level.key.x,
      y = 338;

    const full = p.level.ice,
      finish = p.unlockedAt === undefined ? 0 : p.age - p.unlockedAt;
    const fluid = p.liquid,
      top = y - 101 + p.sink,
      bottom = y + 100 + p.sink,
      left = x - 102,
      w = 204;
    const surface = p.surface,
      dx = w / full.w;
    const row = (i: number) => top + (bottom - top) * clamp((surface[clamp(i, 0, full.w - 1)] - full.y) / full.h);
    if (!reduced.matches) glow(c, x, y, 196, '107,231,255', 0.13 + 0.2 * p.solid);
    // The liquid stays in contact with the beam and the bottom of the
    // ice. The reservoir is seen foreshortened, with a transparent film
    // on the melting face. Its footprint follows the actual liquid mass.
    const pool = 439 - 34 * Math.sqrt(fluid);
    const width = 202 + 47 * fluid;
    if (fluid > 0.0001) {
      c.save();
      const g = c.createLinearGradient(0, pool, 0, 444);
      g.addColorStop(0, '#b6faffac');
      g.addColorStop(0.16, '#46e0fabb');
      g.addColorStop(0.86, '#0f86b9d4');
      g.addColorStop(1, '#1a73aedd');
      c.beginPath();
      c.moveTo(left - 2, 438);
      c.lineTo(left - 2, pool + 1);
      for (let j = 0; j <= 32; j++) {
        const u = j / 32;
        c.lineTo(
          left - 2 + u * (width - 17 * fluid),
          pool + Math.sin(u * 17 + p.age * 4) * 1.55 + Math.sin(u * 37 - p.age * 3) * 0.8
        );
      }
      c.quadraticCurveTo(left + width - 18 * fluid, 427, left + width, 437);
      c.lineTo(left + width - 18, 443);
      c.lineTo(left + 4, 443);
      c.closePath();
      c.fillStyle = g;
      c.fill();
      c.lineWidth = 1.8;
      c.strokeStyle = '#bafaffc4';
      c.stroke();
      c.restore();
    }
    if (fluid > 0.00001)
      art.draw(
        c,
        'melt',
        x + 1,
        440,
        0.65 + 0.41 * Math.sqrt(fluid),
        0.62 + 0.47 * Math.sqrt(fluid),
        smooth(fluid * 38) * (0.46 + 0.54 * smooth(fluid * 4))
      );
    // Join the interpolated, fractional melt heights with a tangent
    // continuous edge. Both ice layers share this clip and the wet rim.
    const curve = new Path2D();
    curve.moveTo(left - 4, row(0));
    for (let j = 0; j < full.w; j++) {
      const next = row(j + 1),
        a = row(j);
      curve.quadraticCurveTo(left + (j + 0.5) * dx, a, left + (j + 1) * dx, (a + next) / 2);
    }
    curve.lineTo(left + w + 4, row(full.w - 1));
    const cap = new Path2D(curve);
    cap.lineTo(x + 114, top - 13);
    cap.lineTo(x - 114, top - 13);
    cap.closePath();
    function part(id: string) {
      if (p.solid < 0.0001) return;
      c.save();
      if (fluid > 0) c.clip(cap);
      art.draw(c, id, x, y + p.sink);
      c.restore();
    }
    part('ice');
    if (fluid > 0.0001 && p.solid > 0.0001) {
      c.save();
      c.beginPath();
      c.roundRect(left + 2, top + 5, w - 4, bottom - top - 8, 22);
      c.clip();
      // A narrow wet edge, never a tinted rectangle in the air.
      c.clip(cap);
      c.strokeStyle = '#66eafa8a';
      c.lineWidth = 6;
      c.stroke(curve);
      c.strokeStyle = '#d7ffff';
      c.lineWidth = 2;
      c.stroke(curve);
      c.restore();
      if (!reduced.matches && beads.length < 3 && p.age - lastDrip > 0.29 && !p.won) {
        const k = Math.floor(p.age * 7);
        for (let i = 0; i < full.w; i++) {
          const j = (i * 7 + k) % full.w;
          const x = left + (j + 0.5) * dx,
            edge = row(j);
          if (edge < top + 9 || edge > pool - 6 || beads.some((b) => Math.abs(b.x - x) < 25)) continue;
          beads.push({ x, top: edge, at: p.age });
          lastDrip = p.age;
          break;
        }
      }
    }
    for (let i = beads.length - 1; i >= 0; i--) {
      const drop = beads[i],
        t = p.age - drop.at;
      const d = drop.top + 416.67 * Math.max(t - 0.18, 0) ** 2;
      if (d >= pool) drop.hit ??= p.age;
      const phase = drop.hit === undefined ? 0 : (p.age - drop.hit) / 0.12;
      if (phase >= 1) {
        beads.splice(i, 1);
        continue;
      }
      const size = 0.14 + 0.29 * smooth(t / 0.18);
      if (!reduced.matches) art.draw(c, 'droplet', drop.x, Math.min(pool, d), size, size, 1 - smooth(phase));
    }
    // The key is supported by the remaining ice until its last contact
    // melts. It falls from rest and makes a short, damped bounce.
    // A long room-temperature thaw can leave a loose key on the tray.
    // The light still waits for proof of heat through the metal.
    const t = p.looseAt === undefined ? 0 : (p.age - p.looseAt) / 0.445;
    const fall = t < 1 ? t * t : 1 - 0.095 * Math.max(0, 1 - ((t - 1.26) / 0.26) ** 2);
    const ky = y + (425 - y) * fall;
    if (p.unlocked && !reduced.matches) glow(c, x, ky, 126, '255,195,36', 0.25 + 0.31 * fall);
    c.save();
    c.translate(x, ky);
    c.rotate(turn * (1 - fall) - 0.07 * fall);
    art.draw(c, 'key', 0, 0, 1 + 0.08 * fall);
    c.restore();
    part('ice-face');
    if (p.unlocked && !reduced.matches) {
      const burst = smooth((finish - 0.36) / 1.18);
      for (let i = 0; i < 18; i++) {
        const a = tau * (i / 18) + 0.18;
        dot(
          c,
          '#ffe278',
          x + (70 + burst * 85) * Math.cos(a),
          ky - 18 + (30 + burst * 62) * Math.sin(a),
          Math.sin(burst * Math.PI) * (1.5 + (i % 3))
        );
      }
    }
    c.restore();
  }
  function bridge(c: Brush, p: Bridge) {
    if (p !== last) {
      last = p;
      signal.fill(0);
      previous.fill(20);
      stamp = p.age;
    }
    delta = p.age - stamp;
    stamp = p.age;
    const n = p.grip?.part;
    for (let i = 0; i < p.racks.length; i++) if (i !== n) bar(c, p, i);
    frozen(c, p);
    if (p.bar >= 0) {
      degrees(c, 309, 346, p.left);
      degrees(c, 619, 346, p.right);
    }
    degrees(c, p.level.key.x, 190 + Math.min(52, p.sink), p.iceTemperature);
    if (typeof n === 'number') bar(c, p, n);
  }
  return { bridge, frozen, beam: expansion };
}
export function thermalColor(t: number) {
  const i = 4 * clamp(Math.round(t) + 24, 0, 255);
  return 'rgb(' + palette[i] + ',' + palette[i + 1] + ',' + palette[i + 2] + ')';
}
