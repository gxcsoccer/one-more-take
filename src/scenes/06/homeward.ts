import { dt as tick, fusion } from '../../sim/elements/materials';
import { capacity, whistleCharge, type Direction, type Reading } from '../../sim/hat';
import { choiceTime } from './crossing';
import type { Leg } from './journey';
import { clamp } from './pose';
import type { HomeSave } from './progress';
import type { Beat, Trick } from './rules';

export const stations = ['ring', 'key', 'pool', 'air'] as const;
export type Station = (typeof stations)[number];
const part = { ring: 0, key: 'key', pool: 3, air: 2 } as const;
const work: Partial<Record<Leg, Station>> = { grip: 'ring', melt: 'key', release: 'key', boil: 'pool', lower: 'air' };
const wrongTicks = 54;
export const reaction = 3.74;
type Pack = { site: Station; dir: Direction };
type Shot = Pack & { insert?: Reading[]; wrong: boolean; started: number; gap: number; ticks: number };

function stop(g: Trick) {
  g.journey.stop();
  for (const i of [0, 1, 2, 3] as const) g.machine.stop(i);
  g.s = g.machine.read();
}

// Rebuild completed actions through the same thermostat, winch and
// whistle as the live scene. No frame, sound or partial throw is replayed.
function rebuild(g: Trick, s: HomeSave) {
  g.mode = 'return';
  g.age = 0;
  g.remaining = s.remaining;
  const { step } = s;
  const run = (i: 0 | 2 | 3, dir: Direction, done: (r: Reading) => boolean) => {
    for (let n = 0; n < 16 / tick && !done(g.machine.read()); n++) {
      g.machine.touch(i, dir, true);
      g.machine.step(tick, false, 'home');
    }
    g.machine.stop(i);
  };
  if (step !== 'grip') run(0, -1, (r) => r.ring <= 14);
  if (step === 'lower' || step === 'home') run(3, 1, (r) => r.steam >= whistleCharge);
  if (step === 'home') run(2, -1, (r) => r.gas <= 7.2);
  g.journey.restore(step, !!s.recovered);
  g.s = g.machine.read();
}

// A detour is shown on the prop the child chose. Reversing just this
// insert prevents a premature whistle, or a second turn of a seated key.
function insert(g: Trick, site: Station, dir: Direction) {
  const machine = g.machine.preview();
  const i = site === 'key' ? 1 : part[site];
  const frames = [g.s];
  for (let n = 0; n < wrongTicks; n++) {
    machine.touch(i, dir, true);
    machine.step(tick, false, 'home');
    frames.push(machine.read());
  }
  return frames;
}

