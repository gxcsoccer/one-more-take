import type { Direction, Part } from '../../sim/hat';

// One drawing, two passes. The pool and the bellows appear twice
// because they must be worked again on the way home.
export const outward = [4, 1, 3, 2] as const;
export const homeward = [5, 6, 7, 8] as const;
export const subjects = [0, ...outward, ...homeward] as const;
export const slots = outward.length + homeward.length;
// One release cable and two ways of operating it. Swapping the ring
// for the piston changes the chosen part, never the count or order.
const slot = (part: Subject) => (part === 0 ? 4 : part);
export type Subject = (typeof subjects)[number];
export type Mark = { part: Subject; dir: Direction };
export type Contact = Part | 'key';
export const target: Record<Subject, Contact> = { 0: 0, 1: 1, 2: 2, 3: 3, 4: 4, 5: 0, 6: 'key', 7: 3, 8: 2 };
export const back = (id: Subject) => id > 4;

export function isPlan(value: unknown): value is Mark[] {
  return (
    Array.isArray(value) &&
    value.length <= slots &&
    value.every(
      (m, i) =>
        m &&
        subjects.includes(m.part) &&
        (m.dir === 1 || m.dir === -1) &&
        (!i || back(m.part) || !back(value[i - 1].part))
    ) &&
    new Set(value.map((m) => slot(m.part))).size === value.length
  );
}
export class Storyboard {
  marks: Mark[] = [];
  failed?: Subject;
  get ready() {
    return this.marks.length === slots && isPlan(this.marks);
  }
  mark(part: Subject, dir: Direction) {
    const index = this.marks.findIndex((m) => slot(m.part) === slot(part));
    if (index >= 0 && this.marks[index].dir === dir && this.marks[index].part === part) return;
    this.failed = undefined;
    if (index < 0) {
      const split = this.marks.findIndex((m) => back(m.part));
      this.marks.splice(!back(part) && split !== -1 ? split : this.marks.length, 0, { part, dir });
    } else this.marks[index] = { part, dir };
  }
  remove(i: number) {
    if (!this.marks[i]) return;
    this.failed = undefined;
    this.marks.splice(i, 1);
  }
  move(from: number, to: number) {
    const a = this.marks[from],
      b = this.marks[to];
    if (!a || !b || from === to || back(a.part) !== back(b.part)) return;
    this.failed = undefined;
    this.marks.splice(to, 0, ...this.marks.splice(from, 1));
  }
}

// Each mark has a fixed exposure, whichever token was chosen.
// A bad launch, a dropped key or a silent horn fails in the machinery.
const exposure: Record<Subject, number> = {
  0: 1.65,
  4: 1.65,
  1: 1.7,
  3: 4.8,
  2: 1.3,
  5: 2,
  6: 4.71,
  7: 12.54,
  8: 2.18,
};
export class Playback {
  index = -1;
  age = 0;
  private started = false;
  private returning = false;
  constructor(readonly tape: readonly Mark[]) {}
  get mark() {
    return this.end ? undefined : this.tape[this.index];
  }
  get end() {
    return this.index >= (this.returning ? this.tape.length : outward.length);
  }
  turn() {
    this.returning = true;
    this.index = outward.length;
    this.age = 0;
    this.started = false;
  }
  step(dt: number, contact: (m: Mark, held: boolean) => void, worked: (m: Mark) => boolean) {
    this.age += dt;
    if (this.end) return;
    const m = this.mark;
    if (this.age >= (m ? exposure[m.part] + (m.part === 6 ? 1.8 : 0.81) : 0.83)) {
      if (m && !worked(m)) return m;
      this.index++;
      this.age = 0;
      this.started = false;
    }
    if (this.mark && this.age < exposure[this.mark.part]) {
      contact(this.mark, this.started);
      this.started = true;
    }
  }
}
