import { rim, travel, type Direction } from '../../sim/hat';
import { clamp, ease, initial, lerp } from './pose';
import type { Trick } from './rules';

const beat = (n: number) => (n <= 0 || n >= 1 ? 0 : Math.sin(Math.PI * n));
const pulse = (n: number) => beat(n) ** 2;
export class Show {
  readonly pose = initial();
  private tickle = -100;
  private spun = -100;
  private clapped = -100;
  private backwards = 1;
  private winding = 0;
  private power: Direction = 1;
  private bubbles = [-100, -100];
  toy(which: 'quack' | 'stars' | 'slate', dir: Direction) {
    if (which === 'quack') this.tickle = this.pose.time;
    if (which === 'stars') {
      this.spun = this.pose.time;
      this.backwards = dir;
    }
    if (which === 'slate') this.clapped = this.pose.time;
  }
  pick(dir: Direction) {
    this.power = dir;
    this.bubbles[dir === 1 ? 0 : 1] = this.pose.time;
  }
  get selected() {
    return this.power;
  }
  get glint() {
    return beat((this.pose.time - this.spun) / 1.24);
  }
  draw(game: Trick, dt: number, held: (dir: Direction) => boolean) {
    const p = this.pose,
      { mode, time, age, s } = game;
    const crossing = mode === 'cross',
      miss = mode === 'miss',
      bow = mode === 'bow',
      finish = bow || mode === 'wrap';
    const back = game.resetting,
      jack = back ? ease((age - 0.24) / 0.32) * (1 - ease((age - 1.49) / 0.41)) : 0;
    const release = back ? ease(age / 0.32) : 0;
    p.s = s;
    p.time = time;
    p.slate = back ? age - 2.02 : time - this.clapped < 1.28 ? time - this.clapped : bow && age < 1.26 ? age : -1;
    p.flight = miss ? ease((age - 0.23) / 0.67) * (1 - ease((age - 2.52) / 0.59)) : 0;
    p.curtain = miss ? ease((age - 0.69) / 0.43) * (1 - ease((age - 2.37) / 0.5)) : 0;
    p.bow = miss ? pulse((age - 1.37) / 0.73) : bow ? pulse((age - 1.25) / 1.08) : 0;
    p.applause = finish ? 1 : 0;
    p.spin = bow ? Math.PI * 2 * ease((age - 0.24) / 1.04) : 0;
    p.burst = bow ? clamp((age - 0.31) / 2.6) : 0;
    p.heat = held(1) ? 1 : pulse((time - this.bubbles[0]) / 0.36);
    p.chill = held(-1) ? 1 : pulse((time - this.bubbles[1]) / 0.36);
    p.ring = game.response(0);
    p.ball = game.response(4);
    p.jam = game.dropped === undefined ? beat((time - game.jam) / 0.91) : 0;
    p.jack = game.dropped === undefined ? 0 : jack;
    p.fall = travel * game.fall;
    p.spray = clamp((time - game.spray) / 1.18);
    p.blow = clamp((time - game.pop) / 1.61);
    const spill = pulse((time - game.spray - 0.38) / 0.58);
    p.catch = game.coupled === undefined ? 0 : ease((time - game.coupled) / 0.26) * (1 - release);
    const trying = game.dropped !== undefined && !back && game.coupled === undefined;
    p.loose = trying ? pulse((age % 1.9) / 0.91) : 0;
    const q = trying ? lerp(3.28, 1.32, p.loose) : 3.28;
    p.forkSet = game.forkSet ? 1 - release : 0;
    p.fork = lerp(q, 0, p.catch);
    p.rattle = game.dropped === undefined && !game.toy && !back ? beat((age % 2.35) / 0.52) : 0;

    const reached = game.lifted !== undefined;
    const locked = Math.max(6.15, Math.min(s.lift, 11.1) - 2.67);
    p.puff = game.response(2);
    // A stuck elevator strains against its stop. The duck sinks into
    // the hat at the actual clap, after the toy, not on first contact.
    const free = game.toy || mode === 'wind';
    const floor = free ? s.lift : reached ? rim : lerp(locked, s.lift, p.catch);
    const returning = lerp(floor, s.lift, ease((age - 1.19) / 0.81));
    p.deck = back ? lerp(returning, locked, ease((age - 2.52) / 0.32)) : floor;
    const backProgress = miss ? (age - 0.29) / 0.68 : (age - 0.23) / 1.11;
    p.returnLift = (back || miss) && game.landed ? beat(backProgress) : 0;
    const home = back || miss ? ease(backProgress) : 0;
    p.stride = game.landed ? 1 - home : crossing ? clamp((age - 0.34) / (7 * 0.31)) : 0;
    p.turn = game.landed ? 1 - home : crossing ? clamp((age - 2.51) / 0.52) : 0;
    p.shiver = game.landed && !back && !finish ? s.ice : 0;
    // The two strings actually retract before the duck walks below the
    // clock. Only lower it above the empty hat after the walk.
    p.lights = game.lamps;
    p.timer = game.final && !back && !finish ? Math.ceil(game.remaining) : 0;
    p.hoist = crossing ? ease(age / 0.33) * (1 - ease((age - 2.53) / 0.57)) : 0;
    p.clock = game.landed ? 1 : crossing ? ease((age - 0.51) / 1.74) : 0;
    const laugh = (time - this.tickle) / 0.72,
      peek = pulse(laugh),
      sneeze = beat((time - game.sneeze) / 0.89);
    const knock = beat((time - game.sneeze - 0.33) / 0.33);
    const needIce = reached && !game.landed && game.active;
    const peering = needIce || p.shiver > 0 ? pulse((age % 2.37) / 0.62) : 0;
    p.bounce = peek * 1.9 + Math.max(0, p.puff) * 2.57 + knock * 1.17 + spill * 1.9;
    p.peck = peek + 0.05 * Math.sin(time * 3.25) + 0.65 * peering + spill * 0.71;
    p.moustache =
      beat(laugh) * Math.sin(19 * clamp(laugh)) + 0.16 * Math.sin(time * 3.25) + sneeze * Math.sin(time * 28);
    const snap = beat((time - this.clapped - 0.46) / 0.57);
    const giggle = beat((time - game.paired) / 0.74);
    p.bounce += snap * 2.96 + giggle * 1.31;
    // When the lever is loose the duck tries to jump the lip. Its
    // movement, and the pin rattling in sympathy, show the obstruction.
    if (game.active && !game.toy && !reached && !game.landed) {
      const effort = (age + 0.03) % 4.7;
      p.bounce += 1.78 * beat(effort / 0.54) + 0.85 * beat((effort - 0.6) / 0.37);
      p.peck += 0.67 * pulse((effort - 0.37) / 0.51);
      p.moustache += beat(effort / 0.97) * 0.52 * Math.sin(time * 24);
    }
    p.moustache += snap * Math.sin(time * 20) * 1.4 + giggle * Math.sin(time * 24) * 0.74;
    if (miss) {
      p.peck += pulse(age / 0.49) + 0.6 * pulse((age - 0.41) / 0.4);
      p.bounce += beat(age / 0.56) * 1.23;
    }
    if (back) {
      p.bounce += 3.8 * beat((age - 1.84) / 0.72);
      p.peck += 0.72 * pulse((age - 2.44) / 0.64);
    }
    if (bow) {
      p.bounce += 3.26 * beat((age - 0.24) / 1.04) + 1.42 * beat((age - 2.42) / 0.57);
      p.moustache += 0.9 * beat((age - 0.19) / 0.98) * Math.sin(age * 22);
    }
    const spin = (time - this.spun) / 1.22;
    p.star = beat(spin) * (1 + 0.18 * Math.sin(spin * 17)) + (bow ? beat(age / 2.75) : 0);
    p.twirl = this.backwards * Math.PI * 2 * ease(spin) + (bow ? Math.PI * 4 * ease(age / 2.7) : 0);
    this.winding += (back ? 11 : crossing ? 8 : game.toy ? 1.75 : 0.76) * dt;
    p.wind = this.winding + 2.2 * peek + Math.PI * 2 * ease(spin);
    return p;
  }
}
