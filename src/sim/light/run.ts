export const dt = 1 / 60;
export type Outcome = { stars: boolean[]; predictions: number; observations: number };
export interface Plan<T> {
  id: number;
  stages: T[];
  comparisons: Symbol[];
}
export type Symbol =
  | 'lamp-left'
  | 'lamp-right'
  | 'raise'
  | 'card-left'
  | 'pair-in'
  | 'pair-out'
  | 'screen-left'
  | 'screen-right'
  | 'left'
  | 'right'
  | 'larger'
  | 'smaller'
  | 'outline'
  | 'face'
  | 'disc'
  | 'spire'
  | 'fork'
  | 'opaque'
  | 'frost'
  | 'glass'
  | 'dark'
  | 'mid'
  | 'pale'
  | 'vessel'
  | 'sphere'
  | 'flower'
  | 'seen'
  | 'hidden'
  | 'by-lamp'
  | 'by-shield'
  | 'spread'
  | 'apart'
  | 'joined'
  | 'edge'
  | 'blocked';
export interface Prediction {
  cause: Symbol;
  silhouette?: { x: number; y: number }[];
  choices: Symbol[];
  key: number;
}

const transition = 0.6;
export const tween = (a: number, b: number, t: number) => (t === 1 ? b : a + (b - a) * t);
export abstract class Run<T> {
  index = 0;
  age = 0;
  idle = 0;
  held = 0;
  lit = 0;
  get phase() {
    const t = 1 - this.setup / transition;
    return t * t * (3 - 2 * t);
  }
  next = 0;
  setup = 0;
  started = false;
  answeredAt?: number;
  picked?: number;
  result?: Outcome;
  readonly guesses: (boolean | undefined)[] = [];
  readonly observed: boolean[];
  readonly dwell: number[];
  readonly foundAt: number[];
  private armed: boolean[] = [];
  private motion = 0;
  constructor(readonly level: Plan<T>) {
    this.observed = level.comparisons.map(() => false);
    this.dwell = level.comparisons.map(() => 0);
    this.foundAt = level.comparisons.map(() => -100);
  }
  get stage() {
    return this.level.stages[this.index];
  }
  get comparison() {
    return this.level.comparisons;
  }
  get asking() {
    return this.picked === undefined && !this.locked;
  }
  get locked() {
    return !!(this.next || this.setup || this.result);
  }
  get predictions() {
    return this.guesses.filter(Boolean).length;
  }
  get needed() {
    return Math.floor(this.level.stages.length / 2) + 1;
  }
  get compared() {
    return this.observed.every(Boolean);
  }
  // Completing a different part of the experiment cannot answer the prompt.
  get ready() {
    return this.answeredAt !== undefined && this.matched;
  }
  get goalVisible() {
    return this.answeredAt !== undefined;
  }
  get waitingForLift() {
    return !this.result && (this.next > 0 || this.held >= 1 - 1e-8);
  }
  returning(i: number) {
    return !this.locked && !this.asking && !this.observed[i] && this.armed[i] === false;
  }
  // Tiny finger tremors are harmless. Motion across the board, even
  // entirely inside a large discovery region, restarts the half second.
  protected shifted(amount: number) {
    this.motion += Math.abs(amount);
    if (this.motion >= 4) {
      this.motion = 0;
      this.dwell.fill(0);
    }
  }
  abstract get demonstrated(): boolean;
  abstract get prediction(): Prediction;
  abstract get matched(): boolean;
  protected abstract samples(): boolean[];
  protected abstract changeStage(): void;
  protected abstract arrange(t: number): void;
  protected abstract step(): void;
  predict(i: number) {
    if (!this.asking || !this.prediction.choices[i]) return;
    this.picked = i;
    this.armed = this.samples().map((v) => !v);
    this.idle = 0;
  }
  begin() {
    if (this.locked || this.asking) return false;
    this.started = true;
    this.idle = 0;
    return true;
  }
  private answer() {
    if (this.picked === undefined || this.answeredAt !== undefined) return;
    if (!this.started || !this.demonstrated) return;
    this.answeredAt = this.age;
    this.guesses[this.index] = this.picked === this.prediction.key;
  }
  protected found(i: number) {
    if (this.observed[i]) return;
    this.observed[i] = true;
    this.foundAt[i] = this.age;
  }
  // A starting pose never earns an observation. Leave it, visit the
  // marked situation and keep it in view for half a second.
  protected observe() {
    if (!this.started) return;
    this.samples().forEach((hit, i) => {
      if (!hit) this.armed[i] = true;
      this.dwell[i] = hit && this.armed[i] ? this.dwell[i] + dt : 0;
      if (this.dwell[i] + 1e-8 >= 0.5) this.found(i);
    });
  }
  protected check() {
    this.answer();
    if (!this.ready) this.held = 0;
  }
  private advance() {
    this.next = 0;
    if (this.index + 1 === this.level.stages.length) {
      this.result = {
        stars: [true, this.predictions >= this.needed, this.compared],
        predictions: this.predictions,
        observations: this.observed.filter(Boolean).length,
      };
      return;
    }
    this.index++;
    this.picked = undefined;
    this.started = false;
    this.answeredAt = undefined;
    this.lit = this.held = this.idle = 0;
    this.dwell.fill(0);
    this.motion = 0;
    this.setup = transition;
    this.changeStage();
    this.arrange(0);
  }
  tick(pressed = false) {
    this.age += dt;
    if (this.result) return;
    if (this.next) {
      this.next = pressed ? 0.45 : Math.max(0, this.next - dt);
      if (this.next < 1e-8) this.advance();
      return;
    }
    if (this.setup) {
      this.setup = Math.max(0, this.setup - dt);
      if (this.setup < 1e-8) this.setup = 0;
      this.arrange(this.phase);
      return;
    }
    this.idle += dt;

    if (this.asking) return;
    this.step();
    this.answer();
    if (!this.compared) this.observe();
    if (!this.started) return;
    const ok = this.ready;
    this.lit = Math.max(0, Math.min(1, this.lit + dt * (ok ? 1 / 0.16 : -1 / 0.1)));
    this.held = ok ? Math.min(1, this.held + dt) : 0;
    // Even a completed hold remains a live experiment until every
    // contact lifts. Moving out of the target still cancels the hold.
    if (this.held + 1e-8 >= 1 && !pressed) this.next = 0.45;
  }
}
