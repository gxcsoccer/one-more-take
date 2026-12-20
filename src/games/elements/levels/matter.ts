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
