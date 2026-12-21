import {
  begin,
  bloomCost,
  clamp,
  dist,
  dt,
  healthyLeaves,
  growSegment,
  inside,
  move,
  release,
  smooth,
  step,
  tip,
  wetHeight,
  world,
  type Plant,
  type Point,
  type Oval,
} from '../../sim/grow';

import {
  MatchCut,
  NightCall,
  nightPrice,
  moonFrame,
  hotClay,
  plantOnSet,
  portrait,
  type Day,
  type Route,
} from './days';
import { Heat } from './noon';
import type { Cutting } from './continuity';
export { portrait } from './days';
export const glass = { x: 166, y: 157 };
export const chalk: Oval = { x: 126, y: 46, rx: 31, ry: 19 };
export const playTime = 10;
// The bud stays on the primary root. Even a tip tucked into a blind
// corner cannot strand the next search for water.
export const bud = (p: Plant) => p.roots[0].path.find((q) => q.y >= 24)!;
export const faceTip = (p: Plant) => world(p, tip(p.shoots[0].path));
export const drinking = (p: Plant) => p.water.find((w) => w.contact && w.stock > 0);
export const supplied = (p: Plant) => p.water.some((w) => w.route && w.stock > 0);
export const inSun = (p: Plant) => p.leaves.find((l) => l.lit && l.wet && l.open === 1);
export function inFrame(p: Plant) {
  const top = faceTip(p);
  return Math.abs(top.x - portrait.x) <= 44 && top.y <= portrait.y + 21;
}

export type Role =
  | 'root'
  | 'stem'
  | 'stalk'
  | 'leaf'
  | 'sun'
  | 'shade'
  | 'duck'
  | 'print'
  | 'camera'
  | 'light'
  | 'umbrella'
  | 'kink'
  | 'card'
  | 'route'
  | 'slate'
  | 'soil'
  | 'table';
type Grip = {
  role: Role;
  start: Point;
  at: Point;
  anchor: Point;
  anchorLength: number;
  moved: boolean;
  turn: number;
  blade: number;
  offset: number;
  cord: number;
  canopy: Point;
};
type Rebuff = 'water' | 'edge' | 'soil' | 'curl' | 'light' | 'stone' | 'dry' | 'empty';
type Cue = Point & { kind: Rebuff; at: number };

export const transit = 2.14;
type Payment = {
  at: number;
  leavesAt: number;
  root: boolean;
  path?: Plant['roots'][number]['path'];
  slot: number;
  height: number;
};

