import type { StatesLevel } from '../../../sim/elements/states';
import type { ExpandLevel } from '../../../sim/elements/expand';
import type { SourceLevel, CupLevel, MixLevel } from '../../../sim/elements/compare';
import type { ForgeLevel } from '../../../sim/elements/forge';
import { M } from '../../../sim/elements';
import type { BridgeLevel } from '../../../sim/elements/bridge';

export const first: BridgeLevel = {
  kind: 'bridge',
  goalIcon: 'key',
  bonusIcon: 'flame-0',
  observationIcon: 'both',
  fuel: 14,
  save: 25,
  id: 1,
  burner: { x: 196, y: 392 },
  cliffs: [
    { x: 286, y: 438 },
    { x: 637, y: 438 },
  ],
  flame: { x: 34, y: 62, w: 6, h: 6 },
  hot: 290,
  slot: { x: 40, y: 62, w: 66, h: 6 },
  bars: [
    { material: M.Metal, rack: { x: 512, y: 572 } },
    { material: M.Wood, rack: { x: 512, y: 672 } },
  ],
  ice: { x: 106, y: 37, w: 32, h: 31 },
  cold: 0,
  key: { x: 781, y: 338 },
};

const hearth = {
  hot: 290,
  cold: 0,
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
  hot: 455,
  bonusIcon: 'copper-cell',
  observationIcon: 'stone-block',
  cliffs: [
    { x: 188, y: 386 },
    { x: 753, y: 386 },
  ],
  obstacle: { x: 64, y: 43, w: 22, h: 23 },
  stock: 880,
  mats: [],
};
export const guard: ForgeLevel = {
  ...hearth,
  id: 3,
  kind: 'forge',
  bonusIcon: 'wax-figure',
  observationIcon: 'both',
  stock: 0,
  statue: { x: 50, y: 36, w: 18, h: 18 },
  mats: [
    { x: 325, y: 642 },
    { x: 656, y: 642 },
  ],
};

export const sources: SourceLevel = {
  id: 4,
  kind: 'sources',
  goalIcon: 'droplet',
  bonusIcon: 'ice',
  observationIcon: 'hot-plate',
  blocks: [
    { x: 268, y: 386 },
    { x: 756, y: 386 },
  ],
  heaters: [
    { x: 512, y: 247, temp: 66 },
    { x: 512, y: 467, temp: 112 },
  ],
  blanket: { x: 367, y: 656 },
  foil: { x: 657, y: 656 },
};
export const cups: CupLevel = {
  id: 5,
  kind: 'cups',
  goalIcon: 'target-band',
  bonusIcon: 'cup',
  cups: [
    { x: 183, y: 500 },
    { x: 512, y: 500 },
    { x: 841, y: 500 },
  ],
  items: [
    { id: 'nail', w: 1, h: 12, temp: 94, at: { x: 183, y: 218 } },
    { id: 'copper-block', w: 12, h: 7, temp: 48, at: { x: 512, y: 218 } },
    { id: 'copper-block', w: 8, h: 6, temp: 87, at: { x: 841, y: 218 } },
  ],
  cold: 12,
  mark: [25, 29],
};
export const mixLevel: MixLevel = {
  id: 6,
  kind: 'mix',
  goalIcon: 'target-band',
  join: { x: 512, y: 515 },
  tanks: [
    { x: 319, y: 577 },
    { x: 705, y: 577 },
  ],
  bonusIcon: 'gate-open',
  cold: 10,
  mark: [32, 36],
  feeds: [
    { temp: 38, valve: { x: 136, y: 224 } },
    { temp: 58, valve: { x: 363, y: 224 } },
    { temp: 86, valve: { x: 590, y: 224 } },
  ],
};

export const expansion: ExpandLevel = {
  id: 7,
  kind: 'expand',
  goalIcon: 'flask',
  bonusIcon: 'ball',
  deck: { x: 201, y: 402 },
  gap: 25,
  plate: { x: 290, y: 438 },
  ring: { x: 513, y: 356 },
  bulb: { x: 443, y: 521 },
  stem: { x: 762, y: 316 },
  flask: { x: 512, y: 594 },
};

export const states: StatesLevel = {
  id: 8,
  kind: 'states',
  goalIcon: 'ice',
  bonusIcon: 'rubber-mat',
  burner: { x: 146, y: 519 },
  dock: { x: 360, y: 401 },
  rack: { x: 278, y: 606 },
  shield: { x: 413, y: 520 },
  seat: { x: 578, y: 401 },
  tank: { x: 753, y: 603 },
  mould: { x: 751, y: 465 },
  wheel: { x: 705, y: 233 },
  initial: -10,
  boilFraction: 0.17,
};
