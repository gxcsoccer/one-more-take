import { leapTime, recoil, returnTime, pointTime, showReason } from './rules';
import { jugDuration, rim, travel, type Direction } from '../../sim/hat';
import { clamp, ease, initial, lerp } from './pose';
import type { Trick } from './rules';

const beat = (n: number) => (n <= 0 || n >= 1 ? 0 : Math.sin(Math.PI * n));
const pulse = (n: number) => beat(n) ** 2;
export class Show {
  readonly pose = initial();
  private tickle = -100;
  private spun = -100;
  private clapped = -100;
  private reminder = -100;
  private offered?: number;
  remind(now: number) {
    this.reminder = now;
  }
  private rolling = false;
  private backwards = 1;
  private winding = 0;
  private power: Direction = 1;
  private bubbles = [-100, -100];
  private interrupted?: { x: number; y: number; angle: number };
  toy(which: 'quack' | 'stars' | 'slate', dir: Direction) {
    if (which === 'quack') this.tickle = this.pose.time;
    if (which === 'stars') {
      this.spun = this.pose.time;
      this.backwards = dir;
    }
    if (which === 'slate') {
      this.clapped = this.pose.time;
      this.rolling = false;
    }
  }
  roll() {
    this.clapped = this.pose.time;
    this.rolling = true;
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
      miss = mode === 'miss' || mode === 'flop',
      bow = mode === 'bow',
      back = game.resetting;
    const jack = back ? ease((age - 0.56) / 0.39) * (1 - ease((age - 2.24) / 0.53)) : 0;
    const rewind = back ? ease((age - 1.37) / 1.2) : 0;
    p.s = s;
    p.time = time;
    const slateAge = time - this.clapped;
    p.ready = mode === 'ready';
    p.arrow = game.arrow;
    p.earned = game.celebrating && game.final && game.wave !== 3 ? Math.max(0, game.celebrationAge - 2.42) : 0;
    p.boardVisible = p.arrow || p.ready || game.toy || (this.rolling && game.running && slateAge < 0.42);
    p.slate = p.ready ? -1 : slateAge < 1.26 ? slateAge : -1;
    p.raised = p.arrow
      ? 1
      : p.ready
        ? ease(age / 0.45)
        : p.slate >= 0
          ? this.rolling
            ? 1 - ease((p.slate - 0.16) / 0.49)
            : 0.29 * beat(p.slate / 0.63)
          : 0;
    const finish = mode === 'miss' ? game.postMiss : age;
    p.flight = miss ? ease((finish - 0.23) / 0.67) * (1 - ease((finish - 2.52) / 0.59)) : 0;
    p.curtain = miss ? ease((finish - 0.69) / 0.43) * (1 - ease((finish - 2.37) / 0.5)) : 0;
    p.bow = miss ? pulse((finish - 1.37) / 0.73) : bow ? ease((age - 2.81) / 0.62) : 0;
    p.reach = mode === 'flop' ? ease((age - 0.28) / 0.74) * (1 - ease((age - 2.45) / 0.63)) : 0;
    p.sink = bow ? ease((age - 0.26) / 0.86) * (1 - ease((age - 1.75) / 0.81)) : 0;
    p.prize = bow
      ? ease((age - 1.32) / 0.32)
      : game.returning
        ? 1
        : back && game.landed
          ? 1 - ease((age - 0.08) / 0.46)
          : 0;
    p.hanging = false;
    p.homeward =
      p.winch =
      p.steam =
      p.keyDrop =
      p.keySpin =
      p.slip =
      p.claw =
      p.jacket =
      p.shake =
      p.whistle =
      p.down =
      p.hidden =
        0;
    p.applause = game.celebrating || mode === 'wrap' ? 1 : 0;
    p.spin = mode === 'flop' ? 2 * Math.PI * ease((age - 0.35) / 1.3) : 0;
    p.burst = game.celebrating ? clamp((game.celebrationAge - 2.16) / 2.61) : 0;
    p.heat = held(1) ? 1 : pulse((time - this.bubbles[0]) / 0.36);
    p.chill = held(-1) ? 1 : pulse((time - this.bubbles[1]) / 0.36);
    p.ring = game.response(0);
    p.ball = game.response(4);
    p.jam = game.dropped === undefined ? beat((time - game.jam) / 0.91) : 0;
    p.jack = game.dropped === undefined ? 0 : jack;
    p.fall = travel * game.fall;
    p.spray = clamp((time - game.spray) / 1.18);
    const spill = pulse((time - game.spray - 0.38) / 0.58);
    const gold = time - (game.unlocked ?? Infinity);
    const red = time - (game.rang ?? Infinity);
    // Each spring follows its own cam. A reversal never teleports
    // the lid or drops the gate over the returning latch.
    p.unlock =
      game.unlocked === undefined
        ? Math.max(0, p.unlock - 1.45 * dt)
        : ease((gold - 0.47) / 0.39) * (back ? 1 - ease((age - 2.53) / 0.49) : 1);
    p.open =
      game.unlocked === undefined ? Math.max(0, p.open - 2.03 * dt) : ease((gold - 0.81) / 0.67) * (1 - rewind);
    p.chime = Math.sin((time - game.chime) * 22) * beat((time - game.chime) / 1.49);
    // The red float drives the arm both ways. Its last notch clears
    // the lid as the float touches the bell.
    const rod = ease((s.level - 12) / 8.5);
    const gate = game.rang === undefined ? 0.48 * rod : 0.48 + 0.52 * ease(red / 0.59);
    p.gate += (gate * (1 - rewind) - p.gate) * (1 - Math.exp(-10 * dt));
    p.fan = back ? ease((age - 0.18) / 0.58) * (1 - ease((age - 2.6) / 0.58)) : 0;
    const hit = time - game.impact;
    const asking = game.showingNeed ? game.now - game.askAt : 100;
    const lock = game.cue === 'lock',
      bell = game.cue === 'bell';
    const rattle = (type: 'lock' | 'bell', need: boolean) =>
      Math.max(need ? beat((asking - 0.36) / 0.84) : 0, game.obstacle === type ? beat(hit / 0.83) : 0) *
      Math.sin(time * 41);
    p.lockShake = rattle('lock', lock);
    p.barShake = rattle('bell', bell);
    p.rattle = lock ? beat((asking - 1.96) / 0.87) * Math.abs(Math.sin(time * 21)) : 0;

    p.puff = game.response(2);
    const ventAge = time - game.vent;
    p.vent = ease(ventAge / 0.26) * (1 - ease((ventAge - 0.65) / 0.93));
    p.deck = lerp(s.lift, 8.99, p.vent);
    const home = back ? ease((age - 0.14) / 1.24) : 0;
    p.returnLift = back && game.landed ? beat((age - 0.14) / 1.24) : 0;
    p.stride = game.landed ? 1 - home : crossing ? clamp((age - 0.34) / (7 * 0.31)) : 0;
    p.turn = game.landed ? 1 - home : crossing ? clamp((age - 2.51) / 0.52) : 0;
    const wet = game.obstacle === 'lake' && (game.jumping || game.playing || game.mode === 'miss');
    p.shiver = wet ? ease((hit - 0.22) / 0.3) * (1 - ease((hit - 3.56) / 0.45)) : 0;
    p.fracture = wet && game.thinIce && s.ice < 1 ? ease(hit / 0.11) * (1 - ease((hit - 3.6) / 0.47)) : 0;
    p.lights = game.lamps;
    p.expired = mode === 'miss' && finish < 0;
    p.timer =
      p.ready || game.running || (game.wave !== 3 && game.final && (crossing || game.celebrating))
        ? game.celebrating || crossing
          ? game.remaining < 1
            ? game.remaining
            : Math.floor(game.remaining + 1e-9)
          : Math.ceil(game.remaining)
        : 0;
    p.hoist = game.returning
      ? 1
      : bow
        ? 1
        : crossing
          ? ease((age - 0.7) / 0.76)
          : mode === 'attempt'
            ? ease(age / 0.32) * (1 - ease((age - leapTime - recoil - 0.29) / 0.57))
            : 0;
    const laugh = (time - this.tickle) / 0.72,
      peek = pulse(laugh),
      sneeze = beat((time - game.sneeze) / 0.89);
    const knock = beat((time - game.sneeze - 0.33) / 0.33);
    p.bounce = peek * 1.9 + Math.max(0, p.puff) * 2.57 + knock * 1.17 + spill * 1.9;
    p.peck = peek + 0.05 * Math.sin(time * 3.25) + spill * 0.71;
    p.moustache =
      beat(laugh) * Math.sin(19 * clamp(laugh)) + 0.16 * Math.sin(time * 3.25) + sneeze * Math.sin(time * 28);
    const snap = beat((time - this.clapped - 0.46) / 0.57);
    const giggle = beat((time - game.paired) / 0.74);
    p.bounce += snap * 2.96 + giggle * 1.31;
    if (miss) this.interrupted ??= { x: p.excursion, y: p.jump, angle: p.pitch };
    else this.interrupted = undefined;
    this.act(game, dt);
    if (this.interrupted) {
      const back = 1 - ease(age / 0.62);
      p.excursion = this.interrupted.x * back;
      p.jump = this.interrupted.y * back + 2.5 * beat(age / 0.62) * clamp(this.interrupted.x / 13);
      p.pitch = this.interrupted.angle * back;
    }
    p.moustache += snap * Math.sin(time * 20) * 1.4 + giggle * Math.sin(time * 24) * 0.74;
    if (miss) {
      p.peck += pulse(age / 0.49) + 0.6 * pulse((age - 0.41) / 0.4);
      p.bounce += beat(age / 0.56) * 1.23;
    }
    if (bow) {
      p.bounce += 2.14 * beat((age - 2.37) / 0.51);
      p.moustache += 0.9 * beat((age - 0.19) / 0.98) * Math.sin(age * 22);
    }
    const spin = (time - this.spun) / 1.22;
    p.star = beat(spin) * (1 + 0.18 * Math.sin(spin * 17)) + (bow ? beat(age / 2.75) : 0);
    if (mode === 'want') p.star += 0.8 * beat(age / pointTime);
    p.twirl = this.backwards * Math.PI * 2 * ease(spin) + (bow ? Math.PI * 4 * ease(age / 2.7) : 0);
    this.winding += (back ? 11 : crossing ? 8 : game.toy ? 1.75 : 0.76) * dt;
    p.wind = this.winding + 2.2 * peek + Math.PI * 2 * ease(spin);
    if (game.returning) this.returnAct(game);
    // Keep the wing on the failed mechanism before the curtain falls.
    if (mode === 'miss' && finish < 0) {
      const a = finish + showReason;
      p.point = ease((a - 0.22) / 0.36) * ease(-finish / 0.36);
      p.dip =
        game.stoppedAt === 'air'
          ? 1
          : game.stoppedAt === 'key' || game.stoppedAt === 'bell'
            ? -0.38
            : game.returning
              ? 0.24
              : -0.14;
      p.look = game.returning ? 1 : 0;
      p.peck += p.point * (0.65 + 0.23 * Math.sin(a * 6));
    }
    if (p.arrow || p.ready) this.offered ??= game.now - (p.ready ? game.idle : 0);
    else this.offered = undefined;
    p.tapAge = this.offered === undefined ? -1 : (game.now - Math.max(this.offered, this.reminder)) % 4.4;
    p.slateTap = p.tapAge < 0 ? 0 : ease(p.tapAge / 0.24) * ease((4.4 - p.tapAge) / 0.36);
    const look = ease(game.lookAgain / 0.42) * ease((4.32 - game.lookAgain) / 0.39);
    if (look || p.slateTap) {
      const prompt = Math.max(look, p.slateTap);
      p.point = Math.max(p.point, prompt);
      p.dip = 1;
      p.peck += prompt * (0.66 + 0.33 * Math.cos(6 * game.now));
      p.moustache += prompt * Math.sin(24 * time) * 0.73;
    }
    if (s.jug >= 0) {
      // Reach over the brim, steady the wing during the pour, then
      // fold it away. The jug handle follows this wing in world space.
      const reach = ease(s.jug / 0.63) * ease((jugDuration - s.jug) / 0.65);
      p.point = reach;
      p.dip = -0.14;
      p.look = 0;
      p.jump = reach * (rim - p.deck);
      p.excursion = 2.11 * reach;
      p.peck = 0.29 * reach;
      p.bounce = 0;
    }
    return p;
  }

