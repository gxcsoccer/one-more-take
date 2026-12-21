import type { Album } from '../../kit/album';
import type { Stage } from '../../kit/stage';
import type { Direction } from '../../sim/hat';
import { sites, type Crossing, type Site } from './crossing';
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
  site?: Site;
  dragging: boolean;
  since: number;
  sent: boolean;
};
type Rig = Awaited<ReturnType<typeof wings>>;

// One gesture owns the stage until release. In particular a finger still
// down as the duck arrives cannot operate the next prop or the clapper.
export class FirstAct {
  private finger?: Grip;
  private picked?: Direction;
  private queued?: Grip;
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
    const grip = (kind: Grip['kind'], power?: Direction, site?: Site) => {
      this.finger = {
        id,
        at,
        from: at,
        phase: g.phase,
        kind,
        power,
        site,
        dragging: false,
        since: g.now,
        sent: false,
      };
    };
    if (g.arrow && this.onClap(at)) return grip('clap');
    const site = q.at(at);
    if (g.canSend && q.onDuck(at) && !site) return grip('duck');
    // As a cloth lifts, accept a tap on the metal already visible beneath it.
    const revealed = !g.filming && !g.fault && g.phase === 'piston' && g.age >= 0.57;
    if (!g.available && !revealed) return;
    const radius = Math.max(26, 5.43 * q.unit);
    const power = distance(q.cold, at) < radius ? -1 : distance(q.heat, at) < radius ? 1 : undefined;
    if (g.pack && !this.picked && distance(q.pack, at) < Math.max(26, 3.1 * q.unit)) grip('pack', g.pack, g.site);
    else if (power && g.available) {
      this.music.pluck(power);
      grip('key', power);
    } else if (site && (!g.filming || this.picked)) grip('target', g.filming ? this.picked : g.need, site);
  }
  private tap(f: Grip) {
    if (!f.power || f.sent || f.dragging || f.kind === 'pack') return;
    if (f.kind === 'target' && this.g.pack && !this.g.filming) return;
    f.sent = true;
    if (this.g.filming && f.kind === 'key') {
      this.picked = f.power;
      return;
    }
    if (!this.g.available) {
      if (!this.g.filming && this.g.phase === 'piston' && !this.g.fault) this.queued = f;
      return;
    }
    this.picked = undefined;
    this.g.place(f.power, f.kind === 'key' ? 0.5 : this.points().spot(f.at), true, f.site);
  }
  move(id: number, at: Point) {
    const f = this.finger;
    if (!f || f.id !== id || f.phase !== this.g.phase || f.sent) return;
    const q = this.points();
    f.at = at;
    if (!f.dragging && distance(at, f.from) <= Math.max(9, q.unit * 0.71)) return;
    f.dragging = true;
    if (!f.power || !this.g.available) return;
    // An aimed throw may pass over two other live props. Only the
    // destination of the drop counts. Rehearsal also accepts a hold.
    if (this.g.filming) {
      if (f.kind === 'pack') this.g.remove();
    } else if (q.at(at)) {
      this.g.place(f.power, q.spot(at));
      this.g.move(q.spot(at));
    } else if (this.g.pack === f.power) this.g.remove();
  }
  up(id: number, at: Point, cancelled: boolean) {
    const f = this.finger;
    if (!f || f.id !== id) return false;
    // Pointer-up can repeat a stationary contact after the camera
    // has moved close to the ring. It must not pull the pack away.
    if (!cancelled && (!f.dragging || distance(at, f.at) > 1)) this.move(id, at);
    this.finger = undefined;
    if (f.phase !== this.g.phase || f.sent) return false;
    if (cancelled) {
      if (!this.g.filming && f.dragging && this.g.pack === f.power) this.g.remove();
      return false;
    }
    if (f.kind === 'clap') return this.g.arrow && this.onClap(at);
    if (f.kind === 'duck') {
      if (this.points().onDuck(at)) {
        this.picked = undefined;
        this.g.send();
      }
    } else if (this.g.filming && f.dragging && f.power && this.g.available) {
      const q = this.points();
      const site = q.at(at);
      this.picked = undefined;
      if (site) this.g.place(f.power, q.spot(at), false, site);
    } else this.tap(f);
    return false;
  }
  clear() {
    // A released pack belongs to the set even across pause or rotation.
    const f = this.finger;
    if (f) this.up(f.id, f.at, true);
    this.queued = undefined;
  }
  draw(dt: number) {
    const f = this.finger;
    if (!this.g.available) this.picked = undefined;
    if (this.queued && this.queued.phase !== this.g.phase) this.queued = undefined;
    if (this.queued && this.g.available) {
      this.queued.sent = false;
      this.tap(this.queued);
      this.queued = undefined;
    }
    // A held key in rehearsal has the same effect as a tap. In the take
    // the child can think while holding a token, then drag it anywhere.
    if (f && !this.g.filming && f.phase === this.g.phase && this.g.available && this.g.now - f.since >= 0.24)
      this.tap(f);
    this.pose = this.rig.draw(this.g, dt).p;
  }
  cues() {
    const f = this.finger;
    const drag = f?.power && f.dragging && f.phase === this.g.phase ? { dir: f.power, at: f.at } : undefined;
    this.paint(this.g, this.points(), this.rig.toe, drag, this.picked);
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
      frozenWater: g.frozenWater,
      narrowing: g.narrowing,
      reading: g.showReading,
      left: g.left,
      right: g.right,
      held: Number(!!this.finger),
      applied: g.pack,
      selected: this.picked,
      placedOn: g.pack || g.fault ? g.site : undefined,
      lit: g.available ? (g.filming ? sites : [g.goal]) : [],
      closeUp: g.metalView,
      since: g.since,
      canSend: g.canSend,
      flight: g.flight,
      rescueAge: g.rescueAge,
    };
  }
}
