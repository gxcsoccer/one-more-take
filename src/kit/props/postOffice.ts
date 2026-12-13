import * as THREE from 'three';
import { canvasTexture, meshes } from '../assets';
import type { Stage } from '../stage';
import { standIn } from './mailStandins';
import { hook, stockroom, studioLight } from './rig';
import { group, put } from './workshop';

const parts = ['tank', 'water', 'bell', 'belt', 'reef', 'hat', 'stamp', 'letter', 'ink', 'soak',
  'scale', 'can', 'hose', 'valve', 'bubbles', 'control', 'key-in', 'key-out', 'blind', 'sample'];
export type Stock = (name: string) => THREE.Group;

export async function postOffice(stage: Stage) {
  const get = await stockroom(stage, ['blackout-stage', ...parts.map(k => 'mail-' + k)]);
  // The hanging curtains stand beyond the kit's painted skyline.
  stage.backdrop.visible = false;
  const set = group(stage.scene), wings = put(set, get('blackout-stage'), 2, 0, -85);
  hook(wings, 'ExitAlcove').visible = false;
  const size = () => wings.scale.set(Math.max(2.06, 1.556 * stage.camera.aspect), 1.99, 1.99);
  size();
  window.addEventListener('resize', size);
  studioLight(stage, .182);
  stage.grade(0x976941, .338, 1.042, { strength: .074, radius: .4, threshold: 1.261 });
  set.add(new THREE.HemisphereLight(0x8cbae0, 0x3a2c24, .321));
  const sun = put(set, new THREE.DirectionalLight(0xffdb9c, 1.021), -21, 141, 93);
  put(set, sun.target, 0, 14, 18);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(stage.shadowSize);
  Object.assign(sun.shadow.camera, { left: -69, right: 69, top: 50, bottom: -50, near: 4, far: 325 });
  sun.shadow.camera.updateProjectionMatrix();
  Object.assign(sun.shadow, { bias: -.000082, normalBias: .029, radius: 4 });
  for (const [x, y, z, a, b, c, rgb, strength, dist, angle, softness] of [
    [36, 48, 42, 11, 17, 4, 0xffe2b1, 1.134, 128, .726, .81],
    [-13, 38, 26, 4, 26, -4, 0xacedff, .699, 81, .733, .731],
    [-41, 34, 19, -29, 18, 0, 0xffcd69, 1.218, 93, .731, .807],
    [-42, 58, -37, 1, 17, 0, 0xffbb6f, 1.427, 153, .983, .769],
  ]) {
    const lamp = put(set, new THREE.SpotLight(rgb, strength, dist, angle, softness, 0), x, y, z);
    put(set, lamp.target, a, b, c);
  }
  const stock: Stock = name => {
    const model = get('mail-' + name);
    return model.children.length ? model : standIn(name);
  };
  const instruments = () => Promise.allSettled([get.load('mail-cylinder'), get.load('mail-trough')]);
  return { stock, instruments };
}

/** Draw on the prop's own brass-edged plate. Reuse its texture on every reading. */
export function lettering(prop: THREE.Object3D, name: string, w: number, h: number) {
  const plate = hook(prop, name);
  const label = plate instanceof THREE.Mesh ? plate : put(plate, new THREE.Mesh(), 0, 0, 0);
  const map = canvasTexture(Math.round(176 * w / h), 176, () => {});
  const canvas = map.image as HTMLCanvasElement, ink = canvas.getContext('2d')!;
  label.geometry = new THREE.PlaneGeometry(w, h);
  label.material = new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, depthWrite: false });
  label.castShadow = label.receiveShadow = false;
  label.renderOrder = 15;
  let previous = '';
  return (text: string) => {
    if (previous === text) return;
    previous = text;
    ink.clearRect(0, 0, canvas.width, canvas.height);
    ink.textAlign = 'center';
    ink.textBaseline = 'middle';
    ink.fillStyle = '#ffebc5';
    ink.font = '900 154px ui-rounded, "SF Pro Rounded", system-ui, "PingFang SC", sans-serif';
    ink.fillText(text, canvas.width / 2, 94, canvas.width * .96);
    map.needsUpdate = true;
  };
}

/** A ray through the tank crosses several shells, each drawn just once. */
export function layer(part: THREE.Object3D, order: number, clear = false) {
  for (const m of meshes(part)) {
    m.renderOrder = order;
    m.castShadow = m.receiveShadow = false;
    const materials = Array.isArray(m.material) ? m.material : [m.material];
    for (const material of materials) material.depthWrite = false;
    if (clear && m.material instanceof THREE.MeshStandardMaterial) {
      const { color, opacity, map } = m.material;
      m.material = new THREE.MeshBasicMaterial({ color, opacity, map, transparent: true, depthWrite: false });
    }
  }
}
