import * as T from 'three';
import { meshes } from '../../kit/assets';
import { v, node, print } from '../../kit/props/tabletop';
export { v, type Load, node, align, prop, project, shadow } from '../../kit/props/tabletop';

export const hat = v(-4.159346, 0, 15.724);
export const stand = v(-30.585102, 0, 13.22);
export const bridge = hat.clone().add(v(20.4685));
export const carpet = hat.clone().add(v(33.182));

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
  const map = print(face, surface);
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
