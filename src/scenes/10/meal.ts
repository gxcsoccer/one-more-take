import { clamp, dt, ease, type Pair, type Organ } from '../../sim/body';
import { Mouth, toWorld } from '../../sim/body/digest';
import { Gullet } from '../../sim/body/gullet';
import { Stomach } from '../../sim/body/stomach';
import { Intestine, type Particle } from '../../sim/body/absorption';
import { Journey } from '../../sim/body/journey';
import { chewing, squeezing, churning, meal } from '../../sim/body/meal';

export const organs = ['mouth', 'gullet', 'stomach', 'small', 'large'] as const;
export type Part = (typeof organs)[number];
// Return exactly zero outside the gesture, including the far endpoint.
export const pulse = (x: number) => (x <= 0 || x >= 1 ? 0 : Math.sin(Math.PI * x));
export const order = (part: Part) => organs.indexOf(part);
export type Beat =
  | 'chomp'
  | 'gulp'
  | 'squeeze'
  | 'rock'
  | 'gold'
  | 'drop'
  | 'back'
  | 'jam'
  | 'burp'
  | 'pop'
  | 'knock'
  | 'chime'
  | 'quack'
  | 'click'
  | 'slate'
  | 'wind'
  | 'print'
  | 'swish'
  | 'bell'
  | 'drum'
  | 'rumble'
  | 'juice'
  | 'parcel'
  | 'paper'
  | 'press';
export type Play = (beat: Beat, pitch?: number) => void;

// Project the wall in the close-up glass onto a straight, short stretch of
// gut. The same particles and crossing test drive both scales of the puppet.
// In this theatre the hand advances the food. There is no conveyor belt.
const lane = (y: number): Pair[] => [
  [0, y],
  [300, y],
  [600, y],
  [900, y],
];
const routes = { lumen: lane(0), colon: lane(0), lower: lane(124), upper: lane(-250) };
const ticket = {
  ...meal,
  nutrients: { ...meal.nutrients, needed: 1, flow: 0, fractions: [0.12, 0.25, 0.38, 0.51, 0.64, 0.77, 0.89] },
  water: { ...meal.water, needed: 1, origin: { x: 0, y: 0 }, zoom: 1, flow: 0 },
};
const sweep = Math.PI * 2;

