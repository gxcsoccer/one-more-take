import type { Stage } from '../../kit/stage';
import type { Direction } from '../../sim/hat';
import { distance, nameplates, scale, type Point } from './hands';
import { Homeward, reaction, type Station } from './homeward';
import type { effects } from './hud';
import { view } from './lighting';
import { ease, lerp, type Pose } from './pose';
import type { HomeSave } from './progress';
import { returnCues } from './return-cues';
import type { Trick } from './rules';
import type { Positions, SetPiece } from './set';
import type { Soundtrack } from './sounds';

type Grip = {
  id: number;
  from: Point;
  at: Point;
  kind: 'button' | 'target' | 'pack' | 'slate' | 'release';
  power?: Direction;
  site?: Station;
  dragging: boolean;
  since: number;
};

function positions(q: Positions, site?: Station) {
  const u = scale(q);
  const ring = q.parts[0],
    key = q.reverse!.key,
    pool = q.parts[3],
    air = q.parts[2];
  const target = { ring, key, pool, air };
  const spot = site && target[site];
  const pack = spot && {
    x: spot.x + (site === 'pool' ? -93 : site === 'key' ? 70 : 0) * u,
    y: spot.y + (site === 'pool' ? 22 : site === 'key' ? 18 : -61) * u,
  };
  return { ...q, ...target, pack, u };
}
export type Marks = ReturnType<typeof positions>;

// Actual projections follow the key to its new home on the valve.
// On phones, resolve overlapping touch areas by the nearest centre.
function hit(at: Point, q: Marks): Station | undefined {
  const { u } = q,
    tags = nameplates(q);
  let best = Infinity,
    answer: Station | undefined;
  function test(site: Station, p: Point, w: number, h: number) {
    if (Math.abs(p.x - at.x) > Math.max(22, w * u) || Math.abs(p.y - at.y) > Math.max(22, h * u)) return;
    const d = distance(at, p);
    if (d < best) {
      best = d;
      answer = site;
    }
  }
  test('ring', q.ring, 108, 114);
  test('ring', tags.ring, 62, 26);
  test('key', q.key, 78, 110);
  test('pool', q.pool, 119, 83);
  test('pool', q.sign, 94, 105);
  test('air', q.air, 91, 115);
  test('air', tags.air, 54, 25);
  return answer;
}