export class CloseUp {
  plant: Plant;
  night?: NightCall;
  heat?: Heat;
  proof?: MatchCut;
  readonly payments: Payment[] = [];
  get price() {
    return this.payments.at(-1);
  }
  wiltedTip?: Point & { at: number };
  tear = -100;
  sunOpened = 0;
  tugged = -100;
  private lastWork = 0;
  private earnedDrops = 0;
  readonly day: Day;
  constructor(day: Day = 1, saved?: Cutting) {
    this.day = day;
    this.plant = plantOnSet(day, saved);
    this.demoStart = tip(this.plant.roots[0].path);
    if (day !== 1) {
      this.rolling = 0;
      this.sunOpened = 1;
      this.earnedDrops = 11;
    }
    if (day === 3) this.heat = new Heat();
    if (day === 2) {
      this.night = new NightCall(this.plant);
    }
  }
  time = 0;
  rolling?: number;
  photo?: number;
  grip?: Grip;
  firstTouch?: number;
  firstDrag?: number;
  plucked?: { at: number; point: Point };
  private litDrop?: Plant['leaves'][number];
  private clearBeam = Infinity;
  sip?: Point & { at: number };
  drank = -100;
  perk = -100;
  duck = -100;
  light = -100;
  tickle = -100;
  swing = -100;
  stroked = -1;
  leafSide = 0;
  miss = -100;
  clap = -100;
  press = -100;
  peek = -100;
  fed?: number;
  parasol?: number;
  parched?: number;
  spent = -100;
  puff = -100;
  private burns = 0;
  get exposure() {
    return this.night ?? this.heat;
  }
  get belowFrame() {
    return !!this.night && !this.night.fits(this.plant);
  }
  get stranded() {
    return !!this.night?.moonUp && this.belowFrame && !this.night.canReach(this.plant);
  }
  get pointAt() {
    if (this.photo !== undefined || this.testing || this.exposure?.staging || this.night?.missed) return;
    if (this.night && (this.night.straight || this.night.moonUp) && this.belowFrame)
      return this.night.canReach(this.plant) ? 'frame' : 'seeds';
    // Shade can interrupt a paid pull just below the brackets. The
    // empty sockets explain the next leaf before the stem can rise.
    if (this.day === 1 && this.flight > 2.85 && !this.canPose) return 'seeds';
    if (this.heat) {
      if (this.heat.shaded) return 'shade';
      if (this.heat.demand === 0 || this.plant.store < 1) return 'seeds';
    }
  }
  cord = 0;
  blind = 0;
  bow = { x: 0, y: 0 };
  bump?: Cue;
  dust?: Point & { at: number };
  canopy = { x: 0, y: 0 };
  private progressAt = 0;
  get impatient() {
    return this.grip || this.photo !== undefined || this.testing ? 0 : Math.max(0, this.time - this.progressAt - 20);
  }
  get checking() {
    return (
      this.day === 1 &&
      this.rolling !== undefined &&
      this.photo === undefined &&
      !this.grip &&
      !this.ready &&
      (this.time - this.rolling) % 8 < 2.46
    );
  }
  get cover() {
    return this.shade * (1 - smooth((Math.hypot(this.canopy.x, this.canopy.y + 7.18 * this.blind) - 2.3) / 3.6));
  }
  private reaching = false;
  private remainder = 0;
  private folded: number[] = [];
  private hung = 0;
  private readonly demoStart: Point;
  get clay() {
    return this.day === 3 ? hotClay : chalk;
  }
  get testing() {
    return !!this.proof && !this.proof.correct;
  }
  get dark() {
    return this.night?.dusk ?? 0;
  }
  get pose() {
    const slip = this.night?.slump ?? (this.testing ? 0 : (this.heat?.hunger ?? 0));
    return { x: this.bow.x - 76 * slip, y: this.bow.y + 81 * slip, kink: this.elbow };
  }
  get elbow() {
    return this.night?.bend ?? 0;
  }
  get needsWater() {
    return this.elbow > 0.12 || !supplied(this.plant) || !!(this.heat?.overdrawn && this.plant.water[1].stock === 0);
  }
  get needsLight() {
    return !this.needsWater && !inSun(this.plant) && this.dark < 0.4;
  }
  get demo() {
    if (
      this.grip ||
      this.photo !== undefined ||
      this.testing ||
      this.shootable ||
      this.exposure?.staging ||
      this.preview
    )
      return;
    if (this.day === 1 && this.firstDrag === undefined) {
      const age = this.time - 1.22;
      if (age >= 0 && age <= 2.54 && this.time - this.press > 0.36)
        return {
          from: this.demoStart,
          to:
            this.firstTouch === undefined
              ? tip(this.plant.roots[0].path)
              : { x: this.demoStart.x + 6, y: this.demoStart.y + 23 },
          age,
          via: undefined,
          part: 'root',
        };
    }
    const part = this.demonstrationTarget;
    if (!part) return;
    const stalled = part === 'kink' && this.night ? this.night.rig : this.time - this.lastWork;
    const period = part === 'kink' ? 4 : this.night ? 6.5 : this.heat ? 7.4 : 12;
    const firstLesson = this.day === 1 && part === 'root' && this.time >= 4.1 && this.time < 6.64;
    if (!firstLesson && (stalled < period || stalled % period > 2.54)) return;
    const age = firstLesson ? this.time - 4.1 : stalled % period;
    const from = this.heat?.next(this.plant) ?? tip(this.plant.roots[0].path);
    if (this.day === 1 && part === 'root') {
      const [left, , right] = this.plant.water;
      const to = dist(from, left) <= dist(from, right) ? left : right;
      // Pass under the stone instead of demonstrating a blocked stroke.
      const via = to === left ? { x: -57, y: 118 } : { x: 42, y: 146 };
      return { from, via, to, age, part };
    }
    const pocket = this.heat && part === 'root' ? this.plant.water[this.plant.water[1].route ? 2 : 1] : undefined;
    const to = pocket
      ? { x: from.x + 0.58 * (pocket.x - from.x), y: from.y + 0.58 * (pocket.y - from.y) }
      : { x: from.x + 5, y: Math.min(151, from.y + 23) };
    return { from, via: undefined, to, age, part };
  }
  get onAir() {
    return this.rolling !== undefined;
  }
  get shot() {
    return this.photo === undefined ? -1 : this.time - this.photo;
  }
  get flight() {
    return this.parasol === undefined ? -1 : this.time - this.parasol;
  }
  get shade() {
    return smooth((this.flight - 1.65) / 0.83) * (1 - smooth(this.shot - 2));
  }
  // Noon heat compresses the same leaf-first wilt into five seconds.
  // Hold the matched negative only after that motion settles.
  private get dryAge() {
    return (this.time - (this.parched ?? this.time)) * (this.day === 1 ? 1 : 3);
  }
  get thirst() {
    if (this.parched !== undefined) return smooth(this.dryAge / 15);
    return this.hung * (1 - smooth((this.time - this.drank - 2.3) / 3.3));
  }
  get recovered() {
    return this.sag < 0.02 && this.plant.leaves.every((_, i) => this.limp(i) < 0.025);
  }
  private fall(i: number) {
    return smooth((this.dryAge - i * 2.5) / 9.25);
  }
  // Leaf droop in Grow responds rapidly for intake. The actor plays the
  // loss over fifteen seconds, then unrolls one blade at a time.
  limp(i: number) {
    if (this.testing)
      return this.proof?.current && this.plant.leaves[i].wet
        ? 1 - smooth((this.proof.elapsed - 1.7 - i * 0.35) / 1.85)
        : 1;
    if (this.parched !== undefined) return this.fall(i);
    const age = this.time - this.drank;
    return (this.folded[i] ?? 0) * (1 - smooth((age - (i ? 2.83 : 0.75)) / (i ? 2.55 : 2.08)));
  }
  get sag() {
    if (this.night?.slump) return this.night.slump;
    if (this.testing)
      return this.proof?.current && this.plant.leaves[0].wet ? 1 - smooth((this.proof.elapsed - 2.2) / 2.2) : 1;
    const thirst =
      this.parched !== undefined
        ? smooth((this.dryAge - 5.6) / 9.4)
        : this.hung * (1 - smooth((this.time - this.drank - 2.75) / 2.9));
    return Math.max(thirst, this.heat?.hunger ?? 0);
  }
  get frame() {
    if (this.heat) return tip(this.plant.shoots[0].path);
    if (!this.night) return portrait;
    return { x: portrait.x, y: -this.night.height - moonFrame.lift };
  }
  get ready() {
    const p = this.plant;
    if (this.heat)
      return (
        !!this.proof?.correct &&
        this.heat.plan &&
        this.heat.steady >= 2.2 &&
        !this.needsWater &&
        !this.heat.shaded &&
        !!inSun(p) &&
        p.store >= 1 &&
        this.sag < 0.06
      );
    if (this.night) return this.night.moonUp && !this.night.missed && this.night.fits(p);
    if (!inFrame(p) || !this.recovered || healthyLeaves(p) < 2 || p.income < 0) return false;
    return !!drinking(p) && !!inSun(p) && p.store >= bloomCost;
  }
  get shootable() {
    return this.photo === undefined && !this.exposure?.staging && this.ready && (this.day !== 1 || this.canPose);
  }
  get kernel() {
    return this.day === 1 ? 6 : 1;
  }
  get newTips() {
    return this.heat && !this.testing ? this.heat.heads(this.plant) : this.plant.roots.map((r) => tip(r.path));
  }
  get predictionReady() {
    return !!this.heat?.offer && !this.proof && this.photo === undefined;
  }
  cameraWait = 0;
  checkedAt = -100;
  get preview() {
    if (this.photo !== undefined || this.exposure?.staging || this.grip) return 0;
    const age = this.time - this.checkedAt;
    return smooth((age - 0.28) / 0.4) * (1 - smooth((age - 1.67) / 0.47));
  }
  firstKernel = -100;
  firstAir = -100;
  firstDrink?: Point & { at: number };
  get beckon() {
    if (!this.shootable || this.grip || this.cameraWait < 8) return 0;
    const a = (this.cameraWait - 8) % 8;
    return smooth(a / 0.45) * (1 - smooth((a - 1.82) / 0.72));
  }
  get demonstrationTarget() {
    if (this.heat) {
      if (this.heat.shaded) return 'shade';
      if (!this.heat.plan && !this.heat.overdrawn) return 'root';
      if (this.heat.demand > 1.4 || this.heat.demand === 0) return 'fold';
      if (!this.heat.plan) return 'root';
      if (this.predictionReady) return 'card';
      return;
    }
    if (this.night) {
      if (this.night.missed || this.stranded) return 'slate';
      if (this.elbow > 0.15) return 'kink';
      const blades = this.plant.leaves.filter((l) => l.lit && l.wet && l.open >= 1).length;
      if (blades === 1 && this.plant.store >= 0.5 && this.night.clock < 21) return 'leaf';
      if (this.night.straight && !this.night.fits(this.plant)) return 'stem';
      return;
    }
    if (!drinking(this.plant)) return 'root';
    if ((!this.canPose && this.shade > 0.95) || this.needsLight) return 'leaf';
    return 'stem';
  }
  // Keep part of the seed available for the next root while the only
  // supply is a finite puddle. The seed kernels on set show this portion.
  get keep() {
    return drinking(this.plant) ? (this.shade < 0.9 ? bloomCost : 0) : 10;
  }
  get upperJoint() {
    const p = this.plant;
    return p.shoots[0].path.find((q) => q.y <= -131 && dist(q, p.leaves[0].joint) >= 49);
  }
  get opening() {
    return this.sunOpened;
  }
  get canPose() {
    return this.day === 1 && this.flight > 2.85 && !!this.litDrop?.lit && this.litDrop.wet && this.litDrop.open === 1;
  }
  update(seconds: number, held: boolean) {
    const busy = held || !!this.grip;
    this.time += seconds;
    while (this.payments.length && this.time - this.payments[0].leavesAt > transit) this.payments.shift();
    if (busy) {
      if (this.parched !== undefined) this.parched += seconds;
      if (this.photo !== undefined) this.photo += seconds;
      if (this.parasol !== undefined && this.flight < 2.85) this.parasol += seconds;
    }
    if (this.grip?.role !== 'stem' && this.grip?.role !== 'kink') {
      this.bow.x *= Math.exp(-seconds * 9);
      this.bow.y *= Math.exp(-seconds * 9);
    }
    if (this.testing) {
      const proof = this.proof!;
      if (!busy && proof.choosing && proof.queued) {
        this.plant = proof.choose(proof.queued)!;
        this.clap = this.time;
      } else if (!busy && proof.current) {
        const next = proof.tick(this.plant, seconds);
        if (next) {
          this.plant = next;
          if (proof.correct) {
            const w = next.water[2];
            // The two experimental plants were copies. Returning from
            // the lens must not rewind the real drink and invalidate a live shutter.
            if (w.contact) this.sip = { ...w.contact, at: this.time };
            this.lastWork = this.time;
          } else if (proof.missed) this.miss = this.time;
        }
      }
      return;
    }
    if (this.photo !== undefined && this.day > 1) return;
    if (!busy) this.cameraWait = this.shootable ? this.cameraWait + seconds : 0;
    if (this.heat && busy) return;
    if (this.night) {
      if (busy) return;
      if (this.photo === undefined) this.night.update(seconds);
    }
    const speed = 1 - Math.exp(-seconds * 5.6);
    this.blind += (this.cord - this.blind) * speed;
    const wall = this.plant.level.wall;
    // The canopy lands in the beam, including when the lamp has
    // already moved. Only light passing the edge can reach a low leaf.
    const shade = this.cover;
    wall.x =
      this.day === 1
        ? (63 - 21 * this.blind) * (1 - shade) + 119 * shade
        : this.heat
          ? -148
          : this.night && !this.night.straight
            ? 164
            : 26;
    wall.y = -228 + 67 * shade;
    if (this.flight >= 2.48 && this.clearBeam === Infinity) this.clearBeam = this.plant.age;
    this.remainder += seconds;
    while (this.remainder >= dt) {
      this.remainder -= dt;
      this.advance();
    }
    this.sunOpened = Math.min(this.earnedDrops / 11, 1, this.sunOpened + seconds * 0.29);
    if (busy || this.photo !== undefined) return;
    const long = this.exposure;
    if (long) {
      const result = long.take(this.plant, seconds);
      if (long.burns !== this.burns) {
        this.spent = this.puff = this.time;
        this.burns = long.burns;
      }
      if (result === true) this.photo = this.time;
      if (result === false) this.lastWork = this.miss = this.time;
      return;
    }
    if (this.day !== 1) return;
    if (this.firstTouch !== undefined && !this.onAir && this.time - this.firstTouch >= playTime)
      this.rolling = this.clap = this.time;
    if (this.rolling === undefined) return;
    if (
      this.fed !== undefined &&
      this.time - this.fed > 4.5 &&
      this.time - this.rolling > 2.8 &&
      this.parasol === undefined &&
      this.upperJoint &&
      supplied(this.plant)
    ) {
      this.canopy.y = -7.18 * this.blind;
      this.parasol = this.time;
      this.lastWork = this.progressAt = this.time;
    }
  }

