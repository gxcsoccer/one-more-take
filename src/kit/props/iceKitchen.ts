import * as THREE from 'three';
import { canvasTexture, meshes } from '../assets';
import type { Stage } from '../stage';
import { hook, stockroom, studioLight } from './rig';
import { box, group, glow, plaque, put } from './workshop';
import { contactShadow } from './track';
import { standIn } from './iceStandins';

export const cameraZ = 2250;
export const view = (aspect: number) => ({
  pos: { x: 0, y: 1485, z: cameraZ },
  centreY: 9.6,
  width: Math.max(122, 87.5 * aspect),
  height: Math.max(87.5, 122 / aspect),
});

const parts = [
  'set',
  'queen',
  'duckling',
  'ice-block',
  'ice-block-spoon',
  'need-hot',
  'need-cold',
  'spoon-steel',
  'spoon-wood',
  'stove-single',
  'stove-double',
  'dial',
  'hob',
  'pipe',
  'joint',
  'tray',
  'rail',
  'pedestal',
  'photo',
] as const;
export type Part = (typeof parts)[number];
export type Get = (key: Part) => THREE.Group;

/** Stock clones share materials. Only moving indicators need their own copy. */
export function paintPart(prop: THREE.Object3D, name: string, paint: (coat: THREE.MeshStandardMaterial) => void) {
  for (const part of meshes(prop)) {
    const apply = (m: THREE.Material) => {
      if (m.name !== name || !(m instanceof THREE.MeshStandardMaterial)) return m;
      const coat = m.clone();
      paint(coat);
      return coat;
    };
    part.material = Array.isArray(part.material) ? part.material.map(apply) : apply(part.material);
  }
}
export function unlitShadow(prop: THREE.Object3D) {
  for (const part of meshes(prop)) part.castShadow = part.receiveShadow = false;
}

