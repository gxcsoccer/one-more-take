import { Cups, Mixing, Sources } from '../../sim/elements/compare';
import { States } from '../../sim/elements/states';
import { M } from '../../sim/elements';
import { Expand } from '../../sim/elements/expand';
import { Bridge } from '../../sim/elements/bridge';
import { Forge } from '../../sim/elements/forge';
import { Air } from '../../sim/elements/air';
import { Pressure } from '../../sim/elements/pressure';
import { Balance } from '../../sim/elements/balance';
import { Delivery } from '../../sim/elements/sort';
import { Solids } from '../../sim/elements/solids';
import { Pour } from '../../sim/elements/pour';
import type { Geometry } from '../../sim/elements/geometry';
import { centre, type Lab, type Point, mix, clamp } from '../../sim/elements/lab';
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

function inspect(p: Cups, i: number) {
  const at = p.level.items[i].at,
    dial = p.dial;
  return drag(dial, { x: at.x + dial.x - p.probe.x, y: at.y + dial.y - p.probe.y }, 0.46, 0.38, 1.01);
}
function moves(l: Heat | Matter, p: Lab): Move[] {
  switch (l.kind) {
    case 'bridge':
      return [press(at(196, 347), 1.46, 0.42)];
    case 'forge':
      return l.statue ? [press(at(116, 300), 1.66, 0.46)] : [drag(at(163, 365), at(770, 365), 0.48, 0.36, 1.76)];
    case 'sources':
      return [press(l.heaters[0], 1.53, 0.36)];
    case 'cups':
      return p instanceof Cups ? [inspect(p, 0)] : [];
    case 'mix':
      return [press(l.feeds[0].valve, 1.45, 0.36)];
    case 'expand':
      return [press(l.plate, 2.3, 1)];
    case 'states':
      return [];
    case 'solids':
      return [press(l.blocks[0].at, 0.36, 0.42), drag(l.water, l.slots[2].at, 0.12, 1.28, 0.79)];
    case 'pour':
      return p instanceof Pour ? [drag(p.handle(), p.aim, 0.68, 0.61, 1.03)] : [];
    case 'air':
      return [drag(at(512, 105), at(512, 346), 0.13, 0.74, 1.05)];
    case 'pressure':
      return [drag(at(l.chambers[0], 185), at(l.chambers[0], 305), 0.46, 1.03, 0.96)];
    case 'balance':
      return [drag(at(l.pump.x, l.pump.y - 196), at(l.pump.x, l.pump.y - 142), 0.31, 1.26, 0.84)];
    case 'delivery':
      return [];
  }
}

// A find can start on an earlier or later apparatus. Set up a fresh
// copy, then let the same input path and physics show the action.
function preview(p: Lab, i: number): Move[] {
  const run = (n: number) => {
    for (let k = 0; k < n; k++) p.step();
  };
  function operate(a: Point, b?: Point) {
    if (!p.down(a)) throw Error('Unreachable preview gesture');
    if (b) p.move(b);
    p.up();
  }
  if (p instanceof States) {
    operate(p.link, p.level.dock);
    if (!i) return [press(p.spark, 1.41, 0.42)];
    p.stage = 2;
    p.batch.put(0, M.Water, 79);
    p.field.fill({ x: 0, y: 0, w: p.field.width, h: p.field.height }, M.Metal, 154);
    return [drag(p.mat, p.level.seat, 0.09, 0.14, 0.85), drag(p.loose, p.mount, 0.76, 0.52, 0.84)];
  }
  if (p instanceof Expand) {
    p.stage = 1;
    return [press(i ? p.level.ring : p.hotPlate, 1.34, 0.53)];
  }
  if (p instanceof Mixing) return [press(p.level.feeds[i].valve, 1.5, 0.33)];
  if (p instanceof Cups) return [inspect(p, i)];
  if (p instanceof Sources) return [press(p.level.heaters[i], 1.56, 0.29)];
  if (p instanceof Bridge) {
    if (i !== p.bar) operate(p.position(i), centre(p.level.slot));
    return [press(p.spark, 1.46, 0.37)];
  }
  if (p instanceof Forge) {
    if (p.level.statue) {
      operate(p.mat(i), p.target);
      return [press(p.spark, 1.38, 0.47)];
    }
    const y = i ? 450 : 232;
    return [
      {
        path: [p.from, at(350, 365), at(350, y), at(611, y), at(611, 365), p.to],
        duration: 1.36,
        hold: 0.09,
        watch: 0.38,
      },
    ];
  }
  if (p instanceof Solids) return [drag(p.level.water, p.level.slots[i].at, 0.1, 1.2, 0.62)];
  if (p instanceof Pour) {
    if (p.relay) p.index = i;
    else operate(p.handle(i));
    return [drag(p.handle(), p.aim, p.relay ? 0.64 : 2.09, p.relay ? 0.71 : 1.03, p.relay ? 0.48 : 0.73)];
  }
  if (p instanceof Air) {
    if (i === 0) return [drag(p.boat, at(636, 485), 0.58, 0.48, 0.81)];
    operate(p.boat, at(512, 485));
    run(116);
    operate(p.tap);
    run(96);
    operate(p.vent);
    run(49);
    return [press(p.vent, 0.24, 1.58)];
  }
  if (p instanceof Pressure) {
    const q = p.handle(i ? 0 : 2);
    return [drag(q, at(q.x, q.y + 98), 0.26, 0.91, 0.57)];
  }
  if (p instanceof Balance) {
    for (let n = 0; n < 2; n++) {
      operate(p.pump, at(p.pump.x, p.pump.y + 66));
      run(29);
    }
    if (i === 1) return [press(p.valve, 0.2, 1.48)];
    const a = p.weight(1);
    return [drag(at(a.x, a.y - 25), at(p.joint(0).x + 61, p.floor(0) - 25), 0.14, 0.79, 0.85)];
  }
  if (p instanceof Delivery) return [drag(p.item(i), p.level.gate, 0.11, 1.21, 0.58)];
  return [];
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
  private pace = 1;
  constructor(l: Heat | Matter, g: Geometry, find?: number) {
    this.lab = create(l, g);
    this.moves = find === undefined ? moves(l, this.lab) : preview(this.lab, find);
    if (find !== undefined) {
      this.start = this.lab.age + 0.06;
      const duration = this.moves.reduce((t, m) => t + m.hold + m.watch + m.duration + 0.32, -0.32);
      this.pace = Math.max(1, Math.ceil((duration + 0.06) / 2));
    }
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
    for (let j = 0; j < this.pace; j++) this.advance();
  }
  private advance() {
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