export class ReturnAct {
  readonly r: Homeward;
  private finger?: Grip;
  private picked?: Direction;
  private zoom = 0;
  constructor(
    game: Trick,
    save: HomeSave | undefined,
    private stage: Stage,
    private rig: SetPiece,
    private fx: ReturnType<typeof effects>,
    private music: Soundtrack
  ) {
    this.r = new Homeward(game, save, music.play);
  }
  private get g() {
    return this.r.game;
  }
  get grips() {
    return positions(this.rig.points(true), this.r.pack?.site);
  }
  get status() {
    const r = this.r;
    return {
      available: r.available,
      selected: this.picked,
      applied: r.pack?.dir,
      placedOn: r.effect?.site,
      lit: r.lit,
      since: r.since,
      cue: r.cue,
      closeUp: r.zoom,
      liquid: r.liquid,
      fault: r.fault,
      failureAge: r.failureAge,
      held: Number(!!this.finger),
      misses: r.misses,
      recovered: this.g.journey.retrieved,
      keyDegrees: this.g.journey.temperature,
      flight: r.flight,
      progress: r.progress,
    };
  }
  private onSlate(at: Point, q: Marks) {
    return distance(at, q.clap) <= Math.max(34, 119 * q.u);
  }
  down(id: number, at: Point) {
    if (this.finger) return;
    const g = this.g,
      r = this.r,
      q = this.grips;
    const grip = (kind: Grip['kind'], power?: Direction, site?: Station) => {
      this.finger = { id, from: at, at, kind, power, site, dragging: false, since: r.now };
    };
    if ((g.mode === 'ready' || g.arrow) && this.onSlate(at, q)) return grip('slate');
    if (!r.available) return;
    if (!this.picked && q.pack && distance(q.pack, at) < Math.max(24, q.u * 46)) return grip('pack', r.pack?.dir);
    const radius = Math.max(24, q.u * 94);
    const power = distance(q.heat, at) < radius ? 1 : distance(q.cold, at) < radius ? -1 : undefined;
    if (power) {
      if (r.filming || power === r.need) {
        this.music.pluck(power);
        grip('button', power);
      }
      return;
    }
    const site = hit(at, q);
    if (site === 'key' && r.leg === 'release') return grip('release');
    if (!site || (r.filming ? !this.picked : site !== r.goal)) return;
    grip('target', r.filming ? this.picked : r.need, site);
  }
  move(id: number, at: Point) {
    const f = this.finger;
    if (!f || f.id !== id) return;
    f.at = at;
    if (!f.dragging && distance(f.from, at) > Math.max(9, scale(this.rig.points()) * 13)) f.dragging = true;
  }
  private drop(f: Grip, at: Point) {
    const r = this.r,
      q = this.grips;
    if (f.kind === 'slate') {
      if (this.onSlate(at, q)) {
        if (this.g.mode === 'ready') this.r.roll();
        else this.g.next();
      }
      return;
    }
    if (!r.available) return;
    const target = hit(at, q);
    if (f.kind === 'release') {
      if (target === 'key') {
        this.picked = undefined;
        r.release();
      }
      return;
    }
    if (!f.power) return;
    if (!f.dragging) {
      if (f.kind === 'pack') return;
      if (r.filming && f.kind === 'button') {
        this.picked = f.power;
        return;
      }
    }
    // Neither an intermediate crossing nor a cancelled drag is a throw.
    const site = f.dragging ? target : (f.site ?? r.goal);
    if (f.kind === 'pack' && !site) r.remove();
    this.picked = undefined;
    if (site) r.place(site, f.power, !f.dragging);
  }
  up(id: number, at: Point, cancelled: boolean) {
    const f = this.finger;
    if (!f || f.id !== id) return;
    this.finger = undefined;
    if (!cancelled) {
      if (distance(f.from, at) > Math.max(9, scale(this.rig.points()) * 13)) f.dragging = true;
      this.drop(f, at);
    }
  }
  clear() {
    this.finger = undefined;
    this.picked = undefined;
  }
  step(dt: number) {
    const r = this.r,
      f = this.finger;
    if (
      f &&
      !r.filming &&
      r.available &&
      !f.dragging &&
      (f.kind === 'button' || f.kind === 'target') &&
      r.now - f.since >= 0.24
    ) {
      this.finger = undefined;
      this.drop(f, f.at);
    }
    const leg = r.leg,
      mode = this.g.mode;
    r.step(dt, !!this.finger);
    if (r.leg !== leg || this.g.mode !== mode || r.fault) this.clear();
  }
  draw(p: Pose, dt: number) {
    const r = this.r,
      g = this.g;
    if (this.zoom !== r.zoom) {
      this.zoom = r.zoom;
      const z = ease(this.zoom);
      this.stage.reframe(
        z === 0
          ? view
          : (aspect) => {
              const base = view(aspect);
              return {
                ...base,
                width: lerp(base.width, Math.max(37, 33 * aspect), z),
                height: lerp(base.height, Math.max(33, 37 / aspect), z),
                centreX: lerp(0, 16, z),
                centreY: lerp(base.centreY, 10.25, z),
              };
            }
      );
    }
    p.s = r.reading;
    p.timer = 0;
    if (!g.journey.seated) p.winch = g.journey.pull(p.s);
    if (r.effect?.site === 'air') p.deck = p.s.lift;
    const press = this.finger?.power ?? this.picked ?? r.pack?.dir;
    p.heat = Number(press === 1);
    p.chill = Number(press === -1);
    if (r.fault) {
      const t = r.failureAge,
        jump = Math.sin(Math.PI * ease(t / 0.89));
      const flinch = ease(t / 0.34) * ease((reaction - t) / 0.7);
      p.shiver = r.effect?.dir === -1 ? flinch : 0;
      p.bounce += jump * 2.2;
      p.pitch += 0.24 * jump;
      p.look = flinch * 0.49;
      p.point = flinch * (0.69 + 0.28 * Math.sin(t * 17));
      p.moustache += flinch * Math.sin(t * 29);
      p.dip = r.effect?.dir === 1 ? -flinch : flinch;
    }
    this.rig.draw(p, dt, !r.available ? 'off' : r.filming ? 'both' : r.need);
  }
  cues() {
    const f = this.finger;
    const drag = f?.power && f.dragging ? { dir: f.power, at: f.at } : undefined;
    returnCues(this.fx.paint, this.r, this.grips, drag, this.picked);
  }
}
