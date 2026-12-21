import {
  Organ,
  between,
  clamp,
  distance,
  dt,
  ease,
  mark,
  type Point,
  type Mark,
  type Marks,
  type Pair,
  type Gesture,
  type Lesson,
} from '../body';
import { Track, offset, type Sample } from './paths';

export const bloodSpeed = 112;
export interface IntestineLevel extends Lesson {
  region: 'small' | 'large';
  origin: Point;
  zoom: number;
  flow: number;
  fractions: number[];
  needed: number;
  high: number;
}
type Capture = { track?: Track; point: Sample };
type Pass = { from: Point; at: number; goal: Capture; entered: boolean };
export interface Particle {
  s: number;
  pos: Point;
  centre: Sample;
  goal: Capture;
  missed: boolean;
  pass?: Pass;
  back?: { at: number; from: Point };
}

export class Intestine extends Organ<IntestineLevel> {
  readonly tube: Track;
  readonly blood: Track[];
  readonly water: boolean;
  particles: Particle[] = [];
  count = 0;
  missed = 0;
  private received = [0, 0];
  lastEntry = -1;
  private grab?: { item: Particle; touch: Point; start: Point };
  private emptying = -1;
  private exhausted = -1;
  retried = -10;
  private departure = false;
  constructor(
    level: IntestineLevel,
    paths: Record<string, Pair[]>,
    readonly supply = level.fractions.length
  ) {
    super(level);
    this.water = level.region === 'large';
    this.tube = new Track(this.water ? paths.colon : paths.lumen, level.origin, level.zoom);
    this.blood = this.water ? [] : [new Track(paths.upper), new Track(paths.lower)];
    this.serve();
  }
  private serve() {
    const { fractions } = this.level;
    this.particles = Array.from({ length: this.supply }, (_, i) => {
      const f = fractions[Math.round((i * (fractions.length - 1)) / Math.max(1, this.supply - 1))];
      const s = this.tube.length * f,
        centre = this.tube.at(s);
      const goal = this.target(centre);
      return { s, centre, goal, pos: this.free(centre, goal), missed: false };
    });
  }
  get threshold(): Mark {
    return mark(this.level.goal, this.count, this.level.needed);
  }
  get exit() {
    return this.tube.at(this.tube.length);
  }
  get total() {
    return this.supply;
  }
  get ready() {
    return this.count >= this.level.needed;
  }
  get ending() {
    return this.emptying >= 0;
  }
  get flush() {
    return this.ending ? ease((this.age - this.emptying) / 1.32) : 0;
  }
  get taken() {
    return this.grab?.item;
  }
  get available() {
    return this.particles.filter((q) => !q.pass && !q.missed);
  }
  marks(): Marks {
    const high = mark(this.level.goal, this.count, this.level.high, this.total);
    if (this.water) return [high, mark('water', this.count, this.total)];
    return [high, mark('upper', this.received[0], 2), mark('lower', this.received[1], 2)];
  }
  // Only the exposed stretches of the vessels receive digested food.
  // The ends run behind the intestine itself on the atlas.
  private vessel(track: Track, i: number, p: Point): Capture {
    const point = i ? track.nearest(p, 60, track.length - 112) : track.nearest(p, 132, track.length - 55);
    return { track, point };
  }
  private target(centre: Sample): Capture {
    if (this.water) {
      const q = offset(centre, 105);
      return { point: { ...centre, ...q } };
    }
    const a = this.vessel(this.blood[0], 0, centre),
      b = this.vessel(this.blood[1], 1, centre);
    return distance(centre, a.point) < distance(centre, b.point) ? a : b;
  }
  private free(p: Sample, aim: Capture) {
    const q = aim.point;
    // The colon narrows to a radius of just ten atlas units. Keep each
    // drop in its own residue until the hand draws it out.
    return this.water ? { x: p.x, y: p.y } : between(p, q, 21 / distance(p, q));
  }
  hint(): Pair[] {
    if (this.ending) return [];
    const q = this.available.find((a) => !a.back);
    return q
      ? [
          [q.pos.x, q.pos.y],
          [q.goal.point.x, q.goal.point.y],
        ]
      : [];
  }
  demo(): Gesture[] {
    const q = this.particles[1];
    return [
      {
        at: 0.92,
        span: 1.18,
        points: [
          [q.pos.x, q.pos.y],
          [q.goal.point.x, q.goal.point.y],
        ],
      },
    ];
  }
  protected press(p: Point) {
    if (this.ending || this.departure) return false;
    let d = this.water ? 66 : 57,
      item: Particle | undefined;
    for (const q of this.available) {
      const gap = distance(q.pos, p);
      if (gap < d) {
        item = q;
        d = gap;
      }
    }
    if (item) {
      item.back = undefined;
      this.grab = { item, touch: p, start: item.pos };
      return true;
    }
    if (this.ready && distance(this.exit, p) < 72) {
      this.departure = true;
      return true;
    }
    const target = this.available.sort((a, b) => distance(a.pos, p) - distance(b.pos, p))[0];
    if (target) this.refuse(p, this.level.goal, target.pos);
    return false;
  }
  protected drag(p: Point) {
    if (!this.grab) return;
    const { item: q, touch, start } = this.grab;
    const dx = p.x - touch.x,
      dy = p.y - touch.y;
    const next = { x: start.x + dx, y: start.y + dy };
    const v = q.centre;
    // Crossing is a signed distance through the wall, not a tap on a
    // vessel. A single fast drag can cross it between two samples.
    const aims = this.water
      ? [q.goal, { point: { ...v, ...offset(v, -105) } }]
      : this.blood.map((t, i) => this.vessel(t, i, v));
    for (const aim of aims) {
      const x = aim.point.x - v.x,
        y = aim.point.y - v.y,
        len = Math.hypot(x, y);
      const ahead = ((next.x - v.x) * x + (next.y - v.y) * y) / len;
      const wall = this.water ? 62 : 54;
      if (ahead < wall) continue;
      const at = ((start.x - v.x) * x + (start.y - v.y) * y) / len;
      const u = clamp((wall - at) / Math.max(1e-6, ahead - at));
      const edge = between(start, next, u);
      const across = Math.abs((edge.x - v.x) * y - (edge.y - v.y) * x) / len;
      if (across > 45 || (!this.water && len > 195)) continue;
      if (!this.water && distance(this.tube.nearest(edge), edge) < 35) continue;
      q.goal = aim;
      q.pos = edge;
      q.pass = { from: edge, at: this.age, goal: aim, entered: false };
      this.grab = undefined;
      return;
    }
    q.pos = next;
  }
  // While the wet remnant is still in the colon, a reversed squeeze
  // can take the last drop back through the same wall. No new supply.
  returnWater(q: Particle) {
    if (!this.water || !q.pass || this.ending || this.held || !this.particles.includes(q)) return false;
    if (q.pass.entered) this.count--;
    q.pass = undefined;
    q.pos = this.free(q.centre, q.goal);
    this.lastEntry = this.count ? this.age : -1;
    return true;
  }
  protected release(cancel: boolean) {
    if (this.departure) {
      this.departure = false;
      if (!cancel && distance(this.finger!, this.exit) < 76) this.emptying = this.age;
    }
    if (this.grab) {
      const { item: q } = this.grab;
      if (!cancel) this.refuse(q.pos, this.level.goal, q.goal.point);
      q.back = { at: this.age, from: q.pos };
      this.grab = undefined;
    }
  }
  private pass(q: Particle, move: Pass) {
    const { goal, at, from } = move,
      t = this.age - at,
      join = goal.point;
    if (t < 0.16 - 1e-8) {
      const u = t / 0.16;
      const turn = { x: join.x - join.dx * 14, y: join.y - join.dy * 14 };
      q.pos = between(between(from, turn, u), between(turn, join, u), u);
      return;
    }
    if (!move.entered) {
      move.entered = true;
      this.count++;
      if (goal.track) this.received[this.blood.indexOf(goal.track)]++;
      this.lastEntry = this.age;
    }
    q.pos = goal.track
      ? goal.track.at(join.s + Math.max(0, t - 0.16) * bloodSpeed)
      : between(join, { x: 138, y: 409 }, ease((t - 0.16) / 0.85));
  }
  protected advance() {
    const speed = this.started && !this.ending ? this.level.flow : 0;
    for (const q of this.particles) {
      if (q === this.taken || q.missed) continue;
      if (!q.back) q.s = Math.min(this.tube.length, q.s + speed * dt);
      q.centre = this.tube.at(q.s);
      if (q.pass) {
        this.pass(q, q.pass);
        continue;
      }
      if (q.s >= this.tube.length) {
        q.missed = true;
        this.missed++;
        continue;
      }
      if (!speed && !q.back) continue;
      q.goal = this.target(q.centre);
      const rest = this.free(q.centre, q.goal);
      if (q.back) {
        const u = ease((this.age - q.back.at) / 0.22);
        q.pos = between(q.back.from, rest, u);
        if (u >= 1) q.back = undefined;
      } else {
        q.pos = this.water ? rest : between(q.pos, rest, 0.2);
      }
    }
    if (this.held) return;
    if (this.ending) {
      if (this.age - this.emptying >= 1.66) this.finish();
      return;
    }
    if (this.particles.every((q) => q.missed || q.pass?.entered)) {
      if (this.ready) {
        if (this.age - this.lastEntry > 0.61) this.emptying = this.age;
      } else if (this.exhausted < 0) this.exhausted = this.age;
      else if (this.age - this.exhausted >= 0.76) {
        // Retry only this organ with its original incoming material.
        this.started = false;
        this.count = this.missed = 0;
        this.received = [0, 0];
        this.lastEntry = this.exhausted = -1;
        this.idle = 0;
        this.retried = this.age;
        this.serve();
      }
    }
  }
}
