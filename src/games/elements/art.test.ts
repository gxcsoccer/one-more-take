import { describe, it, expect } from 'vitest';
import heatKit from '../../../public/assets/heat/kit.json';
import matterKit from '../../../public/assets/matter/kit.json';
import ui from '../../../public/assets/ui/kit.json';
import { heat, matter } from './world';

describe('Assets used in a world', () => {
  for (const [world, levels, kit] of [
    ['heat', heat, heatKit],
    ['matter', matter, matterKit],
  ] as const) {
    it(world + ' shares the HUD sprites with the world kit', () => {
      expect(kit.sharedUI.manifest).toBe('../ui/kit.json');
      for (const id of kit.sharedUI.ids) expect(ui.assets).toHaveProperty(id);
    });
    for (const l of levels)
      it(world + ' ' + l.id + ' loads its experiment and reward pictures', () => {
        const ids = (kit.levels as Record<number, string[]>)[l.id];
        expect(new Set(ids).size).toBe(ids.length);
        for (const id of ids) expect(kit.assets).toHaveProperty(id);
        expect(ids).toEqual(expect.arrayContaining(['bench', l.goalIcon, l.bonusIcon]));
        if (l.probe) expect(ids).toContain('probe');
        // Both sprite layers stay resident. Compact backgrounds use
        // one pixel per unit. Everything else is stored at 2x.
        const pixels = (sprites: Record<string, { w: number; h: number }>, id: string) =>
          sprites[id].w * sprites[id].h;
        const shared = kit.sharedUI.ids.reduce((sum, id) => sum + 4 * pixels(ui.assets, id), 0);
        const sizes = (kit.decodedKiB as Record<number, { full: number; compact: number }>)[l.id];
        for (const mode of ['full', 'compact'] as const) {
          const bytes =
            ids.reduce(
              (sum, id) => sum + pixels(kit.assets, id) * (mode === 'compact' && id in kit.compact ? 1 : 4),
              shared
            ) * 4;
          expect(sizes[mode]).toBe(Math.ceil(bytes / 1024));
        }
      });
  }
});
