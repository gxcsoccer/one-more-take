import * as THREE from 'three';
import type { Stage } from '../../kit/stage';
import { bathroom, between, hook, point } from '../../kit/props/bathroom';
import { Clapper } from '../../kit/props/clapper';
import { thermometer, stations } from '../../kit/props/thermometer';
import { tub, cast, lights, type Reaction } from '../../kit/props/tub';
import { service } from '../../kit/props/vessels';
import { group } from '../../kit/props/workshop';
import { clamp01, dispense, watch, type Water } from '../../sim/heat';
import { movement, vessels, type Lift, type Pour, type Vessel } from './rules';

const eye = { x: 28, y: 96, z: 238 };
export const view = (aspect: number) => {
  const height = Math.max(62.4, 83.2 / aspect);
  return { pos: eye, height, width: height * aspect, centreY: 6.58 };
};
export interface Point { x: number; y: number }
export interface Frame {
  mode: 'service' | 'station' | 'delivery' | 'trial' | 'blind';
  water: Water; goal: number; start: number; reveal: number;
  tag: Partial<Record<Vessel, number>>; left: Record<Vessel, number>;
  mood: Reaction; age: number; lamps: number; hurry: number; ready: boolean;
  heat: number; dip: number; reading: number; drag?: Point; motion?: Lift; lastPour?: Pour;
}

export async function buildSet(stage: Stage, action: () => string) {
  const board = new Clapper(stage, { x: -4.3, z: 43.1, turn: .22, rest: .51, ready: .585 }, action);
  const [stock] = await Promise.all([bathroom(stage), board.dress()]);
  const world = group(stage.scene);
  const bath = tub(stock, world), ducks = cast(stock, bath.water), lamps = lights(stock, world);
  const kit = service(stock, world, bath.landing), { kitchen } = kit;
  const probe = thermometer(stock, world), marker = thermometer(stock, world), pans = stations(stock, world);
  const rail = group(world);
  const here = (obj: THREE.Object3D) => {
    const p = point(obj);
    return stage.toClient(p.x, p.y, p.z);
  };
  const grips = {
    kettle: here(rail), bucket: here(rail), cup: here(rail), pitcher: here(rail), probe: here(rail),
    board: here(rail), gauge: here(rail), targets: [] as Point[], needle: here(rail),
  };
  const cupMouth = [
    group(kitchen.kettle.root, 0, 9.3, 0),
    group(kitchen.bucket.root, 0, 6.43, 0),
  ];
  const pansTop = pans.pans.map(({ pan }) => hook(pan, 'WaterSurface', 0, 2.404));
  const recording = [group(kitchen.kettle.root, 0, 5.18, 0), group(kitchen.bucket.root, -.626, 2.77)];
  let close = false;
  function dress(f: Frame, t: number, dt: number) {
    world.visible = true;
    const first = f.mode === 'service', station = f.mode === 'station' && !f.mood, blind = f.mode === 'blind';
    const lifting = f.motion, held = lifting?.pour.vessel;
    const active = f.dip >= 0;
    const picked = station ? pans.pans[f.dip]?.dip : recording[f.dip];
    const dipping = station || (first && (active || !!f.drag));
    const inBucket = first && !dipping && held !== 'bucket' && f.left.bucket > 0 && f.tag.bucket != null;
    recording[1].position.y = f.left.bucket < 2 ? .86 : 2.77;
    recording[0].position.y = f.left.kettle < 2 ? 1.2 : f.left.kettle < 3 ? 3.51 : 5.18;
    const at = f.drag ? stage.frontPoint(f.drag.x, f.drag.y, 43) : active ? between(world, picked) : null;
    if (at && f.drag) at.y += 1.3;
    const focus = !!(active && at);
    if (focus && at) {
      const pos = at.clone();
      pos.y += 15.82;
      const k = eye.z / (eye.z - pos.z);
      const centre = pos.sub(eye).multiplyScalar(k).add(eye);
      stage.reframe(a => {
        const height = Math.max(25.5, 37 / a);
        return { pos: eye, height, width: a * height, centreY: centre.y + 1, centreX: centre.x + height * a * .185 };
      });
    } else if (close) stage.reframe(view);
    close = focus;
    const flow = lifting ? watch(f.water, lifting.pour, lifting.age) : f.water;
    bath.root.visible = !station;
    bath.fill(flow.parts);
    const reveal = blind ? clamp01(f.reveal) : 1;
    const reading = blind && f.reveal > 0 ? f.start + (flow.celsius - f.start) * clamp01(f.reveal - .77) : flow.celsius;
    bath.dial(reading, f.goal, blind ? f.start : null, reveal);
    const live = !blind && !f.mood && flow.parts > 12;
    ducks.act(t, f.mood, f.age, f.hurry, blind, f.lamps === 0, true, live ? Math.round(flow.celsius) - f.goal : undefined);
    const last = lifting?.pour ?? f.lastPour;
    kit.count(last?.vessel, last?.starts.length ?? 0);
    lamps.show(f.lamps, t, f.hurry);
    kit.stand.visible = first;
    kit.trunk.visible = f.mode !== 'station' && !first;
    kit.high(f.tag.kettle ?? null);
    for (const v of vessels) {
      const jug = kitchen[v];
      jug.root.visible = f.mode !== 'station' && (v === 'bucket' || v === 'kettle' ? first : !first && (v !== 'cup' || f.mode !== 'delivery'));
      const moving = held === v && lifting;
      const n = moving ? f.left[v] - dispense(moving.pour, moving.age) : f.left[v];
      jug.pose(t, f.tag[v] ?? null, n, moving ? movement(moving) : undefined, first && v === 'kettle' && dipping);
      grips[v] = here(jug.handle);
    }
    // Leave the signed tag on its own post. The probe returns to the rack
    // even if the child measured the pail first and still needs the kettle.
    marker.show(inBucket ? between(world, recording[1]) : null, f.tag.bucket ?? 0, true);
    probe.show(at, f.reading, false, !at && (station || (first && f.start === 40)));
    pans.root.visible = station;
    if (station) pans.heat(f.heat, t);
    grips.targets = (station ? pansTop : cupMouth).map(here);
    grips.probe = here(probe.grip);
    grips.needle = here(probe.column);
    grips.gauge = here(bath.hub);
    // Leave all seven marks visible. Pull the clapper off the table
    // before the recorded strip comes in from the bottom.
    const away = clamp01(f.age / .42);
    board.place(first ? -19.7 : 1.31, (first ? 43.1 : 45.8) + 25 * away ** 2);
    board.update(dt, t, !station && !dipping && away < 1, f.ready);
    grips.board = board.lay(f.ready ? .12 : Math.PI / 2);
  }
  const pointer = hook(bath.root, 'Needle');
  function measure() {
    return {
      celsius: 35 - pointer.rotation.z * 36 / Math.PI, column: probe.column.scale.y * 60,
      parts: 12 + (bath.water.position.y - 10.283449) / .286121, towel: bath.towel.visible,
      lean: ducks.body.rotation.z, cap: ducks.cap.position.y, star: here(ducks.body),
      valves: vessels.map(v => ({ vessel: v, outletY: point(kitchen[v].out).y,
        upright: Math.abs(hook(kitchen[v].root, 'Pivot').rotation.z) < .0001 })),
    };
  }
  return { stock, world, board, grips, dress, measure };
}
