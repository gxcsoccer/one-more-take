import type { Direction, Track } from '../../sim/hat';
import type { Positions } from './set';
import { Trick, repeat, type Part, type Refusal } from './rules';
import type { Show } from './show';
import type { Soundtrack } from './sounds';

export type Point = { x: number; y: number };
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const scale = (q: Positions) => distance(q.heat, q.cold) / 705;
export type Hit = Part | 'heat' | 'cold' | 'stars' | 'quack' | 'mark' | 'desk';
type Finger = {
  id: number;
  at: Point;
  from: Point;
  dir: Direction;
  start: Hit;
  since: number;
  hover: Hit;
  on?: Part;
  next: number;
  block?: Refusal;
  fired: boolean;
  toy: boolean;
};
export type Feedback = { at: Point; why: Refusal; until: number; part?: Part; id: number };

export function aim(at: Point, q: Positions, dragging: boolean): Hit {
  const u = scale(q);
  const near = (p: Point, n: number) => distance(at, p) < Math.max(23, n * u);
  const area = (p: Point, w: number, h: number, dy = 0) =>
    Math.abs(p.x - at.x) < Math.max(23, w * u) && Math.abs(p.y + dy * u - at.y) < Math.max(23, h * u);
  if (near(q.heat, 77)) return 'heat';
  if (near(q.cold, 77)) return 'cold';
  if (q.icons.some((p) => near(p, 46))) return 'mark';
  if (!dragging && (near(q.duck, 72) || near(q.head, 84) || area(q.belly, 136, 74))) return 'quack';
  if (near(q.clock, 104) || near(q.star, 91)) return 'stars';
  const [ring, liquid, air, tray] = q.parts;
  if (near(q.fork, 40) && !near(q.pin, 34)) return 1;
  if (area(ring, 94, 205, 2)) return 0;
  if (area({ x: liquid.x, y: ring.y + 178 * u }, 68, 237)) return 1;
  if (area(tray, 122, 128, 8) || near(q.sign, 80)) return 3;
  if (area(air, 106, 111) || area(q.hat, 252, 173, 24) || area(q.hat, 174, 180, -138)) return 2;
  return 'desk';
}

// Each pointer owns its colour until lifted. Crossing an unrelated
// part during a stroke must never heat it on the way to the target.
export class Hands {
  readonly active = new Map<number, Finger>();
  readonly feedback: Feedback[] = [];
  private before?: Track;
  private operated = false;
  private cancelled = false;
  constructor(
    readonly game: Trick,
    readonly show: Show,
    private sound: Soundtrack
  ) {}
  get held() {
    return this.active.size > 0;
  }
  has(dir: Direction) {
    return [...this.active.values()].some((h) => h.dir === dir && !h.toy);
  }
  private dismiss(id: number) {
    for (let i = this.feedback.length - 1; i >= 0; i--) if (this.feedback[i].id === id) this.feedback.splice(i, 1);
  }
  private reject(h: Finger, why: Refusal, part?: Part) {
    if (h.block === why) return;
    h.block = why;
    this.feedback.push({ id: h.id, at: h.at, why, part, until: this.game.time + 0.98 });
  }
  private apply(h: Finger, i: Part) {
    const taken = [...this.active.values()].some((f) => f !== h && f.on === i);
    const refused = taken ? 'taken' : this.game.impulse(i, h.dir);
    if (refused) {
      this.reject(h, refused, this.game.part);
      return;
    }
    h.fired = this.operated = true;
    h.on = i;
    h.block = undefined;
    h.next = this.game.time + repeat;
  }
  down(id: number, at: Point, q: Positions) {
    if (this.active.has(id)) return;
    this.dismiss(id);
    const hit = aim(at, q, false);
    const first = this.active.values().next().value;
    const dir = hit === 'heat' ? 1 : hit === 'cold' ? -1 : first ? (first.dir === 1 ? -1 : 1) : this.show.selected;
    const h: Finger = {
      id,
      at,
      from: at,
      dir,
      start: hit,
      hover: hit,
      since: this.game.time,
      next: Infinity,
      fired: false,
      toy: false,
    };
    if (!this.held) {
      this.before = [...this.game.track];
      this.operated = this.cancelled = false;
    }
    this.active.set(id, h);
    this.game.touch();
    if (!this.game.active) {
      this.reject(h, 'moving');
      return;
    }
    if (hit === 'stars' || hit === 'quack') {
      h.toy = true;
      this.show.toy(hit);
      this.sound.play(hit === 'quack' ? 'laugh' : 'ring');
      return;
    }
    if (hit === 'mark') {
      this.reject(h, 'other', this.game.toy ? indexOfIcon(q, at) : this.game.part);
      return;
    }
    if (hit === 'heat' || hit === 'cold') {
      this.show.pick(dir);
      this.sound.pluck(dir);
    } else if (typeof hit === 'number') this.apply(h, hit);
  }
  move(id: number, at: Point, q: Positions) {
    const h = this.active.get(id);
    if (!h || h.toy) return;
    h.at = at;
    const hit = aim(at, q, true);
    // Rest on the target or lift there. Crossing a wide part, even
    // slowly, is still a stroke. Ignore small contact jitter.
    if (!h.fired && distance(h.from, at) > Math.max(5, 8 * scale(q))) {
      h.from = at;
      h.since = this.game.time;
    }
    if (hit === h.hover) return;
    h.hover = hit;
    h.since = this.game.time;
    if (hit !== h.on) h.next = Infinity;
    if (!h.fired && h.start !== 'mark' && this.game.active) {
      if (h.block) this.dismiss(id);
      h.block = undefined;
    }
  }
  tick() {
    for (const h of this.active.values()) {
      if (h.toy) continue;
      if (!h.block && typeof h.hover === 'number') {
        if (!h.fired && this.game.time - h.since >= 0.12) this.apply(h, h.hover);
        else if (h.on === h.hover && this.game.time >= h.next) this.apply(h, h.hover);
      }
      const badge = this.feedback.find((f) => f.id === h.id);
      if (badge && h.block) {
        badge.at = h.at;
        badge.until = this.game.time + 0.82;
      }
    }
    for (let i = this.feedback.length - 1; i >= 0; i--)
      if (this.feedback[i].until < this.game.time) this.feedback.splice(i, 1);
  }
  up(id: number, cancel = false) {
    const h = this.active.get(id);
    if (!h) return;
    if (!cancel && !h.toy && !h.fired && !h.block) {
      if (typeof h.hover === 'number') this.apply(h, h.hover);
      else if (h.hover !== 'cold' && h.hover !== 'heat')
        this.reject(h, 'empty', this.game.toy ? undefined : this.game.part);
    }
    this.active.delete(id);
    if (cancel && h.fired) this.cancelled = true;
    if (this.held) return;
    if (this.cancelled && this.before) this.game.cancel(this.before);
    else if (this.operated) this.game.lift();
  }
  clear() {
    for (const id of this.active.keys()) this.up(id, true);
    this.feedback.length = 0;
  }
}

function indexOfIcon(q: Positions, p: Point): Part {
  const ds = q.icons.map((a) => distance(a, p));
  return Math.min(3, ds.indexOf(Math.min(...ds))) as Part;
}
