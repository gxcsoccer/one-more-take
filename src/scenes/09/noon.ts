import { Exposure, interval, larder } from './exposure';
import { clamp, dist, dt, flowSpeed, tip, type Plant, type Node, type Pocket } from '../../sim/grow';

// Yesterday's two wells stay where the camera saw them. The near seam
// and the deeper spring start untouched even if an old woody root crosses
// the new lens of water: the growing tips are the intakes.
export function summer(p: Plant) {
  p.water.forEach((w, i) => {
    if (i === 1 || i === 2) {
      w.route = undefined;
      w.contact = undefined;
    }
    w.stock = w.seconds;
    w.since = p.age - (w.route ? 4 : 0);
  });
  p.store = larder;
  p.reserve = 0;
  p.level.secondsPerSeed = 2;
  p.level.protectedFood = 0;
}

const drought = 9.5;
type Intake = { root: number; contact: NonNullable<Pocket['contact']>; route: NonNullable<Pocket['route']> };
export class Heat extends Exposure {
  private elapsed = 0;
  hunger = 0;
  get sunX() {
    return -26.5 + 8 * Math.cos((this.age * Math.PI) / 23);
  }
  shutter() {
    if (!this.staging) this.start();
  }
  shaded = false;
  switched = -10;
  folded = new Set<number>();
  private curl = -1;
  private touched = false;
  private closed = false;
  get firstWilt() {
    return this.age - (drought - 0.85);
  }
  get fan() {
    if (this.shaded || this.staging || this.demand === 0 || this.firstWilt < 0) return -1;
    if (this.firstWilt < 3.3) return this.firstWilt;
    if (!this.overdrawn || this.demand <= 1) return -1;
    const beat = this.firstWilt % 7.4;
    return beat < 3.3 ? beat : -1;
  }
  loss(i: number) {
    return this.folded.has(i) ? 0 : this.shaded ? 0.19 : 1;
  }
  steady = 0;
  demand = 0;
  overdrawn = false;
  age = 0;
  private firstBud = -1;
  private length = 0;
  private stock = 0;
  private wall = { x: 0, y: 0 };
  private near?: Intake;
  private deep?: Intake;
  private freshFrom = 0;
  private changed = false;
  get fork() {
    return this.length === 8;
  }
  get oldCount() {
    return this.firstBud;
  }
  get revealed() {
    return clamp((this.age - 2.5) / 1.95);
  }
  get offer() {
    return this.age > 6.04;
  }
  get plan() {
    return !!(this.near && this.deep && this.near.root !== this.deep.root);
  }
  heads(p: Plant) {
    return this.fork ? p.roots.slice(this.firstBud, this.firstBud + 2).map((r) => tip(r.path)) : [];
  }
  next(p: Plant) {
    const heads = this.heads(p);
    if (!this.fork || this.plan) return;
    const used = this.near?.root ?? this.deep?.root;
    return heads[used === undefined ? 0 : 1 - (used - this.firstBud)];
  }
  swap(i: number) {
    this.touched = true;
    if (i === this.curl) this.curl = -1;
    if (this.folded.has(i)) this.folded.delete(i);
    else this.folded.add(i);
    this.steady = 0;
    this.changed = true;
  }
  shade(t: number) {
    this.shaded = !this.shaded;
    this.switched = t;
    this.steady = 0;
    this.changed = true;
  }
  // A pair of buds opens on the old primary root. Only their short
  // starting segments are pre-grown. Neither end is in a water pocket.
  private unfold(p: Plant) {
    if (this.age < 2.5 || this.fork) return;
    const old = p.roots[0].path;
    const i = old.findIndex((q) => q.y >= 24);
    const base = old[i];
    if (this.firstBud < 0) {
      this.firstBud = p.roots.length;
      for (let n = 0; n < 2; n++) p.roots.push({ path: old.slice(0, i + 1), start: base.s });
    }
    while (this.length < 8 && this.length < Math.floor((this.age - 2.5) * 2.45)) {
      const f = ++this.length / 8;
      for (let j = 0; j < 2; j++) {
        const r = p.roots[this.firstBud + j];
        const q = { x: base.x * (1 - f) + (j ? -31 : 34) * f, y: base.y + (j ? 31 : 18) * f * f };
        r.path.push({ ...q, s: tip(r.path).s + dist(tip(r.path), q) });
      }
    }
  }
  before(p: Plant, held: boolean) {
    if (!held) {
      this.age += dt;
      this.unfold(p);
      // When the first puddle runs dry, one blade curls, stops losing
      // water, then opens. Never override a fold the child made.
      if (this.firstWilt >= 0 && !this.closed) {
        this.closed = true;
        if (!this.touched && !this.shaded) {
          this.curl = 1;
          this.folded.add(this.curl);
          this.changed = true;
        }
      }
      if (this.curl >= 0 && this.firstWilt > 1.24) {
        this.folded.delete(this.curl);
        this.curl = -1;
        this.changed = true;
      }
    }
    const shallow = p.water[1],
      spring = p.water[2];
    this.demand = p.leaves.reduce((sum, _, i) => sum + this.loss(i), 0);
    const near = !!this.near && shallow.stock > 0;
    this.overdrawn = !!this.deep && !near && this.demand > 1.42;
    if (this.overdrawn && spring.route) spring.since = p.age + dt - (tip(spring.route).s - 5) / flowSpeed;
    for (const i of this.folded) p.leaves[i].open = 0;
    this.wall = { ...p.level.wall };
    if (this.shaded) Object.assign(p.level.wall, { x: 290, y: -690 });
    this.stock = shallow.stock;
    if (!held && near) this.stock = Math.max(0, this.stock - dt * (0.52 + this.demand));
    if (this.changed) {
      p.gold = p.gold.filter((g) => !this.shaded && !this.folded.has(p.leaves.indexOf(g.leaf)));
      this.freshFrom = p.age;
      this.changed = false;
    }
  }
  // Grow may move a contact further into its oval. Keep the intake on
  // its original prong. One winding route cannot count as both branches.
  private connect(p: Plant, n: 1 | 2) {
    const w = p.water[n],
      claim = n === 1 ? this.near : this.deep;
    if (claim) {
      w.route = claim.route;
      w.contact = claim.contact;
      return;
    }
    if (!w.contact || !w.route) return;
    const moving = p.roots.findIndex((r) => r === p.drag?.root);
    if (
      this.fork &&
      moving >= this.firstBud &&
      moving < this.firstBud + 2 &&
      moving !== (n === 1 ? this.deep : this.near)?.root
    ) {
      const intake = { root: moving, contact: w.contact, route: w.route };
      if (n === 1) this.near = intake;
      else this.deep = intake;
      this.freshFrom = p.age;
      this.steady = 0;
    } else {
      w.route = undefined;
      w.contact = undefined;
    }
  }
  after(p: Plant, held: boolean) {
    this.connect(p, 1);
    this.connect(p, 2);
    p.water[1].stock = this.stock;
    p.store = Math.min(larder, p.store);
    if (!held && !this.staging) {
      this.elapsed += dt;
      if (this.elapsed >= interval) {
        this.elapsed -= interval;
        this.burn(p);
      }
      this.hunger = clamp(this.hunger + (p.store < 1e-6 ? dt / 1.4 : -dt / 1.8));
    }
    for (const i of [0, 3]) {
      const w = p.water[i];
      w.stock = w.seconds * clamp(1 - this.age / (drought - (i === 0 ? 0.85 : 0)));
    }
    Object.assign(p.level.wall, this.wall);
    for (const i of this.folded) {
      const l = p.leaves[i];
      l.open = 0;
      l.lit = false;
    }
    const fed = !this.shaded && p.leaves.some((l) => l.open === 1 && l.lit && l.wet);
    const balance = this.plan && p.water[1].stock <= 0 && !this.overdrawn && fed && p.income > this.freshFrom;
    if (!held) this.steady = balance ? this.steady + dt : 0;
  }
}

