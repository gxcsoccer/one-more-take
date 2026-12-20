import { type Delivery, GAS, STONE, WATER } from '../../sim/elements/sort';
import { type Pose, gravity } from '../../sim/elements/pour';
import { below } from '../../sim/elements/geometry';
import { smooth, clamp, mix, type Point } from '../../sim/elements/lab';
import { arc, glow, dot, type Art, type Brush } from './art';
import type { pourGlass } from './pour';

export function sortBench(art: Art, glass: ReturnType<typeof pourGlass>) {
  const { draw } = art;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  function conveyor(c: Brush, p: Delivery) {
    const t = p.transition;
    const y = (x: number) => mix(p.level.floor, p.belt(x), t);
    const distance = p.travelling ? p.travelled : 0;
    for (let x = 62; x < 1032; x += 128) {
      c.save();
      c.translate(x, y(x) + 62);
      c.rotate(distance / 39);
      draw(c, 'roller');
      c.restore();
    }
    const a = art.images.belt;
    const z = a.naturalWidth / 96;
    const offset = distance % 96;
    // Tile in world coordinates. Only the short belt sections follow
    // the terrain. A container keeps its own rigid transform.
    for (let x = offset - 96; x < 1060; x += 6) {
      const u = Math.round((x - offset + 96) % 96);
      const j = Math.round(x);
      const slope = (y(j + 6) - y(j)) / 6;
      c.save();
      c.transform(1, slope, 0, 1, j, y(j) + 23);
      c.drawImage(a, u * z, 0, 6 * z, a.naturalHeight, 0, -33, 6.5, 66);
      c.restore();
    }
  }
  function dots(c: Brush, p: Delivery, q: Point, w: number, h: number, scatter = 0) {
    for (let n = 0; n < p.air; n++) {
      const u = ((0.5 + 0.754877666 * n) % 1) - 0.5,
        v = ((0.5 + 0.56984029 * n) % 1) - 0.5;
      const x = q.x + u * (w + 197 * scatter) + Math.sin(p.age * 2.2 + n) * 6;
      const y = q.y + v * h + Math.cos(n + p.age * 2.7) * 4 - scatter * (233 + 117 * (u + 0.5));
      draw(c, 'gas-speck', x, y, 1.3, 1.3, 1 - smooth((scatter - 0.41) / 0.54));
    }
  }
  function cargo(c: Brush, p: Delivery, i: number, q: Point, inspect = 0) {
    c.save();
    c.translate(q.x, q.y);
    if (i === STONE) {
      c.rotate(0.28 * inspect);
      draw(c, 'stone', 0, 0, 1.81);
    } else if (i === WATER) {
      const stretch = 1 + 0.28 * inspect;
      c.scale(stretch, 1 / stretch);
      const g = c.createLinearGradient(0, -56, 0, 56);
      g.addColorStop(0, '#99fbff');
      g.addColorStop(0.4, '#2ecbec');
      g.addColorStop(1, '#045faa');
      c.fillStyle = g;
      c.strokeStyle = '#e6ffff';
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(0, -60);
      c.bezierCurveTo(8, -29, 46, -4, 46, 12);
      c.bezierCurveTo(46, 72, -46, 72, -46, 12);
      c.bezierCurveTo(-46, -4, -8, -29, 0, -60);
      c.fill();
      c.stroke();
      arc(c, -6, 12, 27, '#ccffffba', 5, 0.19, 0.29);
    } else {
      dot(c, '#184654bd', 0, 0, 63);
      arc(c, 0, 0, 64, '#caf8ec', 3);
      dots(c, p, { x: 0, y: 0 }, 82 - 35 * inspect, 82 - 35 * inspect);
      draw(c, 'hatch', 0, -60, 0.52);
    }
    c.restore();
  }
  function carrier(c: Brush, p: Delivery, i: number, q: Pose, item: number, load: boolean) {
    const d = p.vessels[i],
      water = item === WATER ? (load ? p.retained : p.level.water) : 0;
    if (i === 1) glass(c, d, q, water);
    else {
      c.save();
      c.translate(q.x, q.y);
      if (water > 0) {
        const poly = below(d.outline(q.angle), d.line(water, q.angle));
        c.beginPath();
        for (const a of poly) c.lineTo(a.x, a.y);
        c.closePath();
        const g = c.createLinearGradient(0, -84, 0, 0);
        g.addColorStop(0, '#4ee4fb');
        g.addColorStop(1, '#0077cd');
        c.fillStyle = g;
        c.fill();
        c.strokeStyle = '#b7ffff';
        c.lineWidth = 1.5;
        c.stroke();
      }
      c.rotate(q.angle);
      if (item === STONE) draw(c, 'stone', clamp(31 * Math.sin(q.angle), -12, 12), -80, 2.3);
      if (item === GAS && (!load || !p.released)) dots(c, p, { x: 0, y: -85 }, 145, 94);
      draw(c, d.id);
      if (i === 2) draw(c, load && !p.sealed ? 'open' : 'hatch', 0, -162, 0.71);
      c.restore();
    }
    if (item === GAS && i === 1 && !p.released) dots(c, p, { x: q.x, y: q.y - 78 }, 107, 125);
  }
  return (c: Brush, p: Delivery) => {
    conveyor(c, p);
    const { docks, level } = p;
    const focus = typeof p.grip?.part === 'number' ? p.target(p.grip.point) : -1;
    for (const [i, rest] of level.supplies.entries()) {
      const complete = p.placed(i);
      // Make space for the results, even with the largest HUD. Each
      // delivered item remains visible in its own carrier on the rack
      // while the belt is in use, independent of the parked group.
      const move = p.won ? smooth((p.age - p.won.at) / 0.56) : 0;
      const q = { x: mix(rest.x, [548, 137, 343][i], move), y: rest.y };
      const seen = p.observedSites.has(i),
        since = p.age - p.inspectedAt[i];
      const inspect = p.inspectedAt[i] < 0 || reduce.matches ? 0 : Math.sin(Math.PI * clamp(since / 0.83));
      dot(c, '#163a4a65', q.x, q.y, 84);
      c.save();
      if (!seen && !p.won) c.setLineDash([9, 8]);
      arc(c, q.x, q.y, 85, seen ? '#a8ffc3' : '#fff1bf', p.grip?.part === i ? 5 : 2.3);
      c.restore();
      if (p.current !== i && p.active !== i) {
        if (complete < 0) cargo(c, p, i, q, inspect);
        else {
          c.save();
          c.translate(q.x, q.y + 43);
          c.scale(0.51, 0.51);
          carrier(c, p, complete, { x: 0, y: 0, angle: 0 }, i, false);
          c.restore();
        }
      }
      if (seen) {
        dot(c, '#16483a', q.x + 61, q.y - 58, 15);
        c.beginPath();
        c.moveTo(q.x + 53, q.y - 58);
        c.lineTo(q.x + 60, q.y - 51);
        c.lineTo(q.x + 70, q.y - 65);
        c.strokeStyle = '#a8ffc3';
        c.lineWidth = 3;
        c.stroke();
      }
    }
    c.save();
    c.globalAlpha *= p.parked;
    for (let i = 0; i < 3; i++) {
      if (p.bay === i) continue;
      const q = p.home(i);
      if (i === focus) glow(c, q.x, q.y - 61, 162, '255,221,111', 0.38);
      carrier(c, p, i, q, docks[i] === p.active ? -1 : docks[i], false);
    }
    c.restore();
    if (p.travelling) {
      carrier(c, p, p.bay, p.pose(), p.current, true);
      if (p.current === GAS && p.released && p.escapeOrigin)
        dots(
          c,
          p,
          p.escapeOrigin,
          p.bay === 1 ? 107 : 145,
          p.bay === 1 ? 125 : 94,
          clamp((p.age - p.beganLeak) / 1.24)
        );
      c.save();
      c.lineCap = 'round';
      let previous: Point | undefined;
      let last = -1;
      for (const a of p.leaks) {
        const u = p.age - a.start;
        const y = a.source.y + gravity * u * u * 0.5;
        const x = a.source.x + a.vx * u;
        const r = clamp(Math.sqrt(a.amount) * 5, 2, 9);
        if (previous && a.start - last < 0.026) {
          c.beginPath();
          c.moveTo(previous.x, previous.y);
          c.lineTo(x, y);
          c.lineWidth = r * 1.92;
          c.strokeStyle = '#3ad9f2';
          c.stroke();
        }
        previous = { x, y };
        last = a.start;
        dot(c, '#3ad9f2', x, y, r);
        dot(c, '#c5ffff', x - 1.5, y - 2, 2);
      }
      c.restore();
      if (p.leaks.length && !reduce.matches) {
        const a = p.leaks[p.leaks.length - 1],
          t = clamp((p.age - a.start) / 0.22);
        draw(c, 'ripple', a.source.x, a.source.y, 0.18 + t * 0.28, 0.43, 1 - t);
      }
    }
    if (p.active !== -1) {
      const q = p.grip!.point;
      glow(c, q.x, q.y, 112, '255,235,144', 0.35);
      cargo(c, p, p.active, q);
    }
  };
}
