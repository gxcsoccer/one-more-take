import { clamp, distance, type Point } from '../../sim/body';
import { type Part, organs, order } from './meal';
import type { Film, Motif } from './film';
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
  behind?: boolean;
  dragging: boolean;
  did: boolean;
  corner: boolean;
  focus: Part;
};
export const unit = (q: Places) => q.radius / 160;
const near = (a: Point, b: Point, r: number) => distance(a, b) <= Math.max(20, r);
const onGlass = (at: Point, q: Places) => near(at, q.glass, q.radius * 1.05);
const corner = (a: Point, q: Places) => q.frame.some((pt) => distance(a, pt) < Math.max(11, 15 * unit(q)));
export function organAt(a: Point, q: Places) {
  const u = unit(q);
  const [mouth, neck, stomach, small] = q.organs;
  const box = (p: Point, w: number, h: number) =>
    Math.abs(p.x - a.x) <= Math.max(20, u * w) && Math.abs(p.y - a.y) <= Math.max(18, u * h);
  if (box(mouth, 73, 37) && a.x < neck.x - 19 * u) return 'mouth';
  if (Math.abs(a.x - neck.x) < Math.max(21, 32 * u) && a.y >= neck.y - 61 * u && a.y <= neck.y + 48 * u)
    return 'gullet';
  if (box(stomach, 76, 56) || near(a, { x: stomach.x - 59 * u, y: stomach.y + 21 * u }, 41 * u)) return 'stomach';
  if (q.edge.some((p) => distance(a, p) < Math.max(12, 22 * u))) return 'large';
  if (box(small, 104, 71) || near(a, { x: small.x - 57 * u, y: small.y - 97 * u }, 23 * u)) return 'small';
}
function find(f: Film, a: Point, q: Places): Hit {
  const u = unit(q);
  const on = (p: Point, w: number, h: number) =>
    Math.abs(p.x - a.x) < Math.max(22, w * u) && Math.abs(p.y - a.y) < Math.max(21, h * u);
  if (on(q.shutter, 68, 60)) return 'shutter';
  if (q.film.some((p) => on(p, 71, 53))) return 'film';
  if (on(q.clap, f.slate ? 99 : 68, f.slate ? 112 : 49)) return 'clapper';
  if (f.requested && on(q.letter, 155, 65)) return 'paper';
  if (onGlass(a, q)) return 'glass';
  if (on(q.pin, 37, 40)) return 'pin';
  if (f.need === 'mouth' && near(a, q.bite, 28 * u)) return 'mouth';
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
    if (this.hand) {
      f.reject(at, 'busy');
      return;
    }
    f.touch();
    const kind = find(f, at, q),
      scale = unit(q);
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
    });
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
    if (kind === 'pin') {
      f.tap(kind);
      this.pin = at;
      return;
    }
    if (kind === 'finder') return;
    if (kind === 'film') {
      f.tap(kind);
      return;
    }
    const p = kind === 'glass' ? f.lens : organs.find((item) => item === kind);
    if (!p) {
      f.toy(kind as Motif);
      if (kind === 'desk') f.reject(at, 'desk');
      return;
    }
    h.part = p;
    f.tap(p);
    if (p === 'gullet') {
      const here = kind === 'glass' ? q.glass.y + ((m.inGlass * 8.424 - 4.267) * q.radius) / 9.9 : q.lump.y;
      h.behind = at.y <= here + Math.max(12, (kind === 'glass' ? 16 : 14) * scale);
    }
    if (kind !== 'glass' && !h.corner) f.choose(p);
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
    if (h.kind === 'pin') {
      this.pin = at;
      return;
    }
    if (h.kind === 'camera' || h.corner || h.kind === 'finder') {
      if (h.dragging) {
        f.grab = at;
        const role = organAt(at, q);
        if (role && role !== f.lens) f.choose(role);
      }
      return;
    }
    if (!h.dragging || !h.part || h.part !== m.part) return;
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
      m.rock(dx, dy);
      h.travel += Math.hypot(dx, dy);
      h.did = m.stomach.smooth || m.stomach.strain > 0.02;
    } else if (h.part === 'gullet') {
      if (!h.behind) {
        if (!h.did) m.squeeze(true);
        h.did = true;
        return;
      }
      if (dy > 0) {
        m.squeeze(false, dy * 0.74);
        h.travel += dy * 0.74;
        h.did = true;
      }
    } else if (h.part === 'small' || h.part === 'large') {
      h.travel += Math.hypot(dx, dy);
      if (h.travel >= 0.62) {
        const strokes = Math.floor(h.travel / 0.62);
        m.brush(strokes);
        h.travel -= strokes * 0.62;
        h.did = true;
      }
    }
  }
  up(id: number, q: Places, cancel = false) {
    const h = this.hand;
    if (!h || h.id !== id) return;
    const f = this.f,
      m = f.food;
    this.hand = undefined;
    this.pin = undefined;
    f.grab = undefined;
    f.press = false;
    if (cancel) {
      f.choose(h.focus);
      return;
    }
    const at = h.at;
    f.touch();
    if (h.kind === 'pin') {
      const selected = organAt(at, q);
      if (selected || !h.dragging || onGlass(at, q)) this.job.note(selected ?? f.lens);
      else f.reject(at, 'desk');
      return;
    }
    if ((h.kind === 'camera' || h.corner || h.kind === 'finder') && h.dragging) {
      const selected = organAt(at, q);
      if (selected) f.choose(selected);
      else {
        f.choose(h.focus);
        f.reject(at, 'desk');
      }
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
    if (p === 'large' && m.readyToPass) {
      if (m.continue()) return;
    }
    if (p === 'gullet' && m.part === 'mouth') {
      m.swallow();
      if (!m.mouth.ready) f.reject(at, 'teeth');
      return;
    }
    if (m.part !== p || m.ended) {
      if (p === 'mouth' && m.ended) f.fresh();
      else f.reject(at, 'missing');
      return;
    }
    const x = (at.x - h.from.x) / h.scale;
    switch (p) {
      case 'mouth':
        if (x > (h.kind === 'glass' ? 55 : 29)) {
          m.swallow();
          if (!m.mouth.ready) f.reject(at, 'teeth');
        } else if (!m.chew()) f.reject(at, 'busy');
        break;
      case 'gullet':
        if (!h.behind) {
          if (!h.did) m.squeeze(true);
          f.reject(at, 'behind');
        } else if (h.travel < 0.35) m.squeeze(false, clamp(0.35 - h.travel));
        break;
      case 'stomach':
        if (!h.did) f.reject(at, 'rock');
        break;
      case 'small':
        if (!h.did) f.reject(at, 'brush');
        break;
      case 'large':
        if (!h.did) m.brush(1);
        break;
    }
  }
  clear() {
    this.hand = undefined;
    this.pin = undefined;
    this.f.grab = undefined;
    this.f.press = false;
  }
}
