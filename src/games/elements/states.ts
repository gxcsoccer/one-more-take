import { type States } from '../../sim/elements/states';
import { smooth, clamp, mix } from '../../sim/elements/lab';
import { arc, dot, glow, type Brush, type Art } from './art';
import { halo, liquidGlass, logger, meter, sequence } from './instruments';
import { thermalColor } from './paint';

export function changes(art: Art) {
  const { draw } = art;
  const glass = liquidGlass(art);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function conductor(c: Brush, p: States) {
    const { dock } = p.level;
    if (!p.contact) halo(c, dock.x, dock.y, 462, 41, p.grip?.part === 'bar');
    const { x, y } = p.link;
    const w = p.insulated ? 431 : 456;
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
          bubbles * (1 - smooth((phase - 0.82) / 0.18))
        );
      }
    });
    const fall = smooth((p.age - p.movedAt) / 0.63);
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
            const size = 0.43 * smooth(t * 6) * (1 - smooth((t - 0.88) / 0.12)) * clamp(p.water * 7);
            draw(c, 'droplet', x - 97 + j * 47, mix(base, surface, t * t), size);
          }
        }
      }
      draw(c, 'float', x, surface + 3, 0.79);
      meter(c, art, p, p.gauges[0], p.reading(), 0.62, 1.06);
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
      if (!reduced.matches && bubbles > 0) {
        for (let i = 0; i < 4; i++) {
          const u = (p.age / 0.9 + i * 0.25) % 1;
          const opacity = smooth(u / 0.18) * (1 - smooth((u - 0.34) / 0.66)) * 0.83 * bubbles;
          draw(c, 'steam', wheel.x - 26 + Math.sin(5 * u + i) * 25, surface - 60 * u, 1.04, 1.4, opacity);
        }
      }
      c.save();
      c.translate(wheel.x, wheel.y);
      c.rotate(p.angle);
      draw(c, 'wheel', 0, 0, fall);
      c.restore();
      arc(c, wheel.x, wheel.y, 88, '#1131419c', 6);
      arc(c, wheel.x, wheel.y, 88, p.boiled ? '#a7ffb6' : '#ffdd71', 5, clamp(p.vapour / p.level.boilFraction));
      if (p.boiled) glow(c, wheel.x, wheel.y, 138, '255,194,50', 0.35);
      meter(c, art, p, p.gauges[0], p.reading(), 0.47, 1.07);
    }
  }
  function freeze(c: Brush, p: States) {
    const { mould, seat } = p.level;
    const { x, y } = mould;
    draw(c, 'cold-plate', x, y + 17 + 77 * (1 - smooth(p.freezer)), 1.49, 0.92);
    glass(c, 'mould', x, y, 1, 72 - 60 * p.vapour, p.reading(), p.age);
    if (p.vapour > 0.001) {
      for (let i = 0; i < 6; i++) {
        const u = (p.age * 1.26 + i * 0.35) % 1;
        draw(c, 'droplet', x - 116 + i * 45, y - 163 + 94 * u * u, 0.47, 0.47, smooth(u * 4) * clamp(p.vapour * 18));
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
    if (p.freezer === 1 && p.ice < 1) {
      for (let i = 0; i < 5; i++) {
        const px = x - 112 + i * 56;
        const phase = reduced.matches ? 0.69 : (p.age * 1.28 + i * 0.53) % 1;
        const strength = Math.sin(Math.PI * phase);
        const py = y - 54 + phase * 65;
        glow(c, px, py, 29, '255,145,32', strength * 0.99);
        dot(c, 'rgba(255,230,121,' + strength + ')', px, py, 4.7);
        c.beginPath();
        c.moveTo(px - 6, py + 2);
        c.lineTo(px, py + 9);
        c.lineTo(px + 6, py + 2);
        c.lineWidth = 2.8;
        c.strokeStyle = 'rgba(255,249,188,' + strength + ')';
        c.stroke();
      }
    }
    meter(c, art, p, p.gauges[0], p.reading(), 0.49, 1.07);
  }
  return (c: Brush, p: States) => {
    c.save();
    c.translate(-409, 68);
    c.scale(1.6, 1.76);
    logger(c, art, p, -15, 111);
    c.restore();
    sequence(c, art, ['float', 'wheel', 'ice-bridge'], p.won ? 3 : p.stage, 707);
    conductor(c, p);
    if (p.stage < 2) boiler(c, p);
    else freeze(c, p);
  };
}
