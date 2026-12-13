import * as THREE from 'three';
import { canvasTexture } from '../assets';
import { arrows, type Arrow, type Material, type Pair } from '../../sim/ice';
import { hook, mount, tint } from './rig';
import { glass, thermometer, type Stock } from './palace';
import { contactShadow } from './track';
import { box, brass, glow, group, oval, plaque, put, spool, trim } from './workshop';

export function enamel(parent: THREE.Object3D, w: number, h: number, hue: number) {
  const sign = group(parent);
  box(sign, brass, 0, 0, 0, w, h, .56, .21).castShadow = true;
  const face = new THREE.MeshStandardMaterial({ color: hue, roughness: .58 });
  box(sign, face, 0, 0, .23, w - .37, h - .37, .26, .12);
  for (const x of [-1, 1]) oval(sign, trim, (w / 2 - .59) * x, 0, .36, .15, .15, .11);
  const tex = canvasTexture(512, 160, () => {});
  const k = tex.image.getContext('2d')!;
  plaque(sign, 0, 0, .39, w - 1.68, h - .41, tex);
  let last = '';
  function write(text: string) {
    if (text === last) return;
    last = text;
    k.clearRect(0, 0, 512, 160);
    k.fillStyle = '#fff1ce';
    k.textAlign = 'center';
    const size = text.includes('·') && text.length > 8 ? 81 : 105;
    k.font = '850 ' + size + 'px system-ui, sans-serif';
    k.fillText(text, 256, 80 + .364 * size, 496);
    tex.needsUpdate = true;
  }
  return { sign, face, write };
}

/** The five runners share geometry, starting volume and surface decoration.
 * Their remaining volumes follow the simulation. Only the beaks float. */
export function runner(parent: THREE.Group, stock: Stock, material: Material) {
  const root = group(parent);
  root.add(stock('liner-' + material));
  const deck = group(root, 0, 3.16);
  const ice = group(deck), block = group(ice, 0, 4.03);
  const queen = stock('queen');
  const blue = tint(queen, 'blau', 0x54cafa);
  blue.opacity = .86;
  blue.roughness = .37;
  const cube = box(block, blue, 0, 0, 0, 8.06, 8.06, 8.06, 1.33);
  cube.castShadow = true;
  const wet = tint(queen, 'crystal', 0xa8ffff);
  box(block, wet, 0, 0, 0, 6.25, 6.16, 5.79, .83);
  const eyes = [-1, 1].map(sign => {
    const eye = group(block, sign * 1.91, .45, 3.98);
    oval(eye, 0x161629, 0, 0, 0, .56, .81, .28);
    oval(eye, 0xfffae6, .063, .24, .25, .17, .22, .071);
    oval(block, 0xff9889, sign * 2.64, -.43, 3.93, .46, .22, .082);
    return eye;
  });
  const bill = group(deck), orange = new THREE.MeshStandardMaterial({ color: 0xff870b, roughness: .34 });
  oval(bill, 0x7a2804, 0, -.12, 0, 1.13, .17, .75);
  oval(bill, orange, 0, .03, 0, 1.29, .31, .87);
  for (let i = 0; i < 12; i++) {
    const r = .06 + (i % 3) * .047;
    oval(block, wet, (i * 43 % 56 - 28) / 10, 3.83, (i * 11 % 55 - 22) / 10, r, r, r);
  }
  const pool = stock('puddle');
  deck.add(pool);
  hook(pool, 'LastChip').visible = false;
  glass(pool, 3);
  const shade = group(deck);
  contactShadow(shade, 14, 13, 0);
  const label = enamel(root, 12.32, 4.02, 0x06373b);
  label.sign.position.set(0, -2.84, 7.908);
  const pin = group(root, 0, 7.1, 0);
  function melt(fraction: number, time: number, mass = 1) {
    const r = Math.cbrt(Math.max(0, (1 - fraction) * mass));
    ice.visible = r > 0;
    ice.scale.setScalar(Math.max(.001, r));
    shade.scale.setScalar(r);
    for (const eye of eyes) eye.scale.y = Math.cos(time * 2.1) > .997 ? .13 : 1;
    bill.position.set(0, .29 + 3.08 * r, 4.38 - .86 * fraction);
    bill.rotation.z = fraction * .12 * Math.sin(time * 4);
    bill.rotation.x = fraction * .19;
    pool.visible = fraction > 0;
    pool.scale.set(.55 * Math.sqrt(fraction), .82, .83 * Math.sqrt(fraction));
  }
  return { root, label, pin, melt };
}

