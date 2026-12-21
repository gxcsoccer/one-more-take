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

type Grip = {
  id: number;
  at: Point;
  from: Point;
  phase: Crossing['phase'];
  kind: 'clap' | 'duck' | 'key' | 'target' | 'pack';
  power?: Direction;
  dragging: boolean;
  since: number;
  sent: boolean;
};
type Rig = Awaited<ReturnType<typeof wings>>;

// One gesture owns the stage until release. In particular a finger still
// down as the duck arrives cannot operate the next prop or the clapper.
export class FirstAct {
  private finger?: Grip;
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
    const g = this.g,
      q = this.points();
    const grip = (kind: Grip['kind'], power?: Direction) => {
      this.finger = { id, at, from: at, phase: g.phase, kind, power, dragging: false, since: g.now, sent: false };
    };
    if (g.arrow && this.onClap(at)) return grip('clap');
    if (g.canSend && q.onDuck(at) && !q.over(at)) return grip('duck');
    if (!g.available) return;
    const radius = Math.max(29, 5.43 * q.unit);
    const power = distance(q.cold, at) < radius ? -1 : distance(q.heat, at) < radius ? 1 : undefined;
    if (power) {
      this.music.pluck(power);
      grip('key', power);
    } else if (g.pack && distance(q.pack, at) < Math.max(26, 3.1 * q.unit)) {
      grip('pack', g.pack);
    } else if (q.over(at)) grip('target', g.need);
  }
  private tap(f: Grip) {
    if (!f.power || f.sent || f.dragging || f.kind === 'pack') return;
    if (f.kind === 'target' && this.g.pack) return;
    f.sent = true;
    this.g.place(f.power, f.kind === 'key' ? 0.5 : this.points().spot(f.at), true);
  }
  move(id: number, at: Point) {
    const f = this.finger;
    if (!f || f.id !== id || f.phase !== this.g.phase || f.sent) return;
    const q = this.points();
    f.at = at;
    if (!f.dragging && distance(at, f.from) <= Math.max(9, q.unit * 0.71)) return;
    f.dragging = true;
    if (!f.power || !this.g.available) return;
    if (q.over(at)) {
      this.g.place(f.power, q.spot(at));
      this.g.move(q.spot(at));
    } else if (this.g.pack === f.power) this.g.remove();
  }
  up(id: number, at: Point, cancelled: boolean) {
    const f = this.finger;
    if (!f || f.id !== id) return false;
    if (!cancelled) this.move(id, at);
    this.finger = undefined;
    if (f.phase !== this.g.phase || f.sent) return false;
    if (cancelled) {
      if (f.dragging && this.g.pack === f.power) this.g.remove();
      return false;
    }
    if (f.kind === 'clap') return this.g.arrow && this.onClap(at);
    if (f.kind === 'duck') {
      if (this.points().onDuck(at)) this.g.send();
    } else if (this.g.available) this.tap(f);
    return false;
  }
  clear() {
    // A released pack belongs to the set even across pause or rotation.
    const f = this.finger;
    if (f) this.up(f.id, f.at, true);
  }
  draw(dt: number) {
    const f = this.finger;
    // A child keeping a finger on a key sees the very same flight as a tap.
    if (f && f.phase === this.g.phase && this.g.available && this.g.now - f.since >= 0.24) this.tap(f);
    this.pose = this.rig.draw(this.g, dt).p;
  }
  cues() {
    const f = this.finger;
    const drag = f?.power && f.dragging && f.phase === this.g.phase ? { dir: f.power, at: f.at } : undefined;
    this.paint(this.g, this.points(), this.rig.toe, drag);
  }
  get grips() {
    const { unit, cold, heat, pool, piston, air, plate, lock, clap, parts, duck, pack } = this.points();
    return {
      unit,
      cold,
      heat,
      pool,
      piston,
      air,
      plate,
      lock,
      clap,
      parts,
      duck,
      pack,
      slate: this.g.arrow,
      toe: this.rig.toe,
    };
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
      applied: g.pack,
      canSend: g.canSend,
      flight: g.flight,
      rescueAge: g.rescueAge,
    };
  }
}
