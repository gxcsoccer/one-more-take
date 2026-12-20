import { selection, setMaterial, materialOf, materials } from './cards';
import { ease, expose, mask, match, project, shadowHeight, type Frame } from './optics';
import { Run, type Plan, type Prediction, type Symbol } from './run';
import { rail, distanceRail, halfBand, type Range } from './rail';
export { dt, type Outcome } from './run';

export type Axis = 'slide' | 'lamp' | 'rise' | 'distance' | 'turn' | 'pair' | 'material';
export interface Task {
  start: Frame;
  goal: Frame;
  axis: Axis;
  range: Range;
  second?: Range;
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
      return f.pieces[index].d;
    case 'material':
      return materialOf(f.pieces[index]);
  }
}

function slider(stage: Task, i: number) {
  const range = i ? stage.second! : stage.range;
  if (stage.axis === 'distance') return distanceRail(range);
  const target = value(stage.goal, stage.axis, i);
  const tolerance = { slide: 8, lamp: 1.4, rise: 0.72, turn: 0.035, pair: 4, material: 0 };
  return rail(range, target, tolerance[stage.axis]);
}

export class Trial extends Run<Task> {
  frame: Frame;
  target;
  shadows;
  score = 0;
  private sample = mask();
  private goal = mask();
  private controls: ReturnType<typeof slider>[] = [];
  // The two objects are independent samples. Three taps split across
  // different objects or stages cannot count as a material comparison.
  private samples = [new Set<number>(), new Set<number>()];
  private fades = new Map<number, { from: number; to: number; at: number }>();
  constructor(level: Level) {
    super(level);
    this.frame = structuredClone(this.stage.start);
    this.target = project(this.stage.goal);
    this.shadows = project(this.frame);
    this.prepare();
  }
  private prepare() {
    const { axis, second } = this.stage;
    this.controls = axis === 'material' ? [] : Array.from({ length: second ? 2 : 1 }, (_, i) => slider(this.stage, i));
    expose(this.target, this.goal);
    this.refresh();
  }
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
    this.held = 0;
    this.refresh();
  }
  get measuring() {
    return this.stage.axis === 'distance' || this.stage.axis === 'lamp' || this.stage.axis === 'rise';
  }
  position(i = 0, f = this.frame) {
    return this.controls[i].position(value(f, this.stage.axis, i));
  }
  private get aligned() {
    const error = (i: number) => this.position(i) - this.position(i, this.stage.goal);
    if (this.stage.axis === 'distance') return Math.abs(error(0) - error(1)) <= halfBand + 1e-9;
    return this.controls.every((_, i) => Math.abs(error(i)) <= halfBand + 1e-9);
  }
  get matched() {
    if (this.material) return this.fades.size === 0 && this.score > 0.99;
    return this.aligned && this.score >= 0.83;
  }
  get height() {
    return Math.round(shadowHeight(this.shadows[0]));
  }
  get wanted() {
    return Math.round(shadowHeight(this.target[0]));
  }
  private refresh() {
    this.shadows = project(this.frame);
    this.score = match(expose(this.shadows, this.sample), this.goal, this.material);
    this.check();
  }
  // Move continuously along the visible control. Never replace a near
  // miss with the answer or substitute the target height on the ruler.
  move(t: number, index = 0) {
    const control = this.controls[index];
    if (!control) return;
    const k = control.setting(t),
      f = this.frame;
    switch (this.stage.axis) {
      case 'slide':
        f.lamp.z = k;
        break;
      case 'lamp':
        f.lamp.d = k;
        break;
      case 'rise':
        f.lamp.h = k;
        break;
      case 'turn':
        f.pieces[0].yaw = k;
        break;
      case 'distance':
        if (index) f.screen = k;
        else f.pieces[0].d = k;
        break;
      case 'pair':
        f.pieces[index].d = k;
        break;
    }
    this.refresh();
  }
  protected changeStage() {
    this.fades.clear();
    this.samples.forEach((s) => s.clear());
    if (this.material && !this.compared) this.observed.fill(false);
    this.frame = structuredClone(this.stage.start);
    this.target = project(this.stage.goal);
    this.prepare();
  }
  get prediction(): Prediction {
    const { start, goal } = this.stage;
    const cardMovesLeft = goal.pieces[0].d < start.pieces[0].d;
    const size = (cause: Symbol, larger: boolean): Prediction => ({
      cause,
      choices: ['smaller', 'larger'],
      key: larger ? 1 : 0,
    });
    switch (this.stage.axis) {
      case 'slide': {
        const right = goal.lamp.z > start.lamp.z;
        return { cause: right ? 'lamp-right' : 'lamp-left', choices: ['left', 'right'], key: right ? 0 : 1 };
      }
      case 'lamp': {
        const closer = goal.lamp.d > start.lamp.d;
        return size(closer ? 'lamp-right' : 'lamp-left', closer);
      }
      case 'rise':
        return size('raise', false);
      case 'distance':
        if (this.index === 0) return size('card-left', true);
        return goal.screen > start.screen ? size('screen-right', true) : size('screen-left', false);
      case 'turn':
        return {
          cause: 'outline',
          silhouette: this.target[0].shadow,
          choices: ['disc', 'spire', 'fork'],
          key: selection.findIndex((p) => p.sprite === goal.pieces[0].sprite),
        };
      case 'pair':
        return size(cardMovesLeft ? 'disc-left' : 'disc-right', cardMovesLeft);
      case 'material': {
        const k = materialOf(start.pieces[0]);
        return { cause: materials[k], choices: ['pale', 'mid', 'dark'], key: 2 - k };
      }
    }
  }
  get comparison(): Symbol[] {
    switch (this.stage.axis) {
      case 'slide':
        return ['lamp-left', 'lamp-right'];
      case 'lamp':
      case 'rise':
      case 'distance':
        return ['smaller', 'larger'];
      case 'turn':
        return ['disc', 'edge'];
      case 'pair':
        return ['apart', 'joined'];
      case 'material':
        return ['opaque', 'frost', 'glass'];
    }
  }
  protected observe() {
    const a = this.frame.pieces[0];
    const axis = this.stage.axis;
    if (axis === 'material') {
      const [left, right] = this.samples;
      const best = left.size >= right.size ? left : right;
      materials.forEach((_, i) => {
        this.observed[i] = best.has(i);
      });
      return;
    }
    const u = this.position();
    switch (axis) {
      case 'slide':
      case 'lamp':
        this.notice(u < 0.055, u > 0.945);
        break;
      case 'rise':
        this.notice(u > 0.945, u < 0.055);
        break;
      case 'distance':
        this.notice(this.position(1) - u < -0.84, this.position(1) - u > 0.84);
        break;
      case 'turn':
        if (a.sprite === 'cut-disc') this.notice(u < 0.055, u > 0.945);
        break;
      case 'pair':
        this.notice(u > 0.87 && this.position(1) < 0.13, u < 0.13 && this.position(1) > 0.87);
        break;
    }
  }
  protected step() {
    if (this.fades.size) {
      for (const [i, m] of this.fades) {
        const u = (this.age - m.at) / 0.14;
        this.frame.pieces[i].opacity = m.from + (m.to - m.from) * ease(u);
        if (u >= 1) {
          this.samples[i].add(materialOf(this.frame.pieces[i]));
          this.fades.delete(i);
        }
      }
      this.refresh();
    }
  }
}
