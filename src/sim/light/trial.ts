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
      return f.pieces[index].z;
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
      f.pieces[index].z = k;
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
    this.frame.pieces[0] = { ...selection[i], yaw: this.frame.pieces[0].yaw };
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
    this.frame = structuredClone(this.stage.start);
    this.refresh();
    this.lit = 0;
  }
  get measuring() {
    return (
      this.stage.axis === 'object' ||
      this.stage.axis === 'wall' ||
      this.stage.axis === 'lamp' ||
      this.stage.axis === 'rise'
    );
  }
  get matched() {
    if (this.material) return this.fades.size === 0 && this.score > 0.99;
    return (
      this.score >= (this.stage.axis === 'turn' ? 0.91 : this.stage.axis === 'pair' ? 0.89 : 0.83) &&
      (!this.measuring || Math.abs(this.height - this.wanted) <= Math.max(6, 0.035 * this.wanted))
    );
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
    expose(this.target, this.goal);
    this.refresh();
  }
  refresh() {
    this.shadows = project(this.frame);
    this.score = match(expose(this.shadows, this.sample), this.goal, this.material);
    this.check();
  }
  set(k: number, index = 0) {
    const {
      axis,
      range: [lo, hi],
    } = this.stage;
    const x = clamp(k, lo, hi);
    if (value(this.frame, axis, index) !== x) {
      adjust(this.frame, axis, x, index);
      this.refresh();
    }
    return x;
  }
  get accuracy() {
    return this.measuring ? 1 - Math.abs(this.height - this.wanted) / (0.3 * this.wanted) : this.score;
  }
  protected changeStage() {
    this.target = project(this.stage.goal);
    expose(this.target, this.goal);
    this.resetDemo();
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
