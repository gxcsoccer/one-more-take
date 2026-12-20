import type { Lab } from '../../sim/elements/lab';
import { layer, type Brush, type Art } from './art';
import type { View } from '../../kit/world-scene';

export function coast(art: Art) {
  const b = layer(1, 1);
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
      draw(b, 'morning', 815, 111);
      draw(b, 'mist', 512, 270, size, 1);
      draw(b, 'shore', 512, 270, size, 1);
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
      if (art.assets.bottom) {
        draw(b, 'bottom', 512, 683, size, 1);
        draw(b, 'kelp-left', edge, 703);
        draw(b, 'kelp-right', 1024 - edge, 703);
      }
    }
    c.save();
    c.resetTransform();
    c.drawImage(b.canvas, 0, 0);
    c.restore();
    if (art.assets.surface) {
      const drift = reduced.matches ? 0 : (8 * p.age) % 512;
      for (let x = edge - 512 + drift; x < edge + span; x += 512) draw(c, 'surface', x, 270);
    }
  };
}
