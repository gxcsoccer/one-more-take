import { clamp, type Lab, type Point, type Gauge } from '../../sim/elements/lab';
import { arc, dot, glow, layer, type Brush, type Art } from './art';

export function number(
  c: Brush,
  x: number,
  y: number,
  t: number,
  size = 26,
  color = '#ffe490',
  unit = '',
  precision = 0
) {
  c.save();
  c.font = '650 ' + size + 'px ui-rounded, system-ui, sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = color;
  c.fillText((precision ? t.toFixed(precision) : String(Math.round(t))) + unit, x, y);
  c.restore();
}
// A passive reading stays next to the part it describes. It is never
// a hit target and never changes the result of an experiment.
export function degrees(c: Brush, x: number, y: number, t: number, precision = 0) {
  c.save();
  c.translate(x, y);
  c.beginPath();
  c.roundRect(-47, -19, 94, 38, 19);
  c.fillStyle = '#0a2034eb';
  c.fill();
  c.lineWidth = 1.5;
  c.strokeStyle = 'rgba(' + temperature(t) + ')';
  c.stroke();
  dot(c, 'rgba(' + temperature(t) + ')', -33, 0, 6);
  number(c, 6, 0.5, t, precision ? 18 : 20, '#fffdea', '°C', precision);
  c.restore();
}

export function probe(c: Brush, art: Art, here: Point, t: number, angle = 0.31, size = 1) {
  c.save();
  c.translate(here.x, here.y);
  c.rotate(angle);
  art.draw(c, 'probe', 0, 0, size);
  c.restore();
  const r = 139 * size;
  number(
    c,
    here.x + r * Math.sin(angle),
    here.y - r * Math.cos(angle) - 2 * size,
    t,
    (String(Math.round(t)).length > 2 ? 19 : 22) * size,
    '#ffe490',
    '°C'
  );
}
// A dashed ring marks a fixed dial the child can inspect. Keep the
// reading in place after it is inspected, including while it changes.
export function meter(c: Brush, art: Art, lab: Lab, center: Point, t: number, angle = 0, size = 1) {
  const { x, y } = center;
  const gauge = lab.gauges.find((q) => q.x === x && q.y === y);
  const done = gauge && lab.observedSites.has(gauge.id);
  const held = gauge && lab.grip?.gaugeId === gauge.id;
  c.save();
  if (held) glow(c, x, y, 66, '255,229,111', 0.7);
  if (gauge && !lab.won) {
    if (!done) c.setLineDash([6, 5]);
    arc(c, x, y, 45 * size + (held ? 5 : 0), done ? '#a4f7cd' : '#ffedaf', held ? 4 : 2.6);
    c.setLineDash([]);
  }
  if (done) {
    dot(c, '#183e42', x + 34 * size, y - 31 * size, 12);
    c.beginPath();
    c.moveTo(x + 34 * size - 6, y - 31 * size);
    c.lineTo(x + 34 * size - 1, y - 31 * size + 5);
    c.lineTo(x + 34 * size + 7, y - 31 * size - 5);
    c.strokeStyle = '#9bffbd';
    c.lineWidth = 3;
    c.stroke();
  }
  probe(c, art, { x: x - 139 * size * Math.sin(angle), y: y + 139 * size * Math.cos(angle) }, t, angle, size);
  c.restore();
}
export function instrument(c: Brush, art: Art, p: Lab) {
  if (!p.won) {
    const held = p.grip?.part === 'probe';
    for (const [i, q] of p.probeSites.entries()) {
      const done = p.observedSites.has(i);
      c.save();
      if (!done) c.setLineDash([5, 4]);
      arc(c, q.x, q.y, held ? 17 : 12, done ? '#b7ffc9' : held ? '#fff6b0' : '#e9ffffaa', held ? 3 : 2);
      c.restore();
      if (!done && held) glow(c, q.x, q.y, 26, '250,218,89', 0.5);
      if (done) {
        c.save();
        c.strokeStyle = '#b7ffc9';
        c.lineWidth = 2.5;
        c.beginPath();
        c.moveTo(q.x - 6, q.y);
        c.lineTo(q.x - 1, q.y + 4);
        c.lineTo(q.x + 6, q.y - 5);
        c.stroke();
        c.restore();
      }
    }
  }
  probe(c, art, p.probe, p.reading());
  if (p.grip?.part === 'probe') arc(c, p.dial.x, p.dial.y, 44, '#fff7c9c9', 2);
}
export function logger(c: Brush, art: Art, p: Lab, low = -10, high = 200) {
  // Draw both trials on the same time and temperature axes, even after
  // the player switches materials. The two clocks start on contact.
  c.save();
  c.translate(-75, 0);
  art.draw(c, 'logger', 512, 47, 1.23, 1.18);
  const span = Math.max(75, ...p.runs.map((r) => r.length - 1));
  const heatY = (t: number) => 65 - 36 * clamp((t - low) / (high - low));
  c.font = '600 12px ui-rounded,system-ui';
  c.textAlign = 'right';
  c.textBaseline = 'middle';
  for (const temp of [0, 100]) {
    if (temp < low || temp > high) continue;
    const y = heatY(temp);
    c.fillStyle = '#e0f3f5';
    c.fillText(String(temp), 416, y);
    c.fillStyle = '#d3f1fb40';
    c.fillRect(420, y, 190, 1);
  }
  for (const index of [1, 0]) {
    const color = index === 0 ? '#ffdc80' : '#6ee5fb';
    const values = p.runs[index];
    if (!values.length) continue;
    c.beginPath();
    let x = 421,
      y = heatY(values[0]);
    for (let i = 0; i < values.length; i++) {
      x = 421 + (188 * i) / span;
      y = heatY(values[i]);
      c.lineTo(x, y);
    }
    if (index === p.channel) {
      x = Math.min(609, x + (188 * ((p.counts[index] % p.sampleEvery) / p.sampleEvery)) / span);
      y = heatY(p.reading());
      c.lineTo(x, y);
    }
    c.strokeStyle = color;
    c.lineWidth = 2.2;
    c.stroke();
    if (p.channel === index) glow(c, x, y, 11, index === 0 ? '255,211,87' : '58,207,255', 0.72);
    dot(c, color, x, y, 3.3);
  }
  c.restore();
}
export function halo(c: Brush, x: number, y: number, w: number, h: number, hot: boolean) {
  c.save();
  c.beginPath();
  c.roundRect(x - w / 2, y - h / 2, w, h, 14);
  c.strokeStyle = hot ? '#fff1a4' : '#ffeebe9e';
  if (!hot) c.setLineDash([8, 7]);
  c.lineWidth = hot ? 3.5 : 2;
  c.fillStyle = hot ? '#fff09636' : '#ffefaf0b';
  c.fill();
  c.stroke();
  c.restore();
}
export function temperature(t: number) {
  const colors = [
    [0, 32, 101, 199],
    [14, 27, 164, 216],
    [26, 47, 192, 164],
    [39, 246, 168, 50],
    [60, 254, 98, 39],
    [90, 229, 45, 32],
  ];
  let i = 1;
  while (i < colors.length - 1 && t > colors[i][0]) i++;
  const a = colors[i - 1],
    b = colors[i],
    u = clamp((t - a[0]) / (b[0] - a[0]));
  return [1, 2, 3].map((k) => Math.round(a[k] + (b[k] - a[k]) * u)).join(',') + ',0.84';
}