  private advance(hand = false) {
    const p = this.plant;
    // The sole demonstration grows a short tip into blank soil.
    if (this.day === 1 && this.firstTouch === undefined && this.time < 4) {
      const demo = this.demo;
      if (demo && demo.age < 2.21) {
        if (!p.drag) begin(p, this.demoStart);
        const f = clamp((demo.age - 0.38) / 1.72);
        move(p, { x: this.demoStart.x + 6 * f, y: this.demoStart.y + 23 * f });
      } else if (p.drag) release(p);
    }
    const d = p.drag;

    if (d?.kind === 'stem' && !this.night) {
      const waiting = !!inSun(p) && p.income >= 0 && p.store >= this.keep + 1.4;
      d.moved = this.reaching && waiting ? p.age : -1;
    }
    const before = p.store,
      paid = p.income;
    this.night?.before(p);
    this.heat?.before(p, !!this.grip);
    // Pay exactly as in Grow until food runs out. While still searching
    // for a source, waive only the unfunded root segment. Unspent credit
    // never enters the store, the stem or the leaf economy.
    const seeking = d?.kind === 'root' && p.water.some((w) => w.stock > 0 && dist(d.to, w) < dist(d.anchor, w));
    const searching = seeking || (this.heat ? !this.heat.plan : !drinking(p));
    const starter = p.water[1].stock;
    // A take needs a completed delivery that began after the parasol
    // landed, from a blade that is still lit and drinking at exposure.
    const source = p.gold.find(
      (g) => g.start >= this.clearBeam && p.age + dt - g.start >= g.duration && g.leaf.lit
    )?.leaf;
    const safety = d?.kind === 'root' && searching ? Math.max(0, 5.6 - p.store) : 0;
    if (safety) p.store += safety;
    if (hand) growSegment(p);
    else step(p);
    if (safety) p.store = Math.max(0, p.store - safety);
    if (this.day === 1 && (this.firstDrag === undefined || this.grip)) p.water[1].stock = starter;
    if (source && p.income > paid) this.litDrop = source;
    if (!this.litDrop?.lit || !this.litDrop.wet) this.litDrop = undefined;
    if (this.day === 1) for (const w of [p.water[0], p.water[2]]) w.stock = w.seconds;
    this.night?.after(p);
    const afterGrowth = p.store;
    this.heat?.after(p, !!this.grip);
    if (this.firstAir < 0 && inSun(p)) this.firstAir = this.time;
    const first = p.water.find((w) => w.route && w.stock > 0 && w.spring && w.contact);
    if (first) this.firstDrink ??= { ...(first.contact ?? first), at: this.time };
    if (p.income > paid) {
      this.earnedDrops++;
      if (this.firstKernel < 0 && p.store >= this.kernel) this.firstKernel = this.time;
    }
    if (afterGrowth < before - 0.0001 && (this.firstTouch !== undefined || this.day > 1) && d) {
      // A single broad stroke can pay several whole kernels between
      // frames. Stagger the actual disappearing slots, never the debit.
      this.spent = this.time;
      const lit = (value: number) => clamp(Math.ceil(value / this.kernel - 0.015), 0, 8);
      for (let slot = lit(before) - 1; slot >= lit(afterGrowth); slot--) {
        this.payments.push({
          at: this.time,
          leavesAt: Math.max(this.time, (this.price?.leavesAt ?? -1) + 0.29),
          root: !!d.root,
          slot,
          path: d.root?.path,
          height: tip(p.shoots[0].path).s,
        });
      }
      this.lastWork = this.progressAt = this.time;
    }
    if (p.income >= 0 && this.fed === undefined) this.fed = this.time;
    const arrival = d?.kind === 'root' && p.water.find((w) => w.contact && w.since === p.age && w.stock > 0);
    if (arrival && arrival.contact) this.sip = { ...arrival.contact, at: this.time };
    const dry = this.needsWater;
    if (dry) this.parched ??= this.time;
    else if (this.parched !== undefined && p.leaves.some((l) => l.wet)) {
      this.folded = p.leaves.map((_, i) => this.fall(i));
      this.hung = this.sag;
      this.parched = undefined;
      this.drank = this.perk = this.time;
    }
    if (
      this.reaching &&
      (!d ||
        !supplied(p) ||
        tip(p.shoots[0].path).y <= d.to.y ||
        (!this.night?.afterDark && !p.leaves.some((l) => l.lit)))
    ) {
      this.reaching = false;
      if (!this.grip) release(p);
    }
  }

