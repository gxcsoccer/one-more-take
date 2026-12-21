import * as T from 'three';
import { meshes } from '../../kit/assets';
import { point } from '../../kit/props/rig';
import { contactShadow } from '../../kit/props/track';
import type { Stage } from '../../kit/stage';

export const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
export const hat = v(-4.159346, 0, 15.724);
export const stand = v(-30.585102, 0, 13.22);
export const bridge = hat.clone().add(v(20.4685));
export const carpet = hat.clone().add(v(33.182));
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

export function glass(parent: T.Group, name: string, order: number) {
  const pane = node(parent, name);
  pane.renderOrder = order;
  for (const layer of meshes(pane)) {
    layer.renderOrder = order;
    layer.castShadow = false;
    const copy = (m: T.Material) => {
      const c = m.clone();
      c.depthWrite = false;
      return c;
    };
    layer.material = Array.isArray(layer.material) ? layer.material.map(copy) : copy(layer.material);
  }
}

// The texture goes on the prop's actual printed face. The viewer,
// camera and depth buffer all see the same number.
export function readout(parent: T.Group, name: string) {
  const face = node(parent, name) as T.Mesh;
  const { width, height } = face.userData;
  const surface = document.createElement('canvas');
  const h = (surface.height = 176),
    w = (surface.width = Math.round((h * width) / height));
  const ctx = surface.getContext('2d')!;
  const map = new T.CanvasTexture(surface);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 8;
  face.castShadow = false;
  face.material = new T.MeshBasicMaterial({ map, toneMapped: false });
  let shown = '';
  return (value: string) => {
    if (value === shown) return;
    shown = value;
    ctx.fillStyle = '#ffe6ad';
    ctx.fillRect(0, 0, w, h);
    ctx.font = '850 ' + h * 0.86 + 'px ui-rounded,system-ui,sans-serif';
    ctx.fillStyle = '#291424';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(value, w / 2, h * 0.52, w * 0.93);
    map.needsUpdate = true;
  };
}
export function project(stage: Stage, target: T.Object3D) {
  const { x, y, z } = point(target);
  return stage.toClient(x, y, z);
}