// Copy the liquid into a shared transparent tile. Only the inside of
// the selected vessel is painted. Depth is in its native coordinates.
export function liquidGlass(art: Art) {
  const b = layer(654, 620);
  return (
    c: Brush,
    id: string,
    x: number,
    y: number,
    scale: number,
    depth: number,
    t: number,
    age: number,
    extra?: (q: Brush) => void
  ) => {
    const { ax, ay, w, h } = art.assets[id];
    b.setTransform(2, 0, 0, 2, ax * 2, ay * 2);
    b.clearRect(-ax, -ay, w, h);
    if (depth > 0) {
      const top = -depth,
        rise = Math.min(2.5, depth / 5);
      const g = b.createLinearGradient(0, top, 0, 0);
      g.addColorStop(0, 'rgba(' + temperature(t) + ')');
      g.addColorStop(1, 'rgba(' + temperature(t - 6) + ')');
      b.beginPath();
      for (let k = -ax; k <= w - ax + 3; k += 3)
        b.lineTo(k, top + rise * (0.6 * Math.sin(age * 2.6 + k / 21) + 0.4 * Math.cos(age * 4.9 + k / 16)));
      b.lineTo(w - ax, 0);
      b.lineTo(-ax, 0);
      b.closePath();
      b.fillStyle = g;
      b.fill();
      b.strokeStyle = '#e2fcffeb';
      b.lineWidth = 2.3;
      b.stroke();
      extra?.(b);
      b.globalCompositeOperation = 'destination-in';
      art.draw(b, id + '-mask');
      b.globalCompositeOperation = 'source-over';
      c.drawImage(b.canvas, 0, 0, w * 2, h * 2, x - ax * scale, y - ay * scale, w * scale, h * scale);
    }
    art.draw(c, id, x, y, scale);
  };
}

