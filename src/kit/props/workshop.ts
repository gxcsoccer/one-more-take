import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { glowTexture } from './track';

type Parent = THREE.Object3D;
type Paint = THREE.Material | number;
const solid = new Map<number, THREE.Material>();
const shapes = new Map<string, THREE.BufferGeometry>();

export function paint(colour: Paint) {
  if (typeof colour !== 'number') return colour;
  if (!solid.has(colour)) solid.set(colour, new THREE.MeshStandardMaterial({ color: colour, roughness: .62 }));
  return solid.get(colour)!;
}

export const brass = new THREE.MeshStandardMaterial({ color: 0xecad57, roughness: .31, metalness: .45 });
export const trim = new THREE.MeshStandardMaterial({ color: 0xffdf9b, roughness: .29, metalness: .3 });

export function put<T extends Parent>(parent: Parent, node: T, x: number, y: number, z: number) {
  node.position.set(x, y, z);
  parent.add(node);
  return node;
}
export const group = (p: Parent, x = 0, y = 0, z = 0) => put(p, new THREE.Group(), x, y, z);

function piece(p: Parent, name: string, geometry: () => THREE.BufferGeometry, c: Paint, x: number, y: number, z: number) {
  if (!shapes.has(name)) shapes.set(name, geometry());
  const m = put(p, new THREE.Mesh(shapes.get(name)!, paint(c)), x, y, z);
  m.receiveShadow = true;
  return m;
}

export function box(p: Parent, c: Paint, x: number, y: number, z: number, w: number, h: number, d: number, edge = 0) {
  if (edge) return piece(p, [w, h, d, edge].join('/'), () => new RoundedBoxGeometry(w, h, d, 2, edge), c, x, y, z);
  const m = piece(p, 'cube', () => new THREE.BoxGeometry(), c, x, y, z);
  m.scale.set(w, h, d);
  return m;
}
export function oval(p: Parent, c: Paint, x: number, y: number, z: number, w: number, h: number, d: number) {
  const m = piece(p, 'oval', () => new THREE.SphereGeometry(1, 24, 16), c, x, y, z);
  m.scale.set(w, h, d);
  return m;
}
export function spool(p: Parent, c: Paint, x: number, y: number, z: number, r: number, h: number, top = 1) {
  const m = piece(p, 'spool' + top, () => new THREE.CylinderGeometry(top, 1, 1, 36), c, x, y, z);
  m.scale.set(r, h, r);
  return m;
}
export function hoop(p: Parent, c: Paint, x: number, y: number, z: number, r: number, tube: number) {
  return piece(p, 'ring' + r + '/' + tube, () => new THREE.TorusGeometry(r, tube, 8, 40), c, x, y, z);
}
export function plaque(p: Parent, x: number, y: number, z: number, w: number, h: number, map: THREE.Texture) {
  return put(p, new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({
    map, transparent: true, depthWrite: false, toneMapped: false,
  })), x, y, z);
}
let soft: THREE.Texture | undefined;
export function glow(p: Parent, colour: number, x: number, y: number, z: number, size: number) {
  const halo = put(p, new THREE.Sprite(new THREE.SpriteMaterial({ map: soft ??= glowTexture(), color: colour,
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending })), x, y, z);
  halo.scale.set(size, size, 1);
  return halo;
}