  // A long stroke may need many segments between frames. Only update()
  // spends simulation time, whatever the pointer sampling rate.
  private handStep() {
    this.advance(true);
  }

  private refuse(kind: Rebuff) {
    if (!this.grip) return;
    if (this.bump?.kind !== kind || this.time - this.bump.at > 0.67)
      this.bump = { ...this.grip.at, at: this.time, kind };
    else Object.assign(this.bump, this.grip.at);
  }

  down(role: Role, at: Point, side = 0, handle?: Point, blade?: number) {
    if (this.grip) return;
    const p = this.plant;
    if (role === 'root' && handle && !this.newTips.some((q) => q === handle) && (this.heat || handle !== bud(p)))
      role = 'soil';
    if (
      this.exposure?.staging ||
      (this.photo !== undefined && !['camera', 'print', 'slate', 'stem', 'duck'].includes(role))
    )
      role = 'table';
    if (this.firstTouch === undefined) this.lastWork = this.time;
    this.firstTouch ??= this.time;
    this.press = this.time;
    this.bump = undefined;
    // A real finger takes the plant away from the demo. A toy tap doesn't
    // stop an already paid-for pull from finishing as sap comes up.
    if (
      !this.reaching ||
      role === 'stem' ||
      role === 'root' ||
      role === 'soil' ||
      role === 'leaf' ||
      role === 'stalk'
    ) {
      release(p);
      this.reaching = false;
    }
    const anchor =
      role === 'stem' || role === 'stalk' || role === 'kink' || role === 'leaf'
        ? faceTip(p)
        : (handle ?? tip(p.roots[0].path));
    const anchorLength =
      role === 'stem' || role === 'stalk' ? tip(p.shoots[0].path).s : 's' in anchor ? Number(anchor.s) : 0;
    this.grip = {
      role,
      start: at,
      at,
      anchor,
      anchorLength,
      moved: false,
      turn: side,
      blade:
        blade ??
        Math.max(
          0,
          p.leaves.findIndex((l) => l.side === side)
        ),
      offset: side * (p.leaves[blade ?? -1]?.length ?? p.leaves.find((l) => l.side === side)?.length ?? 0),
      cord: this.cord,
      canopy: { ...this.canopy },
    };
    switch (role) {
      case 'stem':
      case 'stalk':
      case 'kink':
        this.tickle = this.time;
        break;
      case 'soil':
        this.dust = undefined;
        if (handle) this.plucked = { at: this.time, point: handle };
        break;
      case 'root': {
        this.dust = this.wiltedTip = undefined;
        if (p.store < 4 && p.reserve > 0) {
          const transfer = Math.min(p.reserve, 4 - p.store);
          p.reserve -= transfer;
          p.store += transfer;
          p.paidAt = p.age;
        }
        begin(p, anchor);
        break;
      }
      case 'leaf':
        this.swing = this.time;
        this.stroked = this.grip.blade;
        this.leafSide = side;
        break;
      case 'shade':
      case 'sun':
        this.light = this.time;
        break;
      case 'light':
        this.light = this.time;
        break;
      case 'duck':
        this.duck = this.time;
        break;
      case 'print':
        this.peek = this.time;
        break;
      case 'camera':
        if (this.photo !== undefined) this.peek = this.time;
        break;
      case 'slate':
        this.clap = this.time;
        break;
    }
  }

