import { materials, densities } from '../../sim/light/cards';
import type { Control } from './control';
import { dot, glow, type Brush } from '../../kit/sprites';
import { clamp, ease, width, height, type Cast, type Frame, type Piece, type Source } from '../../sim/light/optics';
import type { Trial } from '../../sim/light/trial';
import { distance, type Point } from '../../sim/beam';
import { at, gradient, path, stroke, type Art } from './art';
import { reduced, shake } from './feedback';

const mote = Array.from({ length: 310 }, (_, i) => ({
  u: ((i * 71) % 311) / 311,
  v: ((i * 169) % 337) / 337,
  r: 0.27 + 1.29 * (((i * 37) % 61) / 61) ** 3,
}));

export const source = (l: Source) => at(l.d, l.z, l.h);
const shadowPoints = (f: Frame, t: Cast) => t.shadow.map((q) => at(f.screen, q.x, Math.max(0, q.y)));
function shade(c: Brush, a: Point, w: number, h: number) {
  c.save();
  c.translate(a.x, a.y);
  c.scale(1, h / w);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, w);
  g.addColorStop(0, '#040e1fee');
  g.addColorStop(1, '#050c1f00');
  c.fillStyle = g;
  c.fillRect(-w, -w, 2 * w, 2 * w);
  c.restore();
}

export function lamp(c: Brush, art: Art, l: Point, held: number, s = 1) {
  art.draw(c, 'lamp', l.x, l.y, s);
  c.save();
  c.globalCompositeOperation = 'screen';
  art.draw(c, 'aureole', l.x + 5 * s, l.y, s, 0.89 * s);
  c.restore();
  glow(c, l.x + 14, l.y, 201, '255,245,164', 0.49, 76 / 201);
  if (held && !reduced.matches) glow(c, l.x - 40 * s, l.y + 145 * s, 91, '255,220,129', 0.36 * held);
}

// Endpoints and the intercepts on the card are projected by the same
// affine camera. The two lit edge rays therefore stay straight in motion.
function rays(f: Frame, s: Cast, i: number) {
  const points = s.rays ?? s.shape.map((through, j) => ({ through, d: f.pieces[i].d, end: s.shadow[j] }));
  return points.map(({ d, through, end }) => ({
    point: at(d, through.x, through.y),
    wall: at(f.screen, end.x, end.y),
    end,
  }));
}
function trace(c: Brush, p: Trial, control: Control) {
  if (!control.rays) return;
  const f = p.frame,
    l = source(f.lamp);
  for (const [i, s] of p.shadows.entries()) {
    if (control.drag && f.pieces.length > 1 && control.drag.index !== i) continue;
    const pts = rays(f, s, i);
    for (const dir of [-1, 1]) {
      const best = pts.reduce((a, b) => {
        const dx = (a.end.x - b.end.x) * dir;
        return dx > 1e-6 || (Math.abs(dx) < 1e-6 && a.end.y > b.end.y) ? a : b;
      });
      const q = best.end;
      if (q.y < 0 || q.y > height || Math.abs(q.x) > width / 2) continue;
      c.save();
      c.globalAlpha = control.rays * s.opacity;
      const line = path([l, best.wall], false);
      stroke(c, line, '#72401169', 3.8);
      stroke(c, line, '#fff6bde3', 1.55);
      dot(c, '#ffe6a8', best.point.x, best.point.y, 3.15);
      dot(c, '#fffede', best.wall.x, best.wall.y, 3.6);
      c.restore();
    }
  }
}
function cone(c: Brush, f: Frame, shadows: Cast[], t: number) {
  const l = source(f.lamp),
    w = at(f.screen),
    a = at(f.screen, -136, 378),
    b = at(f.screen, 159),
    m = at(f.screen, 70);
  const beam = path([l, a, at(f.screen, 145, 380), b, m, at(f.pieces[0].d, -49)]);
  c.save();
  c.clip(beam);
  c.fillStyle = gradient(c, l, { x: w.x, y: w.y - 132 }, '#fff5bb9d', '#ffde8158', '#ffca632e');
  c.fill(beam);
  glow(c, l.x + 97, l.y - 8, 266, '255,184,75', 0.55, 0.52);
  for (let i = 0; i < 16; i++) {
    const y = w.y - 370 + ((127 * i) % 421);
    c.fillStyle = 'rgba(255,236,148,' + (0.018 + (i % 7) * 0.006) + ')';
    c.fill(path([l, { x: w.x + 165, y }, { x: w.x + 165, y: y + 4 + (i % 6) * 4 }]));
  }
  const masks: Path2D[] = [];
  shadows.forEach((s, i) => {
    const pts = rays(f, s, i);
    const angle = (q: Point) => Math.atan2(q.y - l.y, q.x - l.x);
    const top = pts.reduce((a, b) => (angle(a.point) < angle(b.point) ? a : b));
    const bottom = pts.reduce((a, b) => (angle(a.point) > angle(b.point) ? a : b));
    const end = bottom.end.y < 0 ? at(f.screen, bottom.end.x) : bottom.wall;
    // An edge-on disc is a thin strip in the direction of the light.
    // A quadrilateral joining its upper and lower extremes would look
    // like a broad opaque wedge despite the narrow image on the screen.
    if (Math.cos(f.pieces[i].yaw ?? 0) < 0.15) return;
    const dark = path([bottom.point, top.point, top.wall, end]);
    c.save();
    c.globalAlpha = s.opacity;
    c.fillStyle = gradient(c, top.point, end, '#102132be', '#142438de');
    c.fill(dark);
    stroke(c, path([l, top.wall], false), '#fff2a9a8', 1.35);
    c.restore();
    if (s.opacity > 0.9) masks.push(dark);
  });
  for (const dark of masks) {
    const light = new Path2D();
    light.rect(-500, -500, 2200, 1800);
    light.addPath(dark);
    c.clip(light, 'evenodd');
  }
  if (!reduced.matches)
    for (const { u, v, r } of mote) {
      const x = 108 + 788 * u,
        y = 125 + ((v * 477 + t * (3 + u * 4)) % 477);
      dot(c, r > 1 ? '#fff8b898' : '#fff4b475', x, y, r);
    }
  c.restore();
  stroke(c, path([l, a], false), '#ffed9775', 1.14);
  shadows.forEach((s, i) => {
    if (s.shape[0].y !== 0) return;
    const obj = s.shape.map((q) => at(f.pieces[i].d, q.x, q.y)),
      wall = shadowPoints(f, s);
    c.save();
    c.globalAlpha = s.opacity;
    c.fillStyle = '#061323ab';
    c.fill(path([obj[0], wall[0], wall[wall.length - 1], obj[obj.length - 1]]));
    c.restore();
  });
}

