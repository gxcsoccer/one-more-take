import type { RunLevel } from '../../sim/body/circuit';
import type { IntestineLevel } from '../../sim/body/absorption';
import type { StomachLevel } from '../../sim/body/stomach';
import type { GulletLevel } from '../../sim/body/gullet';
import type { MouthLevel } from '../../sim/body/digest';

export const chewing: MouthLevel = {
  id: 1,
  region: 'mouth',
  objectives: ['H02'],
  goal: 'bolus',
  origin: { x: 628, y: 374 },
  zoom: 1.27,
  bite: { x: -55, y: 9 },
  opening: { x: 178, y: 7 },
  enough: 4,
  soft: 6,
};

export const squeezing: GulletLevel = {
  id: 2,
  region: 'gullet',
  objectives: ['H02'],
  goal: 'bolus',
  origin: { x: 634, y: 385 },
  zoom: 1.12,
  length: 526,
  start: 95,
  exit: 480,
  bands: [185, 295, 405],
};
export const churning: StomachLevel = {
  id: 3,
  region: 'stomach',
  objectives: ['H02'],
  goal: 'mash',
  origin: { x: 622, y: 367 },
  zoom: 1.44,
  axis: { x: 64, y: -45 },
  radius: 76,
  turns: 3,
  pockets: [0.74, 2.84, 4.94],
};
export const nutrients: IntestineLevel = {
  id: 4,
  region: 'small',
  objectives: ['H02', 'I04'],
  goal: 'nutrient',
  origin: { x: 0, y: 0 },
  zoom: 1,
  flow: 30,
  fractions: [0.052, 0.145, 0.245, 0.425, 0.561, 0.742, 0.838],
  needed: 4,
  high: 5,
};
export const water: IntestineLevel = {
  id: 5,
  region: 'large',
  objectives: ['H02', 'I04'],
  goal: 'water',
  origin: { x: 625, y: 350 },
  zoom: 1.17,
  flow: 26,
  fractions: [0.091, 0.238, 0.387, 0.602, 0.794],
  needed: 3,
  high: 4,
};
export const meal = { nutrients, water, soft: chewing.soft, pockets: churning.pockets.length, high: 9 };
export const running: RunLevel = {
  id: 6,
  region: 'runner',
  objectives: ['H01'],
  goal: 'pace',
  circuit: { x: 282, y: 364 },
  scale: 1.17,
  chest: { x: 282, y: 205 },
  heart: { x: 282, y: 356 },
  gut: { x: 254, y: 464 },
  reach: 131,
  line: (51 + 112) / 224,
  distance: 40,
  reserve: 3,
};
export const levels = [chewing, squeezing, churning, nutrients, water];
