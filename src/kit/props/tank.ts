import * as THREE from 'three';
import { mark, press, rack, roof, water, type Lane } from '../../sim/mail';
import { meshes } from '../assets';
import { hook, mount } from './rig';
import { envelope, postman } from './postman';
import { layer, type Stock } from './postOffice';
import { brass, group, oval, put } from './workshop';
import { contactShadow } from './track';

function surface(origin: THREE.Object3D, stock: Stock) {
  const sea = mount(origin, stock('water'), 'TankBase');
  const zero = hook(sea, 'TankBase').position.y;
  const exterior = hook(sea, 'Exterior'), rising = hook(sea, 'Rising'), over = hook(sea, 'AboveRoof');
  const top = hook(sea, 'Surface'), level = hook(sea, 'Level');
  for (const [i, name] of ['Deep', 'Sides', 'AboveRoof', '', 'Surface', 'Rising', 'Level', 'Shimmer', 'FarGlass'].entries()) {
    if (name) layer(hook(sea, name), i + 1);
  }
  exterior.position.y = rising.position.y = zero + 2.043;
  const front = group(level, 0, 0, 7.27);
  return {
    level, top, front,
    set(wi: number, wo: number, rise: number) {
      exterior.scale.y = wo - 2.043;
      rising.scale.y = wi - 2.043;
      top.position.y = zero + wo;
      level.position.y = zero + wi;
      over.position.y = zero + roof + rise;
      over.visible = wo > roof + rise;
      over.scale.y = Math.max(.001, wo - roof - rise);
    },
  };
}

function vent(bell: THREE.Object3D, origin: THREE.Object3D, stock: Stock) {
  const valve = mount(hook(bell, 'Outlet'), stock('valve'), 'Collar');
  const gate = hook(valve, 'Gate'), rest = gate.position.y;
  const bubbles = mount(group(origin, 11.634, 30.117, 6.387), stock('bubbles'), 'Stream');
  layer(bubbles, 8);
  const stream = [1, 2, 3, 4].map(i => hook(bubbles, 'Air' + i));
  for (const m of meshes(bubbles)) {
    if (!Array.isArray(m.material) && m.material.name === 'foamdrop') m.material = new THREE.MeshBasicMaterial({ color: 0xd2ffff });
  }
  function open(release: number, wo: number) {
    bubbles.visible = release > 0 && release < 1;
    gate.position.y = rest + (bubbles.visible ? .143 * Math.sin(Math.PI * release) : 0);
    if (!bubbles.visible) {
      for (const bubble of stream) bubble.visible = false;
      return;
    }
    stream.forEach((bubble, i) => {
      const t = (release - i * .15) / .55;
      const room = wo - 30.117, height = room * t, radius = [.342, .502, .294, .572][i];
      bubble.visible = t > 0 && t < 1;
      bubble.scale.setScalar(Math.max(0, Math.min(1.35, height / radius, (room - height) / radius)));
      bubble.position.y = height - .0403;
      bubble.position.x = Math.sin(i * 2.25) * t * 1.67;
    });
  }
  return { stream, open };
}

export function fishTank(parent: THREE.Group, stock: Stock) {
  const tank = put(parent, stock('tank'), 5.554184, 0, -3.32);
  contactShadow(tank, 68, 46, 0);
  const origin = hook(tank, 'TankBase', 0, 6.436);
  layer(hook(tank, 'Pane'), 11, true);
  const sea = surface(origin, stock);
  for (const x of [-19.318, 19.318]) mount(group(origin, x, 2.028), stock('reef'), 'Bed');
  const cage = group(origin), bell = mount(cage, stock('bell'), 'TankBase');
  // The printed ripples on the rear panel read as water in the dry air.
  // Keep the real watery reflection on the moving fill below the meniscus.
  for (const wall of meshes(bell)) if (!Array.isArray(wall.material) && wall.material.name === 'amberBack') {
    wall.material = new THREE.MeshStandardMaterial({ color: 0x633d21, roughness: .9, emissive: 0x210d02 });
  }
  layer(hook(bell, 'BellGlass'), 4, true);
  const lamp = put(cage, new THREE.PointLight(0xffdb94, 55, 29, 1.97), 2.771, 17.834, -2.71);
  const air = vent(bell, origin, stock);
  const duck = postman(origin, stock);
  const belt = mount(cage, stock('belt'), 'TankBase');
  const pocket = hook(belt, 'Pocket'), hangers = hook(belt, 'Hangers');
  const offset = hook(belt, 'TankBase').position.y;
  const letter = envelope(pocket, stock);
  const pointer = group(cage, -15.67, 0, 7.85);
  const arrow = put(pointer, new THREE.Mesh(new THREE.ConeGeometry(.97, 2.5, 4), brass), .23, 0, 0);
  arrow.rotation.z = -Math.PI / 2;
  oval(pointer, brass, -.82, 0, 0, 1.17, 1.17, .53);
  oval(pointer, 0xb51d23, -.82, 0, .28, .83, .83, .52);
  oval(pointer, 0xffefbd, -.82, 0, .65, .4, .4, .2);
  return {
    tank, origin, bell, sea, duck, letter, pocket, hangers, lamp, stream: air.stream,
    show(closed: boolean, lane: Lane, indicator: boolean) {
      belt.visible = duck.body.visible = lamp.visible = !closed;
      letter.paper.visible = true;
      pointer.visible = indicator && !closed;
      pointer.position.y = mark(4 + lane);
    },
    pose(k: number, lane: Lane, rise: number, lift: number, release: number) {
      const { wi, wo } = water(k, rise);
      const pose = press(wi, lane, lift + rise);
      cage.position.y = rise;
      sea.set(wi, wo, rise);
      pocket.position.y = offset + pose.base - rise;
      hangers.scale.y = Math.max(.001, rack - (pose.base - rise));
      air.open(release, wo);
      return { ...pose, wi, wo };
    },
  };
}
