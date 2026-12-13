import * as THREE from 'three';
import type { Stage } from '../stage';
import { canvasTexture } from '../assets';
import { standIn } from './iceStandins';
import { hook, stockroom, studioLight } from './rig';
import { box, group, put } from './workshop';

export type Stock = (name: string) => THREE.Group;

const props = ['carriage', 'tray', 'queen', 'cloche', 'veil', 'crown', 'puddle', 'stamp', 'brake',
  'console', 'liner-steel', 'liner-wood', 'liner-rubber', 'liner-air', 'liner-plastic', 'station',
  'platform', 'palace', 'signal', 'rail', 'latch', 'relay'];

export async function palace(stage: Stage) {
  const get = await stockroom(stage, ['blackout-stage', ...props.map(k => 'ice-' + k)]);
  const stock: Stock = name => {
    const prop = get('ice-' + name);
    return prop.children.length ? prop : standIn(name);
  };
  const set = group(stage.scene), wings = put(set, get('blackout-stage'), 0, 0, -10.46);
  hook(wings, 'ExitAlcove').visible = false;
  for (const sign of [-1, 1]) {
    const wing = hook(wings, 'TealCurtains').clone();
    wing.position.x += sign * 88.1;
    wing.position.z -= 1.57;
    wing.traverse(o => { if (o instanceof THREE.Mesh) o.castShadow = false; });
    wings.add(wing);
  }
  box(set, new THREE.MeshBasicMaterial({ color: 0x060706 }), 0, 31, -13.15, 320, 130, .85);
  const carpet = hook(put(set, stock('palace'), 0, 0, -7.97), 'RedCarpet');
  carpet.visible = false;
  studioLight(stage, .156);
  stage.grade(0x99734d, .307, 1.064, { strength: .082, radius: .4, threshold: 1.26 });
  set.add(new THREE.HemisphereLight(0x8cbae0, 0x3a2c24, .213));
  const sun = put(set, new THREE.DirectionalLight(0xffcca0, .927), -60, 119, 89);
  put(set, sun.target, 0, 14, 18);
  sun.castShadow = true;
  sun.shadow.mapSize.setScalar(stage.shadowSize);
  Object.assign(sun.shadow.camera, { left: -62, right: 62, top: 50, bottom: -50, near: 4, far: 325 });
  sun.shadow.camera.updateProjectionMatrix();
  Object.assign(sun.shadow, { bias: -.000082, normalBias: .037, radius: 2.921 });
  for (const [x, y, z, a, b, c, rgb, strength, dist, angle, softness] of [
    [45, 56, 31, 0, 19, 14, 0xcef5ff, 1.73, 135, .468, .79],
    [-24, 48, -10, 0, 20, 14, 0xffcf83, 2.313, 115, .674, .853],
    [29, 42, 2, 12, 18, 14, 0xffb05a, 2.392, 77, .77, .825],
    [-26, 31, 2, -19, 13, 14, 0xffc06b, 1.346, 64, .73, .85],
    [-16, 47, 76, 0, 4, 35, 0xffe4c2, 1.188, 132, .748, .862],
  ]) {
    const light = put(set, new THREE.SpotLight(rgb, strength, dist, angle, softness, 0), x, y, z);
    put(set, light.target, a, b, c);
  }
  return { stock, carpet };
}

/** One canvas per enamel sign. Repaint only when the visible integer changes. */
export function thermometer(prop: THREE.Group, name = 'TrayReadout') {
  const sign = hook(prop, name);
  const { width = 7.922, height = 3.114 } = sign.userData;
  const w = 384, h = Math.round(w * height / width);
  const tex = canvasTexture(w, h, () => {});
  const ink = new THREE.MeshBasicMaterial({ map: tex, toneMapped: false });
  if (sign instanceof THREE.Mesh) sign.material = ink;
  else box(sign, ink, 0, 0, 0, width, height, .06);
  const ctx = tex.image.getContext('2d')!;
  let prev: number | undefined;
  return (tray?: number) => {
    sign.visible = tray !== undefined;
    if (tray === undefined || prev === Math.round(tray)) return;
    prev = Math.round(tray);
    ctx.fillStyle = '#fff1cd';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#1a0c09';
    ctx.textAlign = 'center';
    ctx.font = '900 ' + Math.round(h * .92) + 'px system-ui,sans-serif';
    ctx.fillText(prev + '°C', w / 2, h * .83, w * .94);
    tex.needsUpdate = true;
  };
}

export function tally(prop: THREE.Object3D, index: number) {
  hook(prop, 'One').visible = index === 0;
  hook(prop, 'Two').visible = index === 1;
}

export function glass(prop: THREE.Group, order: number) {
  prop.traverse(o => {
    if (!(o instanceof THREE.Mesh) || !o.material.transparent) return;
    o.material = o.material.clone();
    o.material.depthWrite = o.castShadow = false;
    o.renderOrder = order;
  });
}
