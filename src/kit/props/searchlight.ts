import * as THREE from 'three';
import { direction, mirrorNormal } from '../../sim/beam';
import type { Vec3 } from '../../sim/light';
import { canvasTexture } from '../assets';
import type { Stage } from '../stage';
import { fitLamp } from './lamp';
import { contactShadow, glowTexture } from './track';
import { box, brass, glow, group, hoop, oval, put, spool, trim } from './workshop';

const white = 0xffedbc, red = 0xaa211c;
const xyz = ({ x, y, z }: Vec3) => new THREE.Vector3(x, y, z);

/** A feathered cross section through the dust, facing the camera. The same
 * endpoints drive the spot; its shadow map handles real objects in the way. */
function shaft(parent: THREE.Group, origin: Vec3, startRadius: number, endRadius: number) {
  const map = canvasTexture(128, 128, k => {
    const g = k.createLinearGradient(0, 0, 128, 0);
    for (const [stop, alpha] of [[0, 0], [.17, .27], [.5, .84], [.83, .27], [1, 0]]) g.addColorStop(stop, 'rgba(255,255,255,' + alpha + ')');
    k.fillStyle = g;
    for (let i = 0; i < 128; i++) {
      k.globalAlpha = .36 + .64 * (1 - i / 128) ** .86;
      k.fillRect(0, i, 128, 1);
    }
  });
  const strip = new THREE.PlaneGeometry(1, 1).translate(0, -.5, 0);
  const pos = strip.getAttribute('position');
  for (let i = 0; i < 4; i++) pos.setX(i, pos.getX(i) * 2 * (i < 2 ? startRadius : endRadius));
  const dust = new THREE.Mesh(strip, new THREE.MeshBasicMaterial({ map, color: 0xffaa4a, transparent: true,
    depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending }));
  const grains = new Float32Array(38 * 3);
  const motes = new THREE.BufferGeometry();
  const coords = new THREE.BufferAttribute(grains, 3);
  motes.setAttribute('position', coords);
  const specks = new THREE.Points(motes, new THREE.PointsMaterial({
    color: 0xffe6ac, size: .15, transparent: true, opacity: .49, depthWrite: false,
    blending: THREE.AdditiveBlending,
  }));
  dust.add(specks);
  const light = new THREE.SpotLight(0xffc575, 0, 0, .2, .48, 0);
  light.position.copy(origin);
  parent.add(dust, light, light.target);
  const up = new THREE.Vector3(), right = new THREE.Vector3(), out = new THREE.Vector3(0, 0, 1);
  const frame = new THREE.Matrix4();
  function show(end: Vec3, strength: number, angle: number, time: number, skip = 0) {
    light.target.position.copy(end);
    light.angle = angle;
    light.intensity = strength;
    const length = up.subVectors(light.position, light.target.position).length();
    light.distance = length + 11;
    dust.visible = strength > 0;
    if (!dust.visible) return;
    up.normalize();
    right.crossVectors(up, out).normalize();
    frame.makeBasis(right, up, new THREE.Vector3().crossVectors(right, up));
    dust.quaternion.setFromRotationMatrix(frame);
    dust.position.copy(light.position).addScaledVector(up, -skip);
    dust.scale.y = Math.max(.1, length - skip);
    dust.material.opacity = Math.min(.64, strength / 11);
    for (let i = 0; i < coords.count; i++) {
      const u = (i * .618 + time * .094) % 1;
      const width = THREE.MathUtils.lerp(startRadius, endRadius, u);
      const x = Math.sin(i * 41 + time * .46) * Math.sin(i * 5.86) * width * .79;
      coords.setXYZ(i, x, -u, .28 * Math.sin(i * 5 + time));
    }
    coords.needsUpdate = true;
  }
  return { light, show };
}

