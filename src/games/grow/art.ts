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
  return { assets, images, draw, gradient, select };
}
export type Art = Awaited<ReturnType<typeof loadArt>>;
