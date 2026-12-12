import { circus } from '../../kit/props/circus';
import { Clapper } from '../../kit/props/clapper';
import { double, whiskers } from '../../kit/props/double';
import { mechanisms, type Drive } from '../../kit/props/mechanisms';
import { gesture } from '../../kit/props/gesture';
import { prints, type Selection } from '../../kit/props/proofs';
import { screen, type Point } from '../../kit/props/plugs';
import { point } from '../../kit/props/rig';
import { runway } from '../../kit/props/runway';
import { box, glow, group } from '../../kit/props/workshop';
import type { Stage } from '../../kit/stage';
import { clamp, jump, landing, parts, progress, ready, sit, smooth, windup, flight, type Part, type Picture, type Pose } from '../../sim/stunt';

export const view = (aspect: number, back = 0, pan = 0) => {
  const height = Math.max(62.4, 83.2 / aspect) + 20 * back;
  return { pos: { x: 16, y: 92, z: 238 }, height, width: height * aspect, centreY: 8.051 + 6.62 * back, centreX: pan };
};
export interface Frame extends Drive {
  jump?: number; miss?: number; press?: number; stance?: Pose; race?: number; climb?: boolean; pant?: number;
  report?: boolean; prediction?: boolean; canClap?: boolean; images?: Selection; mark?: Part | null;
  focus?: number; close?: Picture | 'body' | 'cue' | 'stance'; tendon?: number;
}
export async function buildSet(stage: Stage, label: () => string, action: () => string) {
  const board = new Clapper(stage, { x: -22.84, z: 40.42, turn: .177, rest: .516, ready: .592 }, action);
  const [{ stock, photos }] = await Promise.all([circus(stage), board.dress()]);
  const world = group(stage.scene), set = runway(stock, world, label);
  const actor = double(stock, world), rig = mechanisms(stage, stock, actor.torso, actor.arm);
  const signals = gesture(actor, rig), proofs = prints(world, stock, photos, { ...rig.units, shoe: actor.legs[0].shoe! });
  // One hit volume for the whole case, including gaps between the parts.
  // It follows the chest through the shuffle and the step.
  const panel = box(actor.torso, 0, 0, 0, 1.5, 21, 14.2, 10.1);
  panel.visible = false;
  const onPanel = (x: number, y: number) => stage.hit(x, y, panel);
  const light = glow(proofs.band, 0xffce59, 0, 0, .35, 7.32);
  light.material.opacity = .22;
  let lit: Part | null = null;
  const moustache = whiskers(stock, world, actor.hair, set.duck.body);
  const at = (node: Parameters<typeof screen>[1]) => screen(stage, node);
  const grips = { plug: at(world), hole: at(world), button: at(world), board: at(world), prints: proofs.cards.map(c => at(c.centre)), units: {} as Record<Part, Point> };
  let moved = false, tape = true;
  function paint() {
    set.paint();
    board.paint(tape ? action() : '');
  }
  function dress(f: Frame, t: number, dt: number) {
    const launch = f.jump ?? 0, fall = f.miss ?? 0, travel = progress(launch);
    if (tape !== !!f.prediction) { tape = !!f.prediction; paint(); }
    const focus = f.focus ?? 0;
    if (launch || moved || fall || focus) {
      const zoom = smooth((launch - .54) / .494) - smooth((launch - windup - flight + .23) / .54);
      const cut = smooth((fall - 1.43) / .46) - smooth((fall - 2.63) / .49);
      stage.reframe(aspect => {
        const v = view(aspect, zoom, 7.26 * travel + 22.1 * cut);
        v.centreY += 8.19 * cut;
        v.height *= 1 - .59 * cut;
        if (focus && f.stance && f.close) {
          const target = f.close;
          const foot = target === 'shoe', wide = target === 'body';
          const joint = target === 'reel' || target === 'frame';
          const [x, y, z] = f.stance.centre, scale = 238 / (238 - z - 4);
          let ox = foot ? 1 : target === 'pump' ? 6.1 : target === 'air' ? -4.82 : 0;
          let oy = foot ? -12.71 : joint || wide ? -4.84 : target === 'food' ? 6.47 : 2.33;
          let crop = wide ? .292 : joint ? .379 : .535;
          // Hold the camera steady as the frame lifts the double. Keep
          // the knees in the shot and go closer for a biscuit or a breath.
          if (target === 'stance') {
            ox = -12.72 - x;
            oy = 22.81 - y;
            crop = .215;
          } else if (target === 'cue') {
            oy = 5.24;
            crop = .379;
          }
          v.centreX += (16 + (x + ox - 16) * scale - v.centreX) * focus;
          v.centreY += (92 + (y + oy - 92) * scale - v.centreY) * focus;
          v.height *= 1 - crop * focus;
        }
        v.width = v.height * aspect;
        return v;
      });
      moved = !!launch || !!fall || !!focus;
    }
    const floor = set.pose(t, fall, landing(launch).compression, f.press ?? 1, f.race, f.climb, launch);
    const pose = f.stance ?? (f.prediction ? ready() : fall ? sit(fall) : jump(launch, floor));
    actor.pose(pose, t, f.pant, f.prediction);
    const flex = launch > 0 && launch < windup + .067 ? Math.sin(Math.PI * clamp(launch / windup)) : undefined;
    actor.flex(flex ?? f.tendon);
    rig.drive(flex == null ? f : { ...f, effort: flex });
    signals.act(f);
    proofs.dress(f.images, f.mark ? rig.centres[f.mark] : undefined, t);
    lit = f.race == null ? null : f.mark ?? null;
    light.visible = !!lit;
    moustache.act(fall);
    set.stool.visible = set.duck.body.visible = set.pad.visible = !f.report;
    set.button.visible = !f.prediction && !f.report;
    board.place(f.prediction ? -22.406 : -22.84, f.prediction ? 41.266 : 40.421);
    board.update(dt, t, !f.report, !!f.canClap);
    grips.board = board.lay(f.prediction ? .176 : Math.PI / 2);
    grips.prints = proofs.cards.map(c => at(c.centre));
    grips.plug = at(rig.plugs.holder);
    grips.hole = at(rig.plugs.aim);
    grips.button = at(set.touch);
    for (const k of parts) grips.units[k] = at(rig.centres[k]);
  }
  function measure() {
    return {
      soles: actor.legs.map(l => point(l.sole!).toArray()), landing: point(set.landing).y,
      reach: actor.legs.map(l => l.reach), tip: point(rig.plugs.tip).toArray(), cap: rig.plugs.row.map(c => c.cap.visible),
      moustache: point(moustache.root).distanceTo(point(moustache.bill)), cover: rig.plugs.hem.scale.y,
      lit, snack: signals.snack.visible, dots: rig.dots.map(dot => dot.visible ? point(dot).toArray() : null),
      stripe: set.bulb.visible, tendon: actor.tendon.mesh.visible, wheels: point(set.stool).x,
      hinge: rig.upper.rotation.z, reel: rig.winding.rotation.x, pump: rig.piston.position.x, breath: rig.folds.scale.x,
    };
  }
  return { world, stock, photos, board, set, actor, rig, signals, proofs, moustache, dress, measure, paint, grips, onPanel };
}
