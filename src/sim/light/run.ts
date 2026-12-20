import { clamp } from './optics';

export const dt = 1 / 60;
export const bullseye = 0.94;
export type Outcome = { stars: boolean[]; seconds: number; moves: number; accuracy: number };
export interface Plan<T> {
  id: number;
  stages: T[];
  objectives: string[];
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
  best = 0;
  precision = 1;
  aims: number[] = [];
  lit = 0;
  result?: Outcome;
  stageTime = 0;
  readonly observed = [false, false];
  next = 0;
  started = false;
  showing = false;
  constructor(readonly level: Plan<T>) {}
  get stage() {
    return this.level.stages[this.index];
  }
  get compared() {
    return this.observed.every(Boolean);
  }
  protected notice(first: boolean, second: boolean) {
    this.observed[0] ||= first;
    this.observed[1] ||= second;
  }
  abstract get comparison(): 'slide' | 'height' | 'turn' | 'pair' | 'material' | 'sight' | 'shade';
  protected abstract observe(): void;
  abstract get matched(): boolean;
  abstract get accuracy(): number;
  protected abstract changeStage(): void;
  protected abstract step(): void;
  protected check() {
    if (!this.matched) this.held = this.best = 0;
  }
  private advance() {
    this.next = 0;
    if (this.index + 1 === this.level.stages.length) {
      this.result = {
        stars: [true, this.precision >= bullseye, this.compared],
        seconds: Math.round(this.elapsed * 10) / 10,
        moves: this.moves,
        accuracy: this.precision,
      };
      return;
    }
    this.index++;
    this.lit = this.held = this.best = this.idle = this.stageTime = 0;
    this.started = false;
    this.changeStage();
  }
  tick(pressed = false) {
    this.age += dt;
    if (this.result) return;
    this.idle += dt;
    this.stageTime += dt;
    if (this.next) {
      // Keep the solved picture under the finger. Start the beat on release.
      if (pressed) this.next = this.age + 0.45;
      else if (this.age >= this.next) this.advance();
      return;
    }
    this.step();
    if (this.showing) return;
    if (this.started) {
      this.elapsed += dt;
      // Count the visible effects of the player's own actions. The guide
      // cannot collect an observation, and neither time nor retries cost one.
      if (!this.compared) this.observe();
    }
    this.lit = clamp(this.lit + dt * (this.matched ? 1 / 0.16 : -1 / 0.1));
    if (!this.matched || !this.started) return;
    this.held += dt;
    this.best = Math.max(this.best, this.accuracy);
    if (this.held + 1e-8 < 1) return;
    // Precision uses the best aim in each completed hold.
    this.aims.push(this.best);
    this.precision = Math.min(this.precision, this.best);
    if (pressed || this.index + 1 < this.level.stages.length) this.next = this.age + 0.45;
    else this.advance();
  }
}
