import * as THREE from 'three';
import { hook } from './rig';
import { box, brass, oval, spool, trim } from './workshop';

// Keep handles and evidence at the normal sockets if a single prop fails
// to download. Other pieces on the same set still use the art room models.
export function standIn(key: string) {
  const g = new THREE.Group();
  const paint = (name: string, color: number) => new THREE.MeshStandardMaterial({ name, color });
  const pin = (name: string, x = 0, y = 0, z = 0) => hook(g, name, x, y, z);
  const pine = 0x074338, red = 0xb00d12, sky = 0x6dd3ef;
  function bars(o: THREE.Object3D) {
    box(hook(o, 'One'), trim, 0, 0, 0, .54, 1.63, .17);
    for (const x of [-.62, .62]) box(hook(o, 'Two'), trim, x, 0, 0, .54, 1.63, .17);
  }
  if (key.startsWith('liner-')) {
    const palette: Record<string, number> = { steel: 0xafb9c4, wood: 0xd37c3a, rubber: 0x3e3332, air: 0x6cc9cb, plastic: 0xae71bf };
    box(g, palette[key.slice(6)], 0, 1.58, 0, 12.77, 3.16, 12.3, .18);
    for (const z of [-3.4, 0, 3.4]) box(g, 0x573b27, 0, 3.16, z, 8, .03, .28);
  } else if (key === 'console') {
    box(g, pine, 0, 1.35, 0, 24.77, 2.7, 8.08, .23);
    const rake = pin('Rake', 0, 3.09);
    rake.rotation.x = -.699;
    for (const s of [-1, 1]) {
      const name = s < 0 ? 'L' : 'R';
      hook(rake, 'Slot' + name, s * 5.786, 0, 1.061);
      box(pin('Selected' + name, s * 5.8, 1.34, 4.18), trim, 0, 0, 0, 3.4, .8, .29);
    }
    const flag = pin('Tally', 0, 5.89, -3.6);
    box(flag, pine, 0, 0, -.33, 8, 3.7, .5);
    bars(flag);
  } else if (key === 'brake') {
    spool(g, pine, 0, 1.2, 0, 3.5, 2.4);
    const lever = pin('Lever', 0, 2.72);
    spool(lever, brass, 0, 1.7, 0, .55, 4.2);
    oval(hook(lever, 'StopBall', 0, 3.7), red, 0, 0, 0, 2.24, 2.24, 2.24);
  } else if (key === 'station') {
    box(g, paint('StationPaint', red), 0, 10, -14, 16, 20, 5, .4);
    for (let x = -6; x < 7; x += 2) spool(g, paint('TubeMetal', 0xff8945), x, 6.7, -11, .56, 11);
    pin('StationReadout', 0, 16.65, -11.32).userData = { width: 12.4, height: 5.34 };
    bars(pin('Tally', 0, 21.3, -12));
  } else if (key === 'platform') {
    box(g, paint('TubeMetal', brass.color.getHex()), 0, 1.003, 0, 20.54, 2.006, 10.85, .14);
  } else if (key === 'rail') {
    for (const z of [-7.746, 7.746]) box(g, brass, 0, .438, z, 115, .876, .82);
  } else if (key === 'carriage') {
    box(g, pine, 0, 6.34, 0, 28, 2.31, 17.39, .34);
    for (const x of [-9.42, 9.42]) for (const z of [-7.746, 7.746])
      spool(g, red, x, 3.04, z, 2.165, 1.25).rotation.x = Math.PI / 2;
    box(pin('Shutter'), 0x191212, 0, 3.46, 6.39, 13.37, 3.31, .4);
  } else if (key === 'tray') {
    pin('Deck', 0, 2.986);
    box(g, 0xffe7bb, 0, 2.98, 0, 27.8, 1.05, 18.4, .46);
    box(g, brass, 0, 1.94, 9.13, 9.07, 3.76, .68);
    pin('TrayReadout', 0, 1.94, 9.62);
  } else if (key === 'queen') {
    const bow = pin('Bow');
    oval(bow, paint('blau', sky), -1.4, 5.4, 0, 6.8, 4.5, 5.1);
    oval(bow, sky, 2.6, 12.3, 0, 3.9, 3.9, 3.9);
    oval(bow, 0x140e23, 4.48, 12.8, 3.2, .6, .84, .42);
    const bill = hook(bow, 'Bill', 5.72, 11.29);
    oval(bill, 0x3ab1ed, 1.6, 0, 0, 2.23, .72, 1.94);
    oval(hook(bill, 'Drop', 3.21, -.5, .82), sky, 0, -1, 0, .21, .58, .21);
    hook(bow, 'CrownPivot', 2.6, 12.3);
  } else if (key === 'crown') {
    spool(g, brass, 0, .75, 0, 3.53, 1.5);
    for (let i = 0; i < 8; i++) spool(g, trim, Math.sin(i * .7854) * 3.6, 2.29, Math.cos(i * .7854) * 3.6, 1.38, 3.47, 0);
    oval(g, red, 0, 1.4, 3.64, .93, 1.14, .55);
  } else if (key === 'veil') {
    spool(g, pine, 0, 21.3, 0, 15.43, 25.51, .82).scale.z = 10.17;
  } else if (key === 'puddle') {
    oval(pin('Runoff'), sky, 0, .08, 0, 9.6, .19, 5.75);
  } else if (key === 'relay') {
    box(g, pine, 0, 4.01, 0, 19.8, 8.02, 10.7, .41);
    pin('Tray', 0, 8.04);
    const token = pin('Token', 0, 17, -9.85);
    spool(token, paint('regalia', pine), 0, 0, 0, 4.65, .92).rotation.x = Math.PI / 2;
    const arrow = hook(token, 'Arrow', 0, 0, .67);
    box(arrow, trim, 0, -.5, 0, 1.22, 5.3, .26);
    for (const side of [-1, 1]) {
      box(arrow, trim, 1.04 * side, 1.75, 0, 1.2, 3.61, .27).rotation.z = .8 * side;
      box(hook(token, 'Equal'), trim, 0, side, .67, 5.1, .9, .25);
    }
  } else if (key === 'latch') {
    box(g, brass, 0, 8.83, 0, 4, 1, 2.34, .18);
    oval(pin('Lock', 0, 10.92), red, 0, 0, 0, 1.55, 1.55, 1.55);
  } else if (key === 'stamp') {
    spool(g, red, 0, 0, 0, 1.97, .67).rotation.x = Math.PI / 2;
    bars(pin('Tally', 0, 0, .39));
  } else if (key === 'signal') {
    box(g, brass, 0, 0, 0, 10.9, 4.2, 1.97);
    for (let i = 1; i <= 3; i++) oval(pin('Lamp' + i), red, 3.32 * (i - 2), 0, .97, 1.06, 1.06, .65);
  } else if (key === 'palace') box(pin('RedCarpet'), red, 0, 0, 22.29, 115, .096, 24);
  else if (key === 'cloche') oval(g, brass, 0, 26.17, 0, 1.6, 1.6, 1.6);
  return g;
}
