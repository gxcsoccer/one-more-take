import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
export const brass = (color: number, emissive: number, metalness = 0.44) =>
  new T.MeshStandardMaterial({
    color,
    emissive,
    roughness: 0.29,
    metalness,
  });
export function attach<TObject extends T.Object3D>(parent: T.Object3D, obj: TObject, x = 0, y = 0, z = 0) {
  parent.add(obj);
  obj.position.set(x, y, z);
  return obj;
}
export function cast(parent: T.Object3D, g: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) {
  const mesh = attach(parent, new T.Mesh(g, m), x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  return mesh;
}
export function block(root: T.Object3D, m: T.Material, at: T.Vector3, w: number, h: number, d: number, r = 0.12) {
  return cast(root, new RoundedBoxGeometry(w, h, d, 2, r), m, at.x, at.y, at.z);
}
export const rod = (r: number, ...path: T.Vector3[]) =>
  new T.TubeGeometry(new T.CatmullRomCurve3(path), 36, r, 10, false);
