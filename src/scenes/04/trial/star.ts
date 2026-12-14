import * as THREE from 'three';
import { meshes } from '../../../kit/assets';
import { hook, point, type Stock } from '../../../kit/props/bathroom';
import { box, brass, group, hoop, oval, put, spool } from '../../../kit/props/workshop';
import { project } from './frame';
import { smooth, type Frame } from './model';

const ivory = 0xffedb7, dark = 0x14222e;
function medal(body: THREE.Group) {
  const path = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + i * Math.PI / 5, r = !(i % 2) ? 1.31 : .68;
    const x = r * Math.cos(a), y = r * Math.sin(a);
    if (!i) path.moveTo(x, y);
    else path.lineTo(x, y);
  }
  path.closePath();
  const coin = group(body, 0, 7.17, 4.31);
  const die = new THREE.ExtrudeGeometry(path, { depth: .34, bevelSegments: 2, bevelThickness: .12, bevelSize: .08 });
  put(coin, new THREE.Mesh(die, brass), 0, 0, 0);
  oval(coin, 0xbf2538, 0, .04, .43, .43, .43, .19);
  return coin;
}

// Temporary articulated actor. The face, jaw, arms, cap, ice and hanging
// rail have separate pivots, including during the backwards opening shot.
export function celebrity(stock: Stock, parent: THREE.Group, ice?: THREE.Group | null) {
  const foot = group(parent), body = group(foot);
  const scales = new THREE.MeshPhysicalMaterial({ color: 0x208a78, roughness: .4, clearcoat: .37 });
  const jade = new THREE.MeshPhysicalMaterial({ color: 0x4fc193, roughness: .38, clearcoat: .33 });
  const spines = new THREE.MeshStandardMaterial({ color: 0xd94a36, roughness: .41 });
  const belly = 0xffce70;
  const spine = group(body);
  oval(spine, scales, 0, 6.42, 0, 5.61, 6.09, 4.31);
  oval(spine, belly, 0, 5.39, 1.69, 4.13, 4.35, 2.94);
  for (let k = 0; k < 4; k++) oval(spine, k % 2 ? 0xffdf8d : 0xf9c86f, 0, 2.76 + 1.27 * k, 3.58, 2.77 + k * .23, .82, .92);
  const jewel = medal(spine);
  const legs = group(body);
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 7; i++) {
      const f = i / 6;
      oval(spine, brass, sign * 4.03 * f, 7.58 + f * 1.74, 4.13 - f * f * 2.31, .31, .31, .31);
    }
    oval(legs, scales, sign * 3.71, 2.37, -.17, 2.02, 2.58, 2.71);
    oval(legs, jade, sign * 3.95, .78, 1.45, 2.16, .93, 2.61);
    for (let n = -1; n <= 1; n++) oval(legs, ivory, sign * 3.95 + n * 1.13, .59, 3.7 - .31 * Math.abs(n), .47, .41, .84);
  }
  const tail = group(body, 2.54, 3.32, -1.79);
  const joints = [tail];
  for (let i = 0; i < 9; i++) {
    const part = group(joints[i], 1.44, 0, 0);
    const r = 2.08 - i * .191;
    oval(part, scales, 0, 0, 0, r + .62, r, r);
    spool(part, spines, 0, r, 0, .72 * r, r * 1.39, .04);
    joints.push(part);
  }
  const arms = [-1, 1].map(sign => {
    const arm = group(body, 4.75 * sign, 8.49, -.73);
    oval(arm, scales, 1.28 * sign, -.79, 0, 2.03, 1.64, 1.62).rotation.z = -.53 * sign;
    const fore = group(arm, 2.44 * sign, -1.87, .49);
    oval(fore, jade, 0, -.77, .78, 1.24, 2.17, 1.19).rotation.x = -.76;
    const hand = group(fore, 0, -1.55, 2.09);
    oval(hand, scales, 0, -.36, .43, 1.58, 1.29, 1.3);
    for (let j = -1; j <= 1; j++) {
      const claw = group(hand, .91 * j, -.49, .98);
      claw.rotation.z = .29 * j;
      oval(claw, jade, 0, -.34, 0, .61, .88, .54);
      spool(claw, ivory, 0, -1.18, .09, .44, .87, 0).rotation.z = Math.PI;
    }
    for (let n = 0; n < 4; n++) oval(arm, jade, sign * (1.19 + n * .35), -.18 + n * .32, 1.2 - .22 * n, .49, .35, .36);
    return { arm, fore, sign };
  });
  const head = group(body, 0, 11.92, .15);
  oval(head, scales, 0, .25, 0, 6.09, 4.31, 4.83);
  const jaw = group(head, 0, -1.23, 1.78);
  oval(jaw, 0xffc96c, 0, -.73, 2.29, 4.73, 1.31, 3.56);
  oval(jaw, 0x601629, 0, -.04, 2.41, 4.51, .78, 3.41);
  oval(jaw, 0xef6471, 0, .11, 3.72, 2.5, .66, 2.12);
  oval(head, jade, 0, -.38, 3.87, 5.41, 1.7, 3.53);
  const eyes = [-1, 1].map(sign => {
    const eye = group(head, sign * 2.75, 2.07, 3.17);
    oval(eye, 0xfff3bc, 0, 0, 0, 1.74, 1.97, 1.51);
    const pupil = group(eye, -.24, .12, 1.21);
    oval(pupil, dark, 0, 0, 0, .88, 1.17, .57);
    oval(pupil, 0xfffdec, -.29, .42, .55, .29, .33, .12);
    const brow = group(head, sign * 2.96, 3.49, 3.85);
    oval(brow, 0x172535, 0, 0, 0, 2.27, .51, .71);
    const horn = group(head, sign * 4.56, 1.84, -.87);
    horn.rotation.z = -.67 * sign;
    spool(horn, 0xf8bd66, 0, .94, 0, 1.62, 2.93, .63);
    spool(horn, ivory, -.28 * sign, 3.21, 0, 1.1, 2.81, .05).rotation.z = sign * .21;
    hoop(horn, brass, 0, 1.83, 0, 1.22, .21).rotation.x = Math.PI / 2;
    oval(head, 0x18483e, sign * 1.55, .36, 6.94, .45, .32, .41);
    for (let i = 0; i < 2; i++) {
      spool(head, ivory, sign * (2.07 + i * 1.28), -1.83, 6.45 - i * .6, .53, i ? 2.05 : 1.19, .02).rotation.z = Math.PI;
    }
    for (let i = 0; i < 5; i++) {
      const offset = ((i % 2) - .5) * .42;
      oval(head, 0x67ca8a, sign * (4.94 + offset), 1.4 - i * .63, 2.38 - offset, .55, .39, .61);
    }
    return { eye, pupil, brow, sign };
  });
  for (let y = 0; y < 4; y++) for (let i = 0; i < 7; i++) {
    const rad = i * .51 + .25 * (y % 2);
    oval(head, y % 2 ? scales : jade, 5.6 * Math.cos(rad), 1.94 - y * 1.38, -4.34 * Math.sin(rad), 1.12, .97, .96);
  }
  hoop(head, brass, 5.9, -.81, .32, .99, .22);
  const crown = group(head, .23, 3.95, -.58);
  const bonnet = stock('cap');
  crown.add(bonnet);
  hook(bonnet, 'Brow').visible = false;
  bonnet.scale.setScalar(.586);
  bonnet.rotation.y = Math.PI;
  if (!bonnet.getObjectByName('Cap')) oval(bonnet, 0xe43d74, 0, 1.06, 0, 4.74, 2.57, 4.76);
  const glint = group(head, 0, 2.74, 4.24);

  const block = group(foot, 0, -.91, .76);
  if (ice) {
    block.add(ice);
    for (const mesh of meshes(ice)) {
      if (!Array.isArray(mesh.material) && mesh.material.transparent) {
        mesh.material.depthWrite = false;
        mesh.castShadow = mesh.receiveShadow = false;
        mesh.renderOrder = mesh.material.name === 'IceWall' ? 3 : 2;
      }
    }
  } else box(block, new THREE.MeshPhysicalMaterial({ color: 0xbbeeff, transparent: true,
    roughness: .2, opacity: .4 }), 0, 10.3, 0, 19.3, 20.6, 14.7, .92);
  const rail = group(parent, 0, 34.6, -3.62);
  spool(rail, brass, 0, 0, 0, .24, 31).rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) {
    spool(rail, 0x6b4633, 13.6 * s, 8.2, 0, .16, 16.3);
    hoop(rail, brass, 13.6 * s, 0, 0, .66, .22);
  }
  const suds = stock('lather');
  const bubble = hook(suds, 'Bubble');
  const bubbles = Array.from({ length: 13 }, () => {
    const orb = group(parent);
    if (bubble.children.length || bubble instanceof THREE.Mesh) {
      const original = bubble.clone();
      original.position.set(0, 0, 0);
      orb.add(original);
    } else oval(orb, 0xbcecf1, 0, 0, 0, .78, .78, .78);
    return orb;
  });
  const steam = Array.from({ length: 19 }, (_, i) => {
    const mat = new THREE.MeshBasicMaterial({ color: i % 3 ? 0xffefd2 : 0xffffff, transparent: true, depthWrite: false });
    const puff = oval(parent, mat, 0, 0, 0, 1, 1, 1);
    return { puff, mat };
  });

  const teal = new THREE.Color(0x198b79), lime = new THREE.Color(0x6ad6a1);
  const chill = new THREE.Color(0x76dcff), red = new THREE.Color(0xf12f1e);
  function act(time: number, waterY: number, f?: Frame) {
    const age = f?.reaction ?? 0, mood = f?.mood;
    const cold = mood === 'cold', hot = mood === 'hot', right = mood === 'right';
    const dive = smooth(age / .3), gasp = Math.sin(Math.PI * smooth(age / .68));
    const cover = cold ? smooth((age - .26) / .46) : 0;
    const flop = cold ? smooth((age - .86) / .64) : 0;
    const blast = hot ? smooth((age - .37) / .49) : 0;
    const catchRail = hot ? smooth((age - 1.09) / .47) : 0;
    const bath = right ? smooth((age - .29) / .89) : 0;
    const bounce = Math.sin(Math.PI * smooth((age - 1.45) / .28));
    const upset = cold || hot;
    const flash = hot ? smooth(age / .38) : 0;
    const sigh = Math.sin(time * 3);
    const frown = !f ? .6 + Math.sin(time * 3.83) * .4 : .05;
    const talk = !f && time % 4.71 < 1.17 ? .5 - .5 * Math.cos(21 * time) : 0;
    const swing = Math.sin(5.8 * age);
    const angle = cold ? Math.PI * .465 * flop + .102 * bounce + .056 * Math.sin(43 * age) * cover * (1 - flop)
      : hot ? Math.PI * catchRail + catchRail * .12 * swing : .043 * sigh;
    const x = 1.65 - 2.83 * flop + Math.sin(angle) * 9.06;
    const boardY = 15.68;
    const dip = (1 - dive) * boardY + dive * (waterY - 2.36);
    let y = dip + (cold ? 9.06 * (1 - Math.cos(angle)) + .66 * bounce + 2.05 * flop : 0) - bath * (8.22 - .32 * sigh);
    if (hot) y += blast * 54 - catchRail * (54 + dip - 34.6 - .61 * bounce);
    foot.position.set(x, y + 1.48 * Math.sin(Math.PI * dive), -.49);
    foot.rotation.set(0, 0, angle);
    body.rotation.set(0, -.35 + (1 - dive) * .078 * Math.sin(time * 2.38), -.015 * frown);
    legs.position.set(0, 4.49 * bath, -1.96 * bath);
    legs.rotation.x = -.39 * bath;
    body.position.z = -1.36 * cover;
    body.position.y = (1 - cover) * (.085 * sigh + .41 * talk);
    head.rotation.set(.029 * sigh - .112 * gasp - .087 * bath, -.15 * frown, .061 * frown + .084 * gasp);
    jaw.rotation.x = .06 + talk * .44 + .64 * gasp + .16 * catchRail - .061 * bath;
    crown.rotation.z = -.31 - .08 * frown + .62 * gasp;
    crown.position.y = 3.88 + 2.24 * gasp + .18 * talk;
    jewel.rotation.z = .15 * Math.sin(time * 3) * (1 - cover) - .42 * gasp;
    scales.color.copy(teal).lerp(chill, cover * .79).lerp(red, flash);
    jade.color.copy(lime).lerp(chill, cover).lerp(red, flash * .79);
    for (const { eye, brow, pupil, sign } of eyes) {
      const blink = !upset && (time + .51) % 4.36 < .151;
      eye.scale.y = blink ? .07 : .86 + .22 * gasp + .16 * cover - bath * .26;
      pupil.position.x = -.53 + .14 * Math.cos(1.83 * time) + .58 * dive;
      pupil.position.y = .11 + .37 * gasp + .21 * catchRail;
      pupil.scale.setScalar(1 - .43 * gasp - .25 * cover);
      brow.position.y = 3.49 + 1.36 * gasp + .87 * cover + .47 * bath + (sign > 0 ? .32 * frown : 0);
      brow.rotation.z = sign * (.18 + .19 * frown - .38 * gasp - .53 * bath) + .04 * swing;
    }
    for (const { arm, fore, sign } of arms) {
      const indignation = sign < 0 ? .27 * frown + .4 * talk : 0;
      const alarm = 1.58 * gasp + 1.25 * cover + 2.5 * blast + .25 * swing * catchRail;
      arm.rotation.z = sign * (-.15 + indignation + alarm + .22 * bath);
      fore.rotation.set(.23 * frown, -.15 * sign, sign * (-.3 + .58 * indignation + .79 * gasp + .29 * catchRail));
    }
    joints.forEach((part, i) => {
      part.rotation.y = !i ? .45 : .047;
      part.rotation.z = !i ? -.29 : .248 + (1 - cover) * .057 * Math.sin(i * .66 + time * 3.6);
      part.visible = cover < .91 || i < 4;
    });
    block.visible = cover > 0;
    block.scale.set(1.01 + .039 * bounce, .985 * cover, .922 - .11 * flop);
    rail.rotation.z = hot ? .18 * Math.sin(15 * (age - .58)) * Math.max(0, 1 - Math.abs(age - .81)) : 0;
    rail.position.y = 34.6 + (hot ? Math.sin(Math.PI * smooth((age - .57) / .35)) * 3.77 : 0);
    bubbles.forEach((orb, i) => {
      const u = ((age - .84) * .58 + i * .242) % 1;
      orb.visible = right && age > .86 + i * .057 && u >= 0 && u < .94;
      orb.position.set(-2.82 - 6.31 * u + 2.56 * Math.sin(i * 19 + u * 4), waterY + .81 + u * 14, 6.15 - 2.6 * u);
      orb.scale.setScalar((.74 + (i % 4) * .37) * (.25 + smooth(u / .2)) * (1 - smooth((u - .8) / .14)));
    });
    steam.forEach(({ puff, mat }, i) => {
      const u = (age - .31 - .044 * i) / 1.15;
      puff.visible = hot && u > 0 && u < 1;
      if (!puff.visible) return;
      const r = (1.69 + 1.81 * u) * (1 + .12 * Math.cos(i * 27));
      puff.scale.set(r, r * (i % 3 === 0 ? 1.74 : 1), r);
      puff.position.set(1.14 + (5.66 + 3.71 * u) * Math.sin(i * 17), waterY + 1.65 + u * 29, 2.9 + Math.cos(i) * 3.88);
      mat.opacity = .73 * (1 - u);
    });
    return { star: project(point(glint)), dive };
  }
  return act;
}
