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

export function raysFor(id: string, index: number) {
  const direct = (point: THREE.Vector3) => ({ a: lamp, b: point, reflected: false });
  if (id === 'L-why-shadow') return [direct(wing), direct(v(-38, 6, 1.35)), direct(v(32, 32, 1.35))];
  if (id === 'L-source' && index === 0) return [direct(moon), direct(key), direct(mirrorAt)];
  const point = id === 'L-source' ? [moon, key, mirrorAt][index - 1] : wing;
  return [direct(point), { a: point, b: observer, reflected: true }];
}
