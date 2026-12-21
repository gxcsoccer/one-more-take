import * as T from 'three';
import type { Stage } from '../stage';
import { studioLight } from './rig';
import { node, v } from './tabletop';

export const tabletopView = (x: number, y: number, z: number) => (aspect: number) => ({
  pos: v(x, y, z),
  width: Math.max(83.2, 62.4 * aspect),
  height: Math.max(62.4, 83.2 / aspect),
  centreX: 0,
  centreY: 7.777,
});

export function lightTable(
  stage: Stage,
  view: ReturnType<typeof tabletopView>,
  back: T.Group,
  room: { depth: number; intensity: number },
  key: T.DirectionalLight,
  fill: number
) {
  const { scene, camera } = stage;
  camera.near = 100;
  camera.far = 1200;
  camera.layers.mask = 15;
  stage.reframe(view);
  studioLight(stage, room.intensity);
  stage.backdrop.visible = false;
  back.position.z = room.depth;
  scene.add(back);
  node(back, 'ExitAlcove').visible = false;
  key.target.position.set(0, 14, 18);
  key.castShadow = true;
  Object.assign(key.shadow.camera, { left: -62, right: 62, top: 50, bottom: -50, near: 4, far: 325 });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.mapSize.setScalar(stage.shadowSize);
  Object.assign(key.shadow, { bias: -0.000082, normalBias: 0.029, radius: 4 });
  scene.add(new T.HemisphereLight(0x8cbae0, 0x3a2c24, fill), key, key.target);
  return function spot(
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
  };
}
