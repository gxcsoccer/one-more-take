import * as THREE from 'three';
import type { Stage } from '../../kit/stage';
import { Clapper } from '../../kit/props/clapper';
import { courier, portrait } from '../../kit/props/prints';
import { projector, trolley } from '../../kit/props/projector';
import { puppet } from '../../kit/props/puppet';
import { fixToPin, stencil } from '../../kit/props/stencils';
import { footlights, rack, theatre } from '../../kit/props/theatre';
import { group } from '../../kit/props/workshop';
import { depth, face, foot, incidence, lamp, materials, rail, screenYaw, stock, transmission, yaw,
  type Actor, type Material, type Rig } from './rules';

const camera = { x: 136, y: 74, z: 234 };
export const view = (aspect: number) => {
  const height = Math.max(62.4, 83.2 / aspect);
  return { pos: camera, height, width: height * aspect, centreY: 9.18 };
};
const at = (x: number, z: number) => x + (camera.x - x) * z / camera.z;
const axis = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
const onAxis = (d: number) => new THREE.Vector3().copy(lamp).addScaledVector(axis, d);
const centre = (obj: THREE.Object3D) => obj.getWorldPosition(new THREE.Vector3());
const align = -3.185;

export interface Frame {
  rig: Rig; actor: Actor; mask?: Material; power?: number;
  step?: number; bend?: number; react?: number; still?: boolean;
  showRack?: boolean; ready?: boolean; selection?: Material;
}

/** The set hangs off the optical axis. The two distances can vary
 * independently while the opening, trolley and mark stay collinear. */
