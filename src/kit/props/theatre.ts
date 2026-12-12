import * as THREE from 'three';
import { canvasTexture } from '../assets';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { Stage } from '../stage';
import { box, brass, group, put, spool } from './workshop';
import { contactShadow } from './track';
import { fixToPin, type Insert } from './stencils';
import { pin } from './projector';

export function theatre(world: THREE.Group, background?: THREE.Group, panel?: THREE.Group) {
  const wings = background ?? group(world);
  world.add(wings);
  wings.position.x = 4.83;
  const alcove = wings.getObjectByName('ExitAlcove');
  if (alcove) alcove.visible = false;
  if (!background) {
    for (let i = -12; i <= 12; i++) spool(wings, i % 2 ? 0x164659 : 0x134455, 3.73 * i, 34.8, 3.52, 2.16, 14.3);
    for (const s of [-1, 1]) box(wings, 0x18616b, s * 40, 18, 2, 8, 36, 7, 1.6);
  }
  box(wings, new THREE.MeshBasicMaterial({ color: 0x0b0a10, toneMapped: false }), 0, 21, -1.29, 315, 130, .85);
  const screen = panel ?? group(world);
  world.add(screen);
  if (!panel) {
    box(screen, 0xfff0cb, 0, 13.04, -.04, 36.8, 23, .08);
    for (const s of [-1, 1]) {
      box(screen, 0x602f1b, 18.79 * s, 13.04, 0, .95, 24.3, .95, .14);
      box(screen, 0x602f1b, 0, 13.04 + s * 11.85, 0, 39, .85, .84, .12);
      box(screen, 0x552916, 15 * s, .56, 0, 6, 1.12, 4.9, .19);
    }
    group(screen, 0, 13.04).name = 'ScreenFace';
  }
  screen.traverse(o => { if (o instanceof THREE.Mesh) o.receiveShadow = true; });
  contactShadow(screen, 48, 9, 0);
  return screen;
}

/** Two soft-box reflections and a polished edge on the display sample.
 * Follow the stock's own outline, leaving the grain of the table visible.
 * Nothing is added to the plate on the optical axis. */
function gloss(slot: THREE.Group, sample: Insert) {
  const points = sample.outlineXY.map(([x, y]) => new THREE.Vector2(x, y));
  const face = new THREE.ShapeGeometry(new THREE.Shape(points));
  const uv = face.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 2.6 + .5, uv.getY(i) / 1.2 + .5);
  const map = canvasTexture(256, 128, ctx => {
    const g = ctx.createLinearGradient(0, 0, 241, 106);
    for (const [u, a] of [[0, .08], [.27, .05], [.274, .51], [.366, .39], [.37, .06],
      [.41, .06], [.415, .38], [.44, .32], [.445, .04], [.72, .09], [1, .23]]) {
      g.addColorStop(u, 'rgba(174,233,255,' + a + ')');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 128);
  });
  const shine = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false });
  const z = sample.depthCm / 2 + .002;
  put(slot, new THREE.Mesh(face, shine), 0, 0, z).renderOrder = 1;
  const edge = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(p.x, p.y, z)), true);
  const rim = new THREE.MeshBasicMaterial({ color: 0xb5f1ff, transparent: true, opacity: .91, depthWrite: false });
  slot.add(new THREE.Mesh(new THREE.TubeGeometry(edge, 96, .021, 6, true), rim));
}

export function rack(world: THREE.Group, stock: Insert[], tray = group(world)) {
  world.add(tray);
  const bare = !tray.children.length;
  if (bare) box(tray, 0x66311b, 0, .42, 0, 22.4, .84, 3.76, .19);
  const slots = stock.map((item, i) => {
    const x = (i - 1) * 7.283;
    if (bare) box(tray, brass, x, .98, 0, 1.83, 1.01, .8, .15);
    const seat = pin(tray, 'SeatPin' + (i + 1), x, 2.297, 0);
    const slot = fixToPin(seat, item, false, 2.28);
    if (item.lightPass === 1) gloss(slot, item);
    return slot;
  });
  contactShadow(tray, 30, 9, 0);
  put(tray, new THREE.PointLight(0xffc68d, 90, 15, 1.7), 2.94, 4.21, -2.1);
  return { tray, slots };
}

/** Confine the practical lights to the set dressing. The camera sees the
 * front of the screen, so a lamp behind it can rim the curtain and case. */
export function footlights(stage: Stage, world: THREE.Group, screen: THREE.Group) {
  stage.grade(0xc39a75, .722, 1.085, { strength: .08, radius: .4, threshold: 1.057 });
  stage.warmth = 1;
  stage.fill(0);
  stage.scene.background = new THREE.Color(0x060706);
  const room = new RoomEnvironment(), generator = new THREE.PMREMGenerator(stage.renderer);
  const sky = generator.fromScene(room, .04).texture;
  generator.dispose();
  room.dispose();
  stage.scene.environment = sky;
  stage.scene.environmentIntensity = .00029;
  // A soft brass reflection on the equipment. The paper stage has only
  // the light from the aperture, including in a close-up of the eyes.
  const polished = new Map<THREE.Material, THREE.MeshStandardMaterial>();
  for (const item of world.children) if (item !== screen) item.traverse(m => {
    if (!(m instanceof THREE.Mesh) || !(m.material instanceof THREE.MeshStandardMaterial)) return;
    if (!m.material.transparent && !m.layers.isEnabled(2)) {
      m.castShadow = true;
      m.receiveShadow = true;
    }
    if (!polished.has(m.material)) {
      const metal = m.material.clone();
      metal.envMap = sky;
      metal.envMapIntensity = .242;
      polished.set(m.material, metal);
    }
    m.material = polished.get(m.material)!;
  });
  world.add(new THREE.HemisphereLight(0x8cbae0, 0x3a2c24, .00048));
  const rim = put(world, new THREE.DirectionalLight(0xffab79, .875), 93, 157, -76);
  put(world, rim.target, 0, 14, 18);
  const wash = (position: number[], aim: number[], intensity: number, radius: number, angle: number, color: number, soft = 0) => {
    const l = new THREE.SpotLight(color, intensity, radius, angle, .69, 0);
    l.position.fromArray(position);
    l.target.position.fromArray(aim);
    if (soft) {
      l.castShadow = true;
      l.shadow.mapSize.setScalar(Math.min(stage.shadowSize, 1024));
      l.shadow.camera.near = 1;
      l.shadow.camera.far = radius;
      l.shadow.bias = -.00031;
      l.shadow.normalBias = .013;
      l.shadow.radius = soft;
      l.shadow.camera.layers.enable(1);
    }
    world.add(l, l.target);
  };
  wash([4, 29, 54], [-7, 9, 26], 2.234, 44, .578, 0xffdbac, 4);
  wash([46, 13, 59], [39, 1, 42], 2.59, 36, 1.046, 0xffecc6, 4.61);
  wash([12, 16, 31], [6, 3.7, 19.6], 2.137, 24.53, .734, 0xffdcaa);
  wash([2, 16, 25], [0, 49, -4], 3.85, 75, 1, 0xa1c4ed);
  wash([-25, 18, 13], [-8, 17, 33], .92, 48, .59, 0xffab65);
  put(world, new THREE.PointLight(0xffdcad, 29, 22.5, 1.24), 24.12, 13.77, 54.64);
  put(world, new THREE.PointLight(0xffd491, 30, 14.26, 1.26), 9.74, 5.565, 25.844);
  put(world, new THREE.PointLight(0xf9b958, 31, 16.5, 1.63), 1.41, 9.2, 36.63);
}
