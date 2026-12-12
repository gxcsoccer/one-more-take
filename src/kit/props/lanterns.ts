import * as THREE from 'three';
import { canvasTexture } from '../assets';
import { contactShadow } from './track';
import { box, brass, glow, group, hoop, oval, paint, plaque, put, spool, trim } from './workshop';

/** A pool of light and the thing which makes it are separate scene objects. */
export function fireflies(parent: THREE.Group) {
  const glass = new THREE.MeshStandardMaterial({ color: 0xb1d6ef, transparent: true, opacity: .31, depthWrite: false, roughness: .19 });
  const jar = group(parent);
  contactShadow(jar, 10, 9, 0);
  spool(jar, glass, 0, 4, 0, 3.1, 7.6);
  spool(jar, glass, 0, 8.25, 0, 3.1, .9, .79);
  for (const y of [.28, .63, 7.75]) hoop(jar, glass, 0, y, 0, 3.05, .13).rotation.x = Math.PI / 2;
  spool(jar, brass, 0, 9, 0, 2.66, .83);
  for (const y of [8.67, 9.35]) hoop(jar, trim, 0, y, 0, 2.64, .12).rotation.x = Math.PI / 2;
  hoop(jar, brass, 0, 9.57, 0, 2.47, .16);
  const shine = new THREE.MeshBasicMaterial({ color: 0xffedc8, transparent: true, opacity: .59, depthWrite: false });
  for (const x of [-2.52, 2.53]) oval(jar, shine, x, 4.18, 1.85, .1, 3.21, .092);
  const flies = Array.from({ length: 5 }, () => {
    const fly = group(jar);
    oval(fly, new THREE.MeshBasicMaterial({ color: 0xfff1a4 }), 0, 0, 0, .18, .22, .17);
    for (const s of [-1, 1]) oval(fly, shine, s * .19, .26, 0, .15, .3, .11).rotation.z = -.8 * s;
    return { fly, halo: glow(fly, 0xffbb27, 0, 0, .26, 2.9) };
  });
  return (t: number) => flies.forEach(({ fly, halo }, i) => {
    const a = t * (i % 2 ? -.82 : .92) + i * 2.4;
    fly.position.set(Math.sin(a) * 2.17, 1.62 + i * 1.32 + Math.sin(a * 2.5) * .95, 1.47 * Math.cos(a));
    halo.material.opacity = .52 + Math.sin(a * 3.8) * .23;
  });
}

export function mirrorBall(parent: THREE.Group) {
  spool(parent, 0x32272a, 0, .58, 0, 2.55, 1.16);
  spool(parent, brass, 0, 1.6, 0, .68, 1.1);
  hoop(parent, brass, 0, 1, 0, 2.48, .18).rotation.x = Math.PI / 2;
  const tiles = canvasTexture(1024, 512, k => {
    k.fillStyle = '#25252d'; k.fillRect(0, 0, 1024, 512);
    const colours = ['#4b5763', '#ecf6ff', '#77888f', '#d8cebf', '#fffceb', '#747984', '#c9cfd3'];
    for (let i = 0; i < 32; i++) for (let j = 0; j < 16; j++) {
      const x = i * 32, y = j * 32;
      k.fillStyle = colours[Math.floor(Math.abs(Math.sin(17 * i + 51.43 * j)) * 8737) % colours.length];
      k.fillRect(x + 1, y + 1, 30, 30);
      k.fillStyle = '#fff8'; k.fillRect(x + 1, y + 1, 30, 2);
    }
  });
  const ball = put(parent, new THREE.Mesh(new THREE.SphereGeometry(3.45, 32, 16),
    new THREE.MeshStandardMaterial({ map: tiles, flatShading: true, roughness: .18, metalness: .28 })), 0, 5.65, 0);
  contactShadow(parent, 8, 8, 0);
  return (t: number) => { ball.rotation.y = t * .32; };
}

function cutout(parent: THREE.Group, shape: THREE.Shape, color: number, y: number) {
  const geo = new THREE.ExtrudeGeometry(shape, { depth: .21, bevelThickness: .08, bevelSize: .07, bevelSegments: 2 });
  return put(parent, new THREE.Mesh(geo, paint(color)), 0, y, 0);
}

export function silverMoon(parent: THREE.Group) {
  const curve = new THREE.Shape();
  curve.moveTo(1.8, 4);
  curve.bezierCurveTo(-5.7, 4, -5.7, -4, 1.8, -4);
  curve.bezierCurveTo(-1.7, -1.8, -1.7, 1.8, 1.8, 4);
  const piece = cutout(parent, curve, 0xd5e5ea, 4.2);
  piece.material = new THREE.MeshStandardMaterial({ color: 0xd5e5ea, roughness: .3, metalness: .28 });
}

export function paperStar(parent: THREE.Group) {
  const shape = new THREE.Shape();
  for (let i = 0; i <= 10; i++) {
    const r = i % 2 ? 1.3 : 2.8, a = i * Math.PI / 5;
    shape[i ? 'lineTo' : 'moveTo'](r * Math.sin(a), r * Math.cos(a));
  }
  return cutout(parent, shape, 0xffe6ae, 2.55);
}

export function exitPanel(parent: THREE.Group) {
  box(parent, brass, 0, 1.4, 0, 6.8, 2.8, .74, .17);
  const map = canvasTexture(340, 120, k => {
    k.fillStyle = '#54ffbd'; k.fillRect(0, 0, 340, 120);
    k.fillStyle = '#082d22'; k.font = '900 98px system-ui';
    k.textAlign = 'center'; k.fillText('EXIT', 170, 95);
  });
  plaque(parent, 0, 1.4, .4, 6.38, 2.39, map);
}

export function candle(parent: THREE.Group) {
  spool(parent, brass, 0, .33, 0, 2.65, .64, 1.18);
  hoop(parent, brass, 2.96, 1.1, 0, .98, .18);
  spool(parent, 0xffd59e, 0, 3, 0, 1.56, 5.26);
  for (const [x, y] of [[-.89, .6], [.59, 1.23], [.93, .32]]) oval(parent, 0xffddb5, x, 5.63 - y, Math.sqrt(2.44 - x * x), .24, y + .05, .15);
  spool(parent, 0x362331, 0, 5.95, 0, .11, .78);
  const flame = group(parent, 0, 6.2, 0);
  oval(flame, new THREE.MeshBasicMaterial({ color: 0xffb12f }), 0, 1, 0, .71, 1.42, .71);
  oval(flame, new THREE.MeshBasicMaterial({ color: 0xffffe1 }), 0, .72, .47, .42, .91, .39);
  glow(flame, 0xffad18, 0, 1, 1, 6.2).material.opacity = .51;
  return (t: number) => { flame.rotation.z = Math.sin(11 * t) * .14; flame.scale.y = 1 + Math.sin(6 * t) * .08; };
}

export function bulb(parent: THREE.Group) {
  spool(parent, 0x243846, 0, .67, 0, 2.85, 1.3, .8);
  for (let i = 0; i < 4; i++) spool(parent, i % 2 ? trim : brass, 0, 1.44 + i * .38, 0, 1.46, .39);
  const light = new THREE.MeshBasicMaterial({ color: 0xfff7ba });
  spool(parent, light, 0, 3.62, 0, 1.27, 1.6, 1.57);
  oval(parent, light, 0, 6.3, 0, 2.73, 2.83, 2.73);
  glow(parent, 0xffda74, 0, 6.19, 2.95, 9.4).material.opacity = .47;
}
