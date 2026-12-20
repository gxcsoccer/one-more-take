export type Brush = CanvasRenderingContext2D;
type Sprite = { file: string; w: number; h: number; ax: number; ay: number };
type Stops = [number, string][];
type Kit = {
  assets: Record<string, Sprite>;
  sky: { day: Stops; dusk: Stops; from: number; to: number };
};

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

export async function loadArt() {
  const base = new URL('assets/grow/kit.json', document.baseURI);
  const response = await fetch(base);
  if (!response.ok) throw new Error('Unable to read the Grow art manifest');
  const { assets, sky }: Kit = await response.json();
  const images: Record<string, HTMLImageElement> = {};
  await Promise.all(
    Object.entries(assets).map(async ([id, a]) => {
      const image = new Image();
      image.src = new URL(a.file, base).href;
      await image.decode();
      images[id] = image;
    })
  );
  function draw(c: Brush, id: string, x = 0, y = 0, sx = 1, sy = sx, alpha = 1) {
    if (alpha <= 0) return;
    const a = assets[id],
      old = c.globalAlpha;
    if (alpha !== 1) c.globalAlpha *= alpha;
    c.drawImage(images[id], x - a.ax * sx, y - a.ay * sy, a.w * sx, a.h * sy);
    if (alpha !== 1) c.globalAlpha = old;
  }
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
  return { assets, images, draw, gradient };
}
export type Art = Awaited<ReturnType<typeof loadArt>>;
export const tau = Math.PI * 2;
export function dot(c: Brush, color: string, x: number, y: number, r: number) {
  if (r <= 0) return;
  c.beginPath();
  c.arc(x, y, r, 0, tau);
  c.fillStyle = color;
  c.fill();
}
export function glow(c: Brush, x: number, y: number, r: number, rgb: string, peak: number, ratio = 1) {
  c.save();
  c.translate(x, y);
  c.scale(1, ratio);
  c.globalCompositeOperation = 'screen';
  const light = c.createRadialGradient(0, 0, 0, 0, 0, r);
  const stops = [1, 0.74, 0.28, 0.048, 0];
  [0, 0.24, 0.54, 0.83, 1].forEach((t, i) => light.addColorStop(t, 'rgba(' + rgb + ',' + peak * stops[i] + ')'));
  c.fillStyle = light;
  c.fillRect(-r, -r, 2 * r, 2 * r);
  c.restore();
}
export function arc(
  c: Brush,
  x: number,
  y: number,
  r: number,
  color: string,
  width: number,
  amount = 1,
  from = -0.25
) {
  if (amount <= 0) return;
  c.beginPath();
  c.arc(x, y, r, tau * from, tau * (from + amount));
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
