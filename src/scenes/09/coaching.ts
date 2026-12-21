import * as T from 'three';
import { group, oval } from '../../kit/props/workshop';
import { smooth, type Leaf } from '../../sim/grow';
import type { CloseUp } from './take';

// The wing lands on the red glass. Its span follows the projected
// shutter on every screen, including when the camera turns.
export function stopWing(trigger: T.Group) {
  const wing = group(trigger, 0, 0, 1.21);
  wing.rotation.z = 0.28;
  const down = new T.MeshStandardMaterial({
    color: 0xffbf23,
    emissive: 0x823000,
    emissiveIntensity: 0.63,
    roughness: 0.71,
  });
  oval(wing, down, 0, -0.31, 0, 1.34, 0.98, 0.41);
  for (const i of [-1, 0, 1]) {
    const feather = oval(wing, down, i * 0.69, 0.49, 0.13, 0.51, 1.1 - 0.17 * Math.abs(i), 0.36);
    feather.rotation.z = -i * 0.16;
  }
  oval(wing, down, 1.04, -0.27, 0.15, 0.48, 0.89, 0.3).rotation.z = -0.89;
  return wing;
}

// The photographer frames a portrait, peers through the camera or fans
// himself. All three actions start at the same two shoulder pivots.
export function coaching(parent: T.Group) {
  const up = new T.Vector3(0, 1, 0);
  const axis = new T.Vector3();
  const wings = [-1, 1].map((side) => {
    const wing = group(parent);
    const hinge = new T.Vector3(25.1 + 2.3 * side, 12.8, 18 + 1.5 * side);
    const arm = oval(wing, 0xffae14, 0, 0, 0, 1, 1, 1);
    const hand = group(wing);
    oval(hand, 0xffc220, 0, 0, 0, 1.68, 1.8, 0.92);
    const tips = [-1, 0, 1].map((i) => oval(hand, 0xffd337, i * 0.86, 1.42, 0, 0.73, 1.74, 0.72));
    const thumb = oval(hand, 0xffce32, 1.7, 0.31, 0, 1.57, 0.7, 0.69);
    return (amount: number, to: T.Vector3, angle: number, fold: number) => {
      wing.visible = amount > 0.02;
      if (!wing.visible) return;
      hand.position.lerpVectors(hinge, to, amount);
      arm.position.lerpVectors(hinge, hand.position, 0.5);
      axis.subVectors(hand.position, hinge);
      arm.scale.set(1.21 * amount, 0.54 * axis.length(), 1.12 * amount);
      arm.quaternion.setFromUnitVectors(up, axis.normalize());
      hand.scale.setScalar(amount);
      hand.rotation.set(0.12, 0, angle);
      thumb.rotation.z = side * fold * 0.86;
      tips.forEach((tip, i) => {
        tip.rotation.z = (1 - i) * (0.26 - fold * 0.16);
        tip.rotation.x = 1.67 * fold;
        tip.position.z = fold * 1.34;
      });
    };
  });
  const at = new T.Vector3();
  return (c: CloseUp, reduced: boolean, vein: (leaf: Leaf, ratio: number) => T.Vector3) => {
    const t = c.active;
    const intro = c.day === 1 && c.firstTouch === undefined;
    const frame = intro ? smooth(t / 0.49) : 0;
    const droop = intro ? smooth((t - 1.71) / 0.86) * (1 - smooth((t - 3.2) / 0.67)) : 0;
    const throwTime = c.flight;
    const shield = Math.max(c.glare, throwTime < 0 ? 0 : 1 - smooth((throwTime - 1.13) / 0.55));
    const check = c.active - c.checkedAt;
    const shrug = c.hungryPreview ? 0 : smooth((check - 4.09) / 0.47) * (1 - smooth((check - 7.69) / 0.41));
    const heat = c.testing || c.photo !== undefined ? -1 : (c.heat?.fan ?? -1);
    const fan = smooth(heat / 0.29) * (1 - smooth((heat - 2.93) / 0.37));
    if (frame > 0) {
      wings[0](frame, at.set(9.85, 20.8 - 2.5 * droop, 23), 0.11, 0);
      wings[1](frame, at.set(14.2, 28.2 - 2.5 * droop, 22), Math.PI + 0.1, 0);
    } else if (shield > 0) {
      // Shade the eyes, reach for the hat and follow the parasol out.
      const grab = smooth(throwTime / 0.54);
      const toss = smooth((throwTime - 0.54) / 0.52);
      at.set(18.6 + 4.39 * grab - 11.4 * toss, 22.9 + 5.34 * grab + 0.63 * toss, 21.73);
      wings[0](shield, at, 1.36 - 1.53 * grab + 1.26 * toss, 0.61 * grab * (1 - toss));
      wings[1](0, at, 0, 0);
    } else if (fan > 0 && c.heat) {
      const reach = smooth((heat - 1.11) / 0.94);
      const curl = smooth((heat - 1.98) / 0.58);
      const beat = reduced ? 0 : Math.sin(heat * 14);
      at.set(15.6 + beat * 1.08, 21.34, 22.5);
      const leaf = vein(c.plant.leaves[c.heat.suggest(c.plant)], 0.89);
      leaf.x += 2.2;
      leaf.y += 2.17 - 1.09 * curl;
      leaf.z += 3;
      at.lerp(leaf, reach);
      wings[0](fan, at, (1 - reach) * beat * 0.64 + reach * (1.54 + curl * 0.93), curl);
      wings[1](0, at, 0, 0);
    } else {
      wings[0](shrug, at.set(13.92, 18.12, 22.1), 1.12, 0.19);
      wings[1](shrug, at.set(31.3, 17.18, 21.5), -1.24, 0.19);
    }
    return { busy: Math.max(frame, fan, shrug, shield) > 0.01, frame, droop, shrug };
  };
}
