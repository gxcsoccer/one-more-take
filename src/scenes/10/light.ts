import * as T from 'three';
import type { Stage } from '../../kit/stage';
import { meshes } from '../../kit/assets';
import { studioLight } from '../../kit/props/rig';
import { type Load, v, node } from './props';

// Shift the lens vertically without tilting the face of the cut-away.
export const view = (aspect: number) => ({
  pos: v(0, 72, 232),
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
  studioLight(stage, 0.178);
  stage.backdrop.visible = false;
  stage.grade(0x9c6845, 0.283, 1.046, { strength: 0.074, radius: 0.4, threshold: 1.183 });
  back.position.z = -12.81;
  scene.add(back);
  node(back, 'ExitAlcove').visible = false;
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
  key.target.position.set(0, 14, 18);
  key.castShadow = true;
  Object.assign(key.shadow.camera, { left: -62, right: 62, top: 50, bottom: -50, near: 4, far: 325 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.setScalar(stage.shadowSize);
  Object.assign(key.shadow, { bias: -0.000082, normalBias: 0.029, radius: 4 });
  scene.add(new T.HemisphereLight(0x8cbae0, 0x3a2c24, 0.294), key, key.target);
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
  spot(0xffedca, 1.31, v(51, 43, 56), v(18, 17, 26), 0.694, 137, 0.812);
  spot(0xffc973, 2.54, v(-15, 52, -17), v(0, 19, 18), 0.974, 116, 0.716);
  spot(0xbee6ff, 0.824, v(-40, 38, 65), v(-26, 12, 14), 0.684, 96, 0.783);
  spot(0xffb661, 1.207, v(-63, 38, 37), v(-32, 14, 17), 0.677, 91, 0.807);
}
