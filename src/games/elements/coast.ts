import { Air } from '../../sim/elements/air';
import type { Lab } from '../../sim/elements/lab';
import { layer, scenery, type Brush, type Art } from './art';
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
      const surface = p instanceof Air ? p.level.outside : 270;
      const sky = b.createLinearGradient(0, 0, 0, surface);
      for (const [k, color] of art.kit.sky) sky.addColorStop(k, color);
      b.fillStyle = sky;
      b.fillRect(edge, -top / scale, span, height / scale);
      const size = Math.max(span / 1355, 1);
      if (p.level.id !== 3 && p.level.id !== 7) draw(b, 'morning', 815, 111);
      draw(b, 'mist', 512, surface, size, 1);
      draw(b, 'shore', 512, surface, size, 1);
      // Shore and diving tank share a horizon. Change only the foreground
      // as the bell gives way to the dry funnel experiment.
      const desk = p instanceof Air ? dry : b;
      if (desk === dry) {
        dry.canvas.width = width;
        dry.canvas.height = height;
        dry.setTransform(scale, 0, 0, scale, left, top);
      }
      draw(desk, 'bench', 512, 215, size, 1);
      // A tablet in portrait can extend below the painted foreground.
      const extra = (height - top) / scale - 815;
      if (extra > 0) {
        const img = art.images.bench;
        desk.drawImage(
          img,
          0,
          img.naturalHeight - 1,
          img.naturalWidth,
          1,
          512 - 680 * size,
          814,
          1360 * size,
          extra + 2
        );
      }
      if (p instanceof Air) {
        const sea = b.createLinearGradient(0, surface, 0, 760);
        for (const [k, color] of art.kit.depth!) sea.addColorStop(k, color);
        b.fillStyle = sea;
        b.fillRect(edge, surface, span, height / scale);
        const rays = b.createLinearGradient(0, surface, 0, 693);
        rays.addColorStop(0, '#d1ffeb24');
        rays.addColorStop(1, '#d1ffeb00');
        b.fillStyle = rays;
        for (const x of [114, 241, 588, 827, 951]) {
          const w = 46 + 18 * Math.sin(x);
          b.beginPath();
          b.moveTo(x, surface);
          b.lineTo(x + w, surface);
          b.lineTo(x - 134 + w, 681);
          b.lineTo(x - 264, 681);
          b.fill();
        }
        draw(b, 'bottom', 512, 683, size, 1);
        draw(b, 'kelp-left', edge, 703);
        draw(b, 'kelp-right', 1024 - edge, 703);
      }
    }
    c.save();
    scenery(c, b.canvas, left);
    const board = p instanceof Air ? p.blend : 1;
    if (p instanceof Air && board) {
      c.globalAlpha = board;
      scenery(c, dry.canvas, left);
    }
    c.restore();
    if (board < 1 && p instanceof Air && art.assets.surface) {
      c.save();
      c.globalAlpha *= 1 - board;
      const drift = reduced.matches ? 0 : (8 * p.age) % 512;
      for (let x = edge - 512 + drift; x < edge + span; x += 512) draw(c, 'surface', x, p.level.outside);
      c.restore();
    }
  };
}
