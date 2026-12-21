import { selection, setMaterial, materialOf } from './cards';
import { clamp, ease, expose, mask, match, project, shadowHeight, type Frame } from './optics';
import { Run, tween, dt, type Plan, type Prediction, type Symbol } from './run';
import { railLength, radius, type Range } from './rail';
export { dt, type Outcome } from './run';

export type Axis = 'slide' | 'lamp' | 'rise' | 'distance' | 'turn' | 'pair' | 'material';
export interface Task {
  start: Frame;
  goal: Frame;
  axis: Axis;
  range: Range;
  second?: Range;
  ask: Symbol;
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
    case 'distance':
      return index ? f.screen : f.pieces[0].d;
    case 'turn':
      return f.pieces[0].yaw ?? 0;
    case 'pair':
      return f.pieces[index].z;
    case 'material':
      return materialOf(f.pieces[index]);
  }
}

export class Trial extends Run<Task> {
  frame: Frame;
  previous?: Frame;
  target;
  shadows;
  unit = 1;
  score = 0;
  active = 0;
  private sample = mask();
  private goal = mask();
  pane = 0;
  private materialsSeen = [new Set<number>(), new Set<number>()];
  private waiting = [0, 0];
  private fades = new Map<number, { from: number; to: number; at: number }>();
  constructor(level: Level) {
    super(level);
    this.frame = structuredClone(this.stage.start);
    this.target = project(this.stage.goal);
    this.shadows = project(this.frame);
    this.prepare();
  }
  private prepare() {
    expose(this.target, this.goal);
    this.refresh();
  }
  get material() {
    return this.stage.axis === 'material';
  }
  get cardIndex() {
    return selection.findIndex((s) => s.sprite === this.frame.pieces[0].sprite);
  }
  get measuring() {
    return ['lamp', 'rise', 'distance'].includes(this.stage.axis);
  }
  get height() {
    return Math.round(shadowHeight(this.shadows[0]));
  }
  get wanted() {
    return Math.round(shadowHeight(this.target[0]));
  }
  get travel() {
    return railLength(this.stage.axis);
  }
  select(i: number) {
    if (this.stage.axis !== 'turn' || !selection[i]) return;
    this.frame.pieces[0] = { ...selection[i], yaw: 0 };
    this.refresh();
  }
  cycle(i: number) {
    const q = this.frame.pieces[i];
    if (!this.material || !q) return;
    const from = q.opacity;
    setMaterial(q, (materialOf(q) + 1) % 3);
    this.fades.set(i, { from, to: q.opacity, at: this.age });
    this.waiting[i] = 0;
    q.opacity = from;
    this.held = 0;
    this.refresh();
  }
  position(i = 0, f = this.frame) {
    const [lo, hi] = i ? this.stage.second! : this.stage.range;
    return (value(f, this.stage.axis, i) - lo) / (hi - lo);
  }
  // With a fixed source the projection depends only on the ratio of
  // screen and card distances. Solve for the control the child moved.
  destination(i = 0) {
    const { goal, axis } = this.stage;
    if (axis !== 'distance') return this.position(i, goal);
    const l = goal.lamp.d,
      k = (goal.screen - l) / (goal.pieces[0].d - l);
    const d = i ? l + (this.frame.pieces[0].d - l) * k : l + (this.frame.screen - l) / k;
    const [lo, hi] = i ? this.stage.second! : this.stage.range;
    return (d - lo) / (hi - lo);
  }
  offset(i = 0) {
    return (this.destination(i) - this.position(i)) * this.travel;
  }
  fits(i: number) {
    const t = this.destination(i);
    return t >= 0 && t <= 1 && Math.abs(this.offset(i)) <= radius(this.unit) + 1e-8;
  }
  materialFits(i: number) {
    return !this.fades.has(i) && materialOf(this.frame.pieces[i]) === materialOf(this.stage.goal.pieces[i]);
  }
  get matched() {
    if (this.material) return this.materialFits(0) && this.materialFits(1);
    if (this.stage.axis === 'turn' && this.frame.pieces[0].sprite !== this.stage.goal.pieces[0].sprite) return false;
    if (this.stage.axis === 'pair') return this.fits(0) && this.fits(1);
    return this.fits(this.active);
  }
  refresh() {
    this.shadows = project(this.frame);
    this.score = match(expose(this.shadows, this.sample), this.goal, this.material);
    this.check();
  }
  move(t: number, i = 0) {
    const { axis } = this.stage;
    const [lo, hi] = i ? this.stage.second! : this.stage.range;
    const k = lo + clamp(t) * (hi - lo);
    this.active = i;
    switch (axis) {
      case 'slide':
        this.frame.lamp.z = k;
        break;
      case 'lamp':
        this.frame.lamp.d = k;
        break;
      case 'rise':
        this.frame.lamp.h = k;
        break;
      case 'distance':
        if (i) this.frame.screen = k;
        else this.frame.pieces[0].d = k;
        break;
      case 'turn':
        this.frame.pieces[0].yaw = k;
        break;
      case 'pair':
        this.frame.pieces[i].z = k;
        break;
    }
    this.refresh();
  }
  protected changeStage() {
    this.previous = this.frame;
    this.fades.clear();
    this.active = 0;
    this.waiting.fill(0);
    this.frame = structuredClone(this.stage.start);
    this.target = project(this.stage.goal);
    this.prepare();
  }
  protected arrange(t: number) {
    const a = this.previous!,
      b = this.stage.start,
      f = this.frame;
    for (const k of ['d', 'h', 'z'] as const) f.lamp[k] = tween(a.lamp[k], b.lamp[k], t);
    f.lamp.size = tween(a.lamp.size ?? 1, b.lamp.size ?? 1, t);
    f.screen = tween(a.screen, b.screen, t);
    f.pieces.forEach((q, i) => {
      const u = a.pieces[i],
        v = b.pieces[i];
      for (const k of ['d', 'z', 'scale', 'opacity'] as const) q[k] = tween(u[k], v[k], t);
      if (v.yaw !== undefined) q.yaw = tween(u.yaw ?? 0, v.yaw, t);
    });
    if (t === 1) {
      this.frame = structuredClone(b);
      this.previous = undefined;
    }
    this.refresh();
  }
  get prediction(): Prediction {
    const { ask: cause, goal } = this.stage;
    if (this.stage.axis === 'slide') return { cause, choices: ['left', 'right'], key: cause === 'lamp-left' ? 1 : 0 };
    if (this.stage.axis === 'turn')
      return {
        cause,
        silhouette: this.target[0].shadow,
        choices: ['disc', 'spire', 'fork'],
        key: selection.findIndex((p) => p.sprite === goal.pieces[0].sprite),
      };
    if (this.stage.axis === 'pair') return { cause, choices: ['apart', 'joined'], key: cause === 'pair-in' ? 1 : 0 };
    if (this.material)
      return { cause, choices: ['pale', 'mid', 'dark'], key: cause === 'glass' ? 0 : cause === 'frost' ? 1 : 2 };
    return {
      cause,
      choices: ['smaller', 'larger'],
      key: ['lamp-right', 'card-left', 'screen-right'].includes(cause) ? 1 : 0,
    };
  }
  private overlap() {
    const [a, b] = this.shadows;
    return match(expose([a], this.sample), expose([b]));
  }
  protected samples() {
    if (this.material) return [false, false, false];
    const u = this.position();
    switch (this.stage.axis) {
      case 'rise':
        return [u > 0.92, u < 0.08];
      case 'distance':
        return [u - this.position(1) > 0.78, this.position(1) - u > 0.78];
      case 'pair': {
        const k = this.overlap();
        return [k === 0 && Math.abs(this.position(1) - u) > 0.78, k > 0.01];
      }
      default:
        return [u < 0.08, u > 0.92];
    }
  }
  protected observe() {
    if (!this.material) {
      super.observe();
      return;
    }
    // Track each independently, including the surface the player saw
    // before the first swap. The prediction tap starts this observation.
    for (let i = 0; i < 2; i++) {
      this.waiting[i] = this.fades.has(i) ? 0 : this.waiting[i] + dt;
      if (this.waiting[i] + 1e-8 >= 0.5) this.materialsSeen[i].add(materialOf(this.frame.pieces[i]));
    }
    // The strip can switch to the other pane only if it has also
    // demonstrated every effect already recorded on the first.
    for (const [i, seen] of this.materialsSeen.entries()) {
      if (!this.observed.every((v, k) => !v || seen.has(k))) continue;
      if (seen.size > this.observed.filter(Boolean).length) this.pane = i;
      for (const k of seen) this.found(k);
    }
  }
  protected step() {
    if (!this.fades.size) return;
    for (const [i, m] of this.fades) {
      const u = (this.age - m.at) / 0.14;
      this.frame.pieces[i].opacity = m.from + (m.to - m.from) * ease(u);
      if (u >= 1) this.fades.delete(i);
    }
    this.refresh();
  }
  example(i: number) {
    const p = new Trial({ ...this.level, stages: [this.stage] });
    const axis = this.stage.axis;
    if (this.material) {
      setMaterial(p.frame.pieces[this.pane], i);
      p.refresh();
    } else if (axis === 'pair') {
      p.move(i ? 0.49 : 0);
      p.move(i ? 0.53 : 1, 1);
    } else if (axis === 'distance') {
      p.move(1 - i);
      p.move(i, 1);
    } else {
      if (axis === 'turn') p.select(this.cardIndex);
      p.move(axis === 'rise' ? 1 - i : i);
    }
    return p;
  }
}