  // The nursery leaves already exist. A sideways stroke reopens Grow's
  // leaf grip on the chosen joint so the blade itself follows the hand.
  private unfurl(g: Grip, x: number) {
    const p = this.plant;
    const target = g.offset + x;
    const side = Math.abs(target) > 12 ? Math.sign(target) : g.turn || 1;
    // A sweep across the stem changes sides without leaving a duplicate
    // blade at the first joint.
    if (g.turn && side !== g.turn) release(p);
    g.turn = side;
    const high = side === 1 && (this.shade > 0.54 || this.night?.straight || g.blade === 2) && this.upperJoint;
    const l = high ? p.leaves[2] : p.leaves.find((l) => l.side === side);
    const node = high || l!.joint;
    const reach = Math.abs(target) + (g.offset ? 0 : 15);
    const joint = world(p, node);
    if (!p.drag) begin(p, joint);
    const d = p.drag;
    if (!d || !d.shoot) return;
    // Grow pays the leaf cost when this joint first opens. Subsequent
    // strokes steer the existing blade, even if the parasol has moved.
    if (l) d.leaf = l;
    this.leafSide = side;
    const to = node.x + side * (clamp(reach, 78, 169) - 15);
    if (Math.abs(d.to.x - to) > 0.35) {
      move(p, { x: to, y: joint.y });
      this.handStep();
    }
    if (d.blocked === 'sugar') this.refuse('empty');
    else if (reach < 25) this.refuse('edge');
    else if (this.bump?.kind === 'edge') this.bump = undefined;
  }

