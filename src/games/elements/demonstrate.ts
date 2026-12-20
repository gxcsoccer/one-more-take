import { Pour } from '../../sim/elements/pour';
import type { Geometry } from '../../sim/elements/geometry';
import { type Lab, type Point, mix, clamp } from '../../sim/elements/lab';
import { create, type Heat, type Matter } from './world';

interface Move {
  path: Point[];
  duration: number;
  hold: number;
  watch: number;
}
const at = (x: number, y: number) => ({ x, y });
const drag = (a: Point, b: Point, hold = 0.14, watch = 0.55, duration = 1.08): Move => ({
  path: [a, b],
  duration,
  hold,
  watch,
});
const press = (a: Point, hold = 0.26, watch = 0.52): Move => ({ path: [a], duration: 0, hold, watch });

function moves(l: Heat | Matter, p: Lab): Move[] {
  switch (l.kind) {
    case 'bridge':
      // Lift the existing plank and put it back. Which replacement to
      // choose, and what either one does to the ice, is up to the player.
      return [
        { path: [at(404, 415), at(404, 316), at(404, 316), at(404, 415)], duration: 1.85, hold: 0.15, watch: 0.32 },
      ];
    case 'forge':
      return l.statue ? [press(at(116, 310), 0.32, 4.44)] : [drag(at(163, 365), at(770, 365), 0.48, 0.36, 1.76)];
    case 'sources':
      return [{ path: [l.blanket, at(512, 480), l.blanket], duration: 1.45, hold: 0.1, watch: 0.18 }];
    case 'cups':
      return [drag(l.items[0].at, l.cups[0], 0.1, 1.63)];
    case 'mix':
      return [press(l.feeds[0].valve, 0.25, 1.48)];
    case 'expand':
      return [press(l.plate, 2.3, 1)];
    case 'states':
      return [];
    case 'solids':
      return [press(l.blocks[0].at, 0.44, 1.08)];
    case 'pour':
      return p instanceof Pour ? [drag(p.handle(), at(535, 196), 0.58, 0.86, 1.06)] : [];
    case 'air':
      return [drag(at(512, 182), at(642, 359), 0.34, 1.14, 1.4), drag(at(512, 354), at(512, 433), 0.14, 0.69, 0.73)];
    case 'pressure':
      return [
        press(at((l.chambers[0] + l.chambers[1]) / 2, l.base - 36), 0.26, 1.77),
        drag(at(l.chambers[2], 185), at(l.chambers[2], 324), 0.15, 0.52, 0.78),
        drag(at(l.chambers[0], 185), at(l.chambers[0], 302), 0.51, 0.89, 0.92),
      ];
    case 'balance':
      return [
        drag(at(l.pump.x, l.pump.y - 196), at(l.pump.x, l.pump.y - 122), 0.16, 1.03, 0.71),
        drag(at(841, 656), at(808, 344), 0.14, 0.82),
        press(at(263, 406), 0.2, 0.96),
      ];
    case 'delivery':
      return [drag(l.supplies[2], at(l.bays[0], l.floor - 75), 0.19, 1.72)];
  }
}

// The hand operates a second copy through exactly the same gestures
// and clock as a player. Its history never enters storage or the HUD.
export class Demonstration {
  readonly lab: Lab;
  readonly moves: Move[];
  cursor?: Point;
  index = 0;
  misses = 0;
  private start = 0.42;
  private held = false;
  private up = false;
  constructor(l: Heat | Matter, g: Geometry) {
    // Show how the lip tips on a neutral practice flask. Neither of the
    // two candidate vessels is used by this demonstration.
    this.lab =
      l.kind === 'pour' && l.task === 'measure'
        ? new Pour({ ...l, shapes: ['flask'], supply: [150] }, g)
        : create(l, g);
    this.moves = moves(l, this.lab);
  }
  get done() {
    return this.index >= this.moves.length;
  }
  get contact() {
    return this.held && !this.up;
  }
  get fade() {
    const m = this.moves[this.index];
    return m
      ? clamp((this.lab.age - this.start + 0.34) / 0.23) *
          clamp((this.start + m.duration + m.hold + 0.24 - this.lab.age) / 0.24)
      : 0;
  }
  step() {
    const m = this.moves[this.index];
    if (!m) return;
    const t = this.lab.age - this.start;
    const u = m.duration ? clamp(t / m.duration) : 0;
    const k = u * u * (3 - 2 * u) * (m.path.length - 1);
    const i = Math.floor(k),
      a = m.path[i],
      b = m.path[i + 1] ?? a;
    this.cursor = { x: mix(a.x, b.x, k - i), y: mix(a.y, b.y, k - i) };
    if (t >= 0 && !this.held) {
      this.held = true;
      if (!this.lab.down(m.path[0])) this.misses++;
    }
    if (this.contact) {
      if (m.duration) this.lab.move(this.cursor);
      if (t >= m.duration + m.hold) {
        this.lab.up();
        this.up = true;
      }
    }
    this.lab.step();
    if (t >= m.duration + m.hold + m.watch) {
      this.start = this.lab.age + 0.32;
      this.index++;
      this.held = this.up = false;
    }
  }
}
