import { arc, dot, glow, type Brush } from '../../kit/sprites';
import type { Trial } from '../../sim/light/trial';
import type { Cast } from '../../sim/light/optics';
import { pairScale } from '../../sim/light/rail';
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
  if (p.picked !== undefined) {
    const goals = outlines(p.target);
    if (!p.matched) c.setLineDash([10, 9]);
    contour(c, goals, '#74492fcb', 7);
    contour(c, goals, p.matched ? '#9affdf' : '#fffbdc', 3.5);
  }
  c.restore();
  const cone = path([
    { x: 155, y: 510 },
    { x: 470, y: 391 },
    { x: 735, y: 645 },
  ]);
  c.fillStyle = gradient(c, { x: 155, y: 510 }, { x: 735, y: 510 }, '#fff0a693', '#ffe08847', '#ffe18400');
  c.fill(cone);
  glow(c, 155, 510, 124, '255,198,97', 0.62);
  art.draw(c, 'lamp', 155, 510, 0.8);
  if (p.held > 0 && !p.result) {
    dot(c, '#142a40', 888, 200, 34);
    arc(c, 888, 200, 26, '#ffdf7b', 5, p.held);
  }
  p.frame.pieces.forEach((q, i) => {
    const x = 512 + pairScale * q.z,
      y = i ? 639 : 494;
    const color = i ? '#99f3de' : '#ffe081';
    const track = new Path2D();
    track.roundRect(304, y - 19, 416, 39, 15);
    c.fillStyle = gradient(c, { x, y: y - 19 }, { x, y: y + 19 }, '#926442', '#52393a', '#282834');
    c.fill(track);
    stroke(c, track, '#c69964', 2);
    glow(c, x, y - 57, 108, '255,224,138', 0.37, 0.68);
    art.draw(c, q.sprite, x, y + 5, 0.432);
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
  c.restore();
}
export function pairOutline(c: Brush, p: Trial) {
  contour(c, outlines(p.shadows), '#adffed', 5);
}
