import { manifest, sprites, type Sheet, type Stops } from '../../kit/sprites';
export { dot, arc, tau, glow, type Brush } from '../../kit/sprites';

interface Kit extends Sheet {
  sky: Stops;
  depth?: Stops;
  levels: Record<number, string[]>;
  sharedUI: { manifest: string; ids: string[] };
}
export async function artFor(world: 'heat' | 'matter', level: number) {
  const base = new URL('assets/' + world + '/kit.json', document.baseURI);
  const sheet = await manifest<Kit>(base);
  const ui = new URL(sheet.sharedUI.manifest, base);
  const shared = await manifest<Sheet>(ui);
  const bank = sprites();

  async function select(id: number) {
    return bank.load([
      { base, sheet, ids: sheet.levels[id] },
      { base: ui, sheet: shared, ids: sheet.sharedUI.ids },
    ]);
  }
  await select(level);
  return { ...bank, kit: sheet, select };
}
export type Art = Awaited<ReturnType<typeof artFor>>;

export function layer(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d')!;
}
