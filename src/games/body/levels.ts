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
export const levels = [chewing, squeezing];
