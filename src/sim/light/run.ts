import { clamp } from './optics';

export const dt = 1 / 60;
export type Outcome = { stars: boolean[]; seconds: number; moves: number; accuracy: number };
export interface Plan<T> {
  id: number;
  stages: T[];
  par: number;
  objectives: string[];
}

// Only the solid geometry can complete a hold. Crossing the boundary
// resets it even if two pointer moves arrive between simulation ticks.
export abstract class Run<T> {
  index = 0;
  elapsed = 0;
  moves = 0;
  idle = 0;
  age = 0;
  held = 0;
  best = 0;
  precision = 1;
  lit = 0;
  result?: Outcome;
  stageTime = 0;
  next = 0;
  started = false;
  showing = false;
  constructor(readonly level: Plan<T>) {}
  get stage() {
    return this.level.stages[this.index];
  }
  abstract get matched(): boolean;
  abstract get accuracy(): number;
  protected abstract changeStage(): void;
  protected abstract step(): void;
  protected check() {
    if (!this.matched) this.held = this.best = 0;
  }
  tick() {
    this.age += dt;
    if (this.result) return;
    this.idle += dt;
    this.stageTime += dt;
    if (this.next) {
      if (this.age < this.next) return;
      this.index++;
      this.next = this.lit = this.held = this.best = this.idle = this.stageTime = 0;
      this.started = false;
      this.changeStage();
      return;
    }
    this.step();
    if (this.moves && !this.showing) this.elapsed += dt;
    this.lit = clamp(this.lit + dt * (this.matched ? 1 / 0.16 : -1 / 0.1));
    if (!this.matched || !this.started || this.showing) return;
    this.held += dt;
    this.best = Math.max(this.best, this.accuracy);
    if (this.held + 1e-8 < 1) return;
    this.precision = Math.min(this.precision, this.best);
    if (this.index + 1 < this.level.stages.length) this.next = this.age + 0.55;
    else
      this.result = {
        stars: [
          true,
          this.precision >= 0.94,
          this.elapsed <= this.level.par || this.moves <= 2 * this.level.stages.length,
        ],
        seconds: Math.round(this.elapsed * 10) / 10,
        moves: this.moves,
        accuracy: this.precision,
      };
  }
}