export function searchlight(stage: Stage, parent: THREE.Group, origin: Vec3) {
  const stand = group(parent, origin.x, 0, origin.z);
  contactShadow(stand, 22, 17, 1);
  box(stand, red, 0, 1.6, 0, 13, 2.8, 9.4, .55);
  box(stand, brass, 0, 2.95, 0, 13, .3, 9.4, .15);
  for (const s of [-1, 1]) {
    box(stand, brass, s * 5.9, 1.65, 4.69, .52, 2.5, .18, .08);
    for (const y of [.82, 2.52]) oval(stand, trim, s * 5.9, y, 4.86, .16, .16, .08);
  }
  spool(stand, 0x33252a, 0, 3.7, 0, 4, 1.35, .85);
  spool(stand, brass, 0, 5.5, 0, 2, 3.7);
  for (const s of [-1, 1]) {
    box(stand, 0x693a20, 0, 5.5, s * 2.5, 2.85, 5.6, 1.5, .43);
    oval(stand, brass, 0, 7.67, s * 2.5, 1.5, 1.3, 1.2);
  }
  const mount = group(stand, -3.36, .06, 5);
  mount.scale.setScalar(2.05);
  const dummy = group(mount);
  box(dummy, 0x2c191a, 0, .7, 0, 2, 1.38, .5, .1);
  let rocker: THREE.Object3D = box(dummy, 0xfe3f1d, 0, .7, .35, 1.25, 1, .33, .16);
  const power = group(stand, -3.36, 1.5, 5.9);
  box(stand, 0x1f1919, 1.55, 1.54, 4.85, 4.24, 2.25, .5, .24);
  const bars = Array.from({ length: 4 }, (_, i) => box(stand, new THREE.MeshBasicMaterial(), .2 + i * .9, 1.54, 5.14, .66, 1.51, .18, .09));
  const pivot = group(stand, 0, origin.y, 0);
  const cart = group(pivot, 0, -4, -3.8);
  // The whole trolley turns on a cradle. Its wheels sit on the two brass rails.
  for (const side of [-1, 1]) {
    box(cart, brass, side * 1.77, .19, 3.91, .7, .32, 8.01, .09);
    box(cart, 0x5c2c23, 0, -.025, 3.91 + side * 2.71, 4.02, .32, .56, .07);
  }
  oval(cart, 0x744121, 0, -.09, 3.91, 1.74, .85, 1.74);
  pivot.scale.setScalar(1.69);
  const fallback = group(cart);
  spool(fallback, red, 0, 4, 3.92, 2.5, 7.45).rotation.x = Math.PI / 2;
  for (const z of [.2, 1, 6.7]) hoop(fallback, brass, 0, 4, z, 2.57, .17);
  const ring = group(pivot, 0, 3.92, .35);
  hoop(ring, brass, 0, 0, 0, 1.05, .24);
  spool(ring, brass, 0, -1.25, 0, .67, .68, .67);
  const lens = oval(cart, new THREE.MeshStandardMaterial({ color: 0x301c11, emissive: white }), 0, 4, -.025, 2.19, 2.19, .12);
  const shine = glow(cart, 0xffaa40, 0, 4, -.52, 7);
  shine.material.opacity = .42;
  const beam = shaft(parent, origin, 2.9, 6.8);
  const impact = group(parent);
  const patch = new THREE.Mesh(new THREE.PlaneGeometry(6.8, 6.1), new THREE.MeshBasicMaterial({
    map: glowTexture(), color: 0xffba50, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  }));
  patch.rotation.y = -Math.PI / 2;
  impact.add(patch);
  glow(impact, 0xffbf5b, -.22, 0, .13, 3.9).material.opacity = .68;
  const spot = beam.light;
  spot.castShadow = true;
  spot.shadow.mapSize.setScalar(Math.min(1024, stage.shadowSize));
  spot.shadow.camera.near = 3;
  spot.shadow.camera.far = 100;
  spot.shadow.bias = -.0009;
  spot.shadow.normalBias = .045;
  const screen = (node: THREE.Object3D) => {
    const p = node.getWorldPosition(new THREE.Vector3());
    return stage.toClient(p.x, p.y, p.z);
  };
  return {
    stand, handle: () => screen(ring), power: () => screen(power),
    dress: () => [
      stage.art.model('lamp').then(model => {
        if (!model) return;
        const { holder, radius } = fitLamp(model, 4);
        cart.add(holder);
        fallback.removeFromParent();
        lens.scale.x = lens.scale.y = radius * .93;
        stage.art.loaded.push('model:lamp');
      }),
      stage.art.mount('lamp-switch', mount, dummy, model => { rocker = model.getObjectByName('Rocker')!; }),
    ],
    aim(end: Vec3, on: boolean, charge: number, angle: number, time: number, blocked: boolean) {
      const d = direction(origin, end);
      pivot.rotation.set(Math.asin(d.y), Math.atan2(-d.x, -d.z), 0, 'YXZ');
      ring.rotation.y = -pivot.rotation.y;
      rocker.rotation.x = on ? -.226 : .226;
      (lens.material as THREE.MeshStandardMaterial).emissiveIntensity = on ? 3 : 0;
      shine.visible = on;
      bars.forEach((b, i) => (b.material as THREE.MeshBasicMaterial).color.setHex(
        i >= Math.ceil(charge * 4) ? 0x352924 : charge <= .25 ? 0xff4022 : 0xffce62));
      impact.visible = blocked;
      impact.position.set(end.x - .075, end.y, end.z);
      beam.show(end, on ? 7.3 : 0, angle, time, 6.27);
    },
  };
}