  private returnAct(game: Trick) {
    const p = this.pose;
    const { leg, age, landed } = game.journey;
    const coming = game.mode === 'change';
    const u = leg === 'sail' ? ease((age - 0.48) / 1.98) : landed ? 1 : 0;
    p.open = p.unlock = p.gate = 1;
    p.homeward = 1;
    p.down = coming ? ease((game.age - 0.18) / 1.65) : 1;
    p.winch = game.journey.pull(game.s);
    p.keyDrop = game.journey.drop;
    p.keySpin = game.journey.seated ? 1 : leg === 'drop' ? ease((age - 0.82) / 2.36) : 0;
    p.jacket = game.journey.ice;
    p.hanging = !p.jacket && (leg === 'grip' || leg === 'release');
    p.shake = beat((game.time - game.protest) / 1.05);
    p.peck += p.shake * 0.94;
    p.moustache += p.shake * Math.sin(game.time * 35);
    p.look += p.shake * 0.31;
    p.slip = leg === 'slip' ? p.keyDrop : 0;
    p.claw =
      leg === 'slip'
        ? ease((age - 2.02) / 0.88)
        : p.hanging
          ? 1
          : leg === 'drop' && game.journey.retrieved
            ? 1 - ease(age / 0.46)
            : 0;
    p.whistle = leg === 'sail' ? ease(age / 0.41) * (1 - ease((age - 1.48) / 1.19)) : 0;
    p.steam = leg === 'sail' ? ease(age / 0.46) * (1 - ease((age - 1.57) / 1.21)) : 0;
    p.stride = 1 - u;
    // Park the dial over the clamp before the duck takes off. It can
    // cross to the empty box while the duck is inside the hat.
    const park = 1 + 0.75 * ease((p.keySpin - 0.32) / 0.68);
    p.hoist = leg === 'home' ? park * (1 - ease((age - 0.81) / 1.2)) : park;
    p.turn = 1;
    // Lean into the jet. The beak leads and the crown clears the top masking.
    const arc = 4 * u * (1 - u);
    p.jump = 3.68 * arc;
    p.pitch = -0.5 * arc;
    p.moustache += 0.89 * p.steam * Math.sin(age * 44);
    p.jack = 0;
    p.fall = 0;
    p.fan = 0;
    p.dip = leg === 'lower' ? 1 : leg === 'grip' ? -0.43 : 0.46;
    const wave = game.idle % 8;
    p.point = game.active && !game.final ? ease((wave - 0.23) / 0.36) * (1 - ease((wave - 4.18) / 0.41)) : 0;
    p.peck += p.point * 0.62;
    if (leg === 'home') {
      p.hidden = ease((age - 0.21) / 1.05) * (1 - ease((age - 1.71) / 0.93));
      p.bow = ease((age - 2.81) / 0.62);
      p.spin = Math.PI * 2 * ease((age - 0.22) / 1.13);
      p.pitch = -1.13 * beat((age - 0.07) / 1.41);
      p.deck = lerp(p.deck, rim, ease((age - 1.81) / 0.82));
      p.bounce += 2.9 * beat((age - 2.45) / 0.57);
      p.star = beat(age / 2.53);
    }
  }