  private pull(g: Grip, local: Point) {
    const p = this.plant;
    const dx = local.x - g.anchor.x,
      up = g.anchor.y - local.y;
    if (
      g.role === 'leaf' ||
      g.turn ||
      ((g.role === 'stalk' || (g.role === 'stem' && dx > 0 && this.photo === undefined)) &&
        !p.drag &&
        Math.abs(dx) > 10 &&
        Math.abs(dx) > Math.max(0, up) * 1.38)
    ) {
      if (!this.heat && !this.night?.afterDark) this.unfurl(g, dx);
      return;
    }
    if (up < 0 || this.photo !== undefined) {
      this.bow = { x: clamp(dx, -66, 66), y: clamp(-up, -14, 95) };
      this.reaching = false;
      return;
    }
    if (up < 8) return;
    // A tall shot can still be composed after sunset with stored food.
    if (this.night?.afterDark && !this.belowFrame && !this.night.missed && !p.drag) return;
    if (this.night?.afterDark && (this.night.missed || p.store < 0.07)) {
      this.refuse('empty');
      return;
    }
    if (this.day === 3) {
      if (this.needsWater) this.refuse('water');
      else if (!inSun(p)) this.refuse('light');
      else this.bow.y = -Math.min(up, 17);
      return;
    }
    if (!supplied(p)) {
      this.refuse('water');
      return;
    }
    if (!this.night?.afterDark && !p.leaves.some((l) => l.lit)) {
      this.refuse('light');
      return;
    }
    if (!p.drag) begin(p, g.anchor);
    const d = p.drag;
    if (!d) return;
    const to = { x: clamp(local.x, -80, 80), y: Math.max(this.night ? -this.night.ceiling : -185, local.y) };
    if (this.night && -to.y > this.night.height - 14) to.y = Math.min(to.y, -this.night.height - 12);
    if (d.kind === 'ready') move(p, { x: g.anchor.x, y: to.y });
    move(p, to);
    this.reaching = true;
    // The shoot can only elongate as far as each actual Grow payment
    // allows. A pull held ahead of the water or gold can wait for it.
    for (let i = 0; i < 120 && this.reaching; i++) {
      const a = tip(p.shoots[0].path);
      if (this.night) d.moved = p.age;
      this.handStep();
      if (a === tip(p.shoots[0].path)) break;
    }
    if (d.blocked === 'sugar' || (this.reaching && !inFrame(p) && p.store < this.keep + 1.4 && !this.night))
      this.refuse('empty');
    else if (this.bump && this.time - this.bump.at > 0.28) this.bump = undefined;
  }

