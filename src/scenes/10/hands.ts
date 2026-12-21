import { clamp, distance, type Point } from '../../sim/body';
import { type Part, organs, order } from './meal';
import { briefs, type Brief, type Film, type Motif } from './film';
import type { Places } from './set';

type Hit = Part | Motif | 'glass' | 'finder';
type Hold = {
  id: number;
  kind: Hit;
  from: Point;
  at: Point;
  scale: number;
  travel: number;
  part?: Part;
  brief?: Brief;
  repeat: number;
  wasSmooth: boolean;
  reversed: boolean;
  pinning: boolean;
  behind?: boolean;
  dragging: boolean;
  did: boolean;
  corner: boolean;
  focus: Part;
};
export const unit = (q: Places) => q.radius / 160;
const near = (a: Point, b: Point, r: number) => distance(a, b) <= Math.max(22, r);
const onGlass = (at: Point, q: Places) => near(at, q.glass, q.radius * 1.05);
const corner = (a: Point, q: Places) => q.frame.some((pt) => distance(a, pt) < Math.max(11, 15 * unit(q)));
export function organAt(a: Point, q: Places) {
  const u = unit(q);
  const [mouth, neck, stomach, small] = q.organs;
  const box = (p: Point, w: number, h: number) =>
    Math.abs(p.x - a.x) <= Math.max(22, u * w) && Math.abs(p.y - a.y) <= Math.max(22, u * h);
  if (box(mouth, 73, 37) && a.x < neck.x - 19 * u) return 'mouth';
  if (Math.abs(a.x - neck.x) < Math.max(22, 32 * u) && a.y >= neck.y - 61 * u && a.y <= neck.y + 48 * u)
    return 'gullet';
  if (box(stomach, 76, 56) || near(a, { x: stomach.x - 59 * u, y: stomach.y + 21 * u }, 41 * u)) return 'stomach';
  if (q.edge.some((p) => distance(a, p) < Math.max(22, 24 * u))) return 'large';
  if (box(small, 104, 71) || near(a, { x: small.x - 57 * u, y: small.y - 97 * u }, 23 * u)) return 'small';
}
function nearest(at: Point, q: Places): Part {
  const hit = organAt(at, q);
  if (hit) return hit;
  const d = q.organs.map((p) => distance(p, at));
  d[4] = Math.min(...q.edge.map((p) => distance(p, at)));
  return organs[d.indexOf(Math.min(...d))];
}
export function clipSpot(f: Film, q: Places, b: Brief) {
  const part = f.pins[b];
  if (!part) return;
  const anchor = q.organs[order(part)];
  // Both cards must still be pickable when they point to neighbouring
  // coils, or even to the same organ. Keep the centre free for retaps.
  const side =
    f.pins.gold === f.pins.water
      ? b === 'gold'
        ? -1
        : 1
      : part === 'small' || part === 'mouth' || part === 'gullet'
        ? -1
        : 1;
  const dx = part === 'large' ? 89 : part === 'small' ? 160 : 69;
  const dy = part === 'large' ? -13 : part === 'small' ? 32 : 16;
  return { x: anchor.x + side * dx * unit(q), y: anchor.y + dy * unit(q) };
}
export const pump = (q: Places, n: number) => q.pumps[Math.min(n, 4)];
// The five turns on the puppet unroll from left to right in the lens.
export function stroke(q: Places, n: number, glass: boolean) {
  if (glass) {
    const p = q.pressure[Math.min(n, 4)];
    return [p, { x: p.x + 53 * unit(q), y: p.y }];
  }
  const p = pump(q, n),
    next = q.edge[Math.round((0.025 + (0.79 * Math.min(n, 4)) / 5) * 26) + 2];
  return [p, next];
}
function find(f: Film, a: Point, q: Places): Hit {
  const u = unit(q);
  const on = (p: Point, w: number, h: number) =>
    Math.abs(p.x - a.x) < Math.max(22, w * u) && Math.abs(p.y - a.y) < Math.max(22, h * u);
  if (on(q.shutter, 68, 60)) return 'shutter';
  if (q.film.some((p) => on(p, 71, 53))) return 'film';
  if (on(q.clap, f.slate ? 99 : 68, f.slate ? 112 : 49)) return 'clapper';
  if (f.requested && q.letters.some((p, i) => (!i || f.wave > 1) && on(p, 158, 66))) return 'paper';
  if (onGlass(a, q)) return 'glass';
  if (on(q.pin, 37, 40)) return 'pin';
  if (f.need === 'mouth' && near(a, q.bite, 28 * u)) return 'mouth';
  if (f.need === 'large' && (near(a, q.lump, 40 * u) || q.edge.some((p) => near(a, p, 28 * u)))) return 'large';
  const part = organAt(a, q);
  if (part) return part;
  if (corner(a, q)) return 'finder';
  if (on(q.eye, 80, 68) || on(q.face, 70, 58)) return 'face';
  if (on(q.stand, 65, 93) || near(a, q.flash, 45 * u) || near(a, q.lens, 47 * u)) return 'camera';
  if (near(a, q.beak, 38 * u) || on(q.hat, 121, 72) || on(q.duck, 137, 115)) return 'cap';
  if (q.arms.some((p) => on(p, 43, 111))) return 'arm';
  return 'desk';
}
type Callbacks = { photo: () => void; note: (part: Part) => void; clap: () => void; peek: () => void };