  private act(game: Trick, dt: number) {
    const p = this.pose;
    const { mode, age, time, cue } = game;
    const intro = mode === 'want';
    const ageOfAsk = game.showingNeed ? game.now - game.askAt : 100;
    const wave = intro && game.jumpAge < 0 ? age : ageOfAsk;
    const hand = ease((wave - 0.27) / 0.36) * (1 - ease((wave - 4.38) / 0.42));
    const behind = game.showingNeed && (cue === 'lock' || cue === 'bell');
    const look = behind ? ease((wave - 0.96) / 0.71) * (1 - ease((wave - 2.98) / 0.77)) : 0;
    // Gaze follows a spark from the obstruction back to its release.
    p.look = lerp(p.look, look, 1 - Math.exp(-11 * dt));
    p.point = Math.max(game.jumping && game.jumpAge >= 0 ? 0 : hand, look * beat((wave - 1.43) / 1.87));
    p.dip = p.ready || (game.showingNeed && cue === 'air') ? 1 : behind ? -0.28 * look : 0.25;
    p.peck += (0.32 + p.dip * 0.25) * p.point + 0.28 * pulse((wave - 0.86) / 0.54);
    p.bounce += p.point * Math.min(3.15, Math.max(0, rim - 1.98 - p.deck));
    p.moustache += p.point * Math.sin(time * 19) * 0.7;
    // A failed jump lands at the obstruction and springs back. The
    // concertina can deflate independently underneath the airborne duck.
    const t = game.jumpAge;
    p.excursion = p.pitch = p.jump = 0;
    if (game.mode === 'attempt' && t < 0) {
      const peek = beat(game.age / 0.96);
      p.peck += 1.7 * peek;
      p.look = 0.08 * peek;
      p.dip = 1;
    }
    if (game.jumping && t >= 0) {
      const out = clamp(t / leapTime),
        back = clamp((t - leapTime - recoil) / returnTime);
      const a = ease(out) * (1 - ease(back));
      const water = (t < leapTime ? game.blocker : game.obstacle) === 'lake';
      const gap = game.s.ice > 0 ? 23.56 - game.s.ice * 9.2 : 18.57;
      p.excursion = a * (water ? gap : 21.32);
      const arc = 4 * out * (1 - out) + 4 * back * (1 - back);
      // On a partial sheet the toes meet the edge first. Let the
      // fracture travel under them before the foot breaks through.
      const plunge = game.s.ice > 0 ? ease((t - leapTime - 0.19) / 0.2) : 1;
      p.jump = a * (rim - p.deck) + 3.19 * arc - (water ? 3.58 * a ** 6 * plunge : 0);
      p.pitch = (water ? 0.04 : -0.16) * a + 0.19 * Math.sin(out * Math.PI * 2) - 0.31 * Math.sin(back * Math.PI * 2);
      if (water) p.look = 0.46 * a;
      p.moustache += a * Math.sin(time * 41) * 0.95;
    }
    if (mode === 'cross' && game.age <= 0.34) p.jump = rim - p.deck + 2.68 * beat(game.age / 0.34);
    // The launch spring and the jump share one stroke, even with two fingers.
    if (game.jumping || mode === 'cross') p.bounce = Math.min(p.bounce, Math.max(0, rim + 2.4 - p.deck - p.jump));
  }
}