// Give every face the same winding; the projected side strips form one
// solid path with the card, including the inside walls of a concave fork.
function face(f: Frame, s: Cast) {
  const union = new Path2D();
  for (const vertices of s.facets ?? [s.shadow]) {
    const points = vertices.map((q) => at(f.screen, q.x, Math.max(0, q.y)));
    const area = points.reduce(
      (a, q, i) => a + q.x * points[(i + 1) % points.length].y - q.y * points[(i + 1) % points.length].x,
      0
    );
    union.addPath(path(area < 0 ? points.reverse() : points));
  }
  return union;
}
function nearEdge(c: Brush, p: Trial, target: Cast, current: Cast) {
  if (p.matched || p.score < 0.41 || p.material || p.stage.axis === 'turn') return;
  const side = (a: Cast) => a.shadow.reduce((s, v) => s + v.x, 0) / a.shadow.length;
  const dir = Math.sign(side(target) - side(current));
  const pts = target.shadow;
  c.save();
  c.lineCap = 'round';
  c.globalAlpha = 0.72 + 0.27 * Math.sin(p.age * 7);
  for (let i = 0; i < pts.length; i++) {
    const a = pts[i],
      b = pts[(i + 1) % pts.length];
    if (p.measuring ? Math.min(a.y, b.y) < p.wanted - 2 : Math.sign((a.x + b.x) / 2 - side(target)) !== dir) continue;
    const edge = path(
      [a, b].map((v) => at(p.frame.screen, v.x, Math.max(0, v.y))),
      false
    );
    stroke(c, edge, '#ffac3da3', 9);
    stroke(c, edge, '#fffca4', 3);
  }
  c.restore();
}

