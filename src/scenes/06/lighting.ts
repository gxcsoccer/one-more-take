import * as T from 'three';
import type { Stage } from '../../kit/stage';
import { meshes } from '../../kit/assets';
import { studioLight } from '../../kit/props/rig';
import { type Load, v, node, prop } from './props';

// Match the shifted lens of docs/art-prompts/scene06-hat-props.md.
// Widen the set on a phone without cropping the ice tray or either key.
export const view = (aspect: number) => ({
  pos: v(7, 80, 222),
  width: Math.max(83.2, 62.4 * aspect),
  height: Math.max(62.4, 83.2 / aspect),
  centreX: 0,
  centreY: 7.777,
});

export function light(stage: Stage, load: Load, back: T.Group) {
  const { scene, camera } = stage;
  camera.near = 100;
  camera.far = 1200;
  camera.layers.mask = 15;
  stage.reframe(view);
  studioLight(stage, 0.195);
  stage.backdrop.visible = false;
  stage.grade(0x9c724e, 0.281, 1.046, { strength: 0.093, radius: 0.4, threshold: 1.181 });
  back.position.z = -13.388;
  scene.add(back);
  node(back, 'ExitAlcove').visible = false;
  const stars = prop(scene, load('stars'), 'Wall', v(0, 0, -10.097));
  for (const part of meshes(stars)) part.castShadow = part.receiveShadow = false;
  for (const sky of meshes(node(stars, 'Sky'))) {
    const map = (sky.material as T.MeshStandardMaterial).map;
    sky.material = new T.MeshBasicMaterial({ map, color: new T.Color(1.24, 1.24, 1.24) });
  }
  const key = new T.DirectionalLight(0xffdda2, 1.187);
  key.position.set(-47, 127, 66);
  key.target.position.set(0, 14, 18);
  key.castShadow = true;
  Object.assign(key.shadow.camera, { left: -62, right: 62, top: 50, bottom: -50, near: 4, far: 325 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.setScalar(stage.shadowSize);
  Object.assign(key.shadow, { bias: -0.000082, normalBias: 0.029, radius: 4 });
  scene.add(new T.HemisphereLight(0x8cbae0, 0x3a2c24, 0.293), key, key.target);
  function spot(
    color: number,
    level: number,
    at: T.Vector3,
    aim: T.Vector3,
    angle: number,
    distance: number,
    edge: number
  ) {
    const lamp = new T.SpotLight(color, level, distance, angle, edge, 0);
    lamp.position.copy(at);
    lamp.target.position.copy(aim);
    scene.add(lamp, lamp.target);
    return lamp;
  }
  spot(0xffedc9, 1.173, v(47, 41, 56), v(21, 16, 18), 0.701, 134, 0.8);
  spot(0xffce63, 2.193, v(-17, 58, -17), v(4, 14, 17), 0.968, 123, 0.762);
  spot(0xc8dfff, 0.856, v(-38, 37, 61), v(-26, 12, 16), 0.677, 93, 0.72);
  spot(0xffb761, 1.347, v(-58, 37, 39), v(-31, 16, 16), 0.565, 86, 0.814);
  const follow = spot(0xffedbb, 0, v(19, 53, 27), v(29, 15, 16), 0.24, 76, 0.53);
  return { stars, follow };
}