/** Front-silvered mirror with two physical stops. The normal changes, not the lamp. */
export function handMirror(parent: THREE.Group) {
  const disc = group(parent);
  const glass = new THREE.MeshStandardMaterial({ color: 0x93d7ef, metalness: .19, roughness: .12 });
  spool(disc, glass, 0, 0, 0, 3.35, .31).rotation.x = Math.PI / 2;
  hoop(disc, brass, 0, 0, .05, 3.47, .26);
  hoop(disc, trim, 0, 0, .19, 3.21, .09);
  const sheen = plaqueOnMirror();
  put(disc, sheen, 0, 0, .17);
  function plaqueOnMirror() {
    const k = canvasTexture(256, 256, ctx => {
      ctx.translate(128, 128); ctx.rotate(.61);
      ctx.beginPath(); ctx.arc(0, 0, 123, 0, Math.PI * 2); ctx.clip();
      ctx.fillStyle = '#f6ffff8c';
      for (const [x, w] of [[-75, 16], [-47, 44], [54, 8]]) ctx.fillRect(x, -130, w, 260);
    });
    return new THREE.Mesh(new THREE.PlaneGeometry(6.5, 6.5), new THREE.MeshStandardMaterial({ map: k, transparent: true, depthWrite: false }));
  }
  return disc;
}

export function turningMirror(parent: THREE.Group, source: Vec3, at: Vec3, height: number) {
  const stand = group(parent, at.x, at.y, at.z);
  spool(stand, brass, 0, -height / 2, 0, .32, height);
  spool(stand, brass, 0, -height + .22, 0, 2.4, .55, .64);
  const disc = handMirror(stand);
  const sparkle = glow(stand, 0xffdc8c, 0, 0, 1.8, 6);
  sparkle.material.opacity = .35;
  const reflected = shaft(parent, at, 1.9, 5);
  const normal = new THREE.Vector3(0, 0, 1);
  return (visible: boolean, lit: boolean, goal: Vec3, time: number) => {
    stand.visible = visible;
    disc.quaternion.setFromUnitVectors(normal, xyz(mirrorNormal(source, at, goal)));
    sparkle.visible = lit;
    reflected.show(goal, lit && visible ? 6 : 0, Math.atan2(4.8, xyz(at).distanceTo(goal)), time);
  };
}
