import type { DeliveryLevel } from '../../../sim/elements/sort';
import type { BalanceLevel } from '../../../sim/elements/balance';
import type { PressureLevel } from '../../../sim/elements/pressure';
import type { AirLevel } from '../../../sim/elements/air';
import type { PourLevel } from '../../../sim/elements/pour';
import type { SolidsLevel } from '../../../sim/elements/solids';

export const solids: SolidsLevel = {
  id: 1,
  kind: 'solids',
  objectives: ['M02'],
  par: 84,
  resultY: 143,
  goalIcon: 'plate-down',
  bonusIcon: 'gap-hex',
  blocks: [
    { id: 'tile', at: { x: 231, y: 166 } },
    { id: 'wedge', at: { x: 512, y: 166 } },
    { id: 'hex', at: { x: 793, y: 166 } },
  ],
  slots: [
    { id: 'hex', at: { x: 307, y: 364 } },
    { id: 'tile', at: { x: 512, y: 364 } },
    { id: 'wedge', at: { x: 717, y: 364 } },
  ],
  plate: { x: 512, y: 676 },
};

export const relay: PourLevel = {
  id: 2,
  kind: 'pour',
  task: 'relay',
  objectives: ['M02', 'M03'],
  shapes: ['bowl', 'flask', 'stepped'],
  supply: [150],
  target: 150,
  receiver: { x: 713, y: 636 },
  par: 117,
  goalIcon: 'cylinder',
  bonusIcon: 'jug-grip',
  resultY: 145,
};
export const measure: PourLevel = {
  id: 3,
  kind: 'pour',
  task: 'measure',
  objectives: ['M03', 'I02'],
  shapes: ['bottle', 'bowl'],
  supply: [140, 180],
  target: 180,
  receiver: { x: 697, y: 632 },
  par: 130,
  goalIcon: 'volume-mark',
  bonusIcon: 'cylinder',
  resultY: 149,
};
export const diving: AirLevel = {
  id: 4,
  kind: 'air',
  objectives: ['M01'],
  par: 92,
  resultY: 534,
  goalIcon: 'paper-boat',
  bonusIcon: 'bubble',
  outside: 270,
  start: { x: 512, y: 422 },
  landing: { x: 512, y: 663 },
  bottle: { x: 498, y: 674 },
  sample: 117,
};
export const squeeze: PressureLevel = {
  id: 5,
  kind: 'pressure',
  objectives: ['M02'],
  par: 108,
  goalIcon: 'weight',
  bonusIcon: 'chamber',
  resultY: 132,
  chambers: [158, 467, 856],
  base: 663,
  stroke: 11,
};
export const mass: BalanceLevel = {
  id: 6,
  kind: 'balance',
  objectives: ['M01', 'M03'],
  par: 96,
  goalIcon: 'fulcrum',
  bonusIcon: 'weight',
  resultY: 131,
  axle: { x: 512, y: 325 },
  pump: { x: 87, y: 640 },
  shell: 149,
  weights: [
    { g: 2, at: { x: 841, y: 690 } },
    { g: 4, at: { x: 940, y: 690 } },
  ],
};

export const delivery: DeliveryLevel = {
  id: 7,
  kind: 'delivery',
  objectives: ['M02'],
  par: 131,
  resultY: 125,
  goalIcon: 'belt',
  bonusIcon: 'open',
  supplies: [
    { x: 837, y: 169 },
    { x: 190, y: 169 },
    { x: 512, y: 169 },
  ],
  bays: [191, 512, 832],
  floor: 587,
  water: 82,
};
