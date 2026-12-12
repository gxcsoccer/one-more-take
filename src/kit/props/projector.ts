import * as THREE from 'three';
import { canvasTexture } from '../assets';
import type { Stage } from '../stage';
import { fitLamp } from './lamp';
import { contactShadow } from './track';
import { box, brass, glow, group, hoop, oval, put, spool } from './workshop';

type Fetch = (key: string) => THREE.Group | undefined;
export function pin(node: THREE.Group, name: string, x = 0, y = 0, z = 0) {
  return node.getObjectByName(name) ?? group(node, x, y, z);
}

/** Light, flight case and the small, baffled opening share a single axis.
 * The aperture's pin positions the source used by the renderer. */
export function projector(stage: Stage, world: THREE.Group, get: Fetch) {
  const carriage = group(world);
  const trunk = get('case') ?? group(carriage);
  if (!trunk.children.length) {
    box(trunk, 0x114743, 0, 3.821, 0, 13.18, 7.642, 17.42, .49);
    for (const y of [.21, 5.93, 7.47]) box(trunk, brass, 0, y, 0, 13.26, .27, 17.48);
  }
  carriage.add(trunk);
  contactShadow(carriage, 26, 20, 0);
  const deck = pin(trunk, 'LampDeck', 0, 7.642);
  const cart = group(deck, 0, -.672, -7.20192);
  cart.scale.setScalar(1.92);
  const model = get('lamp');
  if (model) cart.add(fitLamp(model, 4).holder);
  else {
    spool(cart, 0x9a281f, 0, 4, 3.6, 2.23, 7.2).rotation.x = Math.PI / 2;
    for (const z of [0, 6.68]) hoop(cart, brass, 0, 4, z, 2.29, .14);
    box(cart, 0x951611, 0, 1.42, 3.75, 5.78, 1, 7.53, .22);
    for (const x of [-2.6, 2.6]) for (const z of [.8, 6.7]) spool(cart, brass, x, 1.19, z, .84, .5).rotation.z = Math.PI / 2;
  }
  const hood = get('aperture') ?? group(cart);
  cart.add(hood);
  hood.position.set(0, 1.939, -.157);
  hood.rotation.y = Math.PI;
  if (!hood.children.length) {
    const plate = new THREE.RingGeometry(.249, 2.061, 48);
    put(hood, new THREE.Mesh(plate, brass), 0, 2.061, 0);
  }
  const aperture = pin(hood, 'PointSource', 0, 2.061, .216);
  const disc = put(aperture, new THREE.Mesh(new THREE.CircleGeometry(.231, 32),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 4, 2) })), 0, 0, .012);
  const flare = glow(hood, 0xffb654, 0, 2.061, .32, 2.74);
  const spot = put(world, new THREE.SpotLight(0xffd191, 0, 0, .68, .635, 0), 0, 0, 0);
  world.add(spot.target);
  spot.castShadow = true;
  spot.shadow.mapSize.setScalar(stage.shadowSize);
  spot.shadow.camera.near = .363;
  spot.shadow.camera.far = 137;
  spot.shadow.bias = -.00011;
  spot.shadow.radius = 2.05;

  const haze = canvasTexture(256, 128, c => {
    const g = c.createLinearGradient(0, 0, 0, 128);
    for (let i = 0; i <= 32; i++) {
      const alpha = Math.pow(Math.sin(i * Math.PI / 32), 1.84) * .41;
      g.addColorStop(i / 32, 'rgba(255,204,122,' + alpha + ')');
    }
    c.fillStyle = g;
    for (let i = 0; i < 256; i++) {
      c.globalAlpha = Math.min(1, (256 - i) / 62);
      c.fillRect(i, 0, 1, 128);
    }
  });
  const film = new THREE.PlaneGeometry(1, 1);
  const vertices = film.attributes.position;
  for (let i = 0; i < 4; i++) vertices.setXY(i, i % 2, (i < 2 ? 1 : -1) * (i % 2 ? 3.77 : .32));
  const beam = put(world, new THREE.Mesh(film, new THREE.MeshBasicMaterial({ transparent: true,
    opacity: .62, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false, map: haze })), 0, 0, 0);
  const centre = group(cart, 0, 4, 3.64);
  const zero = new THREE.Vector3();
  const glowLamp = put(world, new THREE.PointLight(0xffa448, 0, 7.33, 1.74), 0, 0, 0);
  return {
    carriage, spot, aperture, centre,
    aim(source: THREE.Vector3, target: THREE.Vector3, pass: number, power: number) {
      const dir = new THREE.Vector3().subVectors(target, source);
      carriage.rotation.y = Math.atan2(-dir.x, -dir.z);
      carriage.position.set(0, 0, 0);
      aperture.getWorldPosition(zero);
      carriage.position.subVectors(source, zero);
      aperture.getWorldPosition(spot.position);
      spot.target.position.copy(target);
      glowLamp.intensity = 22.7 * power;
      glowLamp.position.copy(source).addScaledVector(dir, 1.096 / dir.length());
      spot.shadow.intensity = 1 - pass;
      spot.intensity = 5.316 * power;
      disc.visible = beam.visible = power > 0;
      flare.material.opacity = .43 * power;
      beam.material.opacity = .62 * power;
      beam.position.copy(spot.position);
      beam.rotation.y = Math.atan2(-dir.z, dir.x);
      beam.scale.x = Math.min(14.4, dir.length() * .61);
    },
  };
}

export function trolley(parent: THREE.Group, get: Fetch, heading: number, screen: number) {
  const track = get('rail') ?? group(parent);
  const base = get('trolley') ?? group(parent);
  parent.add(track);
  track.rotation.y = heading;
  if (!track.children.length) for (const s of [-1, 1]) box(track, brass, s * 1.774, .17, 0, .45, .34, 15, .11);
  const mid = pin(track, 'RailMiddle', 0, .34);
  mid.add(base);
  const fallback = !base.children.length;
  const rollers = ['LN', 'LP', 'RN', 'RP'].map((k, i) => {
    const node = pin(base, 'Roller' + k, i < 2 ? -1.774 : 1.774, .44, i % 2 ? .967 : -.967);
    if (fallback) spool(node, brass, 0, 0, 0, .44, .62).rotation.z = Math.PI / 2;
    return node;
  });
  const handle = pin(base, 'Dial', 3.219, 1.327, 0);
  const sleeve = pin(base, 'PostYaw');
  sleeve.rotation.y = screen - heading;
  const pivot = pin(base, 'CutoutPivot', 0, 14.31);
  if (fallback) {
    sleeve.add(pivot);
    spool(base, 0xb12f1d, 0, 1.23, 0, 2.2, 1.58);
    spool(sleeve, new THREE.MeshStandardMaterial({ transparent: true, opacity: .44, color: 0xfaf5ee, depthWrite: false }), 0, 7.83, 0, .136, 12.95);
    spool(handle, brass, -.6, 0, 0, 1.08, 1.64).rotation.z = Math.PI / 2;
    oval(handle, 0xde4c27, .27, .44, 0, .15, .16, .16);
  }
  contactShadow(base, 8, 7, 0);
  return {
    base, track, pivot, rollers, handle,
    move(z: number, angle: number) {
      base.position.z = z;
      handle.rotation.x = angle;
      pivot.rotation.z = angle;
      for (const wheel of rollers) wheel.rotation.x = z / .44;
    },
  };
}
