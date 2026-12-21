import { type States } from '../../sim/elements/states';
import { smooth, clamp, mix } from '../../sim/elements/lab';
import { arc, dot, glow, layer, type Brush, type Art } from './art';
import { halo, liquidGlass, logger, degrees, number, sequence, advanceButton, liftCue } from './instruments';
import { thermalColor } from './paint';

export function changes(art: Art) {
  const { draw } = art;
  const glass = liquidGlass(art);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  function conductor(c: Brush, p: States) {
    const { dock } = p.level;
    if (!p.contact) halo(c, dock.x, dock.y, 462, 41, p.grip?.part === 'bar');
    const { x, y } = p.link;
    if (p.contact && p.stage < 2 && p.boost > 0) glow(c, p.spark.x, 395, 135, '255,174,67', 0.32 * p.boost, 0.72);
    const w = p.insulated ? 431 : 456;
    const left = x - 228;
    const ramp = c.createLinearGradient(left, 0, left + w, 0);
    const f = p.field;
    for (let i = 0; i < f.width; i++) {
      const t = f.temperature[f.at(i, 1)];
      ramp.addColorStop(i / (f.width - 1), thermalColor(t));
      if (!reduced.matches && i % 2 === 0 && t > 65)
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
    const hot = f.temperature[0];
    degrees(c, x - (p.contact ? 124 : 180), y - (p.contact ? 52 : 41), hot);
    degrees(c, x + (p.contact ? 104 : 174), y - (p.contact ? 52 : 41), f.temperature[f.width - 1]);
  }
  function boiler(c: Brush, p: States) {
    const { tank, wheel } = p.level;
    const { x, y } = tank;
    const depth = p.water === 0 ? 10 : 18 + p.water * 134;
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
        if (p.ice > 0) {
          for (let j = 0; j < 5; j++) {
            const t = (p.age * 1.9 + j * 0.736) % 1;
            const size = 0.43 * smooth(t * 6) * (1 - smooth((t - 0.88) / 0.12)) * clamp(p.water * 7);
            draw(c, 'droplet', x - 97 + j * 47, mix(base, surface, t * t), size);
          }
        }
      }
      draw(c, 'float', x, surface + 3, 0.79);
      degrees(c, 916, 332, p.reading());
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
      degrees(c, 889, 341, p.reading());
      // The reserve is a real level on the tank, at the same height
      // as the moving water surface when 60% is left.
      const mark = y - 18 - p.reserve * 1.34;
      c.save();
      c.strokeStyle = '#feeda9';
      c.beginPath();
      c.moveTo(x + 89, mark);
      c.lineTo(x + 150, mark);
      c.lineWidth = 3;
      c.stroke();
      number(c, x + 191, mark, p.reserve, 24, '#fff0b1', '%');
      c.restore();
    }
  }
  const frost = layer(696, 180);
  function growingIce(c: Brush, p: States, x: number, y: number) {
    if (!p.ice) return;
    if (p.ice === 1) {
      draw(c, 'ice-bridge', x, y);
      return;
    }
    // The new solid starts against the cold surface. Several advancing
    // lobes and a feathered rim replace a straight vertical wipe.
    const q = frost;
    q.save();
    q.setTransform(2, 0, 0, 2, 348, 160);
    q.clearRect(-174, -80, 348, 90);
    draw(q, 'ice-bridge', 0, 0);
    // Feather the join against the water. Each layer
    // erases one translucent area above the uneven ice boundary.
    q.globalCompositeOperation = 'destination-out';
    const progress = Math.sin(Math.PI * p.ice);
    const front = new Path2D();
    front.moveTo(-175, -130);
    for (let u = -175; u <= 175; u += 2)
      front.lineTo(
        u,
        5 - 89 * p.ice + progress * (5 * Math.sin(u * 0.081) + 3 * Math.sin(u * 0.21) + 7 * Math.cos(u * 0.033))
      );
    front.lineTo(175, -130);
    front.closePath();
    q.translate(0, -7);
    for (let j = 0; j < 8; j++) {
      q.globalAlpha = 1 / (j + 1);
      q.fill(front);
      q.translate(0, 2);
    }
    q.restore();
    c.drawImage(q.canvas, x - 174, y - 80, 348, 90);
  }
  function heatLeaves(c: Brush, p: States, x: number, y: number) {
    c.save();
    c.lineCap = c.lineJoin = 'round';
    for (let i = 0; i < 5; i++) {
      const px = x - 112 + i * 56;
      const phase = reduced.matches ? 0.59 : (p.age * 1.04 + i * 0.37) % 1;
      const py = y - 65 + 85 * phase,
        a = Math.sin(phase * Math.PI);
      c.globalAlpha = 0.32 + 0.68 * a;
      glow(c, px, py, 53, '255,131,25', 0.94);
      c.beginPath();
      c.moveTo(px, py - 20);
      c.lineTo(px, py + 9);
      c.moveTo(px - 10, py);
      c.lineTo(px, py + 11);
      c.lineTo(px + 10, py);
      c.strokeStyle = '#a24821';
      c.lineWidth = 10;
      c.stroke();
      c.strokeStyle = '#fff392';
      c.lineWidth = 5;
      c.stroke();
      dot(c, '#ffd36a', px, py - 15, 7);
    }
    c.restore();
  }
  function freeze(c: Brush, p: States) {
    const { mould, seat } = p.level;
    const { x, y } = mould;
    if (!p.mounted && !p.cooling) halo(c, x, y + 28, 323, 58, p.grip?.part === 'cold');
    const plate = p.plate;
    if (p.onPlate) glow(c, x, y + 32, 192, '63,236,255', p.cooling ? 0.6 : 0.28, 0.41);
    draw(c, 'cold-plate', plate.x, plate.y - 17 * p.compression, 1.49, 0.92);
    glass(c, 'mould', x, y, 1, 72 - 60 * p.vapour, p.reading(), p.age);
    if (p.vapour > 0.001) {
      for (let i = 0; i < 6; i++) {
        const u = (p.age * 1.26 + i * 0.35) % 1;
        draw(c, 'droplet', x - 116 + i * 45, y - 140 + 79 * u * u, 0.46, 0.46, smooth(u * 4) * clamp(p.vapour * 18));
      }
    }
    growingIce(c, p, x, y);
    if (!p.insulated && p.contact) halo(c, seat.x, seat.y, 53, 184, p.grip?.part === 'mat');
    const mat = p.mat;
    c.save();
    c.translate(mat.x, mat.y);
    if (p.insulated || (p.grip?.part === 'mat' && mat.x > 523)) c.rotate(Math.PI / 2);
    c.shadowColor = p.insulated ? '#ffd18e' : '#a5e4ff';
    c.shadowBlur = 10;
    draw(c, 'rubber-mat', 0, 0, 1, 1.27);
    c.restore();
    if (p.onPlate && !p.enough) heatLeaves(c, p, x, y);
    // The ice point and the mould's mechanical stop are separate.
    // The base rises with a continued press after the water has frozen.
    c.save();
    c.translate(x + 187, y);
    c.lineCap = 'round';
    c.strokeStyle = '#1b364cee';
    c.lineWidth = 18;
    c.beginPath();
    c.moveTo(0, -67);
    c.lineTo(0, 46);
    c.stroke();
    c.beginPath();
    c.moveTo(0, 46);
    c.lineTo(0, 46 - 91 * p.compression);
    c.strokeStyle = p.failed ? '#ff8569' : '#90eafa';
    c.lineWidth = 9;
    c.stroke();
    c.fillStyle = '#ff7e68';
    c.fillRect(-17, -53, 34, 7);
    c.strokeStyle = '#ffaf86';
    c.lineWidth = 4;
    c.beginPath();
    c.moveTo(-9, -84);
    c.lineTo(4, -79);
    c.lineTo(-6, -72);
    c.lineTo(10, -64);
    c.stroke();
    c.fillStyle = '#fffcd7';
    c.fillRect(-12, 43 - 91 * p.compression, 24, 5);
    c.restore();
    c.save();
    c.translate(x - 23, 322);
    c.fillStyle = '#102a40ec';
    c.beginPath();
    c.roundRect(-76, -23, 152, 46, 20);
    c.fill();
    draw(c, 'ice-bridge', -45, 6, 0.14);
    number(c, 20, 0, 0, 24, p.ice ? '#aeffd1' : '#b9edff', '°C');
    if (p.ice > 0) {
      c.fillStyle = '#9be8fd';
      c.fillRect(-71, 25, 142 * p.ice, 4);
    }
    c.restore();
    degrees(c, 871, 324, p.reading());
    if (p.failed) {
      c.save();
      c.strokeStyle = '#ffc1a9';
      c.lineWidth = 5;
      c.lineJoin = 'round';
      for (const side of [-1, 1]) {
        c.beginPath();
        c.moveTo(x + side * 106, y - 74);
        c.lineTo(x + side * 79, y - 52);
        c.lineTo(x + side * 92, y - 42);
        c.lineTo(x + side * 58, y);
        c.stroke();
      }
      c.restore();
    }
  }
  function watch(c: Brush, p: States) {
    const { stage } = p;
    // The cursor follows phase progress even at a constant temperature.
    // Green marks when to lift. Amber leaves less than the reserve.
    const reading = stage === 1 ? p.comparison[0] : p.reading();
    const v =
      stage === 1
        ? (100 - reading) / 100
        : stage === 0
          ? p.ice > 0
            ? 0.44 * (1 - p.ice)
            : 0.44 + (0.56 * reading) / p.floatLimit
          : p.vapour > 0
            ? 0
            : p.ice === 0
              ? 0.32 * (1 - reading / 100)
              : 0.32 + 0.37 * p.ice + 0.31 * p.compression;
    const low = [0.44, p.level.boilFraction, 0.69][stage],
      high = stage === 1 ? 1 - p.reserve / 100 : 1,
      danger = stage === 1 ? 1 - p.dryAt : 1;
    c.save();
    c.translate(62, 242);
    c.beginPath();
    c.roundRect(-19, -39, 322, 78, 22);
    c.fillStyle = '#0d253bdf';
    c.fill();
    const name = stage === 0 ? 'float' : stage === 1 ? 'droplet' : 'ice-bridge';
    const a = art.assets[name],
      s = 42 / Math.max(a.w, a.h);
    draw(c, name, 10 + (a.ax - a.w / 2) * s, (a.ay - a.h / 2) * s, s);
    const hue = p.failed ? '#ff947a' : p.enough ? '#99ffc8' : '#ffe696';
    number(c, 84, 0, reading, 25, hue, stage === 1 ? '%' : '°C');
    c.translate(141, 0);
    c.fillStyle = '#476677';
    c.fillRect(0, -8, 144, 16);
    c.fillStyle = '#55cda5';
    c.fillRect(144 * low, -8, 144 * (high - low), 16);
    c.fillStyle = '#ffc071';
    c.fillRect(high * 144, -8, 144 * (danger - high), 16);
    c.fillStyle = '#ff7357';
    c.fillRect(144 * danger - 4, -11, 8, 22);
    c.fillStyle = '#fffad7';
    c.fillRect(144 * clamp(v) - 3, -15, 6, 30);
    c.restore();
    const pos = p.proceed;
    if (stage === 0) number(c, 347, 296, p.floatLimit, 20, '#ffbb94', '°C');
    if (stage === 2 && p.ready && !p.won) draw(c, 'replay', pos.x, pos.y, 1.01);
    else if (p.failed) {
      glow(c, pos.x, pos.y, 104, '255,86,42', 0.54);
      dot(c, '#ff957b', pos.x, pos.y, 53);
      draw(c, 'replay', pos.x, pos.y, 1.2);
    } else if (p.ready && stage < 2) advanceButton(c, pos, p.age);
    else if (p.enough && (p.burnerOn || p.cooling)) liftCue(c, art, pos.x, pos.y, p.age);
  }
  return (c: Brush, p: States) => {
    c.save();
    c.translate(-435, 49);
    c.scale(1.6, 1.76);
    logger(c, art, p, -7, 111);
    c.restore();
    sequence(c, art, ['float', 'wheel', 'ice-bridge'], p.won ? 3 : p.stage, 707);
    conductor(c, p);
    if (p.stage < 2) boiler(c, p);
    else freeze(c, p);
    watch(c, p);
  };
}
