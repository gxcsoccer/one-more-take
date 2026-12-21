import * as THREE from 'three';
import { meshes } from '../assets';
import type { Stage } from '../stage';
import { slateStripes } from './clapper';
import { exitPanel, paperStar, silverMoon } from './lanterns';
import { contactShadow } from './track';
import { box, brass, glow, group, hoop, oval, put, spool, trim } from './workshop';

export function wings(stage: Stage, parent: THREE.Group) {
  const wall = group(parent);
  box(wall, 0x100d18, 0, 29, -1.2, 440, 110, .6);
  const fallback = group(wall);
  box(fallback, 0x075048, 28.42, 9, .3, 10, 18, 1, .4);
  box(fallback, 0x251d21, 17.71, 13.3, 6.5, .5, 26.6, 13).castShadow = true;
  for (const s of [-1, 1]) box(fallback, 0x0d4958, 40 * s, 21, 3, 11, 42, 6, 2);
  for (let i = 0; i < 23; i++) spool(fallback, i % 2 ? 0x0a4150 : 0x0a3441, -44 + i * 4, 34, 4, 2.48, 14);
  const sign = group(wall, 28.42, 18.52, .93), card = group(wall, 28.42, 8.74, 1.2);
  const oldSign = group(sign), oldCard = group(card);
  exitPanel(oldSign);
  paperStar(oldCard);
  const spill = put(oldSign, new THREE.SpotLight(0x5dffbc, 410, 27, .91, .61), 0, 0, 3.47);
  put(oldSign, spill.target, 0, -12, 0);
  const halo = glow(sign, 0x40ffc4, 0, 1.5, 1, 12);
  halo.material.opacity = .082;
  let hinge: THREE.Object3D | undefined, sway: THREE.Object3D = oldCard;
  const frame = stage.art.mount('blackout-stage', wall, fallback, model => {
    const hook = model.getObjectByName('StarHook')!;
    model.getObjectByName('ExitMount')!.add(sign);
    sign.position.setScalar(0);
    hook.add(card);
    card.position.fromArray(hook.userData.offset);
    hinge = model.getObjectByName('DoorHinge');
    for (const m of meshes(model)) m.receiveShadow = true;
    for (const m of meshes(model.getObjectByName('Partition')!)) m.castShadow = true;
  });
  const exit = stage.art.mount('exit-sign', sign, oldSign, m => {
    const panel = m.getObjectByName('ExitPanel') as THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>;
    panel.material.emissiveIntensity = 1.24;
    const lamp = m.getObjectByName('ExitSpill') as THREE.SpotLight;
    if (lamp) lamp.intensity = 410;
  });
  const star = stage.art.mount('paper-star', card, oldCard, m => {
    sway = m.getObjectByName('StarSwing')!;
    for (const part of meshes(m)) part.receiveShadow = true;
  });
  return {
    loads: [frame, exit, star],
    update(t: number, open: number) {
      sway.rotation.z = .12 * Math.sin(t * 1.74 + open * 3);
      if (hinge) hinge.rotation.y = -1.13 * open;
    },
  };
}

export function costumeRail(parent: THREE.Group) {
  const clothes = group(parent, -3.7, 0, 6);
  const wood = 0x834222;
  for (const s of [-1, 1]) {
    spool(clothes, wood, 7 * s, 10.5, 0, .25, 21);
    oval(clothes, brass, 7 * s, 21, 0, .62, .62, .62);
    box(clothes, wood, 7 * s, .48, 0, 1.2, .83, 5.5, .26);
  }
  spool(clothes, brass, 0, 21, 0, .25, 14.6).rotation.z = Math.PI / 2;
  for (const [i, colour] of [0x81273b, 0x134562, 0xd68a20, 0x963120].entries()) {
    const cape = group(clothes, -4.8 + i * 3.22, 20.8, .58 * i);
    hoop(cape, brass, 0, 0, 0, .57, .075);
    for (const s of [-1, 1]) spool(cape, brass, s * .78, -.99, 0, .08, 2).rotation.z = s * 1.13;
    spool(cape, colour, 0, -6, 0, 2.62, 9.52, .54);
    for (const side of [-1, 0, 1]) spool(cape, colour, side, -6, 1.48, .71, 9.5, .46).rotation.z = side * .076;
    cape.rotation.z = .09 * (i - 1);
  }
  const moon = group(clothes, 0, 20.6, 4);
  silverMoon(moon);
  spool(moon, brass, 1.28, 12, 0, .053, 8.3);
  const ladder = group(parent, 7, 0, 3.5);
  for (const s of [-1, 1]) box(ladder, wood, s * 3.3, 12.5, 0, .62, 25, 1.12, .12);
  for (let i = 0; i < 7; i++) box(ladder, wood, 0, 2.84 + i * 3.38, 0, 6.6, .54, .97, .11);
  ladder.rotation.z = -.23;
  return (time: number) => { moon.rotation.y = .52 * Math.sin(time * .72); };
}

/** A clapper lying flat is the roost. The positions are in board coordinates. */
export function roost(parent: THREE.Group) {
  const board = group(parent, -9.65, 0, 53.2);
  board.rotation.y = -.18;
  contactShadow(board, 28, 20, 0);
  box(board, 0x25212b, 0, .58, 0, 18.2, 1.04, 12.6, .14);
  box(board, brass, 0, .35, .01, 18.28, .18, 12.7, .08);
  for (const s of [-1, 1]) {
    box(board, trim, s * 8.56, 1.11, 0, .1, .03, 11.8);
    box(board, trim, 0, 1.11, s * 5.87, 17.2, .03, .1);
    oval(board, trim, s * 8.56, .59, 6.3, .25, .25, .12);
  }
  const stripes = new THREE.MeshStandardMaterial({ map: slateStripes() });
  for (const z of [-6.4, -4.86]) box(board, stripes, 0, 1.24, z, 18.3, .61, 1.45, .1);
  return (i: number) => board.localToWorld(new THREE.Vector3(i < 3 ? (i - 1) * 5.5 : (i - 3.5) * 5.56, 1.18, i < 3 ? 3.17 : -1.66));
}

export function viewfinder(stage: Stage, parent: THREE.Group, r: number) {
  const frame = group(parent);
  const ivory = new THREE.MeshBasicMaterial({ color: 0xffeaca, transparent: true, opacity: .86, depthTest: false, depthWrite: false });
  const mounts = Array.from({ length: 4 }, (_, i) => {
    const mount = group(frame, i === 0 || i === 3 ? -r : r, i < 2 ? r : -r, 0);
    mount.rotation.z = -i * Math.PI / 2;
    mount.scale.setScalar(1.5);
    box(mount, ivory, .5, 0, 0, 1, .12, .04);
    box(mount, ivory, 0, -.5, 0, .12, 1, .04);
    return mount;
  });
  const load = stage.art.model('viewfinder-corner').then(m => {
    const corner = m?.getObjectByName('CornerPivot');
    if (!corner) return;
    corner.position.setScalar(0);
    corner.traverse(o => { if (o instanceof THREE.Mesh) o.material = ivory; });
    mounts.forEach(mount => { mount.clear(); mount.add(corner.clone()); });
    stage.art.loaded.push('model:viewfinder-corner');
  });
  return { frame, load };
}
