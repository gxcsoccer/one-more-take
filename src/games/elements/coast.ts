import { Air } from '../../sim/elements/air';
import type { Lab } from '../../sim/elements/lab';
import { layer, type Brush, type Art } from './art';
import type { View } from '../../kit/world-scene';

export function coast(art: Art) {
  const b = layer(1, 1),
    dry = layer(1, 1);
  let last = -1;
  const { draw } = art;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  return (c: Brush, p: Lab, v: View) => {
    const { width, height, left, top, scale } = v;
    const edge = -left / scale,
      span = width / scale;
    if (b.canvas.width !== width || b.canvas.height !== height || last !== p.level.id) {
      b.canvas.width = width;
      b.canvas.height = height;
      last = p.level.id;
      b.setTransform(scale, 0, 0, scale, left, top);
      const sky = b.createLinearGradient(0, 0, 0, 270);
      for (const [k, color] of art.kit.sky) sky.addColorStop(k, color);
      b.fillStyle = sky;
      b.fillRect(edge, -top / scale, span, height / scale);
      const size = Math.max(span / 1355, 1);
      draw(b, 'morning', p.level.id === 7 ? 954 : 815, 111);
      draw(b, 'mist', 512, 270, size, 1);
      draw(b, 'shore', 512, 270, size, 1);
      // Shore and diving tank share a horizon. Change only the foreground
      // as the bell gives way to the dry funnel experiment.
      dry.canvas.width = width;
      dry.canvas.height = height;
      dry.setTransform(scale, 0, 0, scale, left, top);
      const wood = dry.createLinearGradient(0, 267, 0, 770);
      wood.addColorStop(0, '#a47b56');
      wood.addColorStop(0.45, '#8e6344');
      wood.addColorStop(1, '#664439');
      dry.fillStyle = wood;
      dry.fillRect(edge, 265, span, height / scale);
      dry.fillStyle = '#eed191';
      dry.fillRect(edge, 265, span, 5);
      dry.fillStyle = '#663e32';
      dry.fillRect(edge, 270, span, 6);
      for (let j = 0; j < 8; j++) {
        const y = 268 + 48 * j + 6 * j * j;
        if (j) {
          dry.fillStyle = '#432a2670';
          dry.fillRect(edge, y, span, 2 + j * 0.42);
          dry.fillStyle = '#ffd28e40';
          dry.fillRect(edge, y + 2 + j * 0.42, span, 2);
        }
        for (let i = 0; i < 18; i++) {
          const x = edge + span * ((i * 0.618 + j * 0.101) % 1),
            t = y + (6 + ((i * 13) % 39)) * (1 + 0.2 * j);
          dry.beginPath();
          dry.moveTo(x, t);
          dry.quadraticCurveTo(x + 59, t - 3, x + 90 + 40 * Math.sin(i + j), t);
          dry.strokeStyle = i % 3 ? '#4a272522' : '#ffe39926';
          dry.lineWidth = 0.9 + j * 0.18;
          dry.stroke();
        }
      }
      const sea = b.createLinearGradient(0, 270, 0, 760);
      for (const [k, color] of art.kit.depth!) sea.addColorStop(k, color);
      b.fillStyle = sea;
      b.fillRect(edge, 270, span, height / scale);
      const rays = b.createLinearGradient(0, 270, 0, 693);
      rays.addColorStop(0, '#d1ffeb24');
      rays.addColorStop(1, '#d1ffeb00');
      b.fillStyle = rays;
      for (const x of [114, 241, 588, 827, 951]) {
        const w = 46 + 18 * Math.sin(x);
        b.beginPath();
        b.moveTo(x, 270);
        b.lineTo(x + w, 270);
        b.lineTo(x - 134 + w, 681);
        b.lineTo(x - 264, 681);
        b.fill();
      }
      if (p instanceof Air) {
        draw(b, 'bottom', 512, 683, size, 1);
        draw(b, 'kelp-left', edge, 703);
        draw(b, 'kelp-right', 1024 - edge, 703);
      }
    }
    c.save();
    c.resetTransform();
    c.drawImage(b.canvas, 0, 0);
    const board = p instanceof Air ? p.blend : 1;
    if (board) {
      c.globalAlpha = board;
      c.drawImage(dry.canvas, 0, 0);
    }
    c.restore();
    if (board < 1 && art.assets.surface) {
      c.save();
      c.globalAlpha *= 1 - board;
      const drift = reduced.matches ? 0 : (8 * p.age) % 512;
      for (let x = edge - 512 + drift; x < edge + span; x += 512) draw(c, 'surface', x, 270);
      c.restore();
    }
  };
}
