import { Bridge, type BridgeLevel } from '../../sim/elements/bridge';
import { Forge, type ForgeLevel } from '../../sim/elements/forge';
import { Sources, Cups, Mixing, type SourceLevel, type CupLevel, type MixLevel } from '../../sim/elements/compare';
import { Expand, type ExpandLevel } from '../../sim/elements/expand';
import type { Lab } from '../../sim/elements/lab';
import { first, path, guard, sources, cups, mixLevel, expansion } from './levels/heat';

export type Heat = BridgeLevel | ForgeLevel | SourceLevel | CupLevel | MixLevel | ExpandLevel;
export const heat: Heat[] = [first, path, guard, sources, cups, mixLevel, expansion];
export function createHeat(level: Heat): Lab {
  switch (level.kind) {
    case 'bridge':
      return new Bridge(level);
    case 'forge':
      return new Forge(level);
    case 'sources':
      return new Sources(level);
    case 'cups':
      return new Cups(level);
    case 'mix':
      return new Mixing(level);
    case 'expand':
      return new Expand(level);
  }
}
