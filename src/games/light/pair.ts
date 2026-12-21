import { arc, dot, glow, type Brush } from '../../kit/sprites';
import type { Trial } from '../../sim/light/trial';
import type { Cast } from '../../sim/light/optics';
import { pairScale } from '../../sim/light/rail';
import { reduced } from './feedback';
import { gradient, path, stroke, type Art } from './art';

// Look straight at the cloth. The cards are on two separate horizontal
// runners and the projected silhouettes are the same ones the lab measures.
function outlines(casts: Cast[]) {
  return casts.map((t) => {
    const a = t.shadow.map((q) => ({ x: 512 + 1.93 * q.x, y: 462 - 1.93 * q.y }));
    const area = a.reduce((v, q, i) => v + q.x * a[(i + 1) % a.length].y - q.y * a[(i + 1) % a.length].x, 0);
    return path(area < 0 ? a.reverse() : a);
  });
}
function contour(c: Brush, shapes: Path2D[], color: string, width: number) {
  shapes.forEach((line, i) => {
    c.save();
    const mask = new Path2D();
    mask.rect(135, 0, 755, 405);
    mask.addPath(shapes[1 - i]);
    c.clip(mask, 'evenodd');
    stroke(c, line, color, width);
    c.restore();
  });
}
export function theatre(c: Brush, art: Art, p: Trial) {
  c.save();
  c.lineCap = c.lineJoin = 'round';
  const paper = new Path2D();
  paper.roundRect(173, 16, 678, 373, 22);
  stroke(c, paper, '#0b1d2c', 31);
  stroke(c, paper, '#9a663d', 21);
  stroke(c, paper, '#ecbc73', 13);
  stroke(c, paper, '#694a37', 6);
  c.fillStyle = gradient(c, { x: 341, y: 13 }, { x: 688, y: 400 }, '#bca774', '#ffedaa', '#e8c983');
  c.fill(paper);
  c.save();
  c.clip(paper);
  glow(c, 460, 190, 448, '255,227,152', 0.54, 0.68);
  for (let j = -10; j <= 10; j++) {
    c.fillStyle = '#74573314';
    c.fillRect(512 + 32 * j, 16, 1.5, 374);
    c.fillRect(173, 204 + 32 * j, 678, 1.5);
  }
  // Fill the union only once, including where both cards block the light.
  const union = new Path2D();
  for (const shape of outlines(p.shadows)) union.addPath(shape);
  c.fillStyle = gradient(c, { x: 512, y: 55 }, { x: 512, y: 377 }, '#23374a', '#102137');
  c.fill(union);
  if (p.goalVisible) {
    const goals = outlines(p.ready ? p.shadows : p.target);
    const t = (p.age - p.answeredAt!) / 0.92;
    if (!reduced.matches && t < 1) contour(c, goals, '#ffb44a99', 6 + 14 * Math.sin(Math.PI * t));
    if (!p.ready) c.setLineDash([10, 9]);
    contour(c, goals, '#74492fcb', 7);
    contour(c, goals, p.matched ? '#9affdf' : '#fffbdc', 3.5);
  }
  c.restore();
  // Look over the back of the lamp towards the upright cloth. The
  // runners cross the beam, with the nearer one on the wider feet.
  const bridge = path([
    { x: 185, y: 393 },
    { x: 839, y: 393 },
    { x: 969, y: 705 },
    { x: 55, y: 705 },
  ]);
  c.fillStyle = gradient(c, { x: 512, y: 392 }, { x: 512, y: 705 }, '#223947', '#183143', '#0f2235');
  c.fill(bridge);
  stroke(c, bridge, '#314858', 3);
  for (const sign of [-1, 1]) {
    const rail = path(
      [
        { x: 512 + 222 * sign, y: 395 },
        { x: 512 + 292 * sign, y: 676 },
      ],
      false
    );
    stroke(c, rail, '#0b1925', 15);
    stroke(c, rail, '#9a6845', 7);
    stroke(c, rail, '#daba81', 2);
  }
  const cone = path([
    { x: 466, y: 684 },
    { x: 181, y: 383 },
    { x: 843, y: 383 },
    { x: 558, y: 684 },
  ]);
  c.fillStyle = gradient(c, { x: 512, y: 684 }, { x: 512, y: 383 }, '#fff5b8ed', '#ffdd8894', '#ffd67f47');
  c.fill(cone);
  for (const side of [-1, 1]) {
    const edge = path(
      [
        { x: 512 + 46 * side, y: 684 },
        { x: 512 + 331 * side, y: 383 },
      ],
      false
    );
    stroke(c, edge, '#ffdd8b7a', 2);
  }
  glow(c, 512, 677, 187, '255,206,104', 0.6, 0.52);
  if (p.held > 0 && !p.locked) {
    dot(c, '#142a40', 801, 66, 30);
    arc(c, 801, 66, 23, '#7f715a', 5);
    arc(c, 801, 66, 23, '#ffdf7b', 5, Math.min(p.held, 1));
  }
  p.frame.pieces.forEach((q, i) => {
    const x = 512 + pairScale * q.z,
      y = i ? 639 : 494;
    const color = i ? '#99f3de' : '#ffe081';
    const track = new Path2D();
    const half = i ? 286 : 247;
    track.roundRect(512 - half, y - 19, half * 2, 39, 15);
    c.fillStyle = gradient(c, { x, y: y - 19 }, { x, y: y + 19 }, '#926442', '#52393a', '#282834');
    c.fill(track);
    stroke(c, track, '#c69964', 2);
    glow(c, x, y - 57, 108, '255,224,138', 0.37, 0.68);
    art.draw(c, q.sprite, x, y + 5, 0.432);
    if (p.picked !== undefined && !p.locked) {
      for (const sign of [-1, 1]) {
        c.save();
        c.translate(x + sign * 51, y - 61);
        c.scale(sign, 1);
        const arrow = new Path2D('M-8 -7L0 0L-8 7');
        stroke(c, arrow, '#0b2132', 7);
        stroke(c, arrow, color, 3);
        c.restore();
      }
    }
    if (p.started && !p.fits(i) && Math.abs(p.offset(i)) < 95) {
      c.save();
      const sign = Math.sign(p.offset(i));
      c.translate(x + sign * 68, y - 60);
      c.scale(sign, 1);
      const arrow = new Path2D('M-14 0H14M4 -9L14 0L4 9');
      stroke(c, arrow, '#0b2132', 10);
      stroke(c, arrow, color, 5);
      c.restore();
    }
  });
  // A foreshortened lens above a ribbed housing, aimed away from us.
  c.save();
  c.translate(512, 688);
  const body = new Path2D('M-53 -2Q-53 -15 0 -15Q53 -15 53 -2L36 20Q0 34 -36 20Z');
  c.fillStyle = gradient(c, { x: -53, y: 0 }, { x: 53, y: 0 }, '#102137', '#6d7574', '#273a4a', '#101f32');
  c.fill(body);
  stroke(c, body, '#0d1e2e', 4);
  for (let x = -27; x <= 27; x += 9)
    stroke(
      c,
      path(
        [
          { x, y: 8 },
          { x: x * 0.85, y: 20 },
        ],
        false
      ),
      '#0b1828',
      4
    );
  const lens = new Path2D();
  lens.ellipse(0, -5, 51, 11, 0, 0, Math.PI * 2);
  c.fillStyle = '#fffbdd';
  c.fill(lens);
  stroke(c, lens, '#95603b', 6);
  stroke(c, lens, '#ffdd82', 3);
  glow(c, 0, -6, 86, '255,228,121', 0.73, 0.35);
  c.restore();
  c.restore();
}
export function pairOutline(c: Brush, p: Trial) {
  contour(c, outlines(p.shadows), '#adffed', 5);
}
