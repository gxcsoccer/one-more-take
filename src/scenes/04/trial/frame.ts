import * as THREE from 'three';
import type { Point } from './model';

// The view, pointer targets and labels share the same 4:3 safe frame.
// The table extends into the margins on other screens.
const eye = { x: 0, y: 112, z: 260 };
const h = 70, cy = -.6;
export const view = (aspect: number) => {
  const height = Math.max(h, h * (4 / 3) / aspect);
  return { pos: eye, height, width: height * aspect, centreY: cy };
};
export const scale = () => Math.min(innerWidth / 1024, innerHeight / 768);
export const onScreen = ({ x, y }: Point) =>
  ({ x: innerWidth / 2 + (x - 512) * scale(), y: innerHeight / 2 + (y - 384) * scale() });
export const onBoard = (x: number, y: number) =>
  ({ x: (x - innerWidth / 2) / scale() + 512, y: (y - innerHeight / 2) / scale() + 384 });
export function front({ x, y }: Point, z: number) {
  const k = 1 - z / eye.z;
  return new THREE.Vector3((x - 512) * h / 768 * k, (cy + (384 - y) * h / 768) * k + eye.y * (1 - k), z);
}
export function floor(x: number, y: number) {
  const depth = (y - 384) * h / 768 - cy;
  return front({ x, y }, eye.z * depth / (eye.y + depth));
}
export function project(p: THREE.Vector3) {
  const k = 1 - p.z / eye.z;
  return { x: 512 + (p.x / k) * 768 / h, y: 384 - ((p.y - eye.y * (1 - k)) / k - cy) * 768 / h };
}

// Projected hand-to-bulb distance while the prop is in front of the set.
export const probeLength = 205;
