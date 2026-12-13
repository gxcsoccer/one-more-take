import * as THREE from 'three';
import { meshes } from '../assets';
import { box, group, oval } from './workshop';

/** An articulated paper understudy if a model file is unavailable. */
function standIn(ox: boolean) {
  const root = new THREE.Group(), body = group(root, 0, -.0998);
  const fur = ox ? 0x9e482c : 0xe39643, suit = ox ? 0xcc271c : 0x006656;
  const joint = (p: THREE.Group, name: string, x: number, y: number, z: number) => {
    const j = group(p, x, y, z);
    j.name = name;
    return j;
  };
  oval(body, suit, 0, 6.58, .26, 2.66, 3.13, .16);
  const head = joint(body, 'Head', 0, 12.555, .62);
  oval(head, fur, 0, 0, 0, 4.26, 4.12, .08);
  oval(head, 0xffc885, 0, -1.51, .1, 2.7, 1.85, .051);
  oval(head, 0x43201b, 0, -1.1, .156, ox ? 1.52 : 1, .6, .04);
  oval(joint(head, 'Mouth', 0, -3.08, .194), 0x731416, 0, 0, 0, .49, .68, .05);
  for (const sign of [-1, 1]) {
    const k = sign < 0 ? 'L' : 'R', x = sign * 1.459;
    const leg = joint(body, 'Hip' + k, sign * 1.117, 4.182, .144);
    box(leg, suit, 0, -1.8, 0, 1.37, 4, .16);
    oval(joint(leg, 'Shoe' + k, 0, -3.61, .075), 0x392326, 0, 0, 0, 1.22, .58, .08);
    const arm = joint(body, 'Shoulder' + k, sign * 1.81, 7.972, .36);
    oval(arm, suit, 0, -1.43, 0, .85, 1.85, .07);
    oval(joint(arm, 'Paw' + k, 0, -3.1, .09), fur, 0, 0, 0, .87, .86, .052);
    const ear = joint(head, 'Ear' + k, sign * (ox ? 4.2 : 3.3), ox ? 2.2 : 3.23, -.13);
    oval(ear, fur, 0, 0, 0, 1.36, ox ? .86 : 1.3, .06);
    oval(ear, 0xe58b75, 0, 0, .07, .82, .72, .03);
    oval(head, 0xfff7db, x, .85, .09, .7, .93, .04);
    oval(joint(head, 'Pupil' + k, x, .686, .142), 0x181411, 0, 0, 0, .41, .55, .026);
    oval(joint(head, 'Brow' + k, x, 2.17, .16), 0x34201d, 0, 0, 0, .75, .2, .023);
  }
  joint(head, 'Eyes', 0, .85, .128);
  joint(head, ox ? 'Horns' : 'Whiskers', 0, ox ? 5.132 : -2.392, ox ? .128 : .17);
  const tie = joint(body, 'BowTie', 0, 8.547, .93);
  for (const side of [-1, 1]) oval(tie, 0xe64020, side, 0, 0, 1.02, .69, .06);
  return root;
}

export function puppet(source: THREE.Group | undefined, ox: boolean, stock: number) {
  const root = source ?? standIn(ox);
  const part = (name: string) => root.getObjectByName(name)!;
  const head = part('Head'), tie = part('BowTie'), mouth = part('Mouth');
  const limbs = ['L', 'R'].map((side, i) => {
    const pupil = part('Pupil' + side);
    return { s: i ? 1 : -1, pupil, eye: pupil.position.x, hip: part('Hip' + side), shoe: part('Shoe' + side),
      arm: part('Shoulder' + side), paw: part('Paw' + side), ear: part('Ear' + side), brow: part('Brow' + side) };
  });
  for (const m of meshes(root)) {
    m.castShadow = false;
    m.receiveShadow = true;
  }
  return {
    root, head, eyes: part('Eyes'), mark: part(ox ? 'Horns' : 'Whiskers'),
    pose(x: number, y: number, z: number, size: number, bend: number, walk: number, react: number, stare: number, mask: boolean) {
      root.position.set(x, y + .43 * Math.abs(walk), z);
      root.scale.set(size, size, size * stock);
      const drop = (ox ? 2.128 : 3.87) * bend + (mask && !ox ? .611 : 0);
      head.position.set(0, 12.555 - drop, .62 + .61 * bend);
      tie.position.set(0, 8.547 - drop, .923 + .621 * bend);
      head.rotation.z = .048 * walk + .18 * react;
      mouth.scale.y = 1 + .4 * react;
      tie.rotation.z = -.17 * react + .16 * walk;
      for (const { s, pupil, eye, arm, hip, shoe, ear, paw, brow } of limbs) {
        pupil.position.x = eye + .21 * stare;
        brow.rotation.z = s * ((ox ? .57 : -.13) + react * .47);
        ear.rotation.z = s * (.16 + .3 * walk + .43 * react);
        hip.rotation.z = s * (.164 + .88 * bend) + walk * .55;
        shoe.rotation.z = -s * (.166 + .83 * bend) - .24 * walk;
        arm.rotation.z = s * (mask ? ox ? 2.51 : .54 : .87 - .31 * bend + .92 * react) - walk * .76;
        arm.position.z = mask && ox ? 1.091 : .362;
        paw.rotation.z = s * .19 + .54 * walk;
      }
    },
  };
}
