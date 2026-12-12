import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { canvasTexture } from '../assets';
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

let plank: THREE.Material;
export function crate(p: Parent, x: number, y: number, z: number, w: number, h: number, d: number) {
  plank ??= new THREE.MeshStandardMaterial({ map: canvasTexture(256, 256, k => {
    k.fillStyle = '#955126'; k.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 1900; i++) {
      k.fillStyle = i % 2 ? '#ffcb8c32' : '#46190e50';
      k.fillRect(i * 53 % 256, i * 193 % 271, 1.4, 2 + i * 29 % 35);
    }
    for (let x = 50; x < 255; x += 52) {
      k.fillStyle = '#401b10'; k.fillRect(x, 0, 3, 256);
      k.fillStyle = '#db8952'; k.fillRect(x + 3, 0, 2, 256);
    }
  }) });
  const g = group(p, x, y, z);
  box(g, plank, 0, h / 2, 0, w, h, d, .15).castShadow = true;
  for (const s of [-1, 1]) {
    box(g, 0x995327, 0, h / 2 + s * (h / 2 - .39), d / 2, w, .78, .68, .08);
    box(g, 0x774129, s * (w / 2 - .4), h / 2, d / 2, .8, h - 1.5, .56, .1);
    for (const j of [-1, 1]) {
      const b = box(g, 0x3b3131, s * (w / 2 - .63), h / 2 + j * (h / 2 - .53), d / 2 + .39, 1.26, 1.06, .19, .07);
      oval(b, brass, 0, 0, .14, .17, .17, .1);
    }
  }
  box(g, 0xb86d38, 0, h / 2, d / 2 + .34, Math.hypot(w - 2, h - 2), .93, .35, .06).rotation.z = -Math.atan2(h - 2, w - 2);
  return g;
}
