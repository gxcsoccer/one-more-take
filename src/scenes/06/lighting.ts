import * as T from 'three';
import type { Stage } from '../../kit/stage';
import { meshes } from '../../kit/assets';
import { tabletopView, lightTable } from '../../kit/props/table-lights';
import { type Load, v, node, prop } from './props';

// Match the shifted lens of docs/art-prompts/scene06-hat-props.md.
// Widen the set on a phone without cropping the ice tray or either key.
export const view = tabletopView(7, 80, 222);

export function light(stage: Stage, load: Load, back: T.Group) {
  const { scene } = stage;
  stage.grade(0x9c724e, 0.281, 1.046, { strength: 0.093, radius: 0.4, threshold: 1.181 });
  const stars = prop(scene, load('stars'), 'Wall', v(0, 0, -10.097));
  for (const part of meshes(stars)) part.castShadow = part.receiveShadow = false;
  for (const sky of meshes(node(stars, 'Sky'))) {
    const map = (sky.material as T.MeshStandardMaterial).map;
    sky.material = new T.MeshBasicMaterial({ map, color: new T.Color(1.24, 1.24, 1.24) });
  }
  const key = new T.DirectionalLight(0xffdda2, 1.187);
  key.position.set(-47, 127, 66);
  const spot = lightTable(stage, view, back, { depth: -13.388, intensity: 0.195 }, key, 0.293);
  spot(0xffedc9, 1.173, v(47, 41, 56), v(21, 16, 18), 0.701, 134, 0.8);
  spot(0xffce63, 2.193, v(-17, 58, -17), v(4, 14, 17), 0.968, 123, 0.762);
  spot(0xc8dfff, 0.856, v(-38, 37, 61), v(-26, 12, 16), 0.677, 93, 0.72);
  spot(0xffb761, 1.347, v(-58, 37, 39), v(-31, 16, 16), 0.565, 86, 0.814);
  const follow = spot(0xffedbb, 0, v(19, 53, 27), v(29, 15, 16), 0.24, 76, 0.53);
  return { stars, follow };
}
