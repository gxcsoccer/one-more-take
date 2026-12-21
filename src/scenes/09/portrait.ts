import { bloomCost, dt, healthyLeaves, tip, world, type Plant } from '../../sim/grow';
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

// The first portrait belongs to a plant that has actually fed itself.
// Turning a blade into the light is only the start of that trip.
export class Portrait {
  private earned = 0;
  opening = 0;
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
    c.plant.level.wall.x = 63 - 21 * c.blind;
  }
  before(c: CloseUp) {
    const p = c.plant;
    this.starter = p.water[1].stock;
    this.incoming = p.gold.find((g) => p.age + dt - g.start >= g.duration && g.leaf.lit && g.leaf.wet)?.leaf;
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
  }
  update(c: CloseUp, seconds: number, busy: boolean) {
    this.opening = Math.min(this.earned / 11, 1, this.opening + seconds * 0.29);
    if (busy || c.preview > 0 || c.photo !== undefined) return;
    if (c.firstTouch !== undefined && !c.onAir && c.time - c.firstTouch >= playTime) {
      c.rolling = c.clap = c.time;
      this.callAt = c.active;
    }
  }
}
