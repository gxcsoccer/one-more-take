// Positions are in the 1024 × 768 atlas. All time in the model is in seconds.
export const dt = 1 / 60;
export interface Point {
  x: number;
  y: number;
}
export type Pair = [number, number];
export type Stars = [boolean, boolean, boolean];
export type Region = 'mouth' | 'gullet' | 'stomach' | 'small' | 'large' | 'runner' | 'joint';
export interface Lesson {
  id: number;
  region: Region;
  objectives: string[];
  goal: string;
}
export const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(x, a));
export const ease = (x: number) => {
  const u = clamp(x);
  return u * u * (3 - 2 * u);
};
export const mix = (a: number, b: number, u: number) => a + (b - a) * u;
export const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y);
export const between = (a: Point, b: Point, u: number) => ({ x: mix(a.x, b.x, u), y: mix(a.y, b.y, u) });
export const point = ([x, y]: Pair) => ({ x, y });

// A mark expresses an action, never a deadline. Reuse these exact counters
// for the live pictograms, the awarded stars and any visible shortfall.
export interface Mark {
  icon: string;
  count: number;
  target: number;
}
// First the margin, then the pictures a child can collect in either order.
export type Marks = [Mark, Mark, ...Mark[]];
export function mark(icon: string, count: number, target: number, max = target): Mark {
  return { icon, count: clamp(Math.floor(count), 0, max), target };
}
export function complete(m: Mark) {
  return m.count >= m.target;
}
export function award([margin, ...finds]: Marks): Stars {
  return [true, complete(margin), finds.every(complete)];
}

// A cue is drawn at the actual point of refusal. Guides and the real player
// go through the same contact, move and release events, on separate models.
export interface Cue {
  where: Point;
  at: number;
  icon?: string;
  target?: Point;
}
export interface Gesture {
  at: number;
  span: number;
  points: Pair[];
}
export function trace(g: Gesture, t: number) {
  const p = g.points;
  const u = clamp((t - g.at) / g.span) * (p.length - 1);
  const i = Math.floor(u);
  return between(point(p[i]), point(p[i + 1] ?? p[i]), u - i);
}

export abstract class Organ<L extends Lesson = Lesson> {
  age = 0;
  pressed = false;
  idle = 0;
  started = false;
  finger?: Point;
  cue?: Cue;
  won?: { at: number; stars: Stars };
  get held() {
    return this.pressed || !!this.finger;
  }
  constructor(readonly level: L) {}
  get threshold(): Mark {
    return mark(this.level.goal, Number(!!this.won), 1);
  }
  abstract marks(): Marks;
  abstract demo(): Gesture[];
  abstract hint(): Pair[];
  protected abstract press(p: Point): boolean;
  protected abstract drag(p: Point, last: Point): void;
  protected abstract release(cancel: boolean): void;
  protected abstract advance(): void;
  protected refuse(where: Point, icon?: string, target?: Point) {
    this.cue = { where, at: this.age, icon, target };
  }
  protected finish() {
    if (this.won || this.held) return;
    this.won = { at: this.age, stars: award(this.marks()) };
    this.cue = undefined;
  }
  down(p: Point) {
    if (this.won || this.finger) return false;
    this.cue = undefined;
    this.idle = 0;
    if (!this.press(p)) return false;
    this.started = true;
    this.finger = p;
    return true;
  }
  move(p: Point) {
    if (!this.finger || this.won) return;
    const last = this.finger;
    this.finger = p;
    this.idle = 0;
    this.drag(p, last);
  }
  up(cancel = false) {
    if (!this.finger) return;
    this.release(cancel);
    this.finger = undefined;
    this.idle = 0;
  }
  step() {
    this.age += dt;
    if (this.won) return;
    if (!this.held) this.idle += dt;
    if (this.cue && this.age - this.cue.at > 0.86) this.cue = undefined;
    this.advance();
  }
}
