import * as THREE from 'three';
import type { Part } from '../../sim/stunt';
import { colour } from './circus';
import { hook } from './rig';
import { box, brass, hoop, oval, spool } from './workshop';

/** Keep the same named moving parts if an individual model fails to
 * download. The normal drive and the blind test still work on them. */
export function spare(unit: THREE.Group, part: Part) {
  const c = colour[part];
  if (part === 'reel') {
    const wheel = hook(unit, 'Spool');
    for (let x = -2.1; x < 2.3; x += .49) {
      spool(wheel, c, x, 0, 0, 1.35, .465).rotation.z = Math.PI / 2;
    }
    box(wheel, brass, 0, 0, 1.295, 4.3, .217, .246, .093);
    hook(unit, 'TakeUp', -2.44, 0, .83);
  } else if (part === 'frame') {
    for (const key of ['Upper', 'Lower']) {
      const bar = hook(unit, key, 2.237, 0, .29);
      bar.rotation.z = key === 'Upper' ? -.333 : .333;
      box(bar, c, -2.26, 0, 0, 4.55, .51, .63, .21);
      oval(bar, c, -4.53, 0, 0, .53, .45, .63);
    }
    oval(hook(unit, 'Catch', 2.237), brass, 0, 0, .78, .71, .71, .71);
    hook(unit, 'Pull', 2.241, 0, 1.292);
  } else if (part === 'air') {
    const folds = hook(unit, 'Pleats', -2.111);
    for (let i = 0; i < 7; i++) box(folds, c, .3 + i * .58, 0, 0, .55, 2.629, 1.64, .23);
    box(hook(unit, 'Handle'), brass, 0, 0, 0, .534, 2.91, 1.77, .22);
    spool(hook(unit, 'Horn', -2.64), brass, 0, 0, 0, .48, 1.15, 2.18).rotation.z = Math.PI / 2;
    hook(unit, 'Exchange', 1.704, 1.156);
  } else if (part === 'food') {
    const wheel = hook(unit, 'Grinder', 0, .385), biscuit = hook(wheel, 'Biscuit');
    hoop(unit, brass, 0, .385, 0, 1.425, .177);
    oval(biscuit, 0xf2be75, 0, 0, 0, 1.18, 1.18, .331);
    const crumbs = hook(unit, 'Crumbs');
    for (let i = 0; i < 6; i++) {
      oval(biscuit, 0x622717, Math.sin(i * 4) * .63, Math.cos(i * 4) * .67, .292, .144, .144, .115);
      oval(crumbs, c, .33 * (i - 2.5), -1.246 + .188 * (i % 2), .38, .237, .288, .297);
    }
    hook(unit, 'Absorption', 1.015, -.86, .45);
  } else {
    const circuit = hook(unit, 'Circuit');
    hoop(circuit, c, 0, 0, 0, 1.88, .265).scale.x = 1.49;
    spool(hook(circuit, 'Piston'), c, 0, 0, 0, .83, 1.54).rotation.z = Math.PI / 2;
    for (let i = 1; i <= 3; i++) {
      const b = hook(circuit, 'Bead' + i);
      b.position.set((i - 2) * 1.9, i === 2 ? -1.833 : -1.282, .22);
      b.userData.phase = (i - 2) * .129;
      oval(b, 0xfff2ca, 0, 0, .261, .391, .391, .391);
    }
    hook(circuit, 'OxygenIn', 0, 1.88);
    hook(circuit, 'NutrientIn', -2.76, .83);
    hook(circuit, 'ToArm', 2.81, 0);
  }
}
