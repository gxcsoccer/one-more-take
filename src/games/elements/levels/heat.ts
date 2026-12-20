import type { ForgeLevel } from '../../../sim/elements/forge';
import { M } from '../../../sim/elements';
import type { BridgeLevel } from '../../../sim/elements/bridge';

export const first: BridgeLevel = {
  kind: 'bridge',
  goalIcon: 'key',
  bonusIcon: 'both',
  id: 1,
  objectives: ['T07', 'T03', 'T04', 'I03'],
  burner: { x: 196, y: 392 },
  cliffs: [
    { x: 286, y: 438 },
    { x: 637, y: 438 },
  ],
  flame: { x: 34, y: 62, w: 6, h: 6 },
  hot: 195,
  slot: { x: 40, y: 62, w: 66, h: 6 },
  bars: [
    { material: M.Metal, rack: { x: 512, y: 572 } },
    { material: M.Wood, rack: { x: 512, y: 672 } },
  ],
  ice: { x: 106, y: 37, w: 32, h: 31 },
  cold: -5,
  key: { x: 781, y: 338 },
  probe: { x: 505, y: 398 },
  par: 85,
};

const hearth = {
  hot: 195,
  cold: -5,
  burner: { x: 116, y: 343 },
  flame: { x: 17, y: 54, w: 7, h: 6 },
  line: { x: 24, y: 54, w: 98, h: 6 },
  ice: { x: 122, y: 29, w: 32, h: 31 },
  key: { x: 883, y: 285 },
  goalIcon: 'key',
};
export const path: ForgeLevel = {
  ...hearth,
  id: 2,
  kind: 'forge',
  par: 105,
  objectives: ['T07', 'T04'],
  bonusIcon: 'probe',
  cliffs: [
    { x: 188, y: 386 },
    { x: 753, y: 386 },
  ],
  probe: { x: 702, y: 364 },
  obstacle: { x: 64, y: 43, w: 22, h: 23 },
  stock: 755,
  mats: [],
};
export const guard: ForgeLevel = {
  ...hearth,
  id: 3,
  kind: 'forge',
  par: 96,
  objectives: ['T07'],
  bonusIcon: 'wax-figure',
  probe: { x: 650, y: 364 },
  stock: 0,
  statue: { x: 63, y: 36, w: 18, h: 18 },
  mats: [
    { x: 325, y: 642 },
    { x: 656, y: 642 },
  ],
};
