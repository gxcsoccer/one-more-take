import {
  begin,
  bloomCost,
  clamp,
  dt,
  healthyLeaves,
  move,
  release,
  smooth,
  tip,
  world,
  type Plant,
  type Point,
} from '../../sim/grow';
import { firstFrame, firstMark, chin } from './days';
import type { CloseUp } from './take';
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
  return (
    Math.abs(top.x - firstMark.x) + 44 <= firstFrame.halfWidth && top.y + chin <= firstMark.y + firstFrame.halfHeight
  );
}

// Day one's cycle starts with a short, uncharged demonstration. After
// the parasol lands, a new delivery from a wet leaf earns the close-up.
export class Portrait {
  private earned = 0;
  opening = 0;
  private firstFood?: number;
  private glareAt?: number;
  glare(c: CloseUp) {
    if (this.glareAt === undefined) return 0;
    return smooth((c.active - this.glareAt) / 0.44) * (1 - smooth(c.flight / 0.49));
  }
  private clearBeam = Infinity;
  private source?: Plant['leaves'][number];
  private incoming?: Plant['leaves'][number];
  private starter = 0;
  private callAt = 0;

  ready(c: CloseUp) {
    const p = c.plant;
    return (
      inFrame(p) &&
      c.recovered &&
      healthyLeaves(p) >= 2 &&
      p.income >= 0 &&
      !!drinking(p) &&
      !!inSun(p) &&
      p.store >= bloomCost
    );
  }
  get canPose() {
    const leaf = this.source;
    return !!leaf?.lit && leaf.wet && leaf.open === 1;
  }
  checking(c: CloseUp) {
    return c.onAir && c.photo === undefined && !c.grip && !c.ready && (c.active - this.callAt) % 8 < 3.61;
  }
  lamp(c: CloseUp, seconds: number) {
    c.blind += (c.cord - c.blind) * (1 - Math.exp(-seconds * 5.6));
    // The canopy lands in the beam even when the lamp has moved.
    const shade = c.cover,
      wall = c.plant.level.wall;
    wall.x = (63 - 21 * c.blind) * (1 - shade) + 119 * shade;
    wall.y = -228 + 67 * shade;
    if (c.flight >= 2.48 && this.clearBeam === Infinity) this.clearBeam = c.plant.age;
  }
  before(c: CloseUp, start: Point) {
    const p = c.plant;
    if (c.firstTouch === undefined && c.active < 4.1) {
      const demo = c.demo;
      if (demo && demo.age < 2.21) {
        if (!p.drag) begin(p, start);
        const f = clamp((demo.age - 0.38) / 1.72);
        move(p, { x: start.x + 6 * f, y: start.y + 23 * f });
      } else if (p.drag) release(p);
    }
    this.starter = p.water[1].stock;
    this.incoming = p.gold.find(
      (g) => g.start >= this.clearBeam && p.age + dt - g.start >= g.duration && g.leaf.lit
    )?.leaf;
  }
  after(c: CloseUp, delivered: boolean) {
    const p = c.plant;
    if (c.firstDrag === undefined || c.grip) p.water[1].stock = this.starter;
    for (const w of [p.water[0], p.water[2]]) w.stock = w.seconds;
    if (delivered) {
      this.earned++;
      if (this.incoming) this.source = this.incoming;
    }
    if (!this.source?.lit || !this.source.wet) this.source = undefined;
    if (p.income >= 0) this.firstFood ??= c.time;
  }
  update(c: CloseUp, seconds: number, busy: boolean) {
    this.opening = Math.min(this.earned / 11, 1, this.opening + seconds * 0.29);
    if (busy || c.preview > 0 || c.photo !== undefined) return false;
    if (c.firstTouch !== undefined && !c.onAir && c.time - c.firstTouch >= playTime) {
      c.rolling = c.clap = c.time;
      this.callAt = c.active;
    }
    if (c.onAir && this.firstFood !== undefined && c.upperJoint && supplied(c.plant)) this.glareAt ??= c.active;
    if (
      this.glareAt === undefined ||
      c.active - this.glareAt < 3.59 ||
      c.rolling === undefined ||
      this.firstFood === undefined ||
      c.time - this.firstFood <= 4.5 ||
      c.time - c.rolling <= 2.8 ||
      c.parasol !== undefined ||
      !c.upperJoint ||
      !supplied(c.plant)
    )
      return false;
    c.canopy.y = -7.18 * c.blind;
    c.parasol = c.time;
    return true;
  }
}
