import type { Ticket } from './tickets';
import type { Loading } from './load';
import { rainML } from '../../sim/van/packing';

type Cue = 'heel' | 'rain' | 'wind' | 'door' | 'return';

// A manifest dispatches real props. No answer key: the bay the child
// booked determines where the heel, stream and bag physically go.
export class Dispatch {
  cue: Cue = 'heel';
  at: number;
  opening?: number;
  fault?: Ticket;
  readonly bootTicket: 'heel' | 'copperBoot';
  get boot() {
    return this.bootTicket === 'heel' ? 'red' : 'copper';
  }
  private showing?: number;
  private returning?: number;
  get holding() {
    return (
      this.cue === 'return' &&
      !this.c.shooting &&
      !this.c.shut &&
      (this.showing === undefined || this.c.clock - this.showing < 4.22)
    );
  }
  get retreat() {
    return this.returning === undefined ? 0 : Math.max(0, this.c.time - this.returning);
  }
  constructor(private readonly c: Loading) {
    this.at = c.time;
    // Three bays, two kinds of boot. If both were chosen at least one
    // has to go into a tank. Show that failed fit before loading anything.
    const { heel, copperBoot } = c.booking.slips;
    this.bootTicket = heel && heel !== 'slot' ? 'heel' : copperBoot ? 'copperBoot' : 'heel';
    c.other = this.boot === 'copper';
    c.turns[this.boot] = 0;
  }
  get age() {
    return this.c.time - this.at;
  }
  private cut(next: Cue) {
    this.at = this.c.time;
    this.cue = next;
  }
  private wrap(fault: Ticket) {
    this.fault = fault;
    this.c.flap = this.c.time;
    this.c.sound('quack', 0.69);
    this.cut('return');
  }
  private load() {
    const c = this.c;
    // The slot is at the back. Of the two tanks, fill the one whose
    // ticket comes first; an unsuccessful take stops at that ticket.
    const { rain } = c.booking.slips;
    const next = c.booking.order.find((k) => (k === 'rain' ? !c.wet : k === 'wind' && !c.locked));
    if (next === 'rain') {
      this.cut('rain');
      c.read = rainML;
      c.pour(rain === 'tall' ? 0 : 1);
    } else if (next === 'wind') {
      this.cut('wind');
      c.air = 'out';
      c.trayAt = c.time;
      c.sound('hit', 1.2);
    } else if (c.closedFit) {
      this.cut('door');
    }
  }
  step() {
    const c = this.c,
      a = this.age;
    switch (this.cue) {
      case 'heel':
        if (a > 0.48) c.turns[this.boot] = 2;
        if (a < 1.23) return;
        if (c.booking.slips[this.bootTicket] !== 'slot') {
          this.wrap(this.bootTicket);
          return;
        }
        if (!c.boot) {
          c.boot = this.boot;
          c.weightAt = c.time;
          c.sound('hit', 0.93);
        }
        if (a > 1.78 && c.seated) this.load();
        break;
      case 'rain':
        if (!c.pouring?.finished) return;
        if (!c.wet) {
          if (c.time - c.landed > 1.72) this.wrap('rain');
        } else if (c.time - c.landed > 0.75) this.load();
        break;
      case 'wind':
        // A sealed bag fits either tank. If the child chose the larger
        // one, they see the rain overflow the smaller one by 10 mL.
        c.wind.pressTo(c.tanks[c.bagBay].capacity, (a - 0.87) / 0.83);
        if (a > 1.78 && !c.locked) {
          c.locked = true;
          c.pressAt = c.time;
          c.sound('clap', 1.3);
        }
        if (a > 2.4) c.stow();
        if (a > 3.04) this.load();
        break;
      case 'door':
        if (a >= 0.65 && !c.shut) {
          c.shut = true;
          c.sound('hit', 0.8);
        }
        if (a > 2.55) {
          c.roll();
          if (c.shooting === 'over') this.wrap(this.bootTicket);
          else c.run = undefined;
        }
        break;
      case 'return':
        // An overloaded bridge gets a full crossing attempt too. Leave
        // the rejected load at its own bay before returning the ticket.
        if (c.shut) {
          this.opening ??= c.time;
          if (c.time - this.opening < 0.64) return;
          c.shut = false;
          this.at = c.time;
        }
        // Count from the first unobstructed frame. Physics can run slower
        // than the active clock, especially while the shutter is rising.
        if (c.gate < 0.25) this.showing ??= c.clock;
        if (this.holding) return;
        this.returning ??= c.time;
        if (this.retreat > 0.86 && c.pouring && !c.returning) c.drain();
        if (this.retreat > 1.18) {
          c.boot = undefined;
          c.air = 'table';
          c.locked = false;
          c.wind.press(0);
        }
        if (this.retreat > 2.67 && !c.pouring) {
          c.booking.fault = this.fault;
          c.booking.returned = c.clock;
          c.turns.red = 1;
          c.other = false;
          c.read = undefined;
          c.run = undefined;
          c.last = c.time;
        }
    }
  }
}
