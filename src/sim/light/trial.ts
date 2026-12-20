import { selection, setMaterial, materialOf } from './cards';
import { ease, clamp, expose, mask, match, project, shadowHeight, type Frame } from './optics';

import { Run, type Plan } from './run';
export { dt, type Outcome } from './run';
export type Axis = 'slide' | 'lamp' | 'rise' | 'object' | 'wall' | 'turn' | 'pair' | 'material';
export interface Task {
  start: Frame;
  goal: Frame;
  axis: Axis;
  range: [number, number];
  second?: [number, number];
}
export type Level = Plan<Task>;

export function value(f: Frame, axis: Axis, index = 0) {
  switch (axis) {
    case 'slide':
      return f.lamp.z;
    case 'lamp':
      return f.lamp.d;
    case 'rise':
      return f.lamp.h;
    case 'object':
      return f.pieces[0].d;
    case 'wall':
      return f.screen;
    case 'turn':
      return f.pieces[0].yaw ?? 0;
    case 'pair':
      return f.pieces[index].d;
    case 'material':
      return materialOf(f.pieces[index]);
  }
}
export function adjust(f: Frame, axis: Axis, k: number, index = 0) {
  switch (axis) {
    case 'slide':
      f.lamp.z = k;
      break;
    case 'lamp':
      f.lamp.d = k;
      break;
    case 'rise':
      f.lamp.h = k;
      break;
    case 'object':
      f.pieces[0].d = k;
      break;
    case 'wall':
      f.screen = k;
      break;
    case 'turn':
      f.pieces[0].yaw = k;
      break;
    case 'pair':
      f.pieces[index].d = k;
      break;
    case 'material':
      setMaterial(f.pieces[index], k);
      break;
  }
}

export class Trial extends Run<Task> {
  frame: Frame;
  target;
  shadows;
  score = 0;
  private startHeight: number;
  private sample = mask();
  private goal = mask();
  private fades = new Map<number, { from: number; to: number; at: number }>();
  get material() {
    return this.stage.axis === 'material';
  }
  get cardIndex() {
    return selection.findIndex((s) => s.sprite === this.frame.pieces[0].sprite);
  }
  select(i: number) {
    if (this.stage.axis !== 'turn' || !selection[i]) return;
    this.frame.pieces[0] = { ...selection[i], yaw: 0 };
    this.refresh();
  }
  cycle(i: number) {
    if (!this.material || !this.frame.pieces[i]) return;
    const q = this.frame.pieces[i],
      from = q.opacity;
    setMaterial(q, (materialOf(q) + 1) % 3);
    this.fades.set(i, { from, to: q.opacity, at: this.age });
    q.opacity = from;
    this.held = this.best = 0;
    this.refresh();
  }
  resetDemo() {
    this.fades.clear();
    this.aim = undefined;
    this.frame = structuredClone(this.stage.start);
    this.refresh();
    this.lit = 0;
  }
  get measuring() {
    return this.comparison === 'height';
  }
  get matched() {
    if (this.material) return this.fades.size === 0 && this.score > 0.99;
    if (this.measuring) return this.error <= 0.05;
    return this.score >= 0.83;
  }
  private aim?: number;
  get error() {
    return Math.abs(shadowHeight(this.shadows[0]) / shadowHeight(this.target[0]) - 1);
  }
  get height() {
    return Math.round(shadowHeight(this.shadows[0]));
  }
  get wanted() {
    return Math.round(shadowHeight(this.target[0]));
  }
  constructor(level: Level) {
    super(level);
    this.frame = structuredClone(this.stage.start);
    this.target = project(this.stage.goal);
    this.shadows = project(this.frame);
    this.startHeight = this.height;
    expose(this.target, this.goal);
    this.refresh();
  }
  refresh() {
    this.shadows = project(this.frame);
    this.score = match(expose(this.shadows, this.sample), this.goal, this.material);
    this.check();
  }
  range(index: number) {
    return (index && this.stage.second) || this.stage.range;
  }
  set(k: number, index = 0, magnet = false) {
    const { axis } = this.stage;
    const [lo, hi] = this.range(index);
    const x = clamp(k, lo, hi);
    if (value(this.frame, axis, index) !== x || this.aim !== undefined || (this.measuring && magnet)) {
      this.aim = undefined;
      const edge = axis === 'turn' && magnet && x > hi * 0.95;
      adjust(this.frame, axis, edge ? hi : x, index);
      // A physical detent centres the actual shadow as well as both labels.
      // Retain the player's unaided precision for the target badge.
      if (this.measuring && magnet) {
        this.shadows = project(this.frame);
        if (this.matched) {
          this.aim = this.accuracy;
          adjust(this.frame, axis, value(this.stage.goal, axis));
        }
      }
      this.refresh();
    }
    return x;
  }
  get accuracy(): number {
    return this.aim ?? (this.measuring ? clamp(1 - this.error * 2.4) : this.score);
  }
  protected changeStage() {
    this.target = project(this.stage.goal);
    expose(this.target, this.goal);
    this.resetDemo();
    this.startHeight = this.height;
  }
  get comparison() {
    const { axis } = this.stage;
    return axis === 'lamp' || axis === 'rise' || axis === 'object' || axis === 'wall' ? 'height' : axis;
  }
  protected observe() {
    const { start } = this.stage;
    const [a, b] = this.frame.pieces;
    switch (this.comparison) {
      case 'slide':
        // A stationary post casts its shadow opposite to the lamp's travel.
        this.notice(this.frame.lamp.z > start.lamp.z, this.frame.lamp.z < start.lamp.z);
        break;
      case 'height':
        this.notice(this.height > this.startHeight, this.height < this.startHeight);
        break;
      case 'turn':
        if (a.sprite === 'cut-disc') {
          const xs = this.shadows[0].shadow.map((point) => point.x);
          const aspect = (Math.max(...xs) - Math.min(...xs)) / this.height;
          this.notice(aspect >= 0.9, aspect <= 0.15);
        }
        break;
      case 'pair':
        this.notice(a.d !== start.pieces[0].d, b.d !== start.pieces[1].d);
        break;
      case 'material':
        if (!this.fades.has(0)) this.notice(materialOf(a) === 0, materialOf(a) === 2);
        break;
    }
  }
  protected step() {
    if (this.fades.size) {
      for (const [i, m] of this.fades) {
        const u = (this.age - m.at) / 0.14;
        this.frame.pieces[i].opacity = m.from + (m.to - m.from) * ease(u);
        if (u >= 1) this.fades.delete(i);
      }
      this.refresh();
    }
  }
}
