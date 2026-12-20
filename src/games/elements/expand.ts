import { type Field, type Box } from '../../sim/elements';
import { type Expand, flaskZoom, ringZoom, tubeZoom } from '../../sim/elements/expand';
import { smooth, clamp, mix } from '../../sim/elements/lab';
import { arc, glow, dot, type Brush, type Art } from './art';
import { halo, meter, sequence } from './instruments';

export function expand(c: Brush, art: Art, p: Expand, beam: (c: Brush, f: Field, b: Box) => void) {
  const { draw } = art;
  const { deck, ring, bulb, gap } = p.level;
  const plate = p.hotPlate;

  sequence(c, art, ['metal', 'ball', 'tube', 'flask'], p.won ? 4 : p.stage);
  function burn() {
    const on = p.pressure === 0;
    if (on) glow(c, plate.x, plate.y - 12, 170, '255,126,35', 0.78, 0.72);
    draw(c, 'hot-plate', plate.x, plate.y + (on ? 3 : 0));
    if (!on) {
      c.save();
      c.beginPath();
      c.roundRect(plate.x - 100, plate.y - 7, 200, 37, 10);
      c.fillStyle = '#1c354ac9';
      c.fill();
      c.restore();
      if (!p.pastMark && !p.crossed && !p.through && (p.stage !== 2 || p.attached)) {
        arc(c, plate.x, plate.y + 9, 23 + 4 * Math.sin(4 * p.age), '#ffe794', 2.4);
      }
    }
  }
  if (p.stage === 0) {
    const pin = deck.x + 424 + gap;
    const u = smooth((p.crossed - 0.1) / 1.63);
    const x = mix(deck.x + 32, 849, u),
      y = deck.y - 60;
    draw(c, 'crag-warm', deck.x + 26, deck.y + 22, 1.7, 0.78);
    draw(c, 'crag-cold', pin, deck.y + 21, 2, 0.78);
    draw(c, 'metal', 822, deck.y, 0.81, 1);
    burn();
    c.save();
    c.translate(deck.x + p.length / 2, deck.y);
    c.scale(p.length / 424, 1);
    beam(c, p.field, { x: 0, y: 0, w: 55, h: 6 });
    c.restore();
    draw(c, 'contact', pin + 29, deck.y, 0.71, 0.58);
    const w = pin - deck.x - p.length;
    if (w > 0.1) {
      c.fillStyle = '#ffeac036';
      c.fillRect(pin - w, deck.y - 25, w, 50);
      glow(c, pin - w / 2, deck.y, 48, '255,210,94', 0.69, 0.76);
      arc(c, pin - w / 2, deck.y, 32, '#ffe7a7', 1.5);
    }
    c.save();
    c.translate(x, y);
    c.rotate((x - deck.x - 32) / 39);
    draw(c, 'ball');
    c.restore();
    draw(c, p.crossed ? 'lamp-on' : 'lamp-off', 844, 253, 1.24);
    if (p.crossed) glow(c, 844, 212, 165, '255,222,118', 0.65);
    meter(c, art, p, p.gauges[0], p.reading(), -0.35, 1.35);
    return;
  }
  if (p.stage === 1) {
    const { x, y } = ring;
    const size = ringZoom * p.ringSize;
    const hot = clamp((p.bodies.temperature[0] - 20) / 120);
    const ballHot = clamp((p.bodies.temperature[1] - 20) / 120);
    const slip = smooth(p.through / 0.88);
    glow(c, x, y, 283, '255,101,32', 0.38 * hot);
    draw(c, 'ring-back', x, y, size);
    if (hot) arc(c, x, y, 46 * size, 'rgba(255,165,68,' + hot * 0.5 + ')', 18 * size);
    // As it clears the ring, the ball falls away behind the rim.
    const { x: bx, y: by } = p.ball;
    c.save();
    c.translate(bx, by);
    c.rotate((bx - x) / 60);
    draw(c, 'ball', 0, 0, ringZoom * p.ballSize * mix(1, 0.42, slip));
    if (ballHot > 0) glow(c, 0, 0, 118, '255,221,93', ballHot * 0.98);
    c.restore();
    burn();
    draw(c, 'ring-front', x, y, size);
    if (hot) arc(c, x, y, 36 * size, 'rgba(255,239,145,' + hot * 0.9 + ')', 5);
    if (!p.through) {
      // A fixed outline makes the small change in radius readable.
      c.save();
      c.setLineDash([6, 5]);
      arc(c, x, y, ringZoom * 36, '#f5f6d7b0', 2);
      c.restore();
      if (ballHot > 0.1) {
        for (const dx of [-1, 1]) glow(c, x + dx * 36 * size, y, 45, '255,72,40', 0.72 * ballHot);
      }
    }
    const [ringMeter, ballMeter] = p.gauges;
    meter(c, art, p, ringMeter, p.bodies.temperature[0], -0.83, 1.15);
    meter(c, art, p, ballMeter, p.bodies.temperature[1], 0.84, 1.16);
    return;
  }
  burn();
  if (p.stage === 3) {
    flask(c, art, p);
    return;
  }
  const { joint, tip, attached } = p;
  const scale = tubeZoom;
  const s = { x: tip.x, y: tip.y + 112 * scale };
  if (!attached) {
    halo(c, p.target.x, p.target.y, 81, 342, Math.abs(tip.x - p.target.x) < 82);
    dot(c, '#fff1b8', joint.x, joint.y, 8);
  }
  const q = p.grip?.part === 'bulb' ? p.grip.point : bulb;
  draw(c, 'tube-bulb', q.x, q.y, scale);
  draw(c, 'tube-stem', s.x, s.y, scale);
  draw(c, 'bulb-fluid', q.x, q.y, scale);
  if (!attached) return;
  const top = joint.y - scale * p.column;
  c.save();
  c.strokeStyle = '#ed6a34';
  c.lineWidth = 10 * scale;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(bulb.x, bulb.y - 21 * scale);
  c.lineTo(bulb.x, top);
  c.stroke();
  c.lineWidth = 2;
  c.strokeStyle = '#ffe3a6';
  c.stroke();
  c.restore();
  const ty = joint.y - (p.pastMark ? 78 : 162) * scale;
  mark(c, bulb.x, ty, p.pastMark);
  if (p.pressure === 0) glow(c, bulb.x, bulb.y, 113, '255,103,47', 0.42);
  meter(c, art, p, p.gauges[0], p.reading(), 1.01, 1.32);
}
// The same air stays inside the flask and its flexible film. Trace the
// circular cross section through both lips and the computed height.
function flask(c: Brush, art: Art, p: Expand) {
  const { x, y } = p.level.flask;
  const h = p.film,
    lip = -224,
    r = 35;
  const radius = h > 0.01 ? (h * h + r * r) / (2 * h) : 0;
  const cy = lip - h + radius;
  const hot = clamp((p.reading() - 20) / 70);
  c.save();
  c.translate(x, y);
  c.scale(flaskZoom, flaskZoom);
  glow(c, 0, -80, 135, '255,158,34', 0.52 * hot);
  if (radius) {
    const theta = Math.atan2(h - radius, r);
    c.beginPath();
    c.arc(0, cy, radius, Math.PI - theta, Math.PI * 2 + theta);
    const film = c.createLinearGradient(-r, lip - h, r, lip);
    film.addColorStop(0, '#acf7ffb0');
    film.addColorStop(0.35, '#abebff50');
    film.addColorStop(0.64, '#df9cff32');
    film.addColorStop(1, '#ffdc7b95');
    c.fillStyle = film;
    c.fill();
    c.strokeStyle = '#ccfffe';
    c.lineWidth = 2.5;
    c.stroke();
    if (h > 8) arc(c, 0, cy, radius * 0.9, '#ffffefe0', 3, 0.09, -0.39);
  } else {
    c.fillStyle = '#d6faff';
    c.fillRect(-35, lip - 1, 70, 3);
  }
  art.draw(c, 'flask');
  const ceiling = lip - h;
  for (let i = 0; i < 52; i++) {
    const phase = p.age * (0.72 + 0.18 * (i % 4)) + i * 5.68;
    const u = 0.5 + 0.5 * Math.sin(phase);
    const py = -14 + (ceiling + 19) * u;
    let width = 35 + 53 * clamp((py + 159) / 105);
    if (py < lip && radius) width = Math.sqrt(Math.max(0, radius * radius - (py - cy) ** 2));
    const px = (width - 6) * Math.sin(phase * 0.74 + i * 4.7);
    dot(c, i % 3 ? '#bff8ffcc' : '#fffbe3', px, py, 1.8 + (i % 3) * 0.46);
  }
  c.fillStyle = '#c6fbff';
  c.fillRect(-35, lip - 1, 70, 2);
  mark(c, 0, lip - (p.pastMark ? 16 : 84), p.pastMark);
  c.restore();
  meter(c, art, p, p.gauges[0], p.reading(), 0.88, 1.18);
}

function mark(c: Brush, x: number, y: number, cooling: boolean) {
  const color = cooling ? '#99f3ff' : '#ffe080';
  c.save();
  c.translate(x, y);
  c.fillStyle = color;
  c.fillRect(-56, -2, 112, 4);
  dot(c, color, -56, 0, 5);
  c.translate(-73, 0);
  if (cooling) c.scale(1, -1);
  c.beginPath();
  c.moveTo(-8, 0);
  c.lineTo(0, -10);
  c.lineTo(8, 0);
  c.strokeStyle = color;
  c.lineWidth = 4;
  c.stroke();
  c.fillRect(-2, -7, 4, 19);
  c.restore();
}
