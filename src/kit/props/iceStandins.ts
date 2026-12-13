import * as THREE from 'three';
import type { Part } from './iceKitchen';
import { hook } from './rig';
import { box, group, hoop, oval, spool } from './workshop';

/** A missing model must not turn a usable grip, stove or target invisible.
 * The spoon shader and the DOM photo and need badges have their own fallbacks. */
export function standIn(key: Part) {
  const g = new THREE.Group();
  const navy = 0x123e51,
    gold = 0xffcd5b;
  if (key === 'queen' || key === 'duckling') {
    const queen = key === 'queen',
      colour = queen ? 0x73d3ef : 0xffcc18;
    const body = hook(g, queen ? 'IceDuck' : 'Duck'),
      head = hook(body, 'Head', -0.91, 11.88, 0.51);
    oval(body, colour, 0, 5.3, 0, 6.3, 5, 5.9);
    oval(head, colour, 0, 0.08, 0, 5.1, 5.1, 4.64);
    const face = hook(head, 'Face');
    for (const [side, sign] of [
      ['L', -1],
      ['R', 1],
    ] as const) {
      const eye = hook(face, 'Eye' + side, sign * 2.1, 1, 4.05);
      oval(eye, 0x12131a, 0, 0, 0, 0.77, 1.19, 0.86);
      oval(eye, 0xffffff, 0.19, 0.38, 0.73, 0.29, 0.33, 0.23);
      oval(hook(body, 'Wing' + side, sign * 5, 5, 2), colour, 0, 0, 0, 2, 3.4, 1.8);
    }
    oval(hook(face, 'Bill', -1.484, 0.486, 4.025), 0xff873b, 0, 0, 1, 2.4, 0.84, 1.85);
    oval(hook(g, queen ? 'Puddle' : 'MeltPool'), 0x4dc7e4, 0, 0.1, 0, 4.6, 0.17, 3.5);
    if (queen) {
      const crown = hook(g, 'Crown', -1, 15.9, 0);
      spool(crown, gold, 0, 1.12, 0, 3.7, 1.8);
      for (let i = 0; i < 7; i++)
        spool(crown, gold, 3.2 * Math.cos(i * 0.897), 3, 3.2 * Math.sin(i * 0.897), 1.3, 4, 0);
    }
  } else if (key === 'ice-block') {
    const glass = new THREE.MeshStandardMaterial({
      color: 0x5dc5ff,
      opacity: 0.28,
      transparent: true,
      depthWrite: false,
    });
    const shape = box(g, glass, 0, 9.6, 0, 19, 19.2, 14.1, 1.42);
    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(shape.geometry, 26),
      new THREE.LineBasicMaterial({ color: 0xebfbff })
    );
    shape.add(edges);
  } else if (key === 'stove-double' || key === 'stove-single') {
    box(g, 0xb5251b, 0, 2, 0, 21.52, 4, key === 'stove-single' ? 19.47 : 61.97, 1.2);
  } else if (key === 'hob') {
    spool(g, 0x2a262a, 0, 4.34, 0, 9.25, 0.68);
    const coil = new THREE.MeshStandardMaterial({ color: 0x704f41 });
    coil.name = 'Coil';
    for (const r of [1.6, 3.8, 6, 8.2]) hoop(g, coil, 0, 5, 0, r, 0.61).rotation.x = -Math.PI / 2;
  } else if (key === 'pedestal') {
    spool(g, navy, 0, 2.2, 0, 10.61, 4.4);
    spool(g, 0xc3eff9, 0, 4.56, 0, 10.91, 0.6);
  } else if (key === 'tray') {
    box(g, navy, 0, 1, 0, 27.4, 2, 15.4, 0.8);
    box(g, 0xdef5e9, 0, 2.03, 0, 25.3, 0.7, 13, 0.3);
  } else if (key === 'rail') {
    box(g, navy, 0, 2, 0, 17.5, 4, 7.94, 0.57);
  } else if (key === 'pipe') {
    box(g, navy, 0, 0, 0, 17.5, 3.81, 3.8, 0.6);
    const stripe = new THREE.MeshStandardMaterial({ color: 0x153848 });
    stripe.name = 'HeatLine';
    box(g, stripe, 0, 1.88, 0.58, 17.5, 0.15, 1.35, 0.05);
  } else if (key === 'joint') {
    spool(g, gold, 0, 3, 0, 2.39, 6);
    spool(g, navy, 0, 6.26, 0, 1.89, 0.55);
  } else if (key === 'dial') {
    spool(g, 0xb9250c, 0, 0, 0, 6.45, 2.3).rotation.x = Math.PI / 2;
    hoop(g, gold, 0, 0, 1.13, 5.77, 0.52);
    const face = group(g, 0, 0, 1.34);
    oval(face, gold, 0, -0.5, 0, 2.61, 2.9, 0.38);
    spool(face, gold, 0, 1.8, 0, 1.84, 4.49, 0);
  }
  return g;
}
