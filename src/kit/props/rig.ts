import * as THREE from 'three';
import { meshes } from '../assets';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { Stage } from '../stage';
import { group } from './workshop';

export const point = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());
export const between = (parent: THREE.Object3D, o: THREE.Object3D) => parent.worldToLocal(point(o));
export function hook(parent: THREE.Object3D, name: string, x = 0, y = 0, z = 0): THREE.Object3D {
  const matched = parent.getObjectByName(name);
  if (matched) return matched;
  const fallback = group(parent, x, y, z);
  fallback.name = name;
  return fallback;
}
export function mount(socket: THREE.Object3D, prop: THREE.Group, pin: string, scale = 1) {
  socket.add(prop);
  prop.scale.setScalar(scale);
  prop.position.sub(between(socket, hook(prop, pin)));
  return prop;
}
export function tint(node: THREE.Object3D, name: string, colour: number) {
  const m = new THREE.MeshStandardMaterial({ color: colour });
  node.traverse(o => {
    if (o instanceof THREE.Mesh && o.material.name === name) {
      m.copy(o.material);
      m.color.setHex(colour);
      o.material = m;
    }
  });
  return m;
}

export async function stockroom(stage: Stage, keys: readonly string[]) {
  const models = new Map<string, THREE.Group>();
  async function load(key: string) {
    const m = await stage.art.model(key);
    if (!m) return;
    for (const part of meshes(m)) part.castShadow = part.receiveShadow = true;
    models.set(key, m);
    stage.art.loaded.push('model:' + key);
  }
  await Promise.allSettled([stage.dress(false), ...keys.map(load)]);
  return Object.assign((key: string) => models.get(key)?.clone() ?? new THREE.Group(), { load });
}

export function studioLight(stage: Stage, intensity: number) {
  stage.fill(0);
  stage.warmth = 1;
  stage.scene.background = new THREE.Color(0x060706);
  const room = new RoomEnvironment(), pm = new THREE.PMREMGenerator(stage.renderer);
  stage.scene.environment = pm.fromScene(room, .04).texture;
  room.dispose();
  pm.dispose();
  stage.scene.environmentIntensity = intensity;
}
