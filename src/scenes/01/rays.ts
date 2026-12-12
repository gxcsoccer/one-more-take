import * as THREE from 'three';
import { home } from './acts';
import { lampAt } from './rules';
import { DUCK } from '../../sim/light';

const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const surface = (part: typeof DUCK[number]) => v(part.c.x, part.c.y, home.duckZ + part.c.z + part.r.z);
const lamp = new THREE.Vector3().copy(lampAt(home.lampZ));
export const observer = v(14, 26, 92);
export const moonAt = v(15, 38, 6), mirrorAt = v(31, 17, 11);
export const mirrorNormal = (point: THREE.Vector3) =>
  lamp.clone().sub(point).normalize().add(observer.clone().sub(point).normalize()).normalize();
const moon = moonAt.clone().addScaledVector(mirrorNormal(moonAt), 4.5);
const key = surface(DUCK.find(p => p.part === 'key' && p.r.x > 1)!);
const wing = surface(DUCK.find(p => p.part === 'body' && p.c.z > 4)!);

// A small opaque flag slides across the lamp for the third claim about seeing.
export const flag = v(0, 4, 69);
export const shutter = (id: string, i: number) => id === 'L-see' && i === 3;

/** Show a failed prediction as an interrupted grey guide, never as a real ray. */
export function prediction(id: string, i: number) {
  if (id === 'L-see' && i === 1) return [wing, observer];
  if (id === 'L-see' && i === 2) return [observer, wing];
  if (id === 'L-source' && i > 0) return [[moon, key, mirrorAt][i - 1], observer];
}

export function raysFor(id: string, index: number) {
  const direct = (point: THREE.Vector3) => ({ a: lamp, b: point, reflected: false });
  const bounce = (point: THREE.Vector3) => [direct(point), { a: point, b: observer, reflected: true }];
  if (id === 'L-why-shadow') {
    const wall = v(32, 32, 1.35);
    if (index === 1) return [direct(wing)]; // blocked
    if (index === 2) return []; // no light, no shadow
    if (index === 3) return bounce(wall);
    return [direct(wing), direct(v(-38, 6, 1.35)), direct(wall)];
  }
  if (id === 'L-source') return index === 0 ? [direct(moon), direct(key), direct(mirrorAt)] : [];
  if (shutter(id, index)) return [direct(flag)];
  return index === 0 ? bounce(wing) : [];
}
