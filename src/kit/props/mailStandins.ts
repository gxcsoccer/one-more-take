import * as THREE from 'three';
import { mark, rack, roof } from '../../sim/mail';
import { height, radius } from '../../sim/measure';
import { hook } from './rig';
import { box, brass, hoop, oval, put, spool, trim } from './workshop';

/** Keep the real mating surfaces, measuring marks and finger targets in
 * place if one of the models fails to arrive. Distances are in cm. */
export function standIn(name: string) {
  const g = new THREE.Group(), navy = 0x082337, red = 0xaa131a, cream = 0xfff4ce, blue = 0x1437a7;
  const water = new THREE.MeshBasicMaterial({ color: 0x46d1ff, transparent: true, opacity: .39 });
  const glass = new THREE.MeshBasicMaterial({ color: 0xb2e6ff, transparent: true, opacity: .115 });
  const pin = (n: string, x = 0, y = 0, z = 0) => hook(g, n, x, y, z);
  if (name === 'tank') {
    box(g, navy, 0, 3.218, 0, 49, 6.436, 26);
    const tank = pin('TankBase', 0, 6.436);
    for (const x of [-23.5, 23.5]) for (const z of [-12, 12]) box(tank, brass, x, 18, z, .7, 36, .7);
    for (const y of [1.5, 36]) box(tank, brass, 0, y, 12, 47, .84, 1);
    box(hook(tank, 'Pane'), glass, 0, 18, 0, 47, 36, 24);
    hook(tank, 'BlindCentre', 0, 17.684, 13.577);
  } else if (name === 'bell') {
    pin('TankBase');
    box(g, brass, 0, roof, 0, 29.4, .5, 14.5);
    for (const x of [-14.4, 14.4]) box(g, trim, x, 17.37, 7, .32, 21.2, .45);
    box(g, 0x633d21, 0, 17.37, -7.23, 28.8, 21.2, .12);
    box(pin('BellGlass'), glass, 0, 17.37, 0, 28.8, 21.2, 14);
    box(g, navy, -13.45, 10.82, 7.32, 1.48, 8.56, .28);
    for (let i = 0; i < 7; i++) box(g, cream, -13.45, mark(i), 7.51, 1.24, .11, .12);
    pin('Inlet', -11.629, roof, 6.488);
    pin('Outlet', 11.634, roof, 6.387);
    pin('Roof', 0, roof);
  } else if (name === 'water') {
    pin('TankBase');
    box(hook(pin('Exterior'), 'Deep'), water, 0, .5, -9.3, 47, 1, 4.6);
    box(pin('AboveRoof'), water, 0, .5, 0, 29, 1, 14);
    box(pin('Rising'), water, 0, .5, 0, 28.8, 1, 14);
    for (const [n, w, d] of [['Surface', 47, 24], ['Level', 28.8, 14]] as const) {
      box(pin(n), 0x76e8ff, 0, 0, d / 2, w, .13, .18);
    }
  } else if (name === 'belt') {
    pin('TankBase');
    box(pin('Pocket'), brass, 0, .32, 0, 22, .56, 12.9);
    for (const x of [-9, 9]) spool(pin('Hangers', 0, rack), trim, x, -.5, 5.9, .15, 1);
  } else if (name === 'reef') {
    oval(g, 0xff8833, 0, 1.5, 0, 2, 1.5, 2);
  } else if (name === 'hat') {
    spool(g, navy, 0, .85, 0, 3.25, 1.35);
    spool(g, brass, 0, .33, 0, 3.73, .34);
    pin('Piston', 0, 1.526);
  } else if (name === 'stamp') {
    const rod = pin('Plunger');
    spool(rod, brass, 0, 1.28, 0, .5, 2.65);
    spool(rod, blue, 0, 2.81, 0, 1.55, .61);
    hook(rod, 'Face', 0, 3.115);
  } else if (name === 'letter') {
    box(g, cream, 0, .1, 0, 22, .2, 12.4);
    box(g, cream, 10.97, -6.086, 3.45, .24, 12.172, 5.39);
    for (let i = 0; i < 8; i++) box(g, i % 2 ? red : blue, 10.8, -.8 - 1.4 * i, 6.16, .69, .55, .19);
    pin('Target', -3.830932, 0, .035302);
    pin('InkSeat', -3.830932, -.06, .035302);
    pin('Tip', 10.972, -12.172, 6.157);
    hoop(g, blue, -3.83, 0, 0, 2.08, .12).rotation.x = Math.PI / 2;
  } else if (name === 'ink') {
    for (const [n, k] of [['Small', 1], ['Spill', 2.45]] as const) {
      const ink = pin(n);
      ink.scale.setScalar(k);
      oval(ink, blue, 0, -.42, 0, 1.43, .83, .06);
      oval(ink, blue, -.67, .6, 0, .73, .76, .06);
      oval(ink, blue, -1.45, .55, 0, .49, .24, .05);
    }
  } else if (name === 'soak') {
    oval(g, blue, 0, .23, 0, .49, .76, .32);
    oval(pin('Drip'), 0x4ab6e2, 0, -.6, 0, .32, .44, .32);
  } else if (name === 'scale') {
    box(g, 0x075349, 0, 9, 0, 13.4, 18, 12);
    box(g, navy, 0, 15.8, 6, 12.5, 3.7, .6);
    pin('Grams', 0, 15.8, 6.36);
    spool(g, brass, 0, 18.46, 0, 6.2, .926);
    pin('Pan', 0, 18.923);
  } else if (name === 'can') {
    spool(g, red, 0, 5.5, 0, 3.8, 11);
    spool(g, brass, 0, 11.43, 0, .82, 1.08);
    pin('Neck', 0, 11.973);
  } else if (name === 'hose') {
    const a = pin('TubeRoot', -29.921897, 30.896, 1.2), b = pin('ToBell', -6.074816, 34.389, 3.168);
    const line = new THREE.CatmullRomCurve3([a.position, new THREE.Vector3(-26, 41, 4),
      new THREE.Vector3(-15.53, 43, 8), new THREE.Vector3(-8, 42, 5), b.position]);
    put(pin('Loop'), new THREE.Mesh(new THREE.TubeGeometry(line, 36, .54, 8), new THREE.MeshStandardMaterial({ color: blue })), 0, 0, 0);
  } else if (name === 'valve') {
    spool(g, brass, 0, 1, 0, .87, 2);
    spool(pin('Gate'), red, 0, 2, 0, 1.12, .23);
  } else if (name === 'bubbles') {
    for (let i = 1; i <= 4; i++) oval(pin('Air' + i), glass, 0, 0, 0, .4, .4, .4);
  } else if (name === 'control') {
    box(g, navy, 0, 3.7, 0, 45, 7.4, 7);
    pin('InSeat', -10.773, 4.18, 4.093);
    pin('OutSeat', 10.773, 4.18, 4.093);
    pin('Millilitres', 0, 3.35, 3.54);
  } else if (name.startsWith('key-')) {
    const key = pin('Plunger');
    spool(key, name === 'key-in' ? blue : red, 0, 0, 2, 3.48, 4).rotation.x = Math.PI / 2;
    hook(key, 'Legend', 0, 0, 4.1);
    hook(key, 'Press', 0, 0, 4.12);
  } else if (name === 'blind') {
    box(pin('Sheet', 0, 12.338), navy, 0, -12.397, 0, 33.7, 24.794, .38);
    box(pin('Handle', 0, -12.456), brass, 0, 0, 0, 33.6, .65, .43);
    const front = pin('Briefs');
    for (let i = -7; i <= 7; i++) box(front, trim, i * 2.15, 0, .26, 1.3, .11, .12);
    hook(front, 'A', -7.141, 0, .454);
    hook(front, 'B', 7.141, 0, .454);
    const undo = hook(front, 'QuestionCase', 0, -8.274, .72);
    box(undo, brass, 0, 0, -.28, 4, 3.82, .44);
    hook(undo, 'Question');
  } else if (name === 'sample') {
    box(g, cream, 0, 3, 0, 9.97, 5.92, .37);
    pin('LetterID', 0, -1.94, .45);
    pin('Action', 0, 2.886, 1.03);
    oval(g, red, 0, 2.886, .43, .94, .94, .41);
    oval(pin('Locked'), trim, 0, 2.886, .82, .56, .56, .32);
    spool(pin('Thread', 0, 6.046), brass, 0, .5, 0, .12, 1);
  } else if (name === 'trough') {
    box(g, navy, 0, .62, 0, 29.8, 1.24, 15);
    box(pin('Glass'), glass, 0, 4.78, 0, 29, 7, 14.3);
    box(pin('Fill', 0, 1.281), water, 0, .5, 0, 28.8, 1, 14);
    box(pin('Mark'), trim, 0, 2.521, 7.3, 28.8, .11, .14);
    box(g, navy, 0, 5.9, 7.42, 13.7, 2.97, .2);
    pin('LevelTag', 0, 5.9, 7.55);
  } else if (name === 'cylinder') {
    spool(g, brass, 0, .42, 0, 4.51, .84);
    spool(pin('Glass'), glass, 0, .865 + height / 2, 0, 4.14, height);
    const mesh = new THREE.CylinderGeometry(radius, radius, 1, 48).translate(0, .5, 0);
    put(pin('Fill', 0, .865), new THREE.Mesh(mesh, water), 0, 0, 0);
    spool(pin('Level'), water, 0, 0, 0, 4, .15);
    pin('Zero', 0, .865);
    pin('Unit', 0, 12.42, 4.38);
    for (let v = 0; v <= 500; v += 100) {
      box(g, trim, -1.74, .865 + v / 50, 4.28, 1.41, .1, .13);
      pin('Vol' + v, 1.21, .865 + v / 50, 4.35);
    }
  }
  return g;
}