export function raceRail(parent: THREE.Group, stock: Stock) {
  const rail = group(parent, 0, 0, 17.1);
  contactShadow(rail, 110, 34, 0);
  const heat = new THREE.MeshStandardMaterial({ color: 0xb9320e, emissive: 0xff690f, roughness: .38 });
  box(rail, 0x802021, 0, 2.91, 0, 71.92, 5.82, 15, .47).castShadow = true;
  for (const y of [.54, 5.69]) box(rail, brass, 0, y, 0, 72.36, .58, 15.43, .21);
  box(rail, heat, 0, 6.32, 0, 72, .68, 14.93, .23);
  for (const s of [-1, 1]) for (let j = 0; j < 3; j++) {
    box(rail, heat, 0, 2 + j, s * 7.52, 71.6, .23, .16);
  }
  const flag = canvasTexture(256, 160, k => {
    for (let x = 0; x < 8; x++) for (let y = 0; y < 5; y++) {
      k.fillStyle = (x + y) % 2 ? '#15212b' : '#ffedd4';
      k.fillRect(x * 32, y * 32, 32, 32);
    }
  });
  for (const sign of [-1, 1]) {
    const post = group(rail, sign * 32.32, 6.6, -6.48);
    spool(post, brass, 0, 10.2, 0, .23, 20.4);
    oval(post, trim, 0, 20.7, 0, .65, .65, .65);
    plaque(post, -sign * 5.04, 16.53, 0, 10, 6.25, flag);
  }
  const sign = stock('station');
  rail.add(sign);
  sign.position.set(0, 5.42, 0);
  hook(sign, 'Tally').visible = hook(sign, 'Dew').visible = false;
  tint(sign, 'StationPaint', 0xbd1516);
  tint(sign, 'TubeMetal', 0xff8945);
  thermometer(sign, 'StationReadout')(38);
  const light = glow(rail, 0xff6405, 0, 6.34, 7.71, 96);
  light.scale.y = 7.26;
  return (rolling: boolean, t: number) => {
    light.visible = rolling;
    heat.emissiveIntensity = rolling ? 1.55 : .27;
    light.material.opacity = .57 + .17 * Math.sin(t * 11);
  };
}

function pointArrow(token: THREE.Object3D, arrow: Arrow | null) {
  const tip = hook(token, 'Arrow');
  tip.visible = !!arrow && arrow !== 'same';
  tip.rotation.z = arrow === 'down' ? Math.PI : 0;
  hook(token, 'Equal').visible = arrow === 'same';
}

export function relayTrays(parent: THREE.Group, stock: Stock, controls: boolean) {
  const sides = [-1, 1].map((sign, i) => {
    const tray = group(parent, 0, 0, 22.217);
    const stand = stock('relay');
    tray.add(stand);
    contactShadow(tray, 34, 19, 0);
    const token = hook(stand, 'Token');
    const read = thermometer(mount(hook(stand, 'Tray'), stock('tray'), 'Deck'));
    const buttons = (controls ? arrows : []).map((arrow, slot) => {
      const disc = put(parent, token.clone(), sign * 16.41 + (slot - 1) * 7.86, 2.63, 38.16);
      disc.scale.setScalar(.751);
      disc.rotation.x = -.84;
      pointArrow(disc, arrow);
      const rim = tint(disc, 'regalia', 0x0a544c);
      return { disc, arrow, rim, index: i };
    });
    return { tray, token, read, buttons, sign };
  });
  const clasp = group(parent);
  mount(clasp, stock('latch'), 'Trolley');
  const thumb = hook(clasp, 'Lock');
  function pose(readings: Pair<number>, arrows: Pair<Arrow | null>, lock: number) {
    sides.forEach(({ tray, token, read, buttons, sign }, i) => {
      tray.position.x = sign * (18.076 - 2.166 * lock);
      read(readings[i]);
      pointArrow(token, arrows[i]);
      for (const { disc, arrow, rim } of buttons) {
        disc.visible = controls && !lock;
        rim.color.setHex(arrows[i] === arrow ? 0xb22d12 : 0x06463f);
      }
    });
    clasp.position.set(0, -8.16 * (1 - lock) + 2.77 * Math.sin(lock * Math.PI), 39.35 - 17.133 * lock);
    clasp.scale.setScalar(1.46 - .46 * lock);
  }
  return { pose, thumb, buttons: sides.flatMap(s => s.buttons) };
}
