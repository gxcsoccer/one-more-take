import * as THREE from 'three';
import type { double } from './double';
import type { Drive, mechanisms } from './mechanisms';
import { between, hook } from './rig';
import { box, group, oval } from './workshop';
import { smooth } from '../../sim/stunt';

/** The snack follows the palm, mouth, then grinder. Only the small
 * nutrient marker leaves the grinder for the red pump. */
export function gesture(actor: ReturnType<typeof double>, rig: ReturnType<typeof mechanisms>) {
  const { torso, arms, mouth } = actor;
  const snack = group(torso), cookie = rig.biscuit.clone();
  if (cookie instanceof THREE.Mesh || cookie.children.length) snack.add(cookie);
  else oval(snack, 0xeba844, 0, 0, 0, .84, .84, .26);
  const hand = hook(arms[1].end, 'Palm', 0, 0, 1.575);
  const growl = group(torso, -1.51, .223, 6.17);
  const cream = new THREE.MeshBasicMaterial({ color: 0xffefb9 });
  for (const i of [-1, 0, 1]) {
    box(growl, cream, i * .66, 0, 0, 1.07, .237, .188, .083).rotation.z = i ? -.866 : .866;
  }
  const puffs = Array.from({ length: 3 }, () => oval(torso, 0xe3f7ff, 0, 0, 0, .55, .42, .45));
  function act(f: Drive) {
    const { cue, show, action = 0, clock } = f;
    growl.visible = cue === 'food';
    growl.scale.setScalar(.76 + .43 * Math.cos(clock * 13) ** 2);
    growl.position.y = .32 + .24 * Math.cos(clock * 19);
    snack.visible = cue === 'food' || (show === 'food' && action < .25 && f.fault !== show);
    if (snack.visible) {
      const bite = smooth(action / .136), drop = smooth((action - .136) / .114);
      snack.position.copy(between(torso, hand)).lerp(between(torso, mouth), bite)
        .lerp(between(torso, rig.biscuit), drop);
      snack.position.z += 1.094 * (1 - drop);
      snack.rotation.z = .19 * Math.sin(clock * 3.4) - drop * 1.43;
      snack.scale.setScalar(1.687 - .76 * bite);
    }
    puffs.forEach((puff, i) => {
      const age = (clock * 1.27 + .934 * i) % 1;
      puff.visible = cue === 'air' && age < .65;
      if (!puff.visible) return;
      puff.position.copy(between(torso, mouth));
      puff.position.x += 1.3 + 12 * age;
      puff.position.y -= 1.3 + 2.4 * age + .62 * Math.sin(i * 4.25);
      puff.position.z += 2.8;
      puff.scale.setScalar(.63 + .28 * Math.cos(age * 7));
    });
  }
  return { act, snack, growl };
}
