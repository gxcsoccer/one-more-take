import * as THREE from 'three';
import { canvasTexture } from '../assets';
import { hook, ticket, tint, type Stock } from './bathroom';
import { contactShadow } from './track';
import { box, brass, glow, group, plaque, put, spool } from './workshop';

export function thermometer(stock: Stock, world: THREE.Group) {
  const root = stock('probe'), bare = !root.children.length;
  world.add(root);
  const scale = hook(root, 'Scale', 0, 10.9), column = hook(scale, 'Column', -.884, 0, .459);
  if (bare) {
    spool(root, brass, 0, 5.32, 0, .16, 10.64);
    box(scale, 0xffffdc, 0, 6, 0, 3, 13.23, .52, .2);
    box(column, 0xd22b15, 0, 6, 0, .28, 12, .08);
    const map = canvasTexture(96, 520, ctx => {
      ctx.font = 'bold 27px system-ui';
      for (let n = 0; n <= 60; n++) {
        const y = 500 - n * 8;
        ctx.fillRect(2, y, n % 5 ? 10 : 22, 2);
        if (!(n % 10)) ctx.fillText(String(n), 33, y + 8);
      }
    });
    plaque(scale, .53, 6, .27, 2.01, 13, map);
  }
  const label = ticket(stock, hook(root, 'ReadDock', 0, 9.756), 1.053);
  const grip = group(scale, 0, 5.81), rack = group(world, 30, 0, 35.2);
  spool(rack, 0x144743, 0, .55, 0, 2.55, 1.1, .69);
  spool(rack, brass, 0, 1.32, 0, .59, 1.33);
  contactShadow(rack, 9, 8, 0);
  function show(at: THREE.Vector3 | null, reading: number, tagged = false, parked = false) {
    rack.visible = parked;
    root.visible = !!at || parked;
    if (at) root.position.copy(at);
    else root.position.copy(rack.position).y += 1.91;
    column.scale.y = reading / 60;
    scale.visible = !tagged;
    label(tagged ? reading : null);
  }
  return { root, grip, column, scale, rack, show };
}

export function stations(stock: Stock, world: THREE.Group) {
  const root = stock('heater'), bare = !root.children.length;
  world.add(root);
  root.position.set(-2.6, 0, 25);
  root.scale.setScalar(1.32);
  const pans = ['Window', 'Hotplate', 'Hearth'].map((key, i) => {
    const base = hook(root, key + 'Base', (i - 1) * 15.16);
    const pan = stock('pan');
    hook(base, 'PanSeat' + key, 0, 5.423).add(pan);
    contactShadow(base as THREE.Group, 18, 15, 0);
    if (!pan.children.length) {
      spool(pan, brass, 0, 1.3, 0, 4.6, 2.6);
      spool(pan, 0x3ebcbb, 0, 2.65, 0, 4.4, .1);
    }
    if (bare) {
      box(base, 0x114747, 0, 1.56, 0, 13, 3.12, 11, .17);
      spool(base, brass, 0, 4.25, 0, 4.5, 2.33);
      if (!i) box(base, 0xa2d6ed, 0, 11.2, -5.37, 12.67, 14.07, .52);
    }
    const dock = hook(base, 'ReadDock' + key, 0, 1.58, 5.69);
    const label = ticket(stock, dock, 1.02);
    const dip = hook(pan, 'DipPoint', 0, .534);
    return { base, pan, dip, dock, label };
  });
  const sun = hook(root, 'Sun'), element = hook(root, 'Element'), fire = hook(root, 'Flames');
  const sky = tint(hook(root, 'Sky'), 'sapphire', 0x207b9a);
  const ring = tint(element, 'fullred', 0xff581a);
  const shine = glow(sun, 0xffda58, 0, 0, .6, 9.3);
  const warmth = pans.map(({ base }, i) =>
    put(base, new THREE.PointLight(i ? 0xff6323 : 0xffda79, 0, 11, 1.62), 0, i ? 4.3 : 12, i ? 2.85 : -3.6));
  function heat(i: number, t: number) {
    warmth.forEach((light, j) => { light.intensity = i !== j ? 0 : j === 0 ? 82 : 28 + 7 * Math.sin(t * 18); });
    sky.color.setHex(i === 0 ? 0x229dba : 0x244150);
    sun.visible = i === 0;
    shine.material.opacity = .58;
    fire.visible = i === 2;
    fire.scale.y = .94 + .07 * Math.sin(19 * t);
    ring.color.setHex(i === 1 ? 0xff5929 : 0x4e3229);
    ring.emissive.setHex(i === 1 ? 0xff4721 : 0);
    ring.emissiveIntensity = 1.63;
    hook(root, 'Switch').rotation.z = i === 1 ? .8 : -.5;
  }
  return { root, pans, heat };
}