function screen(c: Brush, art: Art, p: Trial) {
  const f = p.frame,
    w = at(f.screen),
    { x, y } = w;
  // The sprite includes a seven-unit bottom lip. The active plane
  // uses the identical 0..height rectangle sampled by expose().
  art.draw(c, 'screen', x, y + 7);
  const half = width / 2;
  c.save();
  c.clip(path([at(f.screen, -half, height), at(f.screen, half, height), at(f.screen, half), at(f.screen, -half)]));
  c.fillStyle = gradient(c, at(f.screen, -150, 396), w, '#777c79', '#baab7c', '#ba9961');
  c.fillRect(x - 167, y - 456, 336, 504);
  glow(c, x - 35, y - 177, 320, '255,224,148', 0.83, 1.06);
  glow(c, x + 8, y - 202, 234, '255,245,166', 0.52);
  for (let j = -144; j < 158; j += 24)
    stroke(c, path([at(f.screen, j, 410), at(f.screen, j)], false), '#7d633222', 0.6);
  for (let j = 0; j < 15; j++)
    stroke(c, path([at(f.screen, -158, j * 28), at(f.screen, 158, j * 28)], false), '#71583b21', 0.67);
  const shown = clamp(p.held);
  const ink = gradient(c, at(f.screen, 0, 302), w, '#203346', '#14263c', '#0e1c31');
  const actual = p.shadows.map((s) => face(f, s));
  const both = p.stage.axis === 'pair';
  // The disc and arch are fully opaque. Paint the union in one pass so
  // neither its colour nor the match highlight doubles at the overlap.
  const union = (paths: Path2D[]) => {
    const out = new Path2D();
    for (const item of paths) out.addPath(item);
    return out;
  };
  const targets = p.target.map((t) => face(f, t));
  const masks = both ? [union(actual)] : actual;
  const goals = both ? [union(targets)] : targets;
  masks.forEach((solid, i) => {
    const s = p.shadows[i],
      clear = p.material && s.opacity <= densities[2] + 0.005;
    c.save();
    c.globalAlpha = both ? 1 : s.opacity;
    c.shadowBlur = s.blur * Math.abs(c.getTransform().a) * 2;
    c.shadowColor = '#16263a38';
    c.fillStyle = ink;
    c.fill(solid);
    if (clear) {
      c.clip(solid);
      c.globalAlpha = 0.33;
      stroke(c, solid, '#273747', 11);
    }
    c.restore();
    c.save();
    c.clip(goals[i]);
    c.fillStyle = '#ffea8110';
    c.fill(goals[i]);
    c.clip(solid);
    c.globalAlpha = p.material ? s.opacity : 1;
    c.fillStyle = shown
      ? 'rgba(255,191,88,' + (0.08 + 0.21 * shown) + ')'
      : 'rgba(93,205,191,' + (0.115 + 0.08 * ease(p.lit)) + ')';
    c.fill(goals[i]);
    c.restore();
  });
  p.target.forEach((target, i) => {
    const poly = shadowPoints(f, target),
      outline = path(poly);
    c.save();
    if (both) {
      // Hide each outline wherever it would cross the other silhouette.
      const outside = new Path2D();
      outside.rect(x - 200, y - 490, 400, 600);
      outside.addPath(targets[1 - i]);
      c.clip(outside, 'evenodd');
    }
    c.lineJoin = 'round';
    c.setLineDash([9, 9]);
    stroke(c, outline, '#75472fba', 5.7);
    stroke(c, outline, '#fffed7', 3.4);
    c.setLineDash([]);
    nearEdge(c, p, target, p.shadows[i]);
    if (shown > 0) {
      const length = poly.reduce((n, q, i) => n + distance(q, poly[(i + 1) % poly.length]), 0);
      c.globalAlpha = ease(p.lit);
      c.setLineDash([length * shown, length + 4]);
      c.lineCap = 'round';
      stroke(c, outline, '#3a503d', 8);
      stroke(c, outline, '#ffe47a', 5);
    }
    c.restore();
  });
  c.restore();
}

function piece(c: Brush, art: Art, q: Piece) {
  const foot = at(q.d, q.z);
  if (q.sprite.startsWith('cut-')) {
    const w = Math.cos(q.yaw ?? 0);
    art.draw(c, 'stand', foot.x, foot.y, q.scale, q.scale + (q.lift ?? 0) / 100, 0.7);
    foot.y -= q.lift ?? 0;
    if (w < 0.17) art.draw(c, 'cut-edge', foot.x, foot.y, q.scale, q.scale);
    if (w > 0.04) art.draw(c, q.sprite, foot.x, foot.y, q.scale * w, q.scale);
  } else {
    const family = q.sprite.split('-')[0];
    if (art.images[family + '-frost']) {
      const group = q.opacity <= densities[1] ? 1 : 0;
      const u = clamp((q.opacity - densities[group + 1]) / (densities[group] - densities[group + 1]));
      art.draw(c, family + '-' + materials[group + 1], foot.x, foot.y, q.scale, q.scale, 1 - u);
      art.draw(c, family + '-' + materials[group], foot.x, foot.y, q.scale, q.scale, u);
    } else art.draw(c, q.sprite, foot.x, foot.y, q.scale);
    glow(c, foot.x - 35 * q.scale, foot.y - 111 * q.scale, 16 * q.scale, '255,193,78', 0.23, 9);
  }
}
function preview(c: Brush, art: Art, p: Trial) {
  c.save();
  c.translate(802, 631);
  c.scale(0.43, 0.43);
  c.fillStyle = '#ffe7a9';
  c.strokeStyle = '#efb973';
  c.lineWidth = 4;
  const plate = new Path2D();
  plate.roundRect(-159, -108, 318, 216, 18);
  c.fill(plate);
  c.stroke(plate);
  c.clip(plate);
  for (const target of p.target) {
    c.fillStyle = '#122339';
    c.globalAlpha = target.opacity;
    const sample = path(target.shadow.map((q) => ({ x: q.x, y: 98 - 0.79 * Math.max(0, q.y) })));
    c.fill(sample);
    if (target.opacity <= densities[2] + 0.005) {
      c.globalAlpha = 0.82;
      stroke(c, sample, '#664f3c', 4.7);
    }
  }
  c.restore();
  art.draw(c, 'join', 802, 568, 0.57);
}