  drag(at: Point, local: Point) {
    const g = this.grip;
    if (!g) return;
    g.at = at;
    if (dist(at, g.start) < 4 && !g.moved) return;
    g.moved = true;
    this.firstDrag ??= this.time;
    if (g.role === 'umbrella') {
      this.canopy = { x: clamp(g.canopy.x + local.x, -10, 12), y: clamp(g.canopy.y + local.y, -11, 13) };
      this.progressAt = this.time;
      return;
    }
    if (g.role === 'light') {
      const position = clamp(g.cord + (at.y - g.start.y) / 86);
      this.cord = position;
      this.progressAt = this.tugged = this.time;
      return;
    }
    if (this.night && !this.night.straight && ['kink', 'stem', 'stalk'].includes(g.role)) {
      if (!this.night.attached) return;
      const pull = Math.max(Math.abs(local.x - g.anchor.x), g.anchor.y - local.y);
      this.night.bend = 1 - clamp(pull / 40);
      if (pull > 25) {
        this.night.straight = true;
        this.lastWork = this.progressAt = this.time;
      }
      return;
    }
    if (this.heat && (g.role === 'leaf' || g.role === 'stalk')) return;
    if (g.role === 'stem' || g.role === 'leaf' || g.role === 'stalk') {
      this.pull(g, local);
      return;
    }
    const p = this.plant,
      d = p.drag;
    if (!d || !d.root) return;
    const to = { x: clamp(local.x, -glass.x, glass.x), y: clamp(local.y, 20, glass.y) };
    move(p, to);
    for (let i = 0; i < 92 && d.kind === 'root'; i++) {
      const a = d.anchor;
      if (dist(a, to) < 1.4) break;
      d.moved = p.age;
      this.handStep();
      // A fresh stroke along a rock can slide off it. Only the tangent
      // component is usable, so pushing straight at a stone still knocks.
      // Grow retests and charges the deflected segment like any other.
      const rock = p.flash?.rock;
      if (d.blocked === 'stone' && rock && p.need?.kind === 'rock' && dist(g.anchor, a) < 31) {
        const radius = dist(a, rock);
        const tx = (a.y - rock.y) / radius,
          ty = (rock.x - a.x) / radius;
        const along = ((to.x - a.x) * tx + (to.y - a.y) * ty) / dist(to, a);
        if (Math.abs(along) > 0.59) {
          const length = Math.sign(along) * Math.min(5.12, dist(to, a));
          move(p, { x: a.x + tx * length, y: a.y + ty * length });
          this.handStep();
          move(p, to);
        }
      }
      if (d.blocked || d.anchor === a) break;
    }
    if (d.blocked === 'stone' && p.need?.kind === 'rock') this.refuse('stone');
    else if (d.blocked === 'sugar') this.dryTip(d.anchor);
    else if (dist(to, local) > 10) this.refuse('edge');
    else if (d.blocked || dist(d.anchor, to) > 12) this.refuse('curl');
    else if (inside(d.anchor, this.clay)) {
      this.dust = { ...d.anchor, at: this.time };
      this.refuse('dry');
    } else if (this.bump && this.time - this.bump.at > 0.24) this.bump = undefined;
  }

