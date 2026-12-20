import { capacity, mark, type Plant } from '../../sim/grow';
import { dot, glow, tau } from '../../kit/sprites';
import { manifest, sprites, type Brush, type Sheet, type Stops } from '../../kit/sprites';
export { dot, arc, tau, glow, type Brush } from '../../kit/sprites';
interface Kit extends Sheet {
  levels: Record<number, string[]>;
  sky: { day: Stops; dusk: Stops; from: number; to: number };
}
function sample(stops: Stops, at: number) {
  const i = Math.max(
    1,
    stops.findIndex(([k]) => at <= k)
  );
  const [a, start] = stops[i - 1],
    [b, end] = stops[i];
  return [1, 3, 5].map((j) => {
    const x = parseInt(start.slice(j, j + 2), 16);
    const y = parseInt(end.slice(j, j + 2), 16);
    return x + ((y - x) * (at - a)) / (b - a);
  });
}

export async function loadArt(level: number) {
  const base = new URL('assets/grow/kit.json', document.baseURI);

  const sheet = await manifest<Kit>(base);
  const { sky } = sheet;
  const { assets, images, draw, load } = sprites();
  const select = (n: number) => load([{ base, sheet, ids: sheet.levels[n] }]);
  await select(level);
  const knots = Array.from(new Set([...sky.day, ...sky.dusk].map(([k]) => k)))
    .sort((a, b) => a - b)
    .map((t) => ({ t, day: sample(sky.day, t), dusk: sample(sky.dusk, t) }));
  function gradient(c: Brush, dusk: number, scale: number) {
    const color = c.createLinearGradient(0, sky.from * scale, 0, sky.to);
    for (const knot of knots) {
      const rgb = knot.day.map((v, i) => Math.round(v + (knot.dusk[i] - v) * dusk));
      color.addColorStop(knot.t, 'rgb(' + rgb.join(',') + ')');
    }
    return color;
  }
  // A small dilation of the actual outline gives the petals contrast
  // when backlit without dimming the sun inside the outline.
  const edge = document.createElement('canvas');
  const flower = assets['flower-0'];
  edge.width = 2 * flower.w + 8;
  edge.height = 2 * flower.h + 8;
  const g = edge.getContext('2d')!;
  // Keep the diffuse glow out of the silhouette. Repeatedly blending
  // its faint alpha would otherwise leave a dark disc across the sun.
  const outline = document.createElement('canvas');
  outline.width = flower.w * 2;
  outline.height = flower.h * 2;
  const ink = outline.getContext('2d')!;
  ink.drawImage(images['flower-0'], 0, 0);
  const mask = ink.getImageData(0, 0, outline.width, outline.height);
  for (let i = 3; i < mask.data.length; i += 4) mask.data[i] = (mask.data[i] - 166) * 3;
  ink.putImageData(mask, 0, 0);
  for (const dx of [-3, 0, 3])
    for (const dy of [-3, 0, 3]) g.drawImage(outline, 4 + dx, 4 + dy, flower.w * 2, flower.h * 2);
  g.globalCompositeOperation = 'source-in';
  g.fillStyle = '#143641';
  g.fillRect(0, 0, edge.width, edge.height);
  function rim(c: Brush, x: number, y: number, strength: number) {
    c.save();
    c.globalAlpha *= 0.8 * strength;
    c.drawImage(edge, x - flower.ax - 2, y - flower.ay - 2, edge.width / 2, edge.height / 2);
    c.restore();
  }
  return { assets, images, draw, gradient, select, rim };
}
// In seed coordinates. The result icon uses the same angle and colour.
export function storeNotch(c: Brush, art: Art, p: Plant, star = true) {
  const ready = p.store >= mark(p);
  c.save();
  c.rotate((tau * mark(p)) / capacity);
  c.beginPath();
  c.moveTo(-4.4, -26);
  c.lineTo(0, -16.5);
  c.lineTo(4.4, -26);
  c.closePath();
  c.strokeStyle = '#32231f';
  c.lineWidth = 2.8;
  c.stroke();
  c.fillStyle = '#fffac0';
  c.fill();
  if (star) {
    c.translate(0, -32);
    c.rotate((-tau * mark(p)) / capacity);
    glow(c, 0, 0, 15, '255,208,52', ready ? 0.9 : 0.38);
    dot(c, '#31271eeb', 0, 0, 9.2);
    art.draw(c, ready ? 'star-full' : 'star-empty', 0, 0, 0.47);
  }
  c.restore();
}
export type Art = Awaited<ReturnType<typeof loadArt>>;