export function projector(c: Brush, art: Art, p: Trial, control: Control) {
  const f = p.frame,
    l = source(f.lamp),
    grip = control.grip;
  shade(c, at(f.screen), 211, 52);
  for (const q of f.pieces) shade(c, at(q.d, q.z), 105, 21);
  const scale = f.lamp.size ?? f.lamp.h / 145;
  const base = at(f.lamp.d, f.lamp.z);
  shade(c, { x: base.x - 42 * scale, y: base.y + 8 }, 176 * scale, 42 * scale);
  const axis = p.stage.axis;
  const rail = (lo: number, hi: number, z = 0, dx = 0) => {
    const q = at((lo + hi) / 2, z);
    c.save();
    c.translate(q.x + dx, q.y);
    c.rotate(-Math.atan(0.104) - Math.atan(0.285));
    const s = (hi - lo + 41) / 368;
    art.draw(c, 'rail', 0, 0, s);
    c.restore();
  };
  if (axis === 'slide') art.draw(c, 'rail', 169, 595, 0.86, 0.91);
  else if (axis === 'lamp') rail(...p.stage.range, 0, -40 * scale);
  else if (axis === 'distance') rail(...p.stage.range);
  else if (axis === 'pair') f.pieces.forEach((q, i) => rail(...(i ? p.stage.second! : p.stage.range), q.z));
  cone(c, f, p.shadows, p.age);
  const wobble = shake(control.warning, p.age);
  c.save();
  if (wobble && control.warning!.point.x > at(f.screen).x - 160) c.translate(wobble, 0);
  screen(c, art, p);
  c.restore();
  for (const q of f.pieces) {
    c.save();
    if (wobble && Math.abs(control.warning!.point.x - at(q.d, q.z).x) < 83) c.translate(wobble, 0);
    piece(c, art, q);
    c.restore();
  }
  if (p.measuring) measure(c, art, p);
  if (p.material && !p.result) preview(c, art, p);
  trace(c, p, control);
  if (grip && !reduced.matches && axis === 'distance') {
    const q = control.drag?.index ? at(f.screen, 0, 16) : at(f.pieces[0].d, 0, 8);
    glow(c, q.x, q.y, 79, '255,220,129', 0.36 * grip);
  }
  if (f.lamp.size) {
    const x = l.x - 40 * scale;
    const bar = path(
      [
        { x, y: l.y + 132 * scale },
        { x, y: base.y },
      ],
      false
    );
    stroke(c, bar, '#092033', 14);
    stroke(c, bar, '#748d8d', 8);
    c.fillStyle = '#39586a';
    c.fillRect(x - 25, base.y - 3, 50, 7);
  }
  c.save();
  if (wobble && distance(control.warning!.point, l) < 171) c.translate(wobble, 0);
  lamp(c, art, l, axis === 'lamp' || axis === 'slide' || axis === 'rise' ? grip : 0, scale);
  c.restore();
}

function measure(c: Brush, art: Art, p: Trial) {
  const wall = p.frame.screen,
    q = at(wall, -142, 0);
  c.save();
  art.draw(c, 'ruler', q.x, q.y, 0.72, 1.14);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = '600 19px ui-rounded,system-ui,sans-serif';
  for (const [n, side] of [
    [p.height, -1],
    [p.wanted, 1],
  ]) {
    const a = at(wall, side * 92, n),
      b = at(wall, side * 23, n);
    const x = a.x + side * 7,
      y = a.y;
    c.save();
    if (side === 1) c.setLineDash([6, 5]);
    const line = path([b, { x, y }], false);
    stroke(c, line, '#122639ab', 4);
    stroke(c, line, side === 1 ? '#fff6ca' : '#a0efde', 1.8);
    c.restore();
    art.draw(c, 'measure-tag', x, y, 1.02, 0.82);
    c.fillStyle = side === 1 ? '#fff1ae' : '#affeea';
    c.fillText(n + ' cm', x, y - 1);
    if (side === 1) {
      c.save();
      c.setLineDash([4, 4]);
      const tag = new Path2D();
      tag.roundRect(x - 46, y - 20, 92, 40, 8);
      stroke(c, tag, '#fff6d8', 1.7);
      c.restore();
    }
  }
  c.restore();
}
