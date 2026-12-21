import type { Direction } from '../../sim/hat';
import { clamp, ease, initial, lerp } from './pose';
import type { Trick } from './rules';

const pulse = (u: number) => Math.sin(Math.PI * clamp(u)) ** 2;
const beat = (u: number) => Math.sin(Math.PI * clamp(u));

export class Show {
  readonly pose = initial();
  private tickle = -100;
  private spun = -100;
  private pinVelocity = 0;
  private winding = 0;
  private power: Direction = 1;
  private bubbles = [-100, -100];
  toy(which: 'quack' | 'stars') {
    if (which === 'quack') this.tickle = this.pose.time;
    else this.spun = this.pose.time;
  }
  pick(dir: Direction) {
    this.power = dir;
    this.bubbles[dir === 1 ? 0 : 1] = this.pose.time;
  }
  draw(game: Trick, dt: number, held: (dir: Direction) => boolean) {
    const p = this.pose,
      { mode, time, cue, age } = game;
    p.s = game.readings();
    p.time = time;
    p.cue = cue;
    const winding = mode === 'wind',
      miss = mode === 'miss',
      crossing = mode === 'cross',
      bow = mode === 'bow';
    p.slate = winding ? age : -1;
    const finish = mode === 'wrap' || bow;
    const theatre = miss && cue < 2;
    const flight = theatre ? ease((age - 0.23) / 0.67) * (1 - ease((age - 2.31) / 0.58)) : 0;
    p.flight = flight;
    p.bow = theatre ? pulse((age - 1.27) / 0.79) : bow ? pulse((age - 0.29) / 1.18) : 0;
    p.curtain = theatre ? ease((age - 0.68) / 0.45) * (1 - ease((age - 2.15) / 0.45)) : 0;
    p.stride = cue === 4 ? 1 : crossing ? clamp((age - 0.19) / (7 * 0.31)) : 0;
    p.turn = cue === 4 ? 1 : crossing ? clamp((age - 2.36) / 0.49) : 0;
    p.clock = Math.max(ease((p.stride - 0.24) / 0.48), flight);
    p.heat = held(1) ? 1 : pulse((time - this.bubbles[0]) / 0.34);
    p.chill = held(-1) ? 1 : pulse((time - this.bubbles[1]) / 0.34);
    const ring = game.response(0),
      column = game.response(1),
      puff = game.response(2);
    p.ring = ring;
    p.column = column * 1.61;
    p.puff = 1.23 * puff;
    const laugh = (time - this.tickle) / 0.72;
    const peek = pulse(laugh);
    p.bounce = peek * 1.9 + Math.max(0, puff) * 3.6;
    p.peck = peek + 0.045 * Math.sin(time * 3.25);
    p.moustache = beat(laugh) * Math.sin(19 * clamp(laugh)) + 0.16 * Math.sin(time * 3.25);
    if (miss) {
      p.peck += pulse(age / 0.49) + 0.6 * pulse((age - 0.41) / 0.4);
      p.bounce += beat(age / 0.56) * (cue === 2 ? 3.6 : 1.21);
      if (cue >= 2) p.moustache += beat(age / 1.02) * Math.sin(age * 21);
    }
    if (winding) {
      p.bounce += 2.7 * beat(age / 0.65);
      p.peck += 0.72 * pulse((age - 0.55) / 0.58);
    }
    if ((cue === 2 && mode === 'align') || (cue === 3 && game.idle > 2.4 && !crossing))
      p.peck += 0.45 * pulse((age % 2.3) / 0.54);
    const speed = winding ? 11 : crossing ? 8 : game.toy ? 1.7 : 0.46;
    this.winding += speed * dt;
    p.wind = this.winding + 2.2 * peek + Math.PI * 2 * ease((time - this.spun) / 0.82);
    const spin = time - this.spun;
    p.lights =
      spin < 1
        ? Math.floor(12 * ease(spin))
        : game.toy
          ? 12
          : winding
            ? Math.floor(12 * ease(age / 0.98))
            : game.lamps;
    p.lit = game.toy || miss || winding || finish ? -1 : cue;
    const delta = p.s.drop - p.fall;
    // The fork withdraws before the pin moves. The collar has to
    // carry the pin's settled weight before the fork can reach it.
    if (delta !== 0) {
      if (delta < 0) p.fall = lerp(p.fall, p.s.drop, Math.min(1, dt * 16));
      else {
        this.pinVelocity += 490 * dt;
        p.fall = Math.min(p.s.drop, p.fall + this.pinVelocity * dt);
      }
      if (Math.abs(p.s.drop - p.fall) < 0.01) {
        p.fall = p.s.drop;
        this.pinVelocity = 0;
      }
    }
    const clutched = cue > 1 || (cue === 1 && mode === 'align');
    const moving = time - Math.max(game.struck[0], game.struck[1]) < 0.43;
    let retract = clutched ? 0 : moving ? 3.318 : 1.584;
    if (miss && cue < 2) retract = lerp(3.318, p.s.liquid >= 60 ? 1.879 : 1.237, beat(age / 0.72));
    p.fork = lerp(p.fork, retract, 1 - Math.exp(-21 * dt));
    return p;
  }
  get selected() {
    return this.power;
  }
  get glint() {
    return beat((this.pose.time - this.spun) / 1.05);
  }
}
