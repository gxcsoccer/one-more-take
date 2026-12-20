import { Bridge, type BridgeLevel } from '../../sim/elements/bridge';
import { Forge, type ForgeLevel } from '../../sim/elements/forge';
import type { Lab } from '../../sim/elements/lab';
import { first, path, guard } from './levels/heat';

export type Heat = BridgeLevel | ForgeLevel;
export const heat: Heat[] = [first, path, guard];
export function createHeat(level: Heat): Lab {
  switch (level.kind) {
    case 'bridge':
      return new Bridge(level);
    case 'forge':
      return new Forge(level);
  }
}
