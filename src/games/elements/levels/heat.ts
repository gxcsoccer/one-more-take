import type { StatesLevel } from '../../../sim/elements/states';
import type { ExpandLevel } from '../../../sim/elements/expand';
import type { SourceLevel, CupLevel, MixLevel } from '../../../sim/elements/compare';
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

export const sources: SourceLevel = {
  id: 4,
  kind: 'sources',
  par: 112,
  objectives: ['T01', 'T07'],
  goalIcon: 'droplet',
  bonusIcon: 'blanket',
  home: { x: 312, y: 244 },
  probe: { x: 355, y: 263 },
  blanket: { x: 891, y: 494 },
  burner: { x: 118, y: 624 },
  stations: [
    { x: 118, material: M.Flame, temp: 186 },
    { x: 309, material: M.Plate, temp: 106 },
    { x: 508, material: M.Sun, temp: 51 },
    { x: 701, material: M.Mirror, temp: 20 },
  ],
};
export const cups: CupLevel = {
  id: 5,
  kind: 'cups',
  resultY: 145,
  par: 96,
  objectives: ['T02', 'T04'],
  goalIcon: 'target-band',
  bonusIcon: 'cup',
  cups: [
    { x: 271, y: 500 },
    { x: 754, y: 500 },
  ],
  items: [
    { id: 'nail', w: 1, h: 12, temp: 94, at: { x: 270, y: 218 } },
    { id: 'copper-block', w: 12, h: 7, temp: 48, at: { x: 745, y: 218 } },
  ],
  cold: 12,
  mark: [25, 29],
};
export const mixLevel: MixLevel = {
  id: 6,
  kind: 'mix',
  par: 108,
  objectives: ['T03', 'T04', 'I02'],
  goalIcon: 'mix-cylinder',
  bonusIcon: 'gate-open',
  cold: 10,
  mark: [32, 36],
  feeds: [
    { temp: 38, valve: { x: 238, y: 224 } },
    { temp: 58, valve: { x: 471, y: 224 } },
    { temp: 86, valve: { x: 704, y: 224 } },
  ],
};

export const expansion: ExpandLevel = {
  id: 7,
  kind: 'expand',
  par: 144,
  objectives: ['T05', 'T04'],
  goalIcon: 'tube',
  bonusIcon: 'ball',
  deck: { x: 201, y: 402 },
  gap: 25,
  plate: { x: 290, y: 438 },
  ring: { x: 513, y: 356 },
  bulb: { x: 443, y: 521 },
  stem: { x: 762, y: 316 },
};

export const states: StatesLevel = {
  id: 8,
  kind: 'states',
  par: 170,
  objectives: ['T06', 'T05', 'T07', 'I03'],
  goalIcon: 'ice-bridge',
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