export async function kitchen(stage: Stage) {
  const load = await stockroom(
    stage,
    parts.map((n) => 'heat-' + n)
  );
  const get: Get = (name) => {
    const model = load('heat-' + name);
    if (!model.children.length) return standIn(name);
    for (const part of meshes(model)) {
      if (!Array.isArray(part.material) && part.material.transparent) {
        part.material.depthWrite = false;
        part.castShadow = part.receiveShadow = false;
      }
    }
    return model;
  };
  stage.backdrop.visible = false;
  studioLight(stage, 0.44);
  stage.grade(0x735143, 0.64, 0.95, { strength: 0.069, radius: 0.38, threshold: 1.3 });
  const room = put(stage.scene, get('set'), 0, 0.014, 0);
  // Extend the walnut behind the cast. Worktop spans z = -55.96 … 53.88.
  // Its front lip, the actor plates and every touch target stay put.
  const top = room.getObjectByName('Worktop');
  if (top) {
    const extra = 15;
    room.position.z -= extra;
    top.scale.z = 1 + extra / (55.96 + 53.88);
    top.position.z += 55.96 * (top.scale.z - 1);
  }
  for (const part of meshes(room)) {
    part.castShadow = false;
    if (Array.isArray(part.material)) continue;
    part.receiveShadow = part.material.name === 'Walnut';
    if (part.material.transparent) {
      part.material.blending = THREE.AdditiveBlending;
      part.renderOrder = 10;
    }
  }
  for (const side of ['L', 'R']) {
    const lens = room.getObjectByName('Lens' + side);
    if (!lens) continue;
    const flare = glow(lens, side === 'L' ? 0xffbe5b : 0x8cdcff, 0, 0, 3.15, 21.7);
    flare.material.opacity = 0.655;
    flare.renderOrder = 9;
  }
  stage.scene.add(new THREE.HemisphereLight(0xffefdc, 0x719bb0, 0.82));
  const sun = put(stage.scene, new THREE.DirectionalLight(0xffebc0, 1.78), -50, 110, 63);
  put(stage.scene, new THREE.DirectionalLight(0xbbe8ff, 1.24), 5, 33, -65);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(stage.shadowSize);
  Object.assign(sun.shadow.camera, { left: -66, right: 66, top: 65, bottom: -65, near: 2, far: 240 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias = -0.00035;
  sun.shadow.normalBias = 0.035;
  const shelf = room.getObjectByName('Crockery');
  return {
    set: group(stage.scene),
    get,
    clearShelf(clear: boolean) {
      if (shelf) shelf.visible = !clear;
    },
  };
}

function gauge(parent: THREE.Group) {
  const panel = group(parent, 0, 5.47, 8.39);
  panel.rotation.x = -0.58;
  box(panel, 0xdda84b, 0, 0, 0, 16.58, 3.45, 0.52, 0.25);
  box(panel, 0x281728, 0, 0, 0.34, 15.98, 2.93, 0.46, 0.23);
  const fill = box(panel, new THREE.MeshBasicMaterial({ color: 0xffbc3e }), 0, 0, 0.61, 1, 1.91, 0.11);
  const fire = plaque(
    panel,
    -5.97,
    0.14,
    0.8,
    3.38,
    3.38,
    canvasTexture(64, 64, (c) => {
      c.fillStyle = '#ffc34f';
      c.fill(new Path2D('M32 59C10 59 5 34 17 22q-1 8 6 11C18 19 35 15 30 3q19 8 14 30 6-5 5-13C61 39 53 59 32 59Z'));
    })
  );
  for (let i = 1; i < 6; i++) box(panel, 0x562814, -4.08 + i * 1.94, 0, 0.75, 0.18, 2.02, 0.09);
  return (left?: number) => {
    panel.visible = left !== undefined;
    if (left === undefined) return;
    fill.visible = fire.visible = left > 0;
    fill.scale.x = 11.63 * left;
    fill.position.x = -4.08 + fill.scale.x / 2;
    fire.scale.setScalar(0.57 + 0.5 * left);
  };
}

export function stove(root: THREE.Group, get: Get) {
  const housing = group(root);
  const single = get('stove-single'),
    double = get('stove-double');
  housing.add(single, double);
  contactShadow(single, 31, 30, 0);
  contactShadow(double, 31, 84, 0);
  const knob = group(root, 50.25, 6.34, 44.1);
  const dial = get('dial');
  knob.add(dial);
  const tick = hook(dial, 'Rotor'),
    cue = hook(dial, 'TurnCue');
  const halo = glow(knob, 0xffb63a, 0, 0, -0.7, 21);
  const shimmer = canvasTexture(80, 168, (c) => {
    const fade = c.createLinearGradient(0, 0, 0, 168);
    fade.addColorStop(0, '#ffe9a300');
    fade.addColorStop(0.52, '#ffbd5cb3');
    fade.addColorStop(1, '#ff901407');
    c.fillStyle = fade;
    c.fill(new Path2D('M40 0C94 80-7 94 38 168C-16 95 63 71 40 0Z'));
  });
  const hobs = [0, 1].map(() => {
    const ring = get('hob');
    housing.add(ring);
    const coils: THREE.Color[] = [];
    paintPart(ring, 'Coil', (m) => coils.push(m.emissive));
    const heat = glow(ring, 0xff5903, 0, 5.25, 3.91, 22.81);
    heat.scale.y = 16.9;
    const mist = [0, 1, 2].map((i) => {
      const base = hook(ring, 'Wisp' + i, (i - 1) * 3.88, 5.2, 0.32);
      const wisp = plaque(base, 0, 6, -1, 3.6, i === 1 ? 9 : 6.4, shimmer);
      wisp.material.blending = THREE.AdditiveBlending;
      return wisp;
    });
    return { ring, coils, heat, mist, read: gauge(ring) };
  });
  function place(x: number, rows: number[]) {
    housing.position.x = x;
    const gap = rows.at(-1)! - rows[0];
    single.visible = rows.length === 1;
    double.visible = !single.visible;
    single.position.z = rows[0];
    double.position.z = rows[0] + gap / 2;
    double.scale.z = (19.47 + gap) / 61.97;
    hobs.forEach(({ ring }, i) => {
      ring.visible = i < rows.length;
      ring.position.z = rows[i] ?? 0;
    });
  }
  function turn(t: number, power: number, twist: number, ready: boolean, changed: boolean, remaining?: number) {
    tick.rotation.z = 1.16 - 2.32 * twist;
    cue.visible = ready;
    const pulse = ready && changed ? 0.5 + 0.5 * Math.sin(t * 4.7) : 0;
    halo.material.opacity = 0.63 * pulse;
    dial.scale.setScalar(1 + 0.105 * pulse);
    for (const { ring, coils, heat, mist, read } of hobs) {
      if (!ring.visible) continue;
      read(remaining);
      for (const colour of coils) colour.setRGB(1.836, 0.336, 0.027).multiplyScalar(power);
      heat.material.opacity = (0.386 + 0.065 * Math.sin(6 * t)) * power;
      mist.forEach((w, i) => {
        const cycle = (t * 0.92 + i / 3) % 1;
        w.position.y = 4.1 + cycle * 3.45;
        w.rotation.z = 0.13 * Math.sin(t * 5 + i);
        w.material.opacity = Math.sin(Math.PI * cycle) * power * 0.68;
      });
    }
  }
  return { place, knob, turn };
}
