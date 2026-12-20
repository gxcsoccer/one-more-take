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
      return [
        drag(l.bars[1].rack, at(468, 416)),
        press(at(192, 320), 0.7, 0.14),
        drag(p.dial, at(330, 282), 0.51, 0.29, 0.89),
        drag(at(548, 593), at(499, 415), 0.12, 1.12),
      ];
    case 'forge':
      return l.statue
        ? [drag(l.mats[0], at(462, 325), 0.11, 0.54), drag(p.dial, at(246, 235), 0.23, 0.72, 0.85)]
        : [
            {
              path: [at(162, 365), at(330, 365), at(379, 451), at(529, 451)],
              duration: 1.85,
              hold: 0.14,
              watch: 0.3,
            },
            drag(p.dial, at(215, 231), 0.4, 0.8),
          ];
    case 'sources':
      return [
        drag(l.home, at(l.stations[0].x, 399)),
        drag(l.blanket, at(l.stations[0].x, 399), 0.2, 0.72),
        press(l.blanket, 0.21, 0.7),
      ];
    case 'cups':
      return [drag(l.items[0].at, l.cups[0], 0.1, 1.63)];
    case 'mix':
      return [press(l.feeds[0].valve, 0.23, 1.2), press(at(426, 516), 0.28, 0.54), press(at(426, 516), 0.28, 0.65)];
    case 'expand':
      return [press(l.plate, 2.3, 1)];
    case 'states':
      return [drag(l.rack, l.dock), press(at(146, 465), 1.44, 0.62)];
    case 'solids':
      return [drag(l.blocks[0].at, l.slots[0].at, 0.18, 0.43, 0.81), drag(l.blocks[0].at, l.slots[1].at, 0.15, 1.05)];
    case 'pour':
      return l.task === 'relay'
        ? [drag(at(139, 402), at(494, 202), 0.18, 0.95, 0.83), drag(at(139, 402), at(536, 180), 1.37, 1.31)]
        : [drag(at(157, 254), at(559, 116), 1.62, 2.15), press(at(l.receiver.x, l.receiver.y - 222), 0.25, 1.02)];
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
    this.lab = create(l, g);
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
