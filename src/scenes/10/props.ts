import * as T from 'three';
import { prop, v } from '../../kit/props/tabletop';
export { v, type Load, node, prop, project, shadow, print } from '../../kit/props/tabletop';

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
