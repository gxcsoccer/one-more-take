import { type Field, type Box } from '../../sim/elements';
import { type Expand, ringZoom, tubeZoom } from '../../sim/elements/expand';
import { clamp, mix } from '../../sim/elements/lab';
import { arc, glow, dot, type Brush, type Art } from './art';
import { halo, logger, probe, sequence } from './instruments';
import { ease } from './bench';

export function expand(c: Brush, art: Art, p: Expand, beam: (c: Brush, f: Field, b: Box) => void) {
  const { draw } = art;
  const { deck, ring, bulb, gap } = p.level;
  const plate = p.hotPlate;
  logger(c, art, p, 10, 180);
  sequence(c, art, ['metal', 'ball', 'tube'], p.won ? 3 : p.stage);
  function burn() {
    const on = p.pressure === 0;
    if (on) glow(c, plate.x, plate.y - 12, 170, '255,126,35', 0.78, 0.72);
    draw(c, 'hot-plate', plate.x, plate.y + (on ? 3 : 0), 1, 1, on ? 1 : 0.9);
  }
  if (p.stage === 0) {
    const pin = deck.x + 424 + gap;
    const u = ease((p.crossed - 0.1) / 1.63);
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
    if (!p.crossed) probe(c, art, { x: deck.x + (p.length * 32) / 55, y: deck.y - 3 }, p.reading(), -0.36);
    return;
  }
  if (p.stage === 1) {
    const { x, y } = ring;
    const size = ringZoom * p.ringSize;
    const hot = clamp((p.bodies.temperature[0] - 20) / 120);
    const ballHot = clamp((p.bodies.temperature[1] - 20) / 120);
    const slip = ease(p.through / 0.88);
    glow(c, x, y, 283, '255,101,32', 0.38 * hot);
    draw(c, 'ring-back', x, y, size);
    if (hot) arc(c, x, y, 46 * size, 'rgba(255,165,68,' + hot * 0.5 + ')', 18 * size);
    // As it clears the ring, the ball falls away behind the rim.
    const bx = x + 263 * ease((p.through - 0.24) / 1.22);
    const by = y + 199 * Math.min(1, slip * slip * 1.8) - 34 * Math.sin(Math.PI * clamp((p.through - 0.66) / 0.81));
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
      probe(c, art, { x: x - 48 * size, y: y - 3 }, p.bodies.temperature[0], -0.94);
      probe(c, art, { x: x + 37, y: y - 30 }, p.bodies.temperature[1], 1.17, 0.9);
    }
    return;
  }
  burn();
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
  const color = p.pastMark ? '#96f0ff' : '#ffdf74';
  c.fillStyle = color;
  c.fillRect(bulb.x - 55, ty - 2, 109, 4);
  dot(c, color, bulb.x - 55, ty, 6);
  if (p.pastMark && p.pressure === 0)
    draw(c, 'hand', plate.x, plate.y + 12 - 85 * ((p.age * 0.72) % 1), 0.8, 0.8, 0.82);
  if (p.pressure === 0) glow(c, bulb.x, bulb.y, 113, '255,103,47', 0.42);
  probe(c, art, { x: bulb.x + 21, y: bulb.y - 9 }, p.reading(), 1, 1.13);
}
