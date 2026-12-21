import { comparison } from './expansion-pair';
import { type Field, type Box } from '../../sim/elements';
import { type Expand, ringZoom, tubeZoom } from '../../sim/elements/expand';
import { smooth, clamp, mix } from '../../sim/elements/lab';
import { arc, glow, dot, type Brush, type Art } from './art';
import { halo, degrees, sequence, advanceButton, liftCue, number } from './instruments';

export function expand(c: Brush, art: Art, p: Expand, beam: (c: Brush, f: Field, b: Box) => void) {
  const { draw } = art;
  const { deck, ring, bulb, gap } = p.level;
  const plate = p.hotPlate;

  sequence(c, art, ['metal', 'ball', 'tube', 'flask'], p.won ? 4 : p.stage);
  if (p.stage > 0 && p.stage < 3 && p.ready) advanceButton(c, p.proceed, p.age);
  if (p.stage > 0 && !p.won) {
    draw(c, 'replay', p.replay.x, p.replay.y, 0.92);
    if (p.stage > 1) {
      draw(c, 'ball', 778, 685, 0.48);
      draw(c, p.bonus ? 'star-full' : 'star-empty', 817, 685, 0.6);
      number(c, 892, 685, p.saved!, 21, p.bonus ? '#c2ffbb' : '#ffb69d', '°C', 1);
    }
  }
  if (p.pair) {
    comparison(c, art, p);
    return;
  }
  function burn() {
    const on = p.pressure === 0;
    if (on) glow(c, plate.x, plate.y - 12, 170, '255,126,35', 0.26 + 0.52 * p.boost, 0.72);
    draw(c, 'hot-plate', plate.x, plate.y + (on ? 3 : 0));
    if (!on) {
      c.save();
      c.beginPath();
      c.roundRect(plate.x - 100, plate.y - 7, 200, 37, 10);
      c.fillStyle = '#1c354ac9';
      c.fill();
      c.restore();
      if (!p.ready && !p.crossed && !p.through && p.stage !== 2) {
        arc(c, plate.x, plate.y + 9, 23, '#ffe794', 2.4);
      }
    }
    if (p.stage === 1) {
      const q = p.cooler;
      if (p.cooling) glow(c, q.x, q.y - 62, 134, '68,203,255', 0.7, 0.86);
      draw(c, 'cold-plate', q.x, q.y, 1, 1, p.through ? 0.35 : 1);
      if (!p.through && !p.parked) {
        c.save();
        c.setLineDash([6, 6]);
        arc(c, q.x, q.y - 89, 83, '#b2eaff91', 3);
        c.restore();
        draw(c, 'ball', q.x, q.y - 89, 0.93, 0.93, 0.34);
        c.fillStyle = '#b4f1ff';
        c.font = '700 38px system-ui';
        c.textAlign = 'center';
        c.fillText('↓', q.x, q.y + 25);
      }
    }
  }
  if (p.stage === 0) {
    const pin = deck.x + 424 + gap;
    const u = p.roll;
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
    glow(c, 0, 0, 55, '255,135,43', clamp((p.carrier.temperature[0] - 20) / 120));
    c.restore();
    draw(c, p.crossed ? 'lamp-on' : 'lamp-off', 844, 253, 1.24);
    if (p.crossed) glow(c, 844, 212, 165, '255,222,118', 0.65);
    if (p.ready) advanceButton(c, p.proceed, p.age);
    degrees(c, 461, 256, p.reading());
    degrees(c, 286, 550, p.field.temperature[p.field.at(11, 5)]);
    return;
  }
  if (p.stage === 1) {
    const { x, y } = ring;
    const size = ringZoom * p.ringSize;
    const hot = clamp((p.bodies.temperature[0] - 20) / 120);
    const ballHot = clamp((p.bodies.temperature[1] - 20) / 120);
    const slip = smooth(p.through / 0.76);
    glow(c, x, y, 283, '255,101,32', 0.38 * hot);
    draw(c, 'ring-back', x, y, size);
    if (hot) arc(c, x, y, 46 * size, 'rgba(255,165,68,' + hot * 0.5 + ')', 18 * size);
    // As it clears the ring, the ball falls away behind the rim.
    const drawBall = () => {
      const { x: bx, y: by } = p.ball;
      c.save();
      c.translate(bx, by);
      c.rotate((bx - x) / 60);
      draw(c, 'ball', 0, 0, ringZoom * p.ballSize * mix(1, 0.42, slip) * mix(1, 0.74, smooth(p.parked)));
      if (ballHot > 0) glow(c, 0, 0, 118, '255,221,93', ballHot * 0.98);
      c.restore();
    };
    if (!p.parked) drawBall();
    burn();
    draw(c, 'ring-front', x, y, size);
    if (hot) arc(c, x, y, 36 * size, 'rgba(255,239,145,' + hot * 0.9 + ')', 5);
    if (!p.through) {
      // A fixed outline makes the small change in radius readable.
      c.save();
      c.setLineDash([6, 5]);
      arc(c, x, y, ringZoom * 36, '#f5f6d7b0', 2);
      c.restore();
      if (ballHot > 0.1 && !p.parked) {
        for (const dx of [-1, 1]) glow(c, x + dx * 36 * size, y, 45, '255,72,40', 0.72 * ballHot);
      }
    }
    const open = p.free && !p.through;
    if (open) {
      arc(c, x, y, 36 * size, '#9bffce', 6);
      if (p.pressure === 0) liftCue(c, art, 750, 477, p.age);
    } else if (!p.through && p.bodies.temperature[1] > p.limit) arc(c, x, y, 36 * size, '#ff8151', 5.5);
    if (p.parked) drawBall();
    for (const [i, k] of [232, 792].entries()) {
      const temp = p.bodies.temperature[i];
      if (i === 0) {
        draw(c, 'ring-back', k, 201, 0.69);
        draw(c, 'ring-front', k, 201, 0.69);
      } else draw(c, 'ball', k, 201, 0.72);
      degrees(c, k, 274, i === 1 ? p.comparison[0] : temp, 1);
      if (i === 1) {
        const a = p.comparison[0];
        c.save();
        c.translate(k, 326);
        c.fillStyle = '#122839e9';
        c.beginPath();
        c.roundRect(-91, -20, 182, 45, 17);
        c.fill();
        c.fillStyle = '#436174';
        c.fillRect(-64, -5, 128, 10);
        c.fillStyle = a <= p.limit ? '#8ff3d9' : '#ff9752';
        c.fillRect(-64, -5, 128 * clamp(a / 100), 10);
        c.fillStyle = '#fff0a8';
        c.fillRect(-65 + (128 * p.limit) / 100, -10, 3, 20);
        draw(c, p.bonus ? 'star-full' : 'star-empty', -80, 0, 0.37);
        number(c, 0, 42, p.limit, 22, '#ffebb7', '°C');
        c.fillStyle = '#ffebb7';
        c.font = 'bold 23px system-ui';
        c.fillText('≤', -57, 50);
        if (p.saved !== undefined) {
          c.fillStyle = p.bonus ? '#bcffcb' : '#ffab89';
          c.font = 'bold 29px system-ui';
          c.fillText(p.bonus ? '✓' : '×', 61, 51);
        }
        c.restore();
      }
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
    draw(c, 'tube-stem', joint.x, joint.y, scale, scale, p.hint > p.age ? 0.61 : 0.19);
    if (p.hint > p.age) {
      c.save();
      c.strokeStyle = '#ff8868';
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(plate.x - 26, plate.y - 17);
      c.lineTo(plate.x + 26, plate.y + 29);
      c.stroke();
      c.restore();
    }
  }
  const q = p.grip?.part === 'bulb' ? p.grip.point : bulb;
  draw(c, 'tube-bulb', q.x, q.y, scale);
  draw(c, 'tube-stem', s.x, s.y, scale);
  draw(c, 'bulb-fluid', q.x, q.y, scale);
  if (!attached) {
    degrees(c, q.x - 138, q.y, p.reading());
    return;
  }
}
