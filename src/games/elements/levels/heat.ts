import { M } from '../../../sim/elements';
import type { BridgeLevel } from '../../../sim/elements/bridge';

export const first: BridgeLevel = {
  kind: 'bridge',
  id: 1,
  objectives: ['T07', 'T03', 'T04', 'I03'],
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