export class Hands {
  hand?: Hold;
  pin?: Point;
  constructor(
    private f: Film,
    private job: Callbacks
  ) {}
  get held() {
    return !!this.hand;
  }
  down(id: number, at: Point, q: Places) {
    const f = this.f,
      m = f.food;
    if (!f.play || f.frozen) return;
    if (this.hand) return;
    f.touch();
    let kind = find(f, at, q);
    const scale = unit(q);
    const onClip =
      f.mode === 'plan'
        ? briefs.find((b) => {
            const pos = clipSpot(f, q, b);
            return pos && near(pos, at, 32 * scale);
          })
        : undefined;
    if (onClip) kind = 'film';
    const h: Hold = (this.hand = {
      id,
      kind,
      at,
      from: at,
      scale,
      travel: 0,
      dragging: false,
      did: false,
      corner: corner(at, q),
      focus: f.lens,
      repeat: f.time + 0.43,
      wasSmooth: m.stomach.smooth,
      reversed: false,
      pinning: kind === 'pin',
    });
    if (h.pinning) {
      this.pin = at;
      f.tap('pin');
      return;
    }
    if (f.mode === 'plan' && (kind === 'paper' || kind === 'film')) {
      const cards = kind === 'paper' ? q.letters : q.film;
      h.brief = onClip ?? briefs[distance(at, cards[0]) <= distance(at, cards[1]) ? 0 : 1];
      f.selected = h.brief;
      f.tap(kind);
      f.sound('paper');
      return;
    }
    if (kind === 'shutter') {
      f.press = true;
      // A real shutter exposes on contact. No matter how long the
      // child rests on the button, the plate belongs to that instant.
      if (f.filming) {
        h.did = true;
        this.job.photo();
      }
      return;
    }
    if (kind === 'clapper' && f.slate) return;
    if (kind === 'finder') return;
    if (kind === 'film') {
      f.tap(kind);
      return;
    }
    const p =
      kind === 'glass'
        ? m.swallowingNow && f.lens === 'mouth'
          ? 'gullet'
          : f.lens
        : organs.find((item) => item === kind);
    if (!p) {
      f.toy(kind as Motif);
      if (kind === 'desk') f.reject(at, 'desk');
      return;
    }
    h.part = p;
    if (
      kind === 'glass' ||
      (m.swallowingNow && p === 'gullet') ||
      (m.part === 'large' && p === 'large' && f.mode !== 'plan')
    )
      h.corner = false;
    if (!h.corner || kind === 'glass') f.discover(p);
    if (f.mode === 'plan') return;
    if (p !== m.part && !(p === 'gullet' && m.part === 'mouth')) f.reject(at, 'missing', 'rumble');
    if (p === 'gullet') {
      const here = m.swallowingNow
        ? kind === 'glass'
          ? q.glass.y
          : q.organs[1].y
        : kind === 'glass'
          ? q.glass.y + ((m.inGlass * 8.424 - 4.267) * q.radius) / 9.9
          : q.lump.y;
      h.behind = at.y <= here + Math.max(12, (kind === 'glass' ? 16 : 14) * scale);
    }
    if (!h.corner && (kind !== 'glass' || m.swallowingNow)) f.choose(p);
  }
  move(id: number, at: Point, q: Places) {
    const h = this.hand;
    if (!h || h.id !== id) return;
    const f = this.f,
      m = f.food,
      prev = h.dragging ? h.at : h.from;
    h.at = at;
    const u = h.scale;
    h.dragging = h.dragging || distance(h.from, at) > Math.max(7, 9 * u);
    if (h.brief) {
      if (h.dragging) f.moving = { brief: h.brief, at };
      return;
    }
    if (h.pinning) {
      this.pin = at;
      return;
    }
    if (f.mode === 'plan' && h.part) return;
    if (h.kind === 'camera' || (h.corner && h.part !== 'mouth') || h.kind === 'finder') {
      if (h.dragging) {
        f.grab = at;
        const role = organAt(at, q);
        if (role && role !== f.lens) f.choose(role);
      }
      return;
    }
    if (!h.dragging || !h.part || f.borrowed) return;
    if (!(m.swallowingNow && h.part === 'gullet') && (h.part !== m.part || m.inTransit)) return;
    const big = h.kind === 'glass';
    const r = (big ? 110 : 62) * u;
    const dx = (at.x - prev.x) / r,
      dy = (at.y - prev.y) / r;
    const centre = big ? q.glass : q.organs[order(h.part)];
    // Keep working through a natural overshoot, but never use a sweep
    // of the whole tabletop as work inside a single organ.
    if (!big && h.part === 'large') {
      if (!q.edge.some((p) => distance(p, at) < Math.max(31, 49 * u))) return;
    } else if (distance(centre, at) > (big ? 2.04 : 2.23) * r) return;
    if (h.part === 'stomach') {
      if (!h.wasSmooth) {
        m.rock(dx, dy);
        h.did = m.stomach.smooth || m.stomach.strain > 0.02;
        h.wasSmooth = m.stomach.smooth;
      } else h.travel += Math.hypot(dx, dy);
      // A single continuous rock can finish the mixture and tip it out.
      // Reaching the open ring also counts, even on the very last sample.
      if (h.wasSmooth && (h.travel >= 0.28 || near(at, q.outlet[Number(big)], 0.37 * r))) h.did = m.pour();
    } else if (h.part === 'gullet') {
      if (!h.behind || h.reversed || at.y < h.from.y - 11 * u) {
        if (!h.reversed) m.squeeze(true);
        h.reversed = true;
        h.did = true;
        return;
      }
      if (dy > 0) {
        m.squeeze(false, dy * 0.74);
        h.travel += dy * 0.74;
        h.did = true;
      }
    } else if (h.part === 'large') {
      if (!h.did && distance(h.from, at) > Math.max(13, 17 * u)) this.wring(h, q, at);
    } else if (h.part === 'small') {
      h.travel += Math.hypot(dx, dy);
      if (h.travel >= 0.62) {
        const strokes = Math.floor(h.travel / 0.62);
        m.brush(strokes);
        h.travel -= strokes * 0.62;
        h.did = true;
      }
    }
  }
  private wring(h: Hold, q: Places, at: Point) {
    const m = this.f.food;
    if (m.part !== 'large' || m.inTransit || m.ended || h.did || this.f.bench) return;
    // Judge from the contact, so reaching across the parcel doesn't
    // accidentally squeeze the segment in front of it on the same drag.
    const big = h.kind === 'glass';
    const [p, next] = stroke(q, m.large.count, big);
    const dx = next.x - p.x,
      dy = next.y - p.y,
      length = Math.max(1, Math.hypot(dx, dy));
    const along = (a: Point, b: Point) => ((b.x - a.x) * dx + (b.y - a.y) * dy) / length;
    const u = h.scale;
    const backwards = along(h.from, at) < -Math.max(9, 11 * u);
    const offset = along(p, h.from);
    // Match the spacing of the five pads. The old contact must not
    // keep squeezing fresh segments after the remnant has moved on.
    const pitch = distance(q.pressure[0], q.pressure[1]);
    const local = big ? offset > -0.8 * pitch && offset < pitch : near(p, h.from, 46 * u);
    let ahead = offset > (big ? 0.94 * pitch : 21 * u);
    if (!big && !local) {
      const i = q.edge.reduce(
        (best, point, j) => (distance(point, h.from) < distance(q.edge[best], h.from) ? j : best),
        0
      );
      ahead = i > Math.round(m.flow * (q.edge.length - 1));
    }
    const reverse = ahead || (local && backwards);
    const close = !big || Math.abs(p.y - h.from.y) <= 54 * u;
    h.did = true;
    if (close && (local || ahead) && m.wring(reverse)) {
      this.f.tap('large');
      if (!reverse) this.f.sound('press', m.pressing / 5);
      else this.f.reject(at, 'behind', 'rumble');
    } else this.f.reject(at, m.movingDrop ? 'busy' : 'wet', 'rumble');
  }
  // A hold repeats one physical motion. It never releases a shutter twice,
  // moves a pin, pumps the next section or pours a finished mixture.
  tick(q: Places) {
    const f = this.f,
      h = this.hand,
      m = f.food;
    if (!h || h.pinning || h.dragging || !h.part || f.borrowed || !f.play || f.time < h.repeat) return;
    h.repeat = f.time + 0.62;
    f.tap(h.part);
    if ((h.part !== m.part && !(m.swallowingNow && h.part === 'gullet')) || m.ended) {
      f.reject(h.at, 'missing', 'rumble');
      return;
    }
    switch (h.part) {
      case 'mouth':
        if (m.eaten < m.mouth.level.soft) m.chew();
        break;
      case 'stomach':
        m.slosh();
        break;
      case 'gullet':
        if (!h.did || h.behind) m.squeeze(!h.behind);
        break;
      case 'large':
        if (!h.did) this.wring(h, q, h.at);
        return;
      case 'small':
        f.sound('rumble');
        break;
    }
    h.did = true;
  }
  up(id: number, q: Places, cancel = false) {
    const h = this.hand;
    if (!h || h.id !== id) return;
    const f = this.f,
      m = f.food;
    this.hand = undefined;
    this.pin = undefined;
    f.grab = undefined;
    f.moving = undefined;
    f.press = false;
    if (cancel) {
      f.choose(h.focus);
      return;
    }
    const at = h.at;
    f.touch();
    if (h.pinning) {
      if (!h.dragging) {
        f.sound('paper');
        return;
      }
      const p = onGlass(at, q) ? f.lens : organAt(at, q);
      if (p) this.job.note(p);
      return;
    }
    if (h.brief) {
      if (h.dragging) {
        const p = organAt(at, q);
        if (p) f.place(h.brief, p);
        else f.sound('wind');
      }
      return;
    }
    if (f.mode === 'plan' && h.part) {
      if (f.selected) f.place(f.selected, h.part);
      else f.choose(h.part);
      return;
    }
    if ((h.kind === 'camera' || (h.corner && h.part !== 'mouth') || h.kind === 'finder') && h.dragging) {
      f.choose(nearest(at, q));
      return;
    }
    if (h.kind === 'shutter') {
      if (h.did) return;
      if (!near(at, q.shutter, h.scale * 81)) {
        f.reject(at, 'shutter');
        return;
      }
      f.toyFlash();
      if (f.slate) f.reject(at, 'wait');
      return;
    }
    if (h.kind === 'clapper' && f.slate) {
      if (find(f, at, q) === 'clapper') this.job.clap();
      else f.reject(at, 'desk');
      return;
    }
    if (h.kind === 'film') {
      this.job.peek();
      return;
    }
    const p = h.part;
    if (!p) return;
    f.choose(p);
    if (f.borrowed) return;
    if (p === 'large' && m.readyToPass && f.bench) {
      if (m.continue()) return;
    }
    if (p === 'gullet' && m.part === 'mouth' && !m.swallowingNow) {
      m.swallow();
      if (!m.mouth.ready) f.reject(at, 'teeth');
      return;
    }
    if ((m.part !== p && !(m.swallowingNow && p === 'gullet')) || m.ended) {
      if (p === 'mouth' && m.ended) f.fresh();
      else f.reject(at, 'missing', 'rumble');
      return;
    }
    const x = (at.x - h.from.x) / h.scale;
    switch (p) {
      case 'mouth':
        if (x > (h.kind === 'glass' ? 55 : 29)) {
          m.swallow();
          if (!m.mouth.ready) f.reject(at, 'teeth');
        } else if (!h.did) {
          // At four chews a swipe can already swallow the lump. Extra
          // taps still grind finer pieces and expose a little more food.
          if (m.ready && m.eaten >= m.mouth.level.soft) m.swallow();
          else m.chew();
        }
        break;
      case 'gullet':
        if (!h.behind || h.reversed) {
          if (!h.did) m.squeeze(true);
        } else if ((!h.did || h.dragging) && h.travel < 0.35) m.squeeze(false, clamp(0.35 - h.travel));
        break;
      case 'stomach':
        if (
          m.stomach.smooth &&
          near(at, q.outlet[Number(h.kind === 'glass')], (h.kind === 'glass' ? 41 : 24) * h.scale)
        )
          m.pour();
        else if (!h.did) m.slosh();
        break;
      case 'small':
        if (!h.did) f.reject(at, 'brush', 'rumble');
        break;
      case 'large':
        if (!h.did) this.wring(h, q, at);
        if (!h.did) f.reject(at, 'wet', 'rumble');
        break;
    }
  }
  clear() {
    this.hand = undefined;
    this.pin = undefined;
    this.f.grab = undefined;
    this.f.moving = undefined;
    this.f.press = false;
  }
}
