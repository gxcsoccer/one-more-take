import { type States } from '../../sim/elements/states';
import { clamp, mix } from '../../sim/elements/lab';
import { dot, glow, type Brush, type Art } from './art';
import { ease } from './bench';
import { halo, liquidGlass, logger, probe, sequence } from './instruments';
import { thermalColor } from './paint';

export function changes(art: Art) {
  const { draw } = art;
  const glass = liquidGlass(art);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function conductor(c: Brush, p: States) {
    const { dock } = p.level;
    if (!p.contact) halo(c, dock.x, dock.y, 462, 41, p.grip?.part === 'bar');
    const { x, y } = p.link;
    const w = p.insulated ? 414 : 456;
    const left = x - 228;
    const ramp = c.createLinearGradient(left, 0, left + w, 0);
    const f = p.field;
    for (let i = 0; i < f.width; i++) {
      const t = f.temperature[f.at(i, 1)];
      ramp.addColorStop(i / (f.width - 1), thermalColor(t));
      if (!reduced.matches && i % 8 === 0 && t > 65)
        glow(c, left + (i * w) / f.width, y, 72, '255,151,52', 0.35 * clamp(t / 160), 0.73);
    }
    c.save();
    c.beginPath();
    c.roundRect(left, y - 17, w, 34, 7);
    c.fillStyle = '#d78049';
    c.fill();
    c.strokeStyle = '#412e2c';
    c.lineWidth = 3;
    c.stroke();
    c.globalAlpha = 0.77;
    c.fillStyle = ramp;
    c.fill();
    c.fillStyle = '#ffeab1ac';
    c.fillRect(left + 4, y - 15, w - 8, 3);
    c.fillStyle = '#9c412988';
    c.fillRect(left + 4, y + 12, w - 8, 4);
    c.restore();
  }
  function boiler(c: Brush, p: States) {
    const { tank, wheel } = p.level;
    const { x, y } = tank;
    const depth = 18 + p.water * 134;
    const surface = y - depth;
    const bubbles = clamp(p.power / 6);
    glass(c, 'tank', x, y, 1, p.water > 0 ? depth : 0, p.reading(), p.age, (b) => {
      if (bubbles < 0.01) return;
      for (let i = 0; i < 15; i++) {
        const phase = (p.age * (1.5 + 0.14 * (i % 3)) + i * 0.713) % 1;
        const bx = -119 + ((i * 37) % 222) + 5 * Math.sin(phase * 7 + i);
        const by = -mix(17, depth + 6, phase);
        draw(
          b,
          'bubble',
          bx,
          by,
          0.27 + 0.45 * phase,
          0.27 + 0.45 * phase,
          bubbles * (1 - ease((phase - 0.82) / 0.18))
        );
      }
    });
    const fall = ease((p.age - p.movedAt) / 0.63);
    if (p.stage === 0) {
      draw(c, 'target-band', x, y - 147, 1.63, 0.78);
      const left = x - 174;
      // A perforated shelf takes its colour from the end of the rod.
      c.save();
      const hot = p.contact ? p.field.temperature[p.field.width - 1] : 20;
      c.fillStyle = hot > 25 ? thermalColor(hot) : '#68808b';
      c.beginPath();
      c.roundRect(left, 394, 335, 17, 6);
      c.fill();
      c.strokeStyle = '#fae0b393';
      c.lineWidth = 2;
      c.stroke();
      for (let i = 0; i < 19; i++) dot(c, '#152c37', left + 13 + 17 * i, 403, 3);
      c.restore();
      const base = 393;
      if (p.ice > 0) {
        const top = base - 179 * p.ice;
        c.save();
        c.beginPath();
        c.rect(x - 98, top - 3, 196, base - top + 6);
        c.clip();
        draw(c, 'ice', x, top + 90, 0.89);
        draw(c, 'ice-face', x, top + 90, 0.89);
        c.restore();
      }
      if (p.water > 0) {
        draw(c, 'melt', x, base, 0.89 * Math.sqrt(p.water), 0.31);
        if (p.ice > 0 || p.progress < 0.55) {
          for (let j = 0; j < 5; j++) {
            const t = (p.age * 1.9 + j * 0.736) % 1;
            const size = 0.43 * ease(t * 6) * (1 - ease((t - 0.88) / 0.12)) * clamp(p.water * 7);
            draw(c, 'droplet', x - 97 + j * 47, mix(base, surface, t * t), size);
          }
        }
      }
      draw(c, 'float', x, surface + 3, 0.79);
      probe(c, art, { x: x + 60, y: base - 58 * p.ice }, p.reading(), 0.57);
    } else {
      // The lip of the boiler must meet both the rod and the water.
      c.save();
      c.lineJoin = 'round';
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(581, 401);
      c.lineTo(642, 401);
      c.lineTo(642, 538);
      c.strokeStyle = '#634038';
      c.lineWidth = 28;
      c.stroke();
      c.strokeStyle = p.contact ? thermalColor(p.field.temperature[p.field.width - 1]) : '#a0684a';
      c.lineWidth = 24;
      c.stroke();
      c.strokeStyle = '#ffd5a680';
      c.lineWidth = 3;
      c.stroke();
      c.restore();
      // A small sealed air pocket expands against a light piston.
      const pistonY = surface - 30 - 76 * p.lift;
      c.save();
      c.fillStyle = '#a1e7ff26';
      c.strokeStyle = '#b1f5fb88';
      c.lineWidth = 3;
      c.fillRect(x + 42, pistonY, 74, surface - pistonY);
      c.strokeRect(x + 42, pistonY, 74, surface - pistonY);
      for (let k = 0; k < 12; k++)
        dot(
          c,
          '#ddffffd9',
          x + 49 + ((k * 21) % 58),
          pistonY + (surface - pistonY) * (0.5 + 0.43 * Math.sin(k * 1.7 + p.age * 1.28)),
          2
        );
      c.restore();
      draw(c, 'float', x + 79, pistonY, 0.86);
      if (!reduced.matches && bubbles > 0) {
        for (let i = 0; i < 4; i++) {
          const u = (p.age / 0.9 + i * 0.25) % 1;
          const opacity = ease(u / 0.18) * (1 - ease((u - 0.34) / 0.66)) * 0.83 * bubbles;
          draw(c, 'steam', wheel.x - 26 + Math.sin(5 * u + i) * 25, surface - 60 * u, 1.04, 1.4, opacity);
        }
      }
      c.save();
      c.translate(wheel.x, wheel.y);
      c.rotate(p.angle);
      draw(c, 'wheel', 0, 0, fall);
      c.restore();
      probe(c, art, { x: x + 84, y: surface + 43 }, p.reading(), 0.47);
    }
  }
  function freeze(c: Brush, p: States) {
    const { mould, seat } = p.level;
    const { x, y } = mould;
    draw(c, 'cold-plate', x, y + 17, 1.49, 0.92);
    glass(c, 'mould', x, y, 1, 72 - 60 * p.vapour, p.reading(), p.age);
    if (p.vapour > 0.001) {
      for (let i = 0; i < 6; i++) {
        const u = (p.age * 1.26 + i * 0.35) % 1;
        draw(c, 'droplet', x - 116 + i * 45, y - 163 + 94 * u * u, 0.47, 0.47, ease(u * 4) * clamp(p.vapour * 18));
      }
    }
    const front = x + 154 - 308 * p.ice;
    if (p.ice > 0) {
      c.save();
      c.beginPath();
      c.rect(front - 2, y - 87, 312 * p.ice + 5, 98);
      c.clip();
      draw(c, 'ice-bridge', x, y);
      c.restore();
      if (p.ice < 1) {
        c.fillStyle = '#cdfafa';
        c.fillRect(front, y - 71, 2, 55);
      }
    }
    if (!p.insulated && p.contact) halo(c, seat.x, seat.y, 53, 184, p.grip?.part === 'mat');
    const mat = p.mat;
    c.save();
    c.translate(mat.x, mat.y);
    if (p.insulated || (p.grip?.part === 'mat' && mat.x > 523)) c.rotate(Math.PI / 2);
    draw(c, 'rubber-mat', 0, 0, 1, 1.27);
    c.restore();
    probe(c, art, { x: x + 43, y: y - 41 }, p.reading(), 0.32);
  }
  return (c: Brush, p: States) => {
    logger(c, art, p, -15, 111);
    sequence(c, art, ['float', 'wheel', 'ice-bridge'], p.won ? 3 : p.stage, 707);
    conductor(c, p);
    if (p.stage < 2) boiler(c, p);
    else freeze(c, p);
  };
}
