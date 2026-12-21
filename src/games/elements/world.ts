import { Bridge, type BridgeLevel } from '../../sim/elements/bridge';
import { Forge, type ForgeLevel } from '../../sim/elements/forge';
import { Sources, Cups, Mixing, type SourceLevel, type CupLevel, type MixLevel } from '../../sim/elements/compare';
import { Expand, type ExpandLevel } from '../../sim/elements/expand';
import { States, type StatesLevel } from '../../sim/elements/states';
import { Solids, type SolidsLevel } from '../../sim/elements/solids';
import type { Geometry } from '../../sim/elements/geometry';
import { Pour, type PourLevel } from '../../sim/elements/pour';
import { Air, type AirLevel } from '../../sim/elements/air';
import { Pressure, type PressureLevel } from '../../sim/elements/pressure';
import { Balance, type BalanceLevel } from '../../sim/elements/balance';
import { Delivery, type DeliveryLevel } from '../../sim/elements/sort';
import { solids, relay, measure, diving, squeeze, mass, delivery } from './levels/matter';
import type { Lab } from '../../sim/elements/lab';
import { first, path, guard, sources, cups, mixLevel, expansion, states } from './levels/heat';

export type Heat = BridgeLevel | ForgeLevel | SourceLevel | CupLevel | MixLevel | ExpandLevel | StatesLevel;
export const heat: Heat[] = [first, path, guard, sources, cups, mixLevel, expansion, states];
export type Matter = SolidsLevel | PourLevel | AirLevel | PressureLevel | BalanceLevel | DeliveryLevel;
export const matter: Matter[] = [solids, relay, measure, diving, squeeze, mass, delivery];
export function create(level: Heat | Matter, g: Geometry): Lab {
  switch (level.kind) {
    case 'delivery':
      return new Delivery(level, g);
    case 'balance':
      return new Balance(level);
    case 'pressure':
      return new Pressure(level);
    case 'air':
      return new Air(level, g);
    case 'pour':
      return new Pour(level, g);
    case 'solids':
      return new Solids(level, g);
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
    case 'states':
      return new States(level);
  }
}