export function readingCue(c: Brush, p: Lab, g: Gauge) {
  const seen = p.observedSites.has(g.id);
  if (p.won && !seen) return;
  c.save();
  c.beginPath();
  c.roundRect(g.x - 54, g.y - 25, 108, 50, 23);
  if (!seen) c.setLineDash([6, 6]);
  c.strokeStyle = seen ? '#a8ffc3' : '#fff3bb';
  c.lineWidth = p.grip?.gaugeId === g.id ? 4 : 2;
  c.stroke();
  if (seen) {
    c.setLineDash([]);
    dot(c, '#184338', g.x + 45, g.y - 20, 11);
    c.beginPath();
    c.moveTo(g.x + 39, g.y - 20);
    c.lineTo(g.x + 44, g.y - 15);
    c.lineTo(g.x + 51, g.y - 24);
    c.lineWidth = 2.6;
    c.stroke();
  }
  c.restore();
}
// Both the solid test and the first pour use the same flask opening.
export function pipeRim(c: Brush, x: number, y: number, r: number, lit: boolean) {
  c.save();
  c.translate(x, y);
  const g = c.createLinearGradient(-r, 0, r, 0);
  g.addColorStop(0, '#eafffb');
  g.addColorStop(0.12, '#80c2dc');
  g.addColorStop(0.84, '#4789ab');
  g.addColorStop(1, '#c8faff');
  c.beginPath();
  c.ellipse(0, 0, r + 6, 10, 0, 0, Math.PI * 2);
  c.fillStyle = g;
  c.fill();
  c.beginPath();
  c.ellipse(0, -1, r, 7, 0, 0, Math.PI * 2);
  c.fillStyle = '#123749';
  c.fill();
  c.strokeStyle = lit ? '#ffdda1' : '#d2fcff';
  c.lineWidth = 2.2;
  c.stroke();
  c.restore();
}
export function sequence(c: Brush, art: Art, icons: string[], active: number, y = 689) {
  const w = 95;
  const left = 512 - (w * (icons.length - 1)) / 2;
  c.save();
  c.lineWidth = 2.4;
  c.lineCap = 'round';
  for (const [i, id] of icons.entries()) {
    const x = left + i * w,
      done = i < active,
      current = i === active;
    if (i) {
      c.strokeStyle = done || current ? '#f8ca71' : '#688292';
      c.beginPath();
      c.moveTo(x - w + 28, y);
      c.lineTo(x - 28, y);
      c.stroke();
    }
    const a = art.assets[id],
      scale = 45 / Math.max(a.w, a.h);
    if (current) glow(c, x, y, 42, '255,175,71', 0.28);
    arc(c, x, y, 27, current ? '#ffdd89' : done ? '#f5aa51' : '#708a9b', current ? 3 : 1.6);
    art.draw(
      c,
      id,
      x + (a.ax - a.w / 2) * scale,
      y + (a.ay - a.h / 2) * scale,
      scale,
      scale,
      current || done ? 1 : 0.48
    );
  }
  c.restore();
}

export function advanceButton(c: Brush, at: Point, age: number) {
  const { x, y } = at;
  c.save();
  glow(c, x, y, 98, '255,188,61', 0.35);
  dot(c, '#172e40', x, y + 5, 51);
  dot(c, '#ffda60', x, y, 47);
  arc(c, x, y, 48, '#fff1a3', 3);
  const beat = (age * 0.82) % 1;
  arc(c, x, y, 50 + beat * 13, 'rgba(255,242,160,' + (1 - beat) * 0.7 + ')', 3);
  c.translate(x, y);
  c.strokeStyle = '#183043';
  c.lineJoin = c.lineCap = 'round';
  c.lineWidth = 8;
  c.beginPath();
  c.moveTo(-21, 0);
  c.lineTo(21, 0);
  c.moveTo(4, -18);
  c.lineTo(22, 0);
  c.lineTo(4, 18);
  c.stroke();
  c.restore();
}
export function liftCue(c: Brush, art: Art, x: number, y: number, age: number) {
  const f = (age * 1.5) % 1;
  c.save();
  c.translate(x, y);
  dot(c, '#143b42ed', 0, 0, 54);
  arc(c, 0, 0, 53, '#9cffc0', 3);
  c.strokeStyle = '#afffcc';
  c.lineWidth = 5;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(-15, -23 - 5 * f);
  c.lineTo(0, -37 - 5 * f);
  c.lineTo(15, -23 - 5 * f);
  c.stroke();
  art.draw(c, 'hand', -4, 5 - 18 * f, 0.56, 0.56, 1 - f * 0.4);
  c.restore();
}
