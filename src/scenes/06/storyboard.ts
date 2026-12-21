import type { Direction } from '../../sim/hat';

// Four cues printed on the drawing. The ring is drawn around its
// spindle so the pencil always marks the spindle, never an empty hole.
export const subjects = [4, 1, 3, 2] as const;
export type Subject = (typeof subjects)[number];
export type Mark = { part: Subject; dir: Direction };

export function isPlan(value: unknown): value is Mark[] {
  return (
    Array.isArray(value) &&
    value.length <= subjects.length &&
    value.every((m) => m && subjects.includes(m.part) && (m.dir === 1 || m.dir === -1)) &&
    new Set(value.map((m) => m.part)).size === value.length
  );
}

export class Storyboard {
  marks: Mark[] = [];
  get ready() {
    return this.marks.length === subjects.length;
  }
  mark(part: Subject, dir: Direction) {
    const index = this.marks.findIndex((m) => m.part === part);
    if (index < 0) this.marks.push({ part, dir });
    else if (this.marks[index].dir === dir) this.marks.splice(index, 1);
    else this.marks[index] = { part, dir };
  }
  move(from: number, to: number) {
    if (!this.marks[from] || !this.marks[to] || from === to) return;
    this.marks.splice(to, 0, ...this.marks.splice(from, 1));
  }
}

// The camera executes the pencil marks. There is no model answer here.
// In particular, the air cue can be first and the others still play.
export class Playback {
  index = -1;
  age = 0;
  private started = false;
  constructor(readonly tape: readonly Mark[]) {}
  get mark() {
    return this.tape[this.index];
  }
  get end() {
    return this.index === this.tape.length;
  }
  step(dt: number, contact: (m: Mark, held: boolean) => void) {
    this.age += dt;
    if (this.end) return;
    const duration = this.mark?.part === 3 ? 3.26 : this.mark?.part === 2 ? 1.27 : 1.63;
    if (this.age >= (this.index < 0 ? 0.83 : duration + 0.81)) {
      this.index++;
      this.age = 0;
      this.started = false;
    }
    if (this.mark && this.age < duration) {
      contact(this.mark, this.started);
      this.started = true;
    }
  }
}
