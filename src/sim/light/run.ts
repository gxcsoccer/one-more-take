export const dt = 1 / 60;
export type Outcome = { stars: boolean[]; seconds: number; moves: number; predictions: number; observations: number };
export interface Plan<T> {
  id: number;
  stages: T[];
}

export type Symbol =
  | 'lamp-left'
  | 'lamp-right'
  | 'raise'
  | 'card-left'
  | 'disc-left'
  | 'disc-right'
  | 'screen-left'
  | 'screen-right'
  | 'left'
  | 'right'
  | 'larger'
  | 'smaller'
  | 'outline'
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
  | 'seen'
  | 'hidden'
  | 'open'
  | 'closed'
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

// A stage is locked by an uninterrupted second. Crossing the boundary
// resets the hold even if two pointer moves arrive between ticks.
export abstract class Run<T> {
  index = 0;
  elapsed = 0;
  moves = 0;
  idle = 0;
  age = 0;
  held = 0;
  lit = 0;
  result?: Outcome;
  stageTime = 0;
  next = 0;
  started = false;
  picked?: number;
  readonly guesses: (boolean | undefined)[] = [];
  readonly observed: boolean[];
  abstract get comparison(): Symbol[];
  abstract get prediction(): Prediction;
  abstract get matched(): boolean;
  protected abstract observe(): void;
  protected abstract changeStage(): void;
  protected abstract step(): void;
  constructor(readonly level: Plan<T>) {
    this.observed = Array(level.id === 6 ? 3 : 2).fill(false);
  }
  get stage() {
    return this.level.stages[this.index];
  }
  get asking() {
    return !this.started && !this.next && !this.result && this.guesses[this.index] === undefined;
  }
  get predictions() {
    return this.guesses.filter(Boolean).length;
  }
  get needed() {
    return Math.floor(this.level.stages.length / 2) + 1;
  }
  predict(index: number) {
    if (!this.asking || !this.prediction.choices[index]) return;
    this.picked = index;
    this.guesses[this.index] = this.prediction.key === index;
    this.idle = 0;
  }
  begin() {
    this.started = true;
    this.moves++;
    this.guesses[this.index] ??= false;
  }
  get compared() {
    return this.observed.every(Boolean);
  }
  protected notice(...samples: boolean[]) {
    samples.forEach((seen, i) => {
      this.observed[i] ||= seen;
    });
  }
  protected check() {
    if (!this.matched) this.held = 0;
  }
  private advance() {
    this.next = 0;
    if (this.index + 1 === this.level.stages.length) {
      this.result = {
        stars: [true, this.predictions >= this.needed, this.compared],
        seconds: Math.round(this.elapsed * 10) / 10,
        moves: this.moves,
        predictions: this.predictions,
        observations: this.observed.filter(Boolean).length,
      };
      return;
    }
    this.index++;
    this.picked = undefined;
    this.lit = this.held = this.idle = this.stageTime = 0;
    this.started = false;
    this.changeStage();
  }
  tick(pressed = false) {
    this.age += dt;
    if (this.result) return;
    this.idle += dt;
    this.stageTime += dt;
    if (this.next) {
      if (pressed) this.next = this.age + 0.45;
      else if (this.age >= this.next) this.advance();
      return;
    }
    this.step();
    if (!this.started) return;
    this.elapsed += dt;
    if (!this.compared) this.observe();
    this.lit = Math.max(0, Math.min(1, this.lit + dt * (this.matched ? 1 / 0.16 : -1 / 0.1)));
    if (!this.matched) return;
    this.held += dt;
    if (this.held + 1e-8 < 1) return;
    if (pressed || this.index + 1 < this.level.stages.length) this.next = this.age + 0.45;
    else this.advance();
  }
}
