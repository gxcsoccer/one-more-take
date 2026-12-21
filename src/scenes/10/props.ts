import * as T from 'three';
import { meshes } from '../../kit/assets';
import { point } from '../../kit/props/rig';
import { contactShadow } from '../../kit/props/track';
import type { Stage } from '../../kit/stage';

export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export type Load = (name: string) => T.Group;

export function node(group: T.Object3D, name: string) {
  const part = group.getObjectByName(name);
  if (!part) throw new Error('Missing stage anchor ' + name + ' on ' + group.name);
  return part;
}
export function align(group: T.Object3D, anchor: string, target: T.Vector3) {
  group.position.set(0, 0, 0);
  const offset = node(group, anchor).getWorldPosition(v());
  group.parent?.worldToLocal(offset);
  group.position.subVectors(target, offset);
  return group;
}
export function prop(parent: T.Object3D, model: T.Group, pin: string, at: T.Vector3) {
  parent.add(model);
  align(model, pin, at);
  return model;
}
export function shadow(stage: Stage, at: T.Vector3, width: number, depth: number) {
  const layer = new T.Group();
  layer.position.copy(at);
  stage.scene.add(layer);
  contactShadow(layer, width, depth, 0);
  const m = meshes(layer)[0].material as T.MeshBasicMaterial;
  m.opacity = 0.38;
  return layer;
}

export function project(stage: Stage, target: T.Object3D) {
  const { x, y, z } = point(target);
  return stage.toClient(x, y, z);
}

export function joint(parent: T.Object3D, pos = v()) {
  const group = new T.Group();
  parent.add(group);
  group.position.copy(pos);
  return group;
}

// Keep the food's named centre at the joint when it shrinks or rocks.
export function pivot(parent: T.Object3D, model: T.Group, pin: string, at = v()) {
  const base = joint(parent, at);
  prop(base, model, pin, v());
  return base;
}

export function print(mesh: T.Object3D, surface: HTMLCanvasElement) {
  const face = mesh as T.Mesh;
  const map = new T.CanvasTexture(surface);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  face.castShadow = false;
  face.material = new T.MeshBasicMaterial({ map, toneMapped: false });
  return map;
}