  private dryTip(q: Point) {
    this.dust = undefined;
    this.wiltedTip = { ...q, at: this.time };
    this.refuse('empty');
  }
  up(cancel = false) {
    const g = this.grip;
    if (!g) return;
    const p = this.plant;
    if (!cancel && !g.moved && g.role === 'root' && p.drag?.root) {
      const q = p.drag.anchor;
      const target = { x: q.x + (q.x > 0 ? 6 : -6), y: q.y + (q.y > 143 ? -9 : 9) };
      move(p, target);
      for (let i = 0; i < 2; i++) this.handStep();
      const d = p.drag;
      if (d?.blocked === 'sugar') this.dryTip(d.anchor);
      else if (d?.blocked === 'stone') this.refuse('stone');
      this.plucked = { point: d?.anchor ?? q, at: this.time };
    }
    if (!cancel && !g.moved && (g.role === 'stem' || g.role === 'stalk')) {
      this.tickle = this.time;
      if (this.night?.afterDark) {
        if (p.store < nightPrice) this.refuse('empty');
      } else if (this.needsWater || wetHeight(p) < 0) {
        this.tear = this.time;
        this.refuse('water');
      } else if (!inSun(p)) this.refuse('light');
      if (!this.night) this.tear = this.time;
    }
    if (!cancel && !g.moved && g.role === 'kink' && this.night && !this.night.straight) {
      this.night.rattled = this.night.rig;
      this.refuse('water');
    }
    if (!cancel && !g.moved && this.photo === undefined && g.role === 'camera' && !this.testing) {
      if (this.shootable) {
        if (this.night) this.night.shutter(p);
        else if (this.heat) this.heat.shutter();
        else this.photo = this.time;
        this.clap = this.time;
      } else {
        this.checkedAt = this.duck = this.time;
        if (this.needsWater) this.refuse('water');
        else if (!this.night && (!inSun(p) || this.heat?.shaded)) this.refuse('light');
        else if (this.heat && p.store < 1) this.refuse('empty');
      }
    }
    if (
      this.heat &&
      !cancel &&
      !this.testing &&
      this.photo === undefined &&
      (!g.moved || g.role === 'shade' || g.role === 'sun' || (g.role === 'leaf' && dist(g.start, g.at) > 28))
    ) {
      if (g.role === 'card' && this.predictionReady) {
        this.proof = new MatchCut(p);
        this.plant = structuredClone(this.proof.negative);
        this.payments.length = 0;
        this.clap = this.time;
      }
      if (g.role === 'leaf') {
        this.heat.swap(g.blade);
        this.swing = this.lastWork = this.progressAt = this.time;
      }
      if (g.role === 'sun' || g.role === 'shade' || g.role === 'duck') {
        this.heat.shade(this.time);
        this.duck = this.lastWork = this.progressAt = this.time;
      }
    }
    if (g.role === 'route' && !cancel && !g.moved && this.proof?.current) {
      this.proof.queue(g.turn as Route);
    } else if (g.role === 'route' && !cancel && !g.moved && this.proof?.choosing) {
      const next = this.proof.choose(g.turn as Route);
      if (next) {
        this.plant = next;
        this.clap = this.time;
      }
    }
    const d = p.drag;
    if (
      g.moved &&
      d?.root &&
      d.kind === 'root' &&
      !d.blocked &&
      !p.water.some((w) => w.stock > 0 && inside(d.anchor, w))
    ) {
      this.dust = { ...d.anchor, at: this.time };
      this.refuse('dry');
    }
    // Preserve the two starters, every active intake and the newest
    // stroke. Remove an old dry offshoot if exploratory forks pile up.
    if (!this.heat && p.roots.length > 9) {
      const stale = p.roots.findIndex(
        (root, i) => i >= 2 && root !== d?.root && !p.water.some((w) => w.route && root.path.includes(tip(w.route)))
      );
      if (stale !== -1) p.roots.splice(stale, 1);
    }
    if (!cancel && g.role === 'leaf' && !this.heat) this.lastWork = this.time;
    if (cancel) this.reaching = false;
    if (!this.reaching || this.night) {
      release(p);
      this.reaching = false;
    }
    this.grip = undefined;
  }
}
