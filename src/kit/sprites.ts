export type Brush = CanvasRenderingContext2D;
export interface Sprite {
  file: string;
  w: number;
  h: number;
  ax: number;
  ay: number;
}
export type Stops = [number, string][];
export interface Sheet {
  assets: Record<string, Sprite>;
  compact?: Record<string, string>;
}

export async function manifest<T extends Sheet>(base: URL): Promise<T> {
  const response = await fetch(base);
  if (!response.ok) throw new Error('Could not load ' + base.pathname);
  return response.json();
}

// Share decodes across level switches. Keeping only this level's URLs
// releases the previous level's private images, even in the compact set.
export function sprites() {
  const assets: Record<string, Sprite> = {},
    images: Record<string, HTMLImageElement> = {};
  let cache = new Map<string, HTMLImageElement>();
  let request = 0;
  async function load(layers: { base: URL; sheet: Sheet; ids: string[] }[]) {
    const ticket = ++request;
    const keep = new Map<string, HTMLImageElement>();
    const entries = await Promise.all(
      layers.flatMap(({ base, sheet, ids }) =>
        ids.map(async (id) => {
          const a = sheet.assets[id];
          const url = new URL(sheet.compact?.[id] ?? a.file, base).href;
          const image = cache.get(url) ?? new Image();
          keep.set(url, image);
          if (!image.src) {
            image.src = url;
            await image.decode();
          }
          return { id, a, image };
        })
      )
    );
    if (ticket !== request) return false;
    for (const id of Object.keys(images)) {
      delete images[id];
      delete assets[id];
    }
    for (const { id, a, image } of entries) {
      assets[id] = a;
      images[id] = image;
    }
    cache = keep;
    return true;
  }
  function draw(c: Brush, id: string, x = 0, y = 0, sx = 1, sy = sx, alpha = 1) {
    if (alpha <= 0) return;
    const a = assets[id],
      old = c.globalAlpha;
    if (alpha !== 1) c.globalAlpha *= alpha;
    c.drawImage(images[id], x - a.ax * sx, y - a.ay * sy, a.w * sx, a.h * sy);
    if (alpha !== 1) c.globalAlpha = old;
  }

  return { assets, images, draw, load };
}
export type Sprites = ReturnType<typeof sprites>;
export interface WorldSheet extends Sheet {
  levels: Record<number, string[]>;
  sharedUI: { manifest: string; ids: string[] };
}

export async function worldArt<T extends WorldSheet = WorldSheet>(world: string, initial: number) {
  const base = new URL('assets/' + world + '/kit.json', document.baseURI);
  const kit = await manifest<T>(base);
  const ui = new URL(kit.sharedUI.manifest, base);
  const shared = await manifest<Sheet>(ui);
  const bank = sprites();
  const select = (n: number) =>
    bank.load([
      { base, sheet: kit, ids: kit.levels[n] },
      { base: ui, sheet: shared, ids: kit.sharedUI.ids },
    ]);
  await select(initial);
  return { ...bank, kit, select };
}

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
