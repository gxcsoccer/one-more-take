import * as THREE from 'three';
import { meshes } from '../assets';
import { pictures, type Part, type Picture } from '../../sim/stunt';
import type { Stage } from '../stage';
import { box, group, put } from './workshop';
import { hook, stockroom, studioLight } from './rig';

const keys = ['chest', 'air', 'food', 'pump', 'frame', 'reel', 'plug', 'curtain', 'head', 'whiskers', 'scarf',
  'arm', 'leg', 'shoe', 'runway', 'pie', 'pad', 'crate', 'cap', 'button', 'photo', 'tent'] as const;
export type Toys = (name: typeof keys[number]) => THREE.Group;
export const colour = { frame: 0xfff3c8, air: 0x28c3ff, food: 0xffab14, pump: 0xe61f31, reel: 0x0ab14e };
export const title = (v: Part) => v[0].toUpperCase() + v.slice(1);

export async function circus(stage: Stage) {
  const photos = new Map<Picture, THREE.Texture>();
  const [get] = await Promise.all([
    stockroom(stage, ['blackout-stage', ...keys.map(k => 'stunt-' + k)]),
    ...pictures.map(async k => {
      const key = 'stunt-proof-' + k, proof = await stage.art.texture(key).catch(() => null);
      if (proof) photos.set(k, proof);
    }),
  ]);
  const stock: Toys = key => get('stunt-' + key);
  const world = group(stage.scene), wings = get('blackout-stage'), tent = stock('tent');
  world.add(wings, tent);
  wings.position.x = 2;
  if (!wings.children.length) {
    const curtains = hook(wings, 'TealCurtains');
    for (let i = -8; i <= 8; i++) {
      box(curtains, 0x113d4d, i * 6.147, 23, -3.03, 6.089, 53, 6.06, 2.712);
    }
  }
  hook(wings, 'ExitAlcove').visible = false;
  // Extend the velvet wings into the wide shot at the top of the leap.
  for (const sign of [-1, 1]) {
    const wing = hook(wings, 'TealCurtains').clone();
    wing.position.set(2 + sign * 88.1, 0, -1.57);
    for (const m of meshes(wing)) m.castShadow = false;
    world.add(wing);
  }
  tent.position.set(.94, 0, .091);
  const fabrics = new Set<THREE.Material>();
  for (const o of meshes(tent)) {
    o.castShadow = o.receiveShadow = false;
    const m = o.material;
    if (Array.isArray(m) || !('color' in m) || !(m.color instanceof THREE.Color)) continue;
    if (!fabrics.has(m) && !m.name.endsWith('Stud')) m.color.multiplyScalar(.522);
    fabrics.add(m);
  }
  box(world, new THREE.MeshBasicMaterial({ color: 0x060706 }), 0, 31, -1.29, 315, 130, .85);
  studioLight(stage, .141);
  stage.grade(0xad8462, .331, 1.031, { strength: .101, radius: .4, threshold: 1.077 });
  world.add(new THREE.HemisphereLight(0x8cbae0, 0x3a2c24, .158));
  const sun = put(world, new THREE.DirectionalLight(0xffce8a, .681), -83, 111, 26);
  put(world, sun.target, 0, 14, 18);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(stage.shadowSize);
  Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 50, bottom: -50, near: 4, far: 325 });
  sun.shadow.camera.updateProjectionMatrix();
  Object.assign(sun.shadow, { bias: -.000212, normalBias: .034, radius: 3.138 });
  for (const [x, y, z, a, b, c, rgb, strength, dist, angle, softness] of [
    [23, 47, 2, 12, 19, 23, 0xffae52, 4.851, 84, .792, .83],
    [-27, 36, 7, -9, 22, 21, 0xffb967, 3.823, 67, .784, .83],
    [36, 27, 58, 19, 14, 21, 0xffce74, .387, 66, 1.073, .83],
    [7, 17, 24, 7, 46, -3, 0x81baf0, 1.793, 77, .929, .83],
    [-12, 33, 49, -8, 21, 25, 0xffd7a2, 1.004, 31, .624, .83],
    [-36, 47, 38, -9, 19, 24, 0xffddac, 1.863, 58, .574, .481],
    [28, 31, 43, 19, 8, 20, 0xffe4af, 1.112, 47, .721, .626],
  ]) {
    const light = put(world, new THREE.SpotLight(rgb, strength, dist, angle, softness, 0), x, y, z);
    put(world, light.target, a, b, c);
    if (x === -36) {
      light.castShadow = true;
      light.shadow.mapSize.setScalar(Math.min(stage.shadowSize, 1536));
      Object.assign(light.shadow.camera, { near: 2, far: 58 });
      light.shadow.camera.updateProjectionMatrix();
      Object.assign(light.shadow, { bias: -.000103, normalBias: .031, radius: 3.91 });
    }
  }
  return { stock, photos };
}
