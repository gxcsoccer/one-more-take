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

export const levels = [chewing];
