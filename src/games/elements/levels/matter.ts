import type { DeliveryLevel } from '../../../sim/elements/sort';
import type { BalanceLevel } from '../../../sim/elements/balance';
import type { PressureLevel } from '../../../sim/elements/pressure';
import type { AirLevel } from '../../../sim/elements/air';
import type { PourLevel } from '../../../sim/elements/pour';
import type { SolidsLevel } from '../../../sim/elements/solids';

export const solids: SolidsLevel = {
  id: 1,
  kind: 'solids',
  goalIcon: 'plate-down',
  bonusIcon: 'tile',
  observationIcon: 'gap-hex',
  water: { x: 936, y: 154 },
  blocks: [
    { id: 'tile', at: { x: 231, y: 151 } },
    { id: 'wedge', at: { x: 512, y: 151 } },
    { id: 'hex', at: { x: 793, y: 151 } },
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
  shapes: ['bowl', 'flask', 'stepped'],
  supply: [150],
  target: 150,
  receiver: { x: 713, y: 636 },
  goalIcon: 'cylinder',
  bonusIcon: 'volume-mark',
  observationIcon: 'volume-mark',
};
export const measure: PourLevel = {
  id: 3,
  kind: 'pour',
  task: 'measure',
  shapes: ['bottle', 'bowl'],
  supply: [140, 180],
  stones: [
    { ml: 20, at: { x: 246, y: 285 } },
    { ml: 10, at: { x: 246, y: 487 } },
  ],
  goalMark: 200,
  target: 180,
  receiver: { x: 697, y: 681 },
  goalIcon: 'stone',
  bonusIcon: 'stone',
  observationIcon: 'volume-mark',
};
export const diving: AirLevel = {
  id: 4,
  kind: 'air',
  goalIcon: 'paper-boat',
  bonusIcon: 'bubble',
  observationIcon: 'bottle',
  outside: 270,
  start: { x: 512, y: 422 },
  landing: { x: 512, y: 663 },
  bottle: { x: 498, y: 674 },
  sample: 117,
};
export const squeeze: PressureLevel = {
  id: 5,
  kind: 'pressure',
  goalIcon: 'weight',
  bonusIcon: 'piston',
  observationIcon: 'volume-mark',
  chambers: [158, 467, 856],
  base: 663,
  stroke: 11,
  lift: 8,
};
export const mass: BalanceLevel = {
  id: 6,
  kind: 'balance',
  goalIcon: 'fulcrum',
  bonusIcon: 'weight',
  observationIcon: 'balance-readout',
  axle: { x: 512, y: 325 },
  pump: { x: 87, y: 640 },
  shell: 149,
  weights: Array.from({ length: 5 }, (_, i) => ({ g: i + 1, at: { x: 516 + 106 * i, y: 707 } })),
};

export const delivery: DeliveryLevel = {
  id: 7,
  kind: 'delivery',
  goalIcon: 'belt',
  bonusIcon: 'cup',
  observationIcon: 'stone',
  supplies: [
    { x: 793, y: 169 },
    { x: 207, y: 169 },
    { x: 512, y: 169 },
  ],
  bays: [152, 395, 637],
  floor: 587,
  water: 82,
  extra: 105,
  spigot: { x: 69, y: 157 },
  gate: { x: 874, y: 398 },
  throat: 60,
};
