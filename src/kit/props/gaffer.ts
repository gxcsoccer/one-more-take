import * as THREE from 'three';
import { canvasTexture } from '../assets';
import { paint, box, brass, group, hoop, oval, plaque, spool, trim } from './workshop';

/** A jointed wooden stagehand. His hat pops off before both arms fly up. */
export function gaffer(parent: THREE.Group, face: { x: number; y: number; z: number }) {
  const chair = group(parent, face.x, 0, face.z - 3.35);
  const red = 0x792e24, navy = 0x214464, gum = 0x955026, skin = 0xeb9f68, hair = 0xf3d69c;
  const coat = group(chair, 0, face.y - 10, 0);
  box(coat, red, 0, 3.9, -2.6, 9, 10, 1, .55);
  box(coat, red, 0, -.5, 0, 9.2, 1, 6.7, .45);
  for (const s of [-1, 1]) {
    spool(coat, gum, s * 4.8, 3.3, -2.6, .42, 12);
    oval(coat, brass, s * 4.8, 9.6, -2.6, .65, .65, .65);
    box(coat, gum, s * 4.35, 2.6, .5, 1, .8, 6.6, .35);
    spool(coat, gum, s * 4.35, 1.3, 3, .32, 2.8);
    for (const j of [-1, 1]) box(coat, gum, s * 4.1, -5.8, 0, .67, 10, .9).rotation.x = j * .53;
    oval(coat, 0x193048, s * 1.95, .7, 2, 1.84, 1.86, 3.35);
    oval(coat, 0x301e21, s * 1.95, -.7, 4.7, 1.7, 2, 1.3);
    oval(coat, 0x1b191f, s * 1.95, -.8, 5.7, 1.6, 1.87, .5);
  }
  oval(coat, navy, 0, 4.3, .4, 4.1, 4.9, 3.45);
  for (const y of [4.2, 5.8, 7]) oval(coat, brass, 0, y, 3.75, .22, .22, .15);
  const arms = [-1, 1].map(s => {
    const arm = group(coat, 3.55 * s, 6.2, .75);
    oval(arm, navy, 0, -1.5, .3, 1.42, 2.52, 1.6);
    oval(arm, 0x365874, -.7 * s, -3, 1.55, 1.75, 1.16, 1.74);
    oval(arm, skin, -2.44 * s, -3.06, 3, 1.52, 1.11, 1.07);
    oval(arm, skin, -2.4 * s, -2.43, 3.67, .84, .5, .49);
    return arm;
  });
  const head = group(coat, 0, 10.3, .58);
  oval(head, skin, 0, 0, 0, 3.78, 3.75, 3.04);
  const lids = [-1, 1].map(s => {
    oval(head, skin, s * 3.68, -.08, .08, .76, .98, .73);
    oval(head, hair, s * 3.3, .75, .5, .73, 1.57, .9);
    oval(head, 0xdf7053, s * 2.22, -.53, 2.33, .83, .49, .22);
    oval(head, hair, s * 1.22, -.99, 3.12, 1.53, .67, .69).rotation.z = -.28 * s;
    oval(head, hair, s * 1.56, 1.41, 2.72, 1.08, .28, .28).rotation.z = .26 * s;
    hoop(head, brass, s * 1.48, .41, 3.19, 1.1, .1);
    const eye = group(head, s * 1.48, .38, 2.82);
    const lid = oval(eye, 0x47282a, 0, 0, 0, .78, .85, .32);
    oval(eye, 0x2d1720, -.14 * s, -.07, .28, .41, .68, .27);
    return { eye, lid };
  });
  oval(head, 0xdc7347, 0, -.34, 3.32, 1.06, .89, .93);
  const whites = paint(0xffebce), shut = paint(0x47282a);
  const snore = oval(head, 0x4d2322, 0, -1.79, 2.63, .56, .69, .52);
  const cap = group(head, 0, 2.42, 0);
  oval(cap, navy, 0, 1, -.21, 4.17, 2.33, 3.51);
  spool(cap, 0x142b44, 0, 0, 0, 3.83, .77);
  oval(cap, 0x12233b, 0, -.24, 2.73, 3.83, .34, 2.34);
  oval(cap, brass, 0, .53, 3.5, .7, .72, .22);
  oval(cap, trim, 0, 3.34, -.22, .54, .36, .54);
  const sleep = canvasTexture(64, 64, k => {
    k.font = '900 57px system-ui'; k.fillStyle = '#afe5ff'; k.fillText('z', 14, 47);
  });
  const zeds = [0, 1, 2].map(() => plaque(chair, 0, 0, 0, 2.8, 2.8, sleep));
  return (time: number, meter: number, startled: boolean) => {
    const wake = startled ? 1 : meter ** 2 * .48, nod = Math.sin(time * 2.2);
    head.rotation.set(.25 + nod * .09 - wake * .48, -.12 + wake * .54, -.18 + wake * .34);
    snore.scale.y = .72 + .28 * nod + wake * .4;
    cap.position.y = 2.42 + wake * 2.45;
    cap.rotation.z = -.13 - .45 * wake;
    arms.forEach((a, i) => { a.rotation.z = (i ? 1 : -1) * (wake * 1.88 + .035 * nod); });
    for (const { eye, lid } of lids) {
      eye.scale.y = .14 + wake * .95;
      lid.material = wake > .32 ? whites : shut;
    }
    zeds.forEach((z, i) => {
      const f = (i / 3 + time * .4) % 1;
      z.position.set(3.9 + f * 2.6, face.y + 2.9 + f * 4, 2);
      z.rotation.z = .25 * Math.sin(i + time);
      z.material.opacity = Math.sin(f * Math.PI) * (1 - wake);
    });
  };
}
