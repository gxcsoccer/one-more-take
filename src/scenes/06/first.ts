import type { Album } from '../../kit/album';
import type { Stage } from '../../kit/stage';
import type { Direction } from '../../sim/hat';
import type { Crossing } from './crossing';
import { firstCues } from './first-cues';
import { marks } from './focus';
import { distance, type Point } from './hands';
import type { effects } from './hud';
import type { Soundtrack } from './sounds';
import { action } from './walk';
import type { wings } from './wings';

type Grip = { id: number; at: Point; power?: Direction; started: boolean };
type Rig = Awaited<ReturnType<typeof wings>>;

// One gesture owns the stage until release. In particular a finger still
// down as the duck arrives cannot operate the next prop or the clapper.
export class FirstAct {
  private finger?: Grip;
  private selected?: Direction;
  private paint: ReturnType<typeof firstCues>;
  private pose;
  constructor(
    readonly g: Crossing,
    private stage: Stage,
    private rig: Rig,
    fx: ReturnType<typeof effects>,
    private music: Soundtrack,
    album: Album
  ) {
    this.paint = firstCues(fx.paint, stage.renderer.domElement, album);
    this.pose = action(g).p;
  }
  private points() {
    return marks(this.stage, this.rig, this.g);
  }
  private onClap(p: Point) {
    const q = this.points();
    return Math.abs(p.x - q.clap.x) < Math.max(37, 6 * q.unit) && Math.abs(p.y - q.clap.y) < Math.max(37, 6 * q.unit);
  }
  down(id: number, at: Point) {
    if (this.finger) return;
    const g = this.g;
    if (g.arrow && this.onClap(at)) {
      this.finger = { id, at, started: false };
      return;
    }
    if (!g.available) return;
    const q = this.points();
    const radius = Math.max(29, 5.43 * q.unit);
    const power = distance(q.cold, at) < radius ? -1 : distance(q.heat, at) < radius ? 1 : undefined;
    if (power) {
      this.music.pluck(power);
      this.selected = undefined;
      this.finger = { id, at, power, started: false };
    } else if (q.over(at)) {
      if (!this.selected) return g.hint();
      this.finger = { id, at, power: this.selected, started: true };
      this.selected = undefined;
      g.hold(this.finger.power!, q.spot(at));
    }
  }
  move(id: number, at: Point) {
    const f = this.finger;
    if (!f || f.id !== id || !f.power) return;
    f.at = at;
    if (!this.g.available) return;
    const q = this.points();
    if (q.over(at)) {
      if (f.started) return this.g.move(q.spot(at));
      this.g.hold(f.power, q.spot(at));
      f.started = true;
    } else if (this.g.holding) this.g.release();
  }
  up(id: number, at: Point, cancelled: boolean) {
    const f = this.finger;
    if (!f || f.id !== id) return false;
    if (!cancelled) this.move(id, at);
    this.finger = undefined;
    if (!f.power) return !cancelled && this.g.arrow && this.onClap(at);
    if (f.started) this.g.release(cancelled);
    else if (!cancelled) {
      // Tapping a token arms it. A child can now press directly on the
      // prop, even if the previous drag ended just outside its rim.
      this.selected = f.power;
      this.g.hint();
    }
    return false;
  }
  clear() {
    this.finger = this.selected = undefined;
    this.g.release(true);
  }
  draw(dt: number) {
    this.pose = this.rig.draw(this.g, dt).p;
  }
  cues() {
    const f = this.finger;
    this.paint(
      this.g,
      this.points(),
      this.rig.toe,
      f?.power && (!f.started || this.g.holding) ? { dir: f.power, at: f.at } : undefined,
      this.selected
    );
  }
  get grips() {
    const { unit, cold, heat, pool, piston, air, plate, lock, clap, parts } = this.points();
    return { unit, cold, heat, pool, piston, air, plate, lock, clap, parts, slate: this.g.arrow, toe: this.rig.toe };
  }
  get current() {
    return this.pose;
  }
  get status() {
    const g = this.g;
    return {
      mode: g.phase,
      wave: 1,
      time: g.time,
      age: g.age,
      now: g.now,
      idle: g.idle,
      cue: g.cue,
      available: g.available,
      final: g.filming,
      score: 0,
      arrow: g.arrow,
      misses: g.misses,
      lamps: g.lamps,
      elapsed: g.elapsed,
      fault: g.fault,
      failureAge: g.failureAge,
      liquid: g.liquid,
      left: g.left,
      right: g.right,
      held: Number(!!this.finger),
      applied: g.holding,
      selected: this.selected,
    };
  }
}
