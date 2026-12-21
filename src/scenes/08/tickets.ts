import { airG, airML, bootG, bootML, rainML, rainG } from '../../sim/van/units';

export const bays = ['tall', 'low', 'slot'] as const;
export const goods = ['wind', 'heel', 'rain', 'copperBoot'] as const;
export type Address = (typeof bays)[number];
export type Ticket = (typeof goods)[number];
export const isTicket = (s?: string): s is Ticket => goods.some((k) => k === s);
export const isBay = (s?: string): s is Address => bays.some((k) => k === s);
export const letter = (at: Address) => 'ABC'[bays.indexOf(at)];
export const labels = {
  wind: { g: airG, ml: airML, name: 'van.bag', state: 'van.plate.gasKind', ink: '#0b554b' },
  heel: { g: bootG.red, ml: bootML, name: 'van.plate.red', state: 'van.plate.solid', ink: '#873020' },
  copperBoot: { g: bootG.copper, ml: bootML, name: 'van.plate.copper', state: 'van.plate.solid', ink: '#73401d' },
  rain: { g: rainG, ml: rainML, name: 'van.plate.rain', state: 'van.plate.liquidKind', ink: '#0b4f6e' },
};

// Booking only enforces one ticket per bay. The crew tests the load on action.
export class Tickets {
  readonly order: Ticket[];
  readonly slips: Partial<Record<Ticket, Address>> = {};
  picked?: Ticket;
  notes = false;
  fault?: Ticket;
  returned = -1000;
  constructor(deal: number) {
    const first = deal % 3;
    const next = deal % 6 < 3 ? 1 : 2;
    this.order = [goods[first], goods[(first + next) % 3], goods[(first + next * 2) % 3]];
    this.order.splice((deal * 3 + 2) % 4, 0, 'copperBoot');
  }
  get ready() {
    return Object.keys(this.slips).length === bays.length;
  }
  assign(key: Ticket, to?: Address) {
    const old = this.slips[key];
    const occupied = to && goods.find((k) => this.slips[k] === to && k !== key);
    if (occupied) {
      if (old) this.slips[occupied] = old;
      else delete this.slips[occupied];
    }
    if (this.fault === key || (occupied && this.fault === occupied)) this.fault = undefined;
    if (to) this.slips[key] = to;
    else delete this.slips[key];
    this.picked = undefined;
  }
  touch(key: Ticket | Address) {
    if (isTicket(key)) {
      if (key === this.picked) this.assign(key);
      else this.picked = key;
    } else if (this.picked) this.assign(this.picked, key);
    else this.picked = goods.find((k) => this.slips[k] === key);
  }
}
