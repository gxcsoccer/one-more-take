import * as T from 'three';
import { meshes } from '../../kit/assets';
import type { Stage } from '../../kit/stage';
import { node as part, print, prop, v } from '../../kit/props/tabletop';
import { point, between } from '../../kit/props/rig';
import { lightTable } from '../../kit/props/table-lights';
export { part, v };
import { group } from '../../kit/props/workshop';
import { contactShadow } from '../../kit/props/track';

const keys = [
  'air-bag',
  'arch',
  'bridge',
  'cab',
  'cap',
  'clock',
  'copper-boot',
  'divider',
  'fill',
  'gauge',
  'high-small',
  'high-large',
  'low-small',
  'letter',
  'ticket',
  'jet',
  'jug',
  'limit',
  'locker',
  'lorry',
  'low-large',
  'press',
  'rear-tyre',
  'red-boot',
  'road',
  'runner',
  'scale',
  'scarf',
  'shutter',
  'slide',
  'slip',
  'splash',
  'tyre',
  'water',
  'blackout-stage',
] as const;
type Key = (typeof keys)[number];
export const world = (o: T.Object3D, key?: string) => point(key ? part(o, key) : o);
export const pos = (o: T.Object3D, key: string) => between(o, part(o, key));
export const ground = (root: T.Object3D, x: number, z: number, w: number, d: number) => {
  const foot = group(root, x, 0, z);
  contactShadow(foot, w, d, 0);
  return foot;
};

export async function stock(stage: Stage) {
  const library = {} as Record<Key, T.Group>;
  await Promise.all(
    keys.map(async (key) => {
      const name = key === 'blackout-stage' ? key : 'van-' + key;
      const model = await stage.art.model(name);
      if (!model) throw Error('Missing ' + name);
      stage.art.loaded.push('model:' + name);
      for (const m of meshes(model)) {
        const mat = m.material as T.MeshStandardMaterial;
        const clear = /glass|water|edge08|pool08|aqua08|meniscus/i.test(mat.name) || mat.transparent;
        m.castShadow = m.receiveShadow = !clear;
        if (clear) {
          if (key === 'jug' && /glass/i.test(mat.name)) {
            mat.envMapIntensity = 0.28;
            mat.roughness = 0.35;
          }
          mat.depthWrite = false;
          m.renderOrder =
            key === 'water' || key === 'fill' ? (m.name === 'Meniscus' || m.name === 'Surface' ? 3 : 2) : 5;
        }
      }
      library[key] = model;
    })
  );
  // Pins are authored inside each GLB. Only the parent moves and rotates.
  return function hang(parent: T.Object3D, id: Key, pin?: string, at = v()) {
    const o = group(parent, at.x, at.y, at.z);
    o.name = 'mount-' + id;
    const mesh = library[id].clone();
    if (pin) prop(o, mesh, pin, v());
    else o.add(mesh);
    return o;
  };
}
export type Hang = Awaited<ReturnType<typeof stock>>;

export function lettering(root: T.Object3D, name: string, first: string, ink = '#250f0d') {
  const face = part(root, name) as T.Mesh;
  const h = 236,
    w = Math.round((h * face.userData.width) / face.userData.height);
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const map = print(face, canvas);
  (face.material as T.MeshBasicMaterial).alphaTest = 0.33;
  let previous = '';
  function write(str: string) {
    if (previous === str) return;
    previous = str;
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = ink;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 ' + Math.round(h * 0.9) + 'px "Arial Rounded MT Bold", Arial, sans-serif';
    ctx.fillText(str, w / 2, h * 0.55, w * 0.974);
    map.needsUpdate = true;
  }
  write(first);
  return write;
}

export function light(stage: Stage, camera: Parameters<typeof lightTable>[1], back: T.Group) {
  const key = new T.DirectionalLight(0xffdda8, 1.162);
  key.position.set(27, 94, 101);
  const spot = lightTable(stage, camera, back, { depth: -12.64, intensity: 0.186 }, key, 0.27);
  // At eye height the lens is only 50 cm from the cylinder.
  stage.camera.near = 2.12;
  stage.grade(0x8d714e, 0.281, 1.046, { strength: 0.073, radius: 0.4, threshold: 1.212 });
  for (const [colour, intensity, x, y, z, u, a, b, angle, distance, p] of [
    [0xffedca, 1.31, 51, 43, 56, 18, 17, 26, 0.694, 137, 0.812],
    [0xffc973, 2.54, -15, 52, -17, 0, 19, 18, 0.974, 116, 0.716],
    [0xbee6ff, 0.824, -40, 38, 65, -26, 12, 14, 0.684, 96, 0.783],
    [0xffb661, 1.207, -63, 38, 37, -32, 14, 17, 0.677, 91, 0.807],
  ]) {
    spot(colour, intensity, v(x, y, z), v(u, a, b), angle, distance, p);
  }
}

export function scenery(root: T.Object3D, hang: Hang) {
  const stage = hang(root, 'blackout-stage', undefined, v(0.7, 0, -12.64));
  const skyline = hang(root, 'bridge', 'Wall', v(0, 0, -9.29));
  for (const m of meshes(skyline)) {
    m.castShadow = m.receiveShadow = false;
    if (m.name === 'Sky')
      m.material = new T.MeshBasicMaterial({
        map: (m.material as T.MeshStandardMaterial).map,
        color: new T.Color(1.114, 1.114, 1.114),
      });
  }
  return { stage, skyline };
}
