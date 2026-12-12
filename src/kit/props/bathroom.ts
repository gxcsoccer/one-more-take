import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { canvasTexture } from '../assets';
import type { Stage } from '../stage';
import { box, brass, group, plaque, put, spool } from './workshop';

const parts = ['tub', 'gauge', 'towel', 'ticket', 'probe', 'stand', 'kettle', 'bucket', 'pitcher', 'cup',
  'trunk', 'cap', 'valet', 'lather', 'patience', 'heater', 'pan'] as const;
export type Stock = (key: typeof parts[number]) => THREE.Group;
export const point = (o: THREE.Object3D) => o.getWorldPosition(new THREE.Vector3());
export const between = (parent: THREE.Object3D, o: THREE.Object3D) => parent.worldToLocal(point(o));
export function hook(parent: THREE.Object3D, name: string, x = 0, y = 0, z = 0): THREE.Object3D {
  const matched = parent.getObjectByName(name);
  if (matched) return matched;
  const fallback = group(parent, x, y, z);
  fallback.name = name;
  return fallback;
}
export function mount(socket: THREE.Object3D, prop: THREE.Group, pin: string, scale = 1) {
  socket.add(prop);
  prop.scale.setScalar(scale);
  prop.position.sub(between(socket, hook(prop, pin)));
  return prop;
}
export function tint(node: THREE.Object3D, name: string, colour: number) {
  const m = new THREE.MeshStandardMaterial({ color: colour });
  node.traverse(o => {
    if (o instanceof THREE.Mesh && o.material.name === name) {
      m.copy(o.material);
      m.color.setHex(colour);
      o.material = m;
    }
  });
  return m;
}

export async function bathroom(stage: Stage): Promise<Stock> {
  const world = group(stage.scene), models = new Map<string, THREE.Group>();
  async function load(key: string) {
    const m = await stage.art.model(key);
    if (!m) return;
    m.traverse(o => {
      if (o instanceof THREE.Mesh) o.castShadow = o.receiveShadow = true;
    });
    models.set(key, m);
    stage.art.loaded.push('model:' + key);
  }
  await Promise.allSettled([stage.dress(false), load('blackout-stage'), ...parts.map(k => load('bath-' + k))]);
  const wings = models.get('blackout-stage') ?? group(world);
  world.add(wings);
  wings.position.x = 2;
  if (!wings.children.length) {
    for (let i = -14; i <= 14; i++) spool(wings, i % 2 ? 0x154657 : 0x133955, i * 3.64, 32, 3, 2.2, 16);
  }
  hook(wings, 'ExitAlcove').visible = false;
  box(wings, new THREE.MeshBasicMaterial({ color: 0x060706 }), 0, 31, -1.29, 315, 130, .85);
  stage.fill(0);
  stage.grade(0xc39a75, .38, 1.046, { strength: .062, radius: .4, threshold: 1.382 });
  stage.warmth = 1;
  stage.scene.background = new THREE.Color(0x060706);
  const room = new RoomEnvironment(), pm = new THREE.PMREMGenerator(stage.renderer);
  stage.scene.environment = pm.fromScene(room, .04).texture;
  room.dispose();
  pm.dispose();
  stage.scene.environmentIntensity = .134;
  world.add(new THREE.HemisphereLight(0x8cbae0, 0x3a2c24, .263));
  const key = put(world, new THREE.DirectionalLight(0xffdaa2, 1.644), -56, 109, 73);
  put(world, key.target, 0, 14, 18);
  key.castShadow = true;
  key.shadow.mapSize.setScalar(stage.shadowSize);
  Object.assign(key.shadow.camera, { left: -62, right: 62, top: 50, bottom: -50, near: 4, far: 325 });
  key.shadow.camera.updateProjectionMatrix();
  Object.assign(key.shadow, { bias: -.000274, normalBias: .037, radius: 2.752 });
  for (const [x, y, z, a, b, c, colour, power, distance, angle, penumbra] of [
    [39, 44, 2, 12, 13, 22, 0xffb55a, 3.533, 87, .611, .84],
    [-6, 26, 43, -18, 18, 22, 0xffd09c, .688, 43, .782, .84],
    [8, 17, 24, 5, 46, -4, 0x8dcef7, 2.439, 77, .914, .84],
    [1, 27, 64, 7, 7, 30, 0xffce99, .631, 83, .921, .84],
  ]) {
    const spot = put(world, new THREE.SpotLight(colour, power, distance, angle, penumbra, 0), x, y, z);
    put(world, spot.target, a, b, c);
  }
  put(world, new THREE.PointLight(0xffac5d, 45, 28, 1.95), 16, 27, 8);
  return key => models.get('bath-' + key)?.clone() ?? new THREE.Group();
}

/** Bind the ink to the actual model anchor. Repaint only when a whole
 * degree changes. Nothing is painted in screen space on top of the towel. */
export function numerals(face: THREE.Object3D, ink = '#2b1611') {
  const { width = 5.56, height = 2.44 } = face.userData;
  const map = canvasTexture(384, 166, () => {});
  const ctx = map.image.getContext('2d')!;
  const plane = plaque(face, 0, 0, .008, width, height, map);
  plane.renderOrder = 2;
  let last = '';
  return (celsius: number | null) => {
    const text = celsius == null ? '' : Math.round(celsius) + '°C';
    if (last === text) return;
    last = text;
    ctx.clearRect(0, 0, 384, 166);
    ctx.fillStyle = ink;
    ctx.font = '950 155px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 192, 85, 382);
    map.needsUpdate = true;
  };
}
export function ticket(stock: Stock, socket: THREE.Object3D, scale = 1, slate = false) {
  const tag = stock('ticket');
  if (!tag.children.length) {
    box(tag, brass, 0, 0, 0, 6.82, 3.17, .28, .14);
    box(tag, 0xffedc1, 0, 0, .14, 6.43, 2.87, .13);
  }
  const face = hook(tag, 'Reading', 0, 0, .23);
  mount(socket, tag, 'TicketPivot', scale);
  if (slate) {
    tint(tag, 'ivorycoat', 0x10272b);
    socket.rotation.z = -.137;
  }
  const write = numerals(face, slate ? '#fff4d4' : undefined);
  return (value: number | null) => {
    tag.visible = value != null;
    write(value);
  };
}