// A controlled insert through the loupe. Both prongs share every point
// up to the fork and have equal length, depth and curvature thereafter.
// Return to the live root system as soon as the comparison is over.
export function matchedProngs(p: Plant) {
  const pair = [1, -1].map((side) => {
    const path: Node[] = [{ x: 0, y: 0, s: 0 }];
    for (let i = 1; i <= 38; i++) {
      const k = Math.max(0, (i - 9) / 29);
      const q = { x: side * 113 * k * k * (3 - 2 * k), y: 3 * i };
      const previous = tip(path);
      path.push({ ...q, s: previous.s + dist(previous, q) });
    }
    return { path, start: 0 };
  });
  p.roots = pair;
  p.level.rocks = [];
  p.level.wall = { x: 24, y: -228 };
  p.water = p.water.slice(0, 3);
  p.level.secondsPerSeed = undefined;
  p.water[0].stock = 0;
  p.water[0].route = undefined;
  for (const [i, r] of pair.entries()) {
    const w = p.water[i + 1],
      q = tip(r.path);
    Object.assign(w, {
      x: q.x,
      y: q.y,
      rx: 34,
      ry: 23,
      route: r.path.slice(),
      contact: { ...q },
      stock: i ? w.stock : 0,
      since: p.age,
    });
  }
  p.leaves.forEach((l) => (l.open = 1));
  return p;
}
