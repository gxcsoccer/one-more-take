import { type Direction, type Part } from '../../sim/hat';
import type { Positions } from './set';
import type { Trick } from './rules';
import type { Show } from './show';
import type { Soundtrack } from './sounds';
const contactDwell = 1 / 3;
export type Point = { x: number; y: number };
export const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
export const scale = (q: Positions) => distance(q.heat, q.cold) / 705;
export type Hit = Part | 'key' | 'heat' | 'cold' | 'stars' | 'quack' | 'slate' | 'desk';
export type Refusal = 'moving' | 'empty' | 'taken';
type Finger = {
  id: number;
  at: Point;
  from: Point;
  dir: Direction;
  hover: Hit;
  since: number;
  settled?: number;
  carried: boolean;
  on?: Hit;
  spent: boolean;
  advancing?: boolean;
  block?: Refusal;
};
export type Feedback = { at: Point; why: Refusal; until: number; id: number };

// Hit the moving plates in the same place as the painted brass.
export function nameplates(q: Positions) {
  const u = scale(q),
    ring = q.parts[0],
    piston = q.parts[4];
  const x = Math.max(69 * u + 3, ring.x - 117 * u);
  const y = ring.y + 88 * u;
  return {
    ring: { x, y },
    column: q.reverse?.spouting
      ? { x: q.reverse.steam.x + 172 * u, y: q.reverse.steam.y - 57 * u }
      : { x: q.vial.x, y: q.vial.y + 222 * u },
    piston: { x, y: Math.min(y - 135 * u, piston.y - 20 * u) },
    air: { x: q.mark.x - 219 * u, y: q.mark.y + 40 * u },
  };
}

export function aim(at: Point, q: Positions): Hit {
  const u = scale(q);
  const near = (p: Point, n: number) => distance(at, p) < Math.max(21, n * u);
  const box = (p: Point, w: number, h: number, dy = 0) =>
    Math.abs(p.x - at.x) < Math.max(21, w * u) && Math.abs(p.y + dy * u - at.y) < Math.max(21, h * u);
  if (near(q.heat, 92)) return 'heat';
  if (near(q.cold, 92)) return 'cold';
  if (q.slate && box(q.clap, 106, q.raised ? 146 : 64, q.raised ? -30 : 0)) return 'slate';
  const ring = q.parts[0];
  const signs = nameplates(q);
  if (box(signs.ring, 64, 24)) return 0;
  if (!q.reverse && box(signs.piston, 64, 24)) return 4;
  if ((!q.reverse || q.reverse.spouting) && box(signs.column, q.reverse ? 84 : 58, 24)) return 1;
  if (box(signs.air, 49, 24)) return 2;
  if (q.reverse) {
    if (box(q.parts[0], 113, 131) || near(q.pin, 67)) return 0;
    if ((q.reverse.iced || q.reverse.hanging) && box(q.reverse.key, 81, 116, 18)) return 'key';
    if (near(q.reverse.receiver, 79) || box(q.reverse.level, 72, 115) || near(q.parts[3], 114)) return 3;
    if (near(q.reverse.steam, 69) || box(q.vial, 74, 191)) return 1;
  }
  // A duck is a toy, including when a powered finger lands on it.
  // No part of its silhouette ever heats the hidden cylinder.
  if (near(q.duck, 67) || near(q.head, 84) || near(q.tip, 35) || box(q.belly, 138, 75)) return 'quack';
  if (near(q.star, 110) || near(q.lock, 49) || box(q.carpet, 122, 101)) return 'stars';
  const [, , air, tray, ball] = q.parts;
  const dBall = distance(at, ball),
    dRing = distance(at, ring);
  if ((near(ball, 66) || near(q.globe, 45)) && dBall < dRing) return 4;
  if (box(ring, 96, 72)) return 0;
  if (near(q.bell, 56)) return 1;
  if (box(q.vial, 77, 218)) return 1;
  if (box(tray, 116, 99, 12) || near(q.sign, 88)) return 3;
  if (box(air, 110, 110) || box(q.brim, 238, 152, 100)) return 2;
  if (box(q.pin, 59, 102)) return 4;
  return 'desk';
}