// A single chocolate biscuit. The entrance of each organ belongs to the
// same Journey. A shutter, a switch of lens and a failed squeeze cannot
// create more material.
export class Meal {
  readonly mouth = new Mouth(chewing);
  readonly gullet = new Gullet(squeezing, true);
  readonly stomach = new Stomach({ ...churning, turns: 2 });
  small!: Intestine;
  large!: Intestine;
  chain = new Journey(ticket, 1);
  time = 0;
  since = 0;
  ended = false;
  jam = -10;
  reverse = -10;
  private retreat = 0;
  private pourAt = -1;
  private openAt = -1;
  private throatAt = -1;
  private leaveAt = -1;
  private squeezeAt = -12;
  private reserve = 0;
  private angle = 0;
  private filterClock = 0;
  private swallowAt = -1;
  private squeezeLeft = 0;
  private dripAt = -5;
  private nextParticle = 0;
  private leaving = false;
  private stroke = 0;
  private pedal = 0;
  private lastRock = -10;
  // A hurried squeeze can carry several partially drawn drops onward.
  // Keep a separate return arc for each one, including consecutive misses.
  private swept = new Map<Particle, { from: number; at: number }>();
  private returning?: { drop: Particle; from: number };
  lean = 0;
  // Only the shutter can hold a photograph. The live set holds the
  // last readable crossing until the hand carries on to the colon.
  constructor(private sound: Play = () => {}) {}
  get part(): Part {
    return organs[this.chain.stage - 1];
  }
  get organ(): Organ {
    return this[this.part];
  }
  get pushing() {
    return this.squeezeLeft > 0;
  }
  get ready() {
    return this.mouth.ready && this.mouth.swallowing < 0;
  }
  get hiccup() {
    return pulse((this.time - this.jam) / 1.45);
  }
  get back() {
    return pulse((this.time - this.reverse) / 0.84);
  }
  get down() {
    return (this.gullet.distance - squeezing.start) / (squeezing.exit - squeezing.start);
  }
  get throatPosition() {
    return 0.12 * ease(this.since / 0.53) + 0.62 * this.down + 0.26 * this.delivery;
  }
  // The brass reference line is partway down the curved neck, but
  // in the middle of the straight close-up. Both must agree at contact.
  get inGlass() {
    const d = this.throatPosition;
    return d < 0.3205 ? (0.5065 * d) / 0.3205 : 0.5065 + (0.4935 * (d - 0.3205)) / 0.6795;
  }
  get tilt() {
    return Math.sin(this.pedal) * 0.24 * this.stomach.strain;
  }
  get hold() {
    return this.pourAt < 0 ? 0 : ease((this.time - this.pourAt) / 2.12);
  }
  get delivery() {
    return this.throatAt < 0 ? 0 : ease((this.time - this.throatAt) / 2.08);
  }
  get split() {
    return this.openAt < 0 ? 0 : ease((this.time - this.openAt) / 1.38);
  }
  get pressing() {
    return this.reserve;
  }
  get juice() {
    return pulse((this.time - this.squeezeAt) / 1.29);
  }
  slosh() {
    if (this.part !== 'stomach' || this.pourAt >= 0) return;
    this.squeezeAt = this.time;
    this.sound('juice');
  }
  pour() {
    if (this.part !== 'stomach' || !this.stomach.smooth || this.pourAt >= 0) return false;
    this.pourAt = this.time;
    this.sound('gulp');
    return true;
  }
  // A squeeze during the tongue's hand-off belongs to this bite.
  // Store its travel now and use it once the bolus reaches the neck.
  get swallowingNow() {
    return this.part === 'mouth' && this.swallowAt >= 0;
  }
  get inTransit() {
    return (
      this.swallowingNow ||
      (this.part === 'gullet' && this.throatAt >= 0) ||
      (this.part === 'stomach' && this.pourAt >= 0) ||
      (this.leaving && !this.ended)
    );
  }
  get readyToWrap() {
    return this.part === 'large' && !this.left && !this.movingDrop && !this.leaving && !this.ended;
  }
  get soggy() {
    return this.readyToWrap && this.large.count < this.large.total;
  }
  get cores() {
    // A dull centre stays with each piece the juices have not reached.
    return (
      ticket.nutrients.fractions.length -
      this.chain.supply(this.part === 'mouth' ? Math.max(4, Math.floor(this.mouth.wet)) : this.chain.wet)
    );
  }
  get loose() {
    return this.small ? this.small.total - this.small.count : 0;
  }
  get waterProof() {
    return (
      this.part === 'large' &&
      !this.leaving &&
      this.reserve === this.large.total &&
      this.large.count === this.large.total
    );
  }
  get flush() {
    return this.leaveAt < 0 ? 0 : ease((this.time - this.leaveAt) / 2.03);
  }
  get mass() {
    return this.part === 'small' ? this.split : this.part === 'large' ? 1 : 0;
  }
  get left() {
    return this.part === 'large' ? this.large.total - this.reserve : 0;
  }
  get eaten() {
    return this.mouth.chews;
  }
  get readyToPass() {
    return this.proof && this.small.count === this.reserve;
  }
  get spent() {
    return this.time - this.dripAt;
  }
  get proof() {
    // Wait for a bead in the red vessel. The hand may take the shot at
    // any time after this, including after the final crossing has settled.
    return this.part === 'small' && !this.leaving && this.small.count > 0;
  }
  get onWayOut() {
    return this.leaving;
  }
  get fraction() {
    const tube = this.part === 'small' ? this.small : this.large;
    return tube ? clamp(tube.particles.reduce((amount, q) => amount + ease(this.transit(q)), 0) / tube.total) : 0;
  }
  get flow() {
    if (this.part === 'small') {
      const at = 0.084 * ease(this.since / 0.59) + 0.54 * this.fraction;
      return at + (1 - at) * this.flush;
    }
    if (this.part === 'large') {
      // A wet parcel can reach the end too. Its position follows the
      // sections travelled, while its size follows the water actually lost.
      const n = this.reserve;
      const last = n ? this.large.particles[n - 1] : undefined;
      const steps = last?.pass ? n - 1 + ease(this.transit(last)) : n;
      return 0.025 * ease(this.since / 0.46) + (0.79 * steps) / this.large.total + 0.185 * this.flush;
    }
    return 0;
  }
  get swallowing() {
    return this.swallowAt < 0 ? 0 : ease((this.time - this.swallowAt) / 2.04);
  }
  // The tongue only sends the bite back on a deliberate swallow.
  chew() {
    const p = this.mouth;
    if (this.part !== 'mouth' || p.swallowing >= 0 || this.time - this.jam < 1.45) return false;
    const jaw = toWorld(p.level, { x: -56, y: 115 });
    if (!p.down(jaw)) return false;
    p.up();
    return true;
  }
  swallow() {
    const p = this.mouth;
    if (this.part !== 'mouth' || p.swallowing >= 0 || this.time - this.jam < 1.45) return;
    if (!p.ready) {
      this.jam = this.time;
      this.sound('jam');
      return;
    }
    // Lift the tongue by pressing the food through the same gate as a swipe.
    p.down(toWorld(p.level, p.position));
    p.move(toWorld(p.level, p.level.opening));
    p.up();
    if (p.swallowing >= 0) {
      this.swallowAt = this.time;
      this.sound('gulp');
    }
  }
  squeeze(ahead: boolean, span = 0.35) {
    if ((!this.swallowingNow && this.part !== 'gullet') || this.down >= 1 || this.time - this.reverse < 0.55) return;
    if (ahead) {
      this.squeezeLeft = 0;
      this.reverse = this.time;
      this.retreat = Math.min(this.down, 0.21);
      this.sound('back');
      return;
    }
    if (!this.pushing) this.sound('squeeze', this.down);
    this.squeezeLeft = clamp(this.squeezeLeft + span, 0, 1 - this.down);
    // When the muscle reaches the last few millimetres the wave can
    // finish travelling. A child needn't aim below the stomach itself.
    if (this.down + this.squeezeLeft > 0.934) this.squeezeLeft = 1 - this.down;
  }
  private contract() {
    const p = this.gullet,
      dist = squeezing.exit - squeezing.start;
    // A pressure wave on the far side briefly sends the lump up. It
    // stays swallowed, and the gullet never changes its composition.
    const t = this.time - this.reverse;
    if (t <= 0.42 + dt && this.retreat > 0) {
      p.distance = Math.max(
        squeezing.start,
        p.distance - dist * this.retreat * (ease(t / 0.42) - ease((t - dt) / 0.42))
      );
    }
    if (!this.pushing) return;
    const delta = Math.min(this.squeezeLeft, dt * 0.56);
    if (p.down(p.where(p.ring))) {
      p.move(p.where(p.ring + dist * delta + (this.down + delta >= 1 - 1e-8 ? 0.01 : 0)));
      p.up();
    }
    this.squeezeLeft = this.down >= 1 ? 0 : Math.max(0, this.squeezeLeft - delta);
    if (this.down >= 1 && this.throatAt < 0) {
      this.throatAt = this.time;
      this.sound('gulp');
    }
  }
  // The bag rocks either way. Each displacement rolls the mixture
  // around the wall. A stationary tap never grinds food in the stomach.
  rock(dx: number, dy: number) {
    const p = this.stomach;
    if (this.part !== 'stomach' || p.smooth) return;
    const arc = Math.min(1.5, Math.hypot(dx, dy)) * sweep * 0.28;
    if (arc < 0.0001) return;
    if (this.time - this.lastRock > 0.31) {
      this.lastRock = this.time;
      this.sound('rock', p.progress);
    }
    const at = () => toWorld(p.level, p.orbit(this.angle, 0.87));
    p.down(at());
    const steps = Math.ceil(arc / 0.21);
    for (let i = 0; i < steps && !p.smooth; i++) {
      this.angle += arc / steps;
      p.move(at());
    }
    p.up();
    this.pedal += arc;
    this.lean = clamp(this.lean + dx * 0.55 + dy * 0.14, -1, 1);
  }
  get movingDrop() {
    return (
      this.part === 'large' &&
      (this.stroke > 0 || !!this.returning || this.large.particles.some((q) => q.pass && !q.pass.entered))
    );
  }
  get returningDrop() {
    return this.returning?.drop;
  }
  // Press the next segment once. Moving on before the crossing completes
  // leaves that drop in the parcel. A backward drag unwinds one segment.
  wring(backwards: boolean) {
    if (this.part !== 'large' || this.leaving || this.ended || this.returning || this.time - this.reverse < 0.84)
      return false;
    const tube = this.large;
    const previous = tube.particles[this.reserve - 1];
    if (backwards) {
      if (previous) {
        if (previous.pass) {
          const from = this.transit(previous);
          if (!tube.returnWater(previous)) return false;
          this.returning = { drop: previous, from };
        }
        this.reserve--;
      }
      this.reverse = this.time;
      this.sound('back');
      return true;
    }
    if (!this.left || this.stroke || this.time === this.dripAt) return false;
    if (previous?.pass && !previous.pass.entered) {
      const from = this.transit(previous);
      if (!tube.returnWater(previous)) return false;
      this.swept.set(previous, { from, at: this.time });
      this.sound('rumble');
    }
    const next = tube.particles[this.reserve];
    if (!this.drawParticle(tube, next)) return false;
    this.reserve++;
    return true;
  }
  // A stroke rolls the wall over a particle. A press on the thick
  // intestine can push one drop out of its damp residue.
  brush(amount: number) {
    if (this.ended || this.leaving || this.returning || (this.part !== 'small' && this.part !== 'large')) return;
    const tube = this.part === 'small' ? this.small : this.large;
    if (tube.ending) return;
    if (!tube.water && this.openAt < 0) {
      this.openAt = this.time;
      this.nextParticle = this.time + 1.38;
      this.sound('juice');
    }
    const more = Math.min(tube.total - this.reserve, Math.floor(Math.max(amount, 0)));
    if (!more) return;
    this.reserve += more;
    this.stroke += more;
    this.releaseDot(tube);
  }
  private releaseDot(tube: Intestine) {
    if (this.time < this.nextParticle || this.stroke < 1 || tube.ending || this.leaving) return;
    const particle = tube.available[0];
    if (particle && this.drawParticle(tube, particle)) this.stroke--;
  }
  private drawParticle(tube: Intestine, particle: Particle) {
    if (!tube.down(particle.pos)) return false;
    tube.move(particle.goal.point);
    tube.up();
    if (!particle.pass) return false;
    this.swept.delete(particle);
    this.dripAt = this.time;
    this.nextParticle = this.time + 0.47;
    this.sound(tube.water ? 'drop' : 'gold', 1 - tube.available.length / tube.total);
    return true;
  }
  transit(q: Particle) {
    const back = this.swept.get(q);
    if (back) return back.from * (1 - ease((this.time - back.at) / 0.55));
    if (this.returning?.drop === q) return this.returning.from * (1 - ease((this.time - this.reverse) / 0.84));
    if (!q.pass) return 0;
    const tube = this.large?.particles.includes(q) ? this.large : this.small;
    return clamp((tube.age + this.filterClock * dt - q.pass.at) / 0.16);
  }
  continue() {
    if (!this.readyToPass) return false;
    this.small.down(this.small.exit);
    this.small.up();
    this.leaving = this.small.ending;
    if (this.leaving) {
      this.leaveAt = this.time;
      this.sound('gulp');
      this.stroke = 0;
    }
    return this.leaving;
  }
  wrap() {
    if (!this.readyToWrap) return false;
    this.large.down(this.large.exit);
    this.large.up();
    this.leaving = this.large.ending;
    if (this.leaving) {
      this.leaveAt = this.time;
      this.sound('paper');
    }
    return this.leaving;
  }
  private filter(p: Intestine, held: boolean) {
    for (const [q, b] of this.swept) if (this.time - b.at >= 0.55) this.swept.delete(q);
    if (this.returning && this.time - this.reverse >= 0.84) this.returning = undefined;
    this.releaseDot(p);
    // Lengthen the .16 second crossing for the macro lens. Once
    // the nutrients arrive, leave the last few on the blood side
    // in view until a deliberate press further along the tract.
    if (!p.water && !this.leaving && p.ready && !p.particles.some((q) => q.pass && !q.pass.entered)) return;
    const empty = p.water && p.count === p.total;
    if (empty && (!this.leaving || held)) return;
    this.filterClock += p.ending || p.won || empty ? 1 : 0.086;
    if (this.filterClock >= 1) {
      this.filterClock--;
      p.step();
    }
  }
  private change(q: Journey) {
    this.chain = q;
    this.since = 0;
    this.stroke = 0;
    this.leaving = false;
    this.reserve = 0;
    this.leaveAt = -1;
    this.filterClock = 0;
    if (this.part === 'small') this.small = new Intestine(ticket.nutrients, routes, q.supply());
    if (this.part === 'large') this.large = new Intestine(ticket.water, routes);
    this.sound('pop', q.stage / 6);
  }
  step(held = false) {
    this.time += dt;
    this.since += dt;
    if (this.ended) return;
    const p = this.organ;
    const chewed = this.eaten;
    if (p === this.gullet) this.contract();
    if (p === this.stomach && !held) this.lean *= 0.92;
    if (p instanceof Intestine) this.filter(p, held);
    else if (p === this.stomach && this.stomach.smooth && this.pourAt < 0) this.stomach.strain *= Math.exp(-4 * dt);
    else p.step();
    if (this.eaten !== chewed) this.sound('chomp', this.mouth.amount);
    if (held && !(this.swallowingNow && this.pushing)) return;
    if (p === this.mouth && this.swallowing < 1) return;
    if (p === this.gullet && this.delivery < 1) return;
    if (p === this.stomach && this.hold < 1) return;
    if (p instanceof Intestine && this.flush < 1) return;
    const next = this.chain.next(p);
    if (next) this.change(next);
    else if (this.chain.last && p.won && p.age - p.won.at > 0.48) {
      this.ended = true;
      this.since = 0;
      this.sound('parcel');
    }
  }
}