export class Homeward {
  private entered: number;
  private marked: number;
  private clockAt: number;
  private help = false;
  private shot?: Shot;
  private replay?: Shot;
  private failedAt = 0;
  private half = false;
  private hold = 0;
  private debt = 0;
  private approach = 0;
  misses = 0;
  constructor(
    readonly game: Trick,
    save: HomeSave | undefined,
    private readonly sound: (event: Beat, dir?: number) => void
  ) {
    this.entered = this.marked = this.clockAt = game.now;
    if (save) {
      rebuild(game, save);
      this.misses = save.misses;
      this.help = !!save.help;
    }
  }
  get leg() {
    return this.game.journey.leg;
  }
  get goal() {
    return work[this.leg];
  }
  get need(): Direction {
    return this.leg === 'melt' || this.leg === 'boil' ? 1 : -1;
  }
  get filming() {
    return this.game.final;
  }
  get now() {
    return this.game.now;
  }
  get since() {
    return this.now - this.entered;
  }
  get zoom() {
    return this.approach;
  }
  get pack(): Pack | undefined {
    return this.shot;
  }
  get flight() {
    return this.shot ? clamp((this.game.time - this.shot.started) / 0.44) : 0;
  }
  get fault() {
    return this.replay?.site ?? (this.leg === 'slip' ? 'slip' : undefined);
  }
  get failureAge() {
    return this.replay ? this.now - this.failedAt : this.leg === 'slip' ? this.game.journey.age : -1;
  }
  get effect() {
    return this.replay ?? this.shot;
  }
  get reading() {
    const a = this.effect;
    if (!a?.insert) return this.game.s;
    const t = this.replay ? clamp((reaction - this.failureAge) / 0.72) : 1;
    return a.insert[Math.round(t * a.ticks)];
  }
  get liquid() {
    const s = this.reading;
    if (s.ice === 1) return 0;
    return Math.max(1, Math.round(capacity * s.fill * (1 - s.ice)));
  }
  get available() {
    return this.game.mode === 'return' && !!this.goal && !this.replay && (!this.approach || !!this.shot);
  }
  get lit(): readonly Station[] {
    return !this.available || this.shot ? [] : this.filming ? stations : [this.goal!];
  }
  get cue() {
    if (!this.available || this.shot) return -1;
    if (this.filming) {
      if (!this.help || this.since < choiceTime) return -1;
      return Math.min(this.since - choiceTime, this.now - this.marked) % 3.9;
    }
    const a = this.now - this.marked - 1.27;
    return a < 0 ? -1 : a % 4.1;
  }
  private get keyGap() {
    const j = this.game.journey;
    return j.ice + Math.max(0, -j.temperature) / fusion;
  }
  private get gap() {
    const { s } = this.game;
    switch (this.leg) {
      case 'grip':
        return s.ring - 14;
      case 'melt':
        return this.keyGap;
      case 'boil':
        return (
          4.5 * s.ice +
          Math.max(0, -s.water) / 6 +
          (100 - Math.max(0, s.water)) / 18 +
          4 * clamp(1 - s.steam / whistleCharge)
        );
      case 'lower':
        return s.gas - 7.2;
      default:
        return 0;
    }
  }
  get progress() {
    const a = this.shot;
    return !a || a.wrong || !a.gap ? 0 : clamp(1 - (a.site === 'key' ? this.keyGap : this.gap) / a.gap);
  }
  snapshot(): HomeSave {
    const step =
      this.leg === 'slip' ? 'grip' : this.leg === 'drop' ? 'boil' : this.leg === 'sail' ? 'lower' : this.leg;
    const s: HomeSave = { step, remaining: this.game.remaining, misses: this.misses };
    if (step === 'release' || (step === 'grip' && (this.leg === 'slip' || this.game.journey.retrieved)))
      s.recovered = true;
    if (this.help && this.filming) s.help = true;
    return s;
  }
  roll() {
    if (this.game.mode !== 'ready') return;
    this.game.roll();
    this.changed();
    this.clockAt = this.now;
    this.misses = 0;
  }
  remove() {
    if (!this.shot) return;
    this.shot = undefined;
    this.marked = this.now;
    stop(this.game);
  }
  release() {
    if (!this.available || this.leg !== 'release') return;
    this.remove();
    this.game.journey.touch(1, this.game.time, false);
    this.changed();
  }
  place(site: Station, dir: Direction, fly = false) {
    if (!this.available || (!this.filming && site !== this.goal)) return;
    // Once the claw is over closed jaws the key is bare. A tap or
    // the end of a throw on it is the same mechanical release.
    if (this.leg === 'release' && site === 'key') return this.release();
    if (this.shot?.site === site && this.shot.dir === dir) return;
    const g = this.game;
    this.remove();
    // Melting the key first is a real alternate route. It slips, then
    // the claw fishes it out and waits for the ring and a new tap.
    const early = site === 'key' && this.leg === 'grip' && !g.journey.retrieved;
    const detour = !early && site !== this.goal;
    this.shot = {
      site,
      dir,
      started: g.time - (fly ? 0 : 0.45),
      ticks: 0,
      gap: early ? this.keyGap : this.gap,
      wrong: detour || dir !== (early ? 1 : this.need),
      insert: detour ? insert(g, site, dir) : undefined,
    };
    this.sound(site === 'ring' ? 'ring' : site === 'air' ? 'puff' : dir === 1 ? 'thaw' : 'freeze', dir);
  }
  private changed(from?: Leg) {
    stop(this.game);
    this.shot = this.replay = undefined;
    this.marked = this.now;
    if (this.leg !== 'slip' && from !== 'slip') this.entered = this.now;
    this.hold = 0;
    this.half = false;
    this.help = from === 'slip';
    if (this.leg === 'slip') {
      this.misses++;
      this.help = true;
    }
  }
  private exchange() {
    const a = this.shot,
      g = this.game;
    if (!a || this.flight < 1) return tick;
    a.ticks++;
    if (a.insert) return tick;
    // Leave a full 130 mL at 100 °C in view before the first bubbles
    // cost water. Both the ring and boiling get two frames per exchange.
    if (a.site === 'pool' && a.dir === 1 && g.s.water === 100 && this.hold > 0) {
      this.hold--;
      return 0;
    }
    if (!a.wrong && (a.site === 'ring' || (a.site === 'pool' && g.s.water === 100))) {
      this.half = !this.half;
      if (this.half) return 0;
    }
    g.contact(part[a.site], a.dir, true);
    return tick;
  }
  step(dt: number, held: boolean) {
    const g = this.game;
    let elapsed = Math.max(0, g.now - this.clockAt);
    if (g.mode !== 'return') {
      this.clockAt = g.now;
      g.step(dt, held);
      if (this.game.mode === 'return') {
        this.changed();
        this.misses = 0;
      }
      return;
    }
    if (this.replay && this.failureAge >= reaction) {
      this.replay = undefined;
      this.marked = g.now;
    }
    if (!this.available || this.shot?.insert) elapsed = 0;
    this.debt += dt;
    if (this.debt < tick - 1e-9) return;
    this.clockAt = g.now;
    while (this.debt >= tick - 1e-9) {
      this.debt -= tick;
      const leg = this.leg,
        before = g.s;
      const exposure = this.exchange();
      g.step(tick, false, { exposure, elapsed });
      elapsed = 0;
      if (before.water < 100 && g.s.water === 100) this.hold = 34;
      if (leg !== this.leg) this.changed(leg);
      const a = this.shot;
      if (a?.wrong && a.ticks >= wrongTicks) {
        this.replay = a;
        this.failedAt = g.now;
        this.misses++;
        this.help = true;
        this.remove();
        this.sound('bump');
      }
      const close = this.leg === 'boil' && g.s.water >= 84 && this.shot?.site === 'pool' && this.shot.dir === 1;
      const linger = this.leg === 'sail' && g.journey.age < 0.13;
      this.approach = clamp(this.approach + tick * (close || linger ? 1 / 0.74 : -1 / 0.54));
    }
  }
}
