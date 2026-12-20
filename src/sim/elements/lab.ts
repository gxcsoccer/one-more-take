import { Elements, dt, ambient, type Box } from '../elements';

export interface Point {
  x: number;
  y: number;
}
export interface Level {
  id: number;
  par: number;
  objectives: string[];
  goalIcon: string;
  bonusIcon: string;
  resultY?: number;
  probe?: Point;
  burner?: Point;
  cliffs?: [Point, Point];
}
export const cell = 6.4;
export const centre = (b: Box) => ({ x: cell * (b.x + b.w / 2), y: cell * (b.y + b.h / 2) });
export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export type Stars = [boolean, boolean, boolean];
export const near = (p: Point, q: Point, r: number) => Math.hypot(p.x - q.x, p.y - q.y) <= r;

export interface Grip {
  part: string | number;
  start: Point;
  touch: Point;
  from: Point;
  point: Point;
  lifted: boolean;
}
export type Handle = [Grip['part'], Point];
export const rect = (p: Point, q: Point, w: number, h: number) =>
  Math.abs(p.x - q.x) <= w / 2 && Math.abs(p.y - q.y) <= h / 2;
export const mix = (a: number, b: number, u: number) => a + (b - a) * u;

// Each level supplies an experiment. Time, gestures, probe readings,
// optional comparisons and the three decisions live here.
export abstract class Lab<L extends Level = Level> {
  boost = 0;
  readonly field: Elements;
  readonly tried = new Set<number>();
  readonly runs: number[][] = [[], []];
  readonly counts = [0, 0];
  readonly probe: Point;
  probeMoved = false;
  grip?: Grip;
  won?: { stars: Stars; at: number };
  elapsed = 0;
  age = 0;
  started = false;
  idle = 0;
  hint = 0;
  refusal?: { where: Point; icon?: string };
  get hintIcon() {
    return this.level.goalIcon;
  }
  reject(where: Point, icon = this.hintIcon) {
    this.hint = this.age + 0.72;
    this.refusal = { where: { ...(this.grip?.touch ?? where) }, icon };
  }
  introduction = -Infinity;
  constructor(
    readonly level: L,
    field = new Elements()
  ) {
    this.field = field;
    this.probe = { ...(level.probe ?? { x: 512, y: 386 }) };
  }
  get dial() {
    return { x: this.probe.x + 139 * Math.sin(0.31), y: this.probe.y - 139 * Math.cos(0.31) };
  }
  reading() {
    const { x, y } = this.probe,
      f = this.field,
      i = Math.floor(x / cell),
      j = Math.floor(y / cell);
    return f.inside(i, j) ? f.temperature[f.at(i, j)] : ambient;
  }
  get channel(): number {
    return this.level.probe ? 0 : -1;
  }
  record(index: number, t: number) {
    const list = this.runs[index];
    if (!list.length) list.push(t);
    if (++this.counts[index] % 8 === 0) {
      list.push(t);
      if (list.length > 180) list.shift();
    }
  }
  protected demonstrate() {
    this.grip = undefined;
    this.idle = 0;
    this.introduction = this.age;
  }
  abstract guide(): Point[];
  abstract pick(p: Point): Handle | undefined;
  abstract drag(g: Grip): void;
  abstract drop(g: Grip): void;
  abstract advance(): boolean;
  abstract get bonus(): boolean;
  protected press(_g: Grip) {}
  down(p: Point) {
    if (this.won || this.grip) return false;
    this.idle = 0;
    const dial = this.dial;
    const onProbe =
      this.level.probe &&
      (near(p, dial, 52) ||
        near(p, this.probe, 22) ||
        near(p, { x: (dial.x + this.probe.x) / 2, y: (dial.y + this.probe.y) / 2 }, 34));
    const fire = this.level.burner;
    const heat = fire && rect(p, { x: fire.x, y: fire.y - 80 }, 138, 189);
    this.refusal = undefined;
    const hit: Handle | undefined = onProbe ? ['probe', this.probe] : heat ? ['flame', fire!] : this.pick(p);
    if (!hit) {
      if (!this.refusal) this.reject(p);
      return false;
    }
    this.introduction = -Infinity;
    this.refusal = undefined;
    const [part, from] = hit;
    this.grip = { part, start: p, touch: p, from: { ...from }, point: { ...from }, lifted: false };
    if (part === 'flame') this.started = true;
    else if (part !== 'probe') this.press(this.grip);
    return true;
  }
  move(p: Point) {
    const g = this.grip;
    if (!g || this.won) return;
    this.idle = 0;
    g.touch = p;
    if (!g.lifted && near(p, g.start, 5)) return;
    g.lifted = true;
    this.started = true;
    const x = g.from.x + p.x - g.start.x,
      y = g.from.y + p.y - g.start.y;
    if (g.part === 'probe') {
      this.probeMoved = true;
      this.probe.x = clamp(x, 18, 929);
      this.probe.y = clamp(y, 190, 739);
    } else {
      g.point = { x, y };
      if (g.part !== 'flame') this.drag(g);
    }
  }
  up(cancel = false) {
    const g = this.grip;
    if (!g) return;
    if (!cancel && g.part !== 'probe' && g.part !== 'flame') this.drop(g);
    this.grip = undefined;
  }
  stars(): Stars {
    return [!!this.won, this.bonus, this.elapsed <= this.level.par];
  }
  get settled() {
    return !!this.won && this.age - this.won.at > 2.2;
  }
  step() {
    this.age += dt;
    if (this.settled) return;
    if (!this.grip) this.idle += dt;
    if (!this.started) return;
    if (!this.won) this.elapsed += dt;
    this.boost = clamp(this.boost + ((this.grip?.part === 'flame' ? 1 : -1) * dt) / 0.18);
    const complete = this.advance();
    if (this.channel >= 0) this.record(this.channel, this.reading());
    if (complete && !this.won) {
      this.won = { stars: [true, this.bonus, this.elapsed <= this.level.par], at: this.age };
      this.grip = undefined;
    }
  }
}
