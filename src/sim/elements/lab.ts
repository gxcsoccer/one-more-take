import { Elements, dt, ambient, type Box } from '../elements';

export interface Point {
  x: number;
  y: number;
}
export interface Gauge extends Point {
  id: number;
}
export interface Level {
  id: number;
  goalIcon: string;
  bonusIcon: string;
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
  gaugeId?: number;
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
  readonly observedSites = new Set<number>();
  readonly tried = new Set<number>();
  readonly runs: number[][] = [[], []];
  readonly counts = [0, 0];
  sampleEvery = 8;
  readonly probe: Point;
  probeMoved = false;
  grip?: Grip;
  // A declined thumb can stay down while another finger owns the drag.
  pressed = false;
  get holding() {
    return this.pressed || !!this.grip;
  }
  won?: { stars: Stars; at: number };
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
  constructor(readonly level: L) {
    this.probe = { ...(level.probe ?? { x: 512, y: 386 }) };
  }
  get dial() {
    return { x: this.probe.x + 139 * Math.sin(0.31), y: this.probe.y - 139 * Math.cos(0.31) };
  }
  reading() {
    return ambient;
  }
  get probeSites(): Point[] {
    return [];
  }
  get gauges(): Gauge[] {
    return [];
  }
  protected gaugeAt(p: Point) {
    return this.gauges.find((g) => near(p, g, 51));
  }
  get comparison(): [number, number] {
    return [Number(this.bonus), 1];
  }
  get observation(): [number, number] {
    return [this.observedSites.size, 2];
  }
  get progressForStars(): [number, number][] {
    return [[Number(!!this.won), 1], this.comparison, this.observation];
  }
  protected follow(part: Grip['part'], rest: Point) {
    return this.grip?.part === part && this.grip.lifted ? this.grip.point : rest;
  }
  protected get startOnDrag() {
    return true;
  }
  protected cancel(_g: Grip) {}
  get burnerOn() {
    return true;
  }
  protected onBurner(p: Point, fire: Point) {
    return rect(p, { x: fire.x, y: fire.y - 80 }, 138, 189);
  }
  protected get firing() {
    return this.grip?.part === 'flame';
  }
  get flameFactor() {
    return 1 + this.boost * 0.24;
  }
  get channel(): number {
    return -1;
  }
  record(index: number, t: number) {
    const list = this.runs[index];
    if (!list.length) list.push(t);
    if (++this.counts[index] % this.sampleEvery === 0) {
      list.push(t);
      if (list.length > 180) list.shift();
    }
  }
  protected demonstrate() {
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
  private firstReading?: { id: number; value: number };
  // Two different places need a visible thermal contrast. Clearing a
  // trial also invalidates its earlier sample.
  protected compareReading(id: number, value: number) {
    const first = this.firstReading;
    if (!first || !this.observedSites.size || first.id === id) {
      this.firstReading = { id, value };
    } else if (Math.abs(value - first.value) < 3) return;
    this.observedSites.add(id);
  }
  protected observe(id: number) {
    this.observedSites.add(id);
  }
  protected get probeRadius() {
    return 28;
  }
  protected catchesProbe(p: Point) {
    const dial = this.dial;
    return (
      near(p, dial, 52) ||
      near(p, this.probe, 22) ||
      near(p, { x: (dial.x + this.probe.x) / 2, y: (dial.y + this.probe.y) / 2 }, 34)
    );
  }
  down(p: Point) {
    if (this.won || this.grip) return false;
    this.idle = 0;
    const onProbe = this.level.probe && this.catchesProbe(p);
    const gauge = this.gaugeAt(p);
    const fire = this.level.burner;
    const heat = fire && this.onBurner(p, fire);
    this.refusal = undefined;
    const hit: Handle | undefined = onProbe
      ? ['probe', this.probe]
      : gauge
        ? ['gauge', gauge]
        : heat
          ? ['flame', fire!]
          : this.pick(p);
    if (!hit) {
      if (!this.refusal) this.reject(p);
      return false;
    }
    this.introduction = -Infinity;
    this.refusal = undefined;
    const [part, from] = hit;
    this.grip = {
      part,
      gaugeId: gauge?.id,
      start: p,
      touch: p,
      from: { ...from },
      point: { ...from },
      lifted: false,
    };
    if (part === 'flame' && this.startOnDrag) this.started = true;
    else if (part !== 'probe' && part !== 'gauge') this.press(this.grip);
    return true;
  }
  move(p: Point) {
    const g = this.grip;
    if (!g || this.won) return;
    this.idle = 0;
    g.touch = p;
    if (!g.lifted && near(p, g.start, 5)) return;
    g.lifted = true;
    if (g.part === 'gauge') return;
    if (g.part !== 'probe' && this.startOnDrag) this.started = true;
    const x = g.from.x + p.x - g.start.x,
      y = g.from.y + p.y - g.start.y;
    if (g.part === 'probe') {
      this.probeMoved = true;
      this.probe.x = clamp(x, 18, 929);
      this.probe.y = clamp(y, 190, 739);
      this.probeSites.forEach((q, i) => {
        if (!near(this.probe, q, this.probeRadius)) return;
        Object.assign(this.probe, q);
        this.observe(i);
      });
    } else {
      g.point = { x, y };
      if (g.part !== 'flame') this.drag(g);
    }
  }
  up(cancel = false) {
    const g = this.grip;
    if (!g) return;
    if (cancel) this.cancel(g);
    else if (g.part === 'gauge') {
      // Ice may melt or a ball may fall while its dial is held.
      const reading = this.gauges.find((q) => q.id === g.gaugeId);
      if (reading && (near(g.start, g.touch, 68) || near(reading, g.touch, 68))) this.observe(reading.id);
    } else if (g.part !== 'probe' && (g.part !== 'flame' || !this.startOnDrag)) this.drop(g);
    this.grip = undefined;
  }
  stars(): Stars {
    if (this.won) return this.won.stars;
    const [n, max] = this.observation;
    return [false, this.bonus, n >= max];
  }
  get settled() {
    return !!this.won && this.age - this.won.at > 2.2;
  }
  protected idleStep() {}
  step() {
    this.age += dt;
    if (this.settled) return;
    if (!this.holding) this.idle += dt;
    if (!this.started) {
      this.idleStep();
      return;
    }
    this.boost = clamp(this.boost + (this.firing ? dt / 0.78 : -dt / 0.18));
    const complete = this.advance();
    if (this.channel >= 0) this.record(this.channel, this.reading());
    if (complete && !this.holding && !this.won) {
      this.won = { stars: [true, this.bonus, this.stars()[2]], at: this.age };
    }
  }
}

export abstract class GridLab<L extends Level> extends Lab<L> {
  constructor(
    level: L,
    readonly field = new Elements()
  ) {
    super(level);
  }
  reading() {
    const { x, y } = this.probe,
      f = this.field,
      i = Math.floor(x / cell),
      j = Math.floor(y / cell);
    return f.inside(i, j) ? f.temperature[f.at(i, j)] : ambient;
  }
  protected swapBoxes(a: Box, b: Box) {
    const f = this.field;
    if (a.w !== b.w || a.h !== b.h) throw Error('Incompatible boxes');
    for (let y = 0; y < a.h; y++)
      for (let x = 0; x < a.w; x++) f.swap(f.at(a.x + x, a.y + y), f.at(b.x + x, b.y + y));
  }
}
export const smooth = (u: number) => {
  const k = clamp(u);
  return k * k * (3 - 2 * k);
};
