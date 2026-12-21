import * as T from 'three';
import type { Stage } from '../../kit/stage';
import { meshes } from '../../kit/assets';
import { tabletopView, lightTable } from '../../kit/props/table-lights';
import { type Load, v } from './props';

// Shift the lens vertically without tilting the face of the cut-away.
export const view = tabletopView(0, 72, 232);

export function light(stage: Stage, load: Load, back: T.Group) {
  const { scene } = stage;
  stage.grade(0x9c6845, 0.283, 1.046, { strength: 0.074, radius: 0.4, threshold: 1.183 });
  const backdrop = load('velour');
  backdrop.position.z = -9.29;
  scene.add(backdrop);
  for (const cloth of meshes(backdrop)) {
    cloth.castShadow = cloth.receiveShadow = false;
    const { map } = cloth.material as T.MeshStandardMaterial;
    cloth.material = new T.MeshBasicMaterial({ map, color: new T.Color(0.854, 0.854, 0.854) });
  }
  const key = new T.DirectionalLight(0xffdda8, 1.174);
  key.position.set(-51, 120, 109);
  const spot = lightTable(stage, view, back, { depth: -12.81, intensity: 0.178 }, key, 0.294);
  spot(0xffedca, 1.31, v(51, 43, 56), v(18, 17, 26), 0.694, 137, 0.812);
  spot(0xffc973, 2.54, v(-15, 52, -17), v(0, 19, 18), 0.974, 116, 0.716);
  spot(0xbee6ff, 0.824, v(-40, 38, 65), v(-26, 12, 14), 0.684, 96, 0.783);
  spot(0xffb661, 1.207, v(-63, 38, 37), v(-32, 14, 17), 0.677, 91, 0.807);
}