export async function buildSet(stage: Stage, action: () => string) {
  const world = group(stage.scene);
  const models = new Map<string, THREE.Group>();
  const names = ['case', 'aperture', 'screen', 'trolley', 'rail', 'bear', 'bull', 'snapshot',
    'samples', 'crescent', ...materials.map(m => 'mask-' + m)];
  const board = new Clapper(stage, { x: at(-25.46, 42.71), z: 42.71, turn: .226, rest: .64, ready: .695 }, action);
  const load = async (name: string) => {
    const key = names.includes(name) ? 'wardrobe-' + name : name;
    const model = await stage.art.model(key);
    if (model) { models.set(name, model); stage.art.loaded.push('model:' + key); }
  };
  await Promise.allSettled([stage.dress(false), board.dress(), ...[...names, 'lamp', 'blackout-stage'].map(load)]);
  const get = (name: string) => models.get(name);
  const screen = theatre(world, get('blackout-stage'), get('screen'));
  screen.rotation.y = screenYaw;
  const bear = puppet(get('bear'), false, stock), bull = puppet(get('bull'), true, stock);
  screen.add(bear.root, bull.root);
  const light = projector(stage, world, get);
  const cart = trolley(world, get, yaw, screenYaw);
  cart.track.position.copy(onAxis(rail)).setY(0);
  const moon = stencil(get('crescent'));
  const filters = materials.map(m => stencil(get('mask-' + m), transmission[m]));
  const plates = [moon, ...filters].map(item => {
    const node = fixToPin(cart.pivot, item, true);
    node.traverse(m => { if (m instanceof THREE.Mesh) m.layers.set(2); });
    return { node, item };
  });
  stage.camera.layers.enable(2);
  light.spot.shadow.camera.layers.set(2);
  const { tray, slots } = rack(world, filters, get('samples'));
  tray.position.set(at(22.83, 42.13), 0, 42.13);
  tray.rotation.y = .11;
  const duck = courier(world, get('snapshot'));
  const lampGrip = group(light.carriage, 0, 11.1, 0);
  const trolleyGrip = group(cart.base, 0, 1.51, 0);
  const screenGrip = group(screen, 8.8, 1.36, 0);
  footlights(stage, world, screen);
  const client = ({ x, y, z }: THREE.Vector3) => stage.toClient(x, y, z);
  const point = (obj: THREE.Object3D) => client(centre(obj));
  let actor = bear, mask = false, clap = board.grip;
  const mark = () => {
    const p = screen.worldToLocal(centre(mask ? bear.eyes : actor.mark));
    if (actor === bull) p.z = 0;
    return screen.localToWorld(p);
  };
  const head = () => centre(actor.head);
  const local = (x: number, y: number) => client(screen.localToWorld(new THREE.Vector3(x, y, 0)));

  return {
    world, moon, duck, board, screen, light,
    get actor() { return actor; },
    get mark() { return mark(); },
    get grips() {
      return { lamp: point(lampGrip), dial: point(cart.handle), trolley: point(trolleyGrip), screen: point(screenGrip),
        cutout: point(cart.pivot), slate: clap, samples: slots.map(point), photo: client(duck.frame.localToWorld(new THREE.Vector3(0, 3.94, 0))) };
    },
    get measurements() {
      return { pivot: centre(cart.pivot), point: centre(light.aperture), mark: mark(), target: light.spot.target.position,
        lampPower: light.spot.intensity, transmission: 1 - light.spot.shadow.intensity, wheels: cart.rollers.map(r => centre(r).y - .44),
        casters: plates.filter(p => p.node.visible && p.item.lightPass < 1).length,
        head: client(head()), eyes: ['PupilL', 'PupilR'].map(k => point(actor.root.getObjectByName(k)!)) };
    },
    outline(x: number, y: number) {
      return local(align + x, face.y + y);
    },
    photo(wide = false) {
      const focus = head();
      if (actor === bull && !mask) focus.y += 2.3;
      return portrait(stage, focus, wide ? 14.6 : 10.7);
    },
    area() {
      const a = local(-18.4, 24.54), b = local(18.4, 1.54);
      return { a, b };
    },
    update(dt: number, time: number, frame: Frame) {
      const { rig, power = 1, step = 1, react = 0, bend = 0, ready = false, showRack = false } = frame;
      mask = !!frame.mask;
      actor = frame.actor === 'bull' ? bull : bear;
      const goal = new THREE.Vector3().copy(face).addScaledVector(axis, rig.screen);
      const source = onAxis(rig.lamp);
      screen.position.copy(goal).setY(0).addScaledVector(new THREE.Vector3(Math.cos(screenYaw), 0, -Math.sin(screenYaw)), -align);
      cart.move(rail - rig.trolley, rig.turn);
      const plate = plates[frame.mask ? materials.indexOf(frame.mask) + 1 : 0];
      for (const p of plates) p.node.visible = p === plate;
      light.aim(source, goal, plate.item.lightPass, power);
      const bearX = align - depth('bear', mask) * Math.tan(incidence);
      const walk = Math.sin(step * 6 * Math.PI);
      const look = frame.still ? 0 : Math.sin(time * 1.48);
      if (actor === bull) {
        bear.pose(THREE.MathUtils.lerp(bearX, -13.09, step), 2.83, foot, .89, 0, walk, 0, 1, false);
        bull.pose(THREE.MathUtils.lerp(10.17, align, step), 2.85 - 2.453 * bend, foot, .922, bend, walk, react, look, false);
      } else {
        bear.pose(THREE.MathUtils.lerp(-12.72, bearX, step), mask ? 2.66667 : 3.681 - .86 * bend,
          foot, mask ? .944 : 1.09, bend, walk, react, mask ? 0 : look, mask);
        bull.pose(10.17, 2.97, foot, 1, 0, .28 * walk, -.24 * react, -.9, mask);
      }
      tray.visible = showRack;
      for (const [i, slot] of slots.entries()) {
        slot.position.y = frame.selection === materials[i] ? .93 : 0;
        slot.rotation.z = slot.position.y * .11;
      }
      const z = showRack ? 40.193 : 38.7;
      duck.runner.position.set(at(showRack ? -8.15 : 11.87, z), 0, z);
      duck.update(time, Math.abs(react));
      board.update(dt, time, true, ready);
      clap = board.lay(ready || showRack ? .18 : 1.41);
    },
  };
}