export class Hands {
  readonly active = new Map<number, Finger>();
  readonly feedback: Feedback[] = [];
  constructor(
    readonly game: Trick,
    readonly show: Show,
    private sound: Soundtrack
  ) {}
  get held() {
    return this.active.size > 0;
  }
  has(dir: Direction) {
    return [...this.active.values()].some((h) => h.dir === dir);
  }
  private dismiss(id: number) {
    for (let i = this.feedback.length - 1; i >= 0; i--) if (this.feedback[i].id === id) this.feedback.splice(i, 1);
  }
  private reject(h: Finger, why: Refusal) {
    if (!this.game.toy || h.block === why) return;
    this.dismiss(h.id);
    h.block = why;
    this.feedback.push({ at: h.at, id: h.id, why, until: this.game.now + 3.5 });
  }
  // One delayed pointer event can look like a hold. Sample the same
  // resting position twice, one dwell apart, before a dragged token
  // heats a prop. A direct tap keeps its immediate response on release.
  dwell(h: Finger) {
    const first = Math.min(1, (this.game.time - h.since) / contactDwell);
    if (!h.carried) return first;
    const second = h.settled === undefined ? 0 : Math.min(1, (this.game.time - h.settled) / contactDwell);
    return (first + second) / 2;
  }
  private apply(h: Finger) {
    const key = h.hover;
    if (!this.game.active || h.spent) return;
    if (typeof key === 'number' || key === 'key') {
      if (key === 3 && this.game.s.jug >= 0) {
        this.reject(h, 'moving');
        return;
      }
      const other = [...this.active.values()].find((f) => f !== h && f.on === key && !f.spent);
      if (other) {
        this.reject(h, 'taken');
        return;
      }
      this.game.contact(key, h.dir);
    } else if (key === 'quack' || key === 'stars' || key === 'slate') {
      this.show.toy(key, h.dir);
      this.game.ask();
      this.sound.play(key === 'quack' ? 'laugh' : key === 'slate' ? 'clap' : 'trill', h.dir);
    } else return;
    h.on = key;
  }
  down(id: number, at: Point, q: Positions) {
    if (this.active.has(id)) return;
    if (!this.held) this.feedback.length = 0;
    else this.dismiss(id);
    const hit = aim(at, q);
    const first = this.active.values().next().value;
    const dir = hit === 'heat' ? 1 : hit === 'cold' ? -1 : first ? (first.dir === 1 ? -1 : 1) : this.show.selected;
    const h: Finger = {
      id,
      at,
      from: at,
      dir,
      hover: hit,
      since: this.game.time,
      carried: hit === 'heat' || hit === 'cold',
      spent: false,
    };
    this.active.set(id, h);
    this.game.touch();
    if (this.game.arrow && !first && (hit === 'slate' || (hit === 'quack' && this.game.toy))) {
      h.advancing = h.spent = true;
      return;
    }
    if (hit === 'slate' && this.game.mode === 'ready') {
      h.spent = true;
      this.game.roll();
      return;
    }
    if (!this.game.active) {
      if ((this.game.mode === 'ready' || this.game.celebrating) && h.carried) {
        this.show.remind(this.game.now);
        this.sound.play('clap');
      }
      h.spent = true;
      this.reject(h, 'moving');
      return;
    }
    if (hit === 'heat' || hit === 'cold') {
      this.show.pick(dir);
      this.sound.pluck(dir);
    } else if (typeof hit !== 'number' && hit !== 'key') this.apply(h);
  }
  move(id: number, at: Point, q: Positions) {
    const h = this.active.get(id);
    if (!h) return;
    // A carried token must come to rest. Even a slow drift of one pixel
    // per event cancels the dwell. A finger tapping a prop still gets
    // its normal allowance for jitter on a touch screen.
    const drift = distance(h.at, at);
    if (h.carried && h.on === undefined && drift >= 0.5) {
      h.since = this.game.time;
      h.settled = undefined;
    }
    h.at = at;
    if (h.advancing && distance(h.from, at) > Math.max(12, 18 * scale(q))) h.advancing = false;
    if (h.spent) return;
    const moved = distance(h.from, at) > Math.max(2, 2.4 * scale(q));
    if (!moved) return;
    h.carried = true;
    h.from = at;
    h.since = this.game.time;
    h.settled = undefined;
    const hit = aim(at, q);
    if (hit === h.hover && h.on !== 2) return;
    if (h.on === 'key') this.game.journey.stop();
    else if (typeof h.on === 'number') this.game.machine.stop(h.on);
    h.hover = hit;
    h.on = undefined;
    h.block = undefined;
    this.dismiss(id);
  }
  tick() {
    for (const h of this.active.values()) {
      if (
        !this.game.active &&
        !(this.game.holdingAir && h.on === 2 && h.dir === 1) &&
        !(this.game.underSteam && h.on === 3)
      ) {
        h.spent = true;
        h.on = undefined;
      }
      if (!h.spent && !h.block) {
        if ((h.on === 'key' && !this.game.journey.ice) || (h.on === 3 && this.game.s.jug >= 0)) {
          h.on = undefined;
          h.spent = true;
        } else if (typeof h.on === 'number' || h.on === 'key') this.game.contact(h.on, h.dir, true);
        else if (h.on === undefined && this.game.time - h.since >= contactDwell) {
          if (h.carried) h.settled ??= this.game.time;
          if (this.dwell(h) >= 1) this.apply(h);
        }
      }
      const badge = this.feedback.find((f) => f.id === h.id);
      if (badge) {
        badge.at = h.at;
        badge.until = this.game.now + 3.5;
      }
    }
    for (let i = this.feedback.length - 1; i >= 0; i--)
      if (this.feedback[i].until < this.game.now) this.feedback.splice(i, 1);
  }
  up(id: number, cancel = false) {
    const h = this.active.get(id);
    if (!h) return;
    if (!cancel && !h.spent && h.on === undefined && !h.block) {
      if (h.hover === 'desk') this.reject(h, 'empty');
      // Only a direct tap may pulse on release. A dragged token must
      // already have settled, even on its last target.
      else if (!h.carried || this.dwell(h) >= 1) this.apply(h);
    }
    if (
      typeof h.on === 'number' &&
      (cancel || (h.carried && h.on === 2) || (h.on === 3 && this.game.time - h.since > contactDwell))
    )
      this.game.machine.stop(h.on);
    if (h.on === 'key' && (cancel || this.game.time - h.since > contactDwell)) this.game.journey.stop();
    this.active.delete(id);
    if (!cancel && !this.held) {
      if (h.advancing) this.game.next();
      else this.game.lift();
    }
  }
  clear() {
    for (const id of this.active.keys()) this.up(id, true);
    this.feedback.length = 0;
  }
}
