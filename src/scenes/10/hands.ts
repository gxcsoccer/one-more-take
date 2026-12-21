import { clamp, distance, type Point } from '../../sim/body';
import { type Part, organs, order } from './meal';
import { briefs, type Brief, type Film, type Motif } from './film';
import type { Places } from './set';
import { keyAt } from './rim';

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
function find(f: Film, a: Point, q: Places): Hit {
  const u = unit(q);
  const on = (p: Point, w: number, h: number) =>
    Math.abs(p.x - a.x) < Math.max(22, w * u) && Math.abs(p.y - a.y) < Math.max(22, h * u);
  if (f.lens === 'large' && f.need === 'large' && keyAt(q.pressure, q.radius, a) >= 0) return 'glass';
  if (on(q.shutter, 68, 60)) return 'shutter';
  if (q.film.some((p) => on(p, 71, 53))) return 'film';
  if (on(q.clap, f.slate ? 99 : 68, f.slate ? 112 : 49)) return 'clapper';
  if (f.sampleVisible && on(q.sample, 154, 69)) return 'paper';
  if (f.mode === 'plan' && q.letters.some((p) => on(p, 158, 66))) return 'paper';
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
type Callbacks = {
  photo: () => void;
  practice: () => void;
  note: (part: Part, preview?: boolean) => void;
  clap: () => void;
  peek: () => void;
};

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
    if ((!f.play && !f.waitingPrint) || f.frozen) return;
    if (this.hand) return;
    f.actionId++;
    f.touch();
    let kind = find(f, at, q);
    const scale = unit(q);
    if (f.waitingPrint && kind !== 'film') {
      f.toy('film');
      return;
    }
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
    if (kind === 'paper' && f.sampleVisible) {
      f.pointOut(false);
      return;
    }
    if (kind === 'shutter') {
      f.press = true;
      if (f.mode === 'second' || (f.bench && (!f.onTarget || !m.proof))) {
        h.did = true;
        f.pointOut();
        return;
      }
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
    if (kind === 'glass') h.corner = false;
    if (!h.corner) f.discover(p);
    if (f.mode === 'plan') return;
    if (kind !== 'glass') {
      // The body aims the camera. The hand always works in the glass.
      if (!h.corner) f.choose(p);
      if (p !== m.part) f.reject(at, 'missing', 'rumble');
      else f.sound('swish');
      return;
    }
    if (p !== m.part && !(p === 'gullet' && m.swallowingNow)) f.reject(at, 'missing', 'rumble');
    if (p === 'gullet') {
      const here = m.swallowingNow ? q.glass.y : q.glass.y + ((m.inGlass * 8.424 - 4.267) * q.radius) / 9.9;
      h.behind = at.y <= here + Math.max(12, 16 * scale);
      if (m.swallowingNow) f.choose(p, false);
    }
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
    if (f.waitingPrint) return;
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
    if (!h.dragging || !h.part || h.kind !== 'glass' || f.borrowed) return;
    if (!(m.swallowingNow && h.part === 'gullet') && (h.part !== m.part || m.inTransit)) return;
    const r = 110 * u;
    const dx = (at.x - prev.x) / r,
      dy = (at.y - prev.y) / r;
    if (distance(q.glass, at) > 2.09 * r) return;
    if (h.part === 'stomach') {
      if (!h.wasSmooth) {
        m.rock(dx, dy);
        h.did = true;
      } else {
        // The last stirring circle opens the valve. Only a fresh
        // movement or a tap on the open mouth can tip out the cream.
        h.travel += Math.hypot(dx, dy);
        if (h.travel >= 0.42 || near(at, q.outlet[1], 0.37 * r)) h.did = m.pour();
      }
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
    } else if (h.part === 'small' && !h.did) {
      if (f.bench && m.readyToPass && near(at, q.exit, 0.38 * r)) {
        h.did = m.continue();
      } else if (at.y - h.from.y > 0.52 * r && h.from.y < q.glass.y + 0.13 * r) {
        // A new brush releases a single grain. Excess distance never
        // queues invisible work for the next few seconds.
        m.brush(1);
        h.did = true;
      }
    }
  }
  private wring(h: Hold, q: Places, at: Point) {
    const f = this.f,
      m = f.food;
    if (m.part !== 'large' || m.inTransit || m.ended || h.did) return;
    const i = keyAt(q.pressure, q.radius, h.from);
    const backwards = at.x < h.from.x - Math.max(11, 15 * h.scale);
    h.did = true;
    if (f.bench && m.readyToWrap && near(h.from, q.exit, 43 * h.scale)) {
      m.wrap();
      return;
    }
    if (backwards && (i === m.pressing - 1 || i === m.pressing) && m.pressing > 0) {
      m.wring(true);
      return;
    }
    if (i === m.pressing && m.wring(false)) {
      f.tap('large');
      f.sound('press', m.pressing / 5);
    } else f.reject(at, 'wet', 'rumble');
  }
  // A hold repeats one physical motion. It never releases a shutter twice,
  // moves a pin, pumps the next section or pours a finished mixture.
  tick(q: Places) {
    const f = this.f,
      h = this.hand,
      m = f.food;
    if (!h || h.kind !== 'glass' || h.dragging || !h.part || f.borrowed || !f.play || f.time < h.repeat) return;
    h.repeat = f.time + 0.62;
    f.tap(h.part);
    if ((h.part !== m.part && !(m.swallowingNow && h.part === 'gullet')) || m.ended) {
      f.reject(h.at, 'missing', 'rumble');
      return;
    }
    switch (h.part) {
      case 'mouth':
        if (m.eaten < m.mouth.soft) m.chew();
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
    if (f.waitingPrint) {
      if (h.kind === 'film' && find(f, at, q) === 'film')
        f.openPrint(distance(at, q.film[0]) <= distance(at, q.film[1]) ? 0 : 1);
      return;
    }
    if (h.pinning) {
      if (!h.dragging) {
        f.sound('paper');
        this.job.note(f.lens, true);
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
      if (f.bench) this.job.practice();
      else {
        f.toyFlash();
        if (f.slate) f.reject(at, 'wait');
      }
      return;
    }
    if (h.kind === 'clapper' && f.slate) {
      if (find(f, at, q) === 'clapper') this.job.clap();
      else f.reject(at, 'desk');
      return;
    }
    if (h.kind === 'film') {
      if (f.filming && !f.exposures) {
        f.slot = distance(at, q.film[0]) <= distance(at, q.film[1]) ? 0 : 1;
        f.sound('paper');
      } else this.job.peek();
      return;
    }
    const p = h.part;
    if (!p) return;
    if (h.kind !== 'glass') {
      if (m.part === p && !f.borrowed) f.tap('focus');
      f.choose(p);
      return;
    }
    if (f.borrowed) return;
    if ((m.part !== p && !(m.swallowingNow && p === 'gullet')) || m.ended) {
      if (p === 'mouth' && m.ended) f.fresh();
      else f.reject(at, 'missing', 'rumble');
      return;
    }
    const x = (at.x - h.from.x) / h.scale;
    switch (p) {
      case 'mouth':
        if (x > 55 || (!h.dragging && near(at, q.throat, 42 * h.scale))) {
          m.swallow();
          if (!m.mouth.ready) f.reject(at, 'teeth');
          else if (m.swallowingNow) f.choose('gullet', false);
        } else if (!h.did) {
          if (m.eaten < m.mouth.soft) m.chew();
          else f.sound('chomp');
        }
        break;
      case 'gullet':
        if (!h.behind || h.reversed) {
          if (!h.did) m.squeeze(true);
        } else if ((!h.did || h.dragging) && h.travel < 0.35) m.squeeze(false, clamp(0.35 - h.travel));
        break;
      case 'stomach':
        if (h.wasSmooth && m.stomach.smooth && near(at, q.outlet[1], 46 * h.scale)) m.pour();
        else if (!h.did) m.slosh();
        break;
      case 'small':
        if (!h.did && f.bench && m.readyToPass && near(at, q.exit, 43 * h.scale)) m.continue();
        else if (!h.did) f.reject(at, 'brush', 'rumble');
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
