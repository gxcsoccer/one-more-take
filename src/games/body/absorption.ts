import { bloodSpeed, type Intestine, type Particle } from '../../sim/body/absorption';
import { along, offset } from '../../sim/body/paths';
import { between, ease, mix, point } from '../../sim/body';
import { arc, dot, glow, layer, number, path, type Art, type Brush } from './art';

export function intestine(art: Art) {
  const { kit, draw, reduce } = art;
  const base = point(kit.assets['small-intestine'].place!);
  const vessels = point(kit.assets.vessels.place!);
  const digit = point(kit.assets.count.digits!),
    icon = point(kit.assets.count.icon!);
  let buffer: Brush | undefined;
  function particle(c: Brush, p: Intestine, q: Particle, size: number, alpha = 1) {
    if (alpha <= 0) return;
    c.save();
    c.globalAlpha *= alpha;
    const { x, y } = q.pos;
    glow(c, x, y, p.water ? 39 : 32, p.water ? '51,198,253' : '255,202,56', 0.56);
    if (p.water) draw(c, 'water', x, y, 1.04 * size);
    else draw(c, 'nutrient', x, y, 1.19 * size);
    c.restore();
  }
  function transfer(c: Brush, p: Intestine, q: Particle) {
    const pass = q.pass!;
    const { goal, at, from } = pass,
      t = p.age - at;
    const stream = goal.track;
    const stroke = p.water ? '#75eeff' : '#ffe777';
    const fading = stream
      ? 1 - ease((goal.point.s + (t - 0.16) * bloodSpeed - stream.length + 36) / 36)
      : 1 - ease((t - 0.8) / 0.32);
    if (fading <= 0) return;
    if (!reduce.matches && t < 0.38) {
      c.save();
      c.globalAlpha = 1 - ease((t - 0.16) / 0.22);
      path(c, [from, q.pos], p.water ? '#35bee87a' : '#ffbe1e7a', 10);
      path(c, [from, q.pos], stroke + 'dd', 3.2);
      c.restore();
    }
    if (t >= 0.16 && t < 0.48) {
      const a = ease((t - 0.16) / 0.32);
      c.save();
      c.globalAlpha = 1 - a;
      arc(c, goal.point.x, goal.point.y, 23 + 7 * a, stroke, 2.5);
      c.restore();
    }
    particle(c, p, q, 1 - ease((t - 0.16) / 0.13) * 0.26, fading);
  }
  function circulation(c: Brush, p: Intestine) {
    draw(c, 'vessels', vessels.x, vessels.y);
    for (const stream of p.blood) {
      for (let s = (p.age * bloodSpeed) % 42; s < stream.length; s += 42) {
        const a = stream.at(s);
        c.save();
        c.translate(a.x, a.y);
        c.rotate(Math.atan2(a.dy, a.dx));
        draw(c, 'blood-cell', 0, 0, 0.92, 0.92, 0.89);
        c.restore();
      }
    }
    for (const q of p.particles) if (q.pass?.entered) transfer(c, p, q);
  }
  function lumen(c: Brush, p: Intestine) {
    const { origin, zoom } = p.level;
    if (p.water) draw(c, 'colon', origin.x, origin.y, zoom);
    else draw(c, 'small-intestine', base.x, base.y);
    const a = (buffer ??= layer(1540, 1392));
    a.setTransform(2, 0, 0, 2, -476, -114);
    a.clearRect(238, 57, 770, 696);
    const wetness = 1 - p.count / p.total;
    for (const [i, q] of p.particles.entries()) {
      const t = mix(q.s, p.tube.length, p.flush);
      if (t >= p.tube.length) continue;
      const cen = p.tube.at(t),
        angle = Math.atan2(cen.dy, cen.dx);
      const size = 1 - ease((t - p.tube.length + 42) / 42);
      const centre = offset(cen, 4 * Math.sin(i * 5 + t * 0.02));
      a.save();
      a.translate(centre.x, centre.y);
      a.rotate(angle);
      if (p.water) {
        const dry = q.pass?.entered ? ease((p.age - q.pass.at - 0.16) / 0.42) : 0;
        const portion = (0.72 + 0.28 * wetness) * (1 - 0.27 * dry);
        draw(a, 'residue', 0, 0, portion * size, portion * size);
        for (let j = 0; j < 5; j++) {
          const x = (j - 2) * 16 * portion,
            y = Math.sin(j * 2 + i) * 12 * portion;
          dot(a, dry ? '#75442c95' : '#fff1c68d', x, y, 2.3 * size);
        }
        if (!dry) glow(a, 0, 0, 47, '106,212,248', 0.14 * wetness);
      } else {
        const scale = 0.56 + 0.19 * Math.sin(i * 7 + 1) + 0.09 * wetness;
        draw(a, 'mash', 0, 0, scale * size, scale * size, 0.88);
        for (let j = 0; j < 5; j++) {
          const x = Math.sin(j * 13.1 + i * 59) * 65,
            y = 15 * Math.cos(j * 31 + i * 7);
          dot(a, '#ffdb7a9a', x, y, size * (1.7 + j * 0.25));
        }
      }
      a.restore();
      if (!p.water && !q.pass && !q.missed && q !== p.taken && !q.back) {
        // A fresh meal releases nutrients as the last pieces break down.
        const u = ease((p.age - i * 0.065) / 0.65);
        const pos = between(centre, p.ending ? offset(cen, 18) : q.pos, u);
        particle(a, p, { ...q, pos }, 0.5 + 0.5 * u, size * (0.53 + 0.47 * u));
      }
    }
    a.save();
    a.globalCompositeOperation = 'destination-in';
    if (p.water) draw(a, 'colon-mask', origin.x, origin.y, zoom);
    else draw(a, 'lumen-mask', base.x, base.y);
    a.restore();
    c.drawImage(a.canvas, 238, 57, 770, 696);
    // The artwork tapers at the bends. Let a droplet's glow reach the
    // lining while keeping the residue itself under the colon mask.
    if (p.water && !p.ending)
      for (const q of p.available) {
        if (q !== p.taken && !q.back) particle(c, p, q, 1, 1 - ease((q.s - p.tube.length + 30) / 30));
      }
    if (p.water && p.ending && p.flush < 1) {
      const u = p.flush;
      const tail = along(p.exit, 57 * u);
      draw(c, 'residue', tail.x, tail.y, 0.54, 0.64, Math.sin(u * Math.PI));
    }
  }
  function cue(c: Brush, p: Intestine) {
    if (p.ending) return;
    const held = p.taken;
    const q = held ?? p.available.find((a) => !a.back);
    if (q) {
      const aim = q.goal.point;
      const t = reduce.matches ? 0.42 : (p.age * 0.75) % 1;
      if (held || p.idle > 3 || !p.started) {
        c.save();
        const col = p.water ? '#85efff' : '#ffe779';
        c.globalAlpha = held ? 0.97 : 0.75;
        for (let i = 0; i < 4; i++) {
          const f = (i + t) / 4,
            u = between(held ? q.centre : q.pos, aim, f);
          dot(c, col, u.x, u.y, 1.4 + 2.3 * Math.sin(f * Math.PI));
        }
        arc(c, aim.x, aim.y, 15 + t * 9, col, 2.1);
        c.restore();
      }
    }
    if (p.ready) {
      const q = along(p.exit, p.water ? 39 : 37);
      c.save();
      c.translate(q.x, q.y);
      c.rotate(Math.atan2(p.exit.dy, p.exit.dx));
      glow(c, 0, 0, 46, '255,218,99', 0.32);
      dot(c, '#112d3c', 0, 0, 23);
      arc(c, 0, 0, 23, '#ffdd83', 2.3);
      path(
        c,
        [
          { x: -11, y: 0 },
          { x: 10, y: 0 },
        ],
        '#ffdd83',
        3.2
      );
      path(
        c,
        [
          { x: 2, y: -9 },
          { x: 11, y: 0 },
          { x: 2, y: 9 },
        ],
        '#ffdd83',
        3.2
      );
      c.restore();
    }
  }
  function counter(c: Brush, p: Intestine) {
    const x = 861,
      y = 39;
    draw(c, 'count', x, y);
    const u = ease((p.age - p.lastEntry) / 0.45);
    const k = 1 + (reduce.matches ? 0 : Math.sin(Math.PI * u) * 0.33);
    if (p.water) draw(c, 'water', x + icon.x, y + icon.y, 0.68 * k);
    else draw(c, 'nutrient', x + icon.x, y + icon.y, k);
    number(c, p.count, x + digit.x, y + digit.y);
    for (let i = 0; i < p.total; i++) {
      const at = x - 81 - (p.total - i - 1) * 20;
      if (i < p.count) dot(c, p.water ? '#73eaff' : '#ffdc68', at, y, 5.6);
      arc(c, at, y, 6.5, i + 1 === p.level.needed ? '#ffe796' : '#c7ebdb86', i + 1 === p.level.needed ? 2.4 : 1.45);
    }
  }
  return (c: Brush, p: Intestine) => {
    if (!p.water) circulation(c, p);
    lumen(c, p);
    cue(c, p);
    for (const q of p.particles) {
      if (q.pass) {
        if (p.water || !q.pass.entered) transfer(c, p, q);
      } else if (q === p.taken || q.back) particle(c, p, q, 1.17);
    }
    counter(c, p);
  };
}
