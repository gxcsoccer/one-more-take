import * as THREE from 'three';
import { meshes } from '../assets';
import { clamp } from '../../sim/ice';
import { type Get, unlitShadow } from './iceKitchen';
import { hook } from './rig';
import { group, oval } from './workshop';
import { contactShadow } from './track';

// Opaque faces stay readable behind the most distant ice layer.
const layers: Record<string, number> = {
  Meltwater: 1,
  BlueCore: 2,
  SnowMilk: 3,
  TinyAir: 4,
  IceShell: 5,
  Frost: 6,
  ColdMist: 9,
  IceDepth: 1,
  IceWindow: 2,
  IceWall: 3,
  CutEdge: 4,
  FacetVeil: 5,
  Fracture: 6,
};
function glass(model: THREE.Object3D) {
  for (const part of meshes(model)) {
    if (Array.isArray(part.material) || !part.material.transparent) continue;
    part.castShadow = part.receiveShadow = false;
    part.material.depthWrite = false;
    part.renderOrder = layers[part.material.name] ?? 4;
  }
}

export function pedestal(parent: THREE.Group, get: Get) {
  const base = get('pedestal');
  parent.add(base);
  contactShadow(base, 30, 27, 1.4);
  const deck = group(parent, 0, 4.86, 0);
  contactShadow(deck, 22, 14, 0);
  return { deck, base };
}

export function need(parent: THREE.Group, get: Get, thaw: boolean) {
  const badge = get(thaw ? 'need-hot' : 'need-cold');
  parent.add(badge);
  const trail = badge.getObjectByName('Trail');
  unlitShadow(badge);
  return {
    badge,
    place(size: number, right: boolean) {
      badge.position.set((right ? 17.92 : -19.97) * size, 4.86 + (thaw ? 17.42 : 18.72) * size, 0);
      badge.scale.setScalar(0.795 * size);
      if (trail) trail.scale.x = right ? -1 : 1;
    },
  };
}

export function queen(parent: THREE.Group, get: Get) {
  const model = get('queen');
  model.rotation.y = -0.124;
  glass(model);
  parent.add(model);
  const rig = hook(model, 'heat-queen');
  const body = hook(model, 'IceDuck'),
    head = hook(model, 'Head'),
    hat = hook(model, 'Crown');
  const water = hook(model, 'Puddle'),
    mist = hook(model, 'ColdMist');
  const face = hook(model, 'Face'),
    bill = hook(model, 'Bill'),
    jaw = hook(model, 'Jaw');
  const sides = (['L', 'R'] as const).map((suffix, i) => {
    const eye = hook(model, 'Eye' + suffix),
      lid = hook(model, 'Lid' + suffix);
    const brow = hook(model, 'Brow' + suffix),
      wing = hook(model, 'Wing' + suffix);
    return {
      eye,
      lid,
      brow,
      wing,
      shoulder: wing.position.clone(),
      sign: i ? 1 : -1,
      hasLid: meshes(lid).length > 0,
      browY: brow.position.y,
      lidHome: lid.position.clone(),
    };
  });
  // The face follows the head until the last chip of ice disappears.
  // Keep its proportions as the ice below it collapses into a puddle.
  const home = head.position.clone(),
    beakY = bill.position.y;
  rig.add(face);
  // One bead wells up on her temple, stretches, then falls to the set.
  const drip = group(rig);
  const profile = [
    [0, -1.48],
    [0.83, -1.24],
    [1.22, -0.61],
    [1.25, 0.12],
    [0.92, 0.97],
    [0.4, 1.78],
    [0, 2.82],
  ];
  const drop = new THREE.Mesh(
    new THREE.LatheGeometry(
      profile.map(([x, y]) => new THREE.Vector2(x, y)),
      20
    ),
    new THREE.MeshStandardMaterial({ color: 0x068ee6, emissive: 0x005c9b, roughness: 0.18 })
  );
  const rim = new THREE.Mesh(drop.geometry, new THREE.MeshBasicMaterial({ color: 0xe7ffff, side: THREE.BackSide }));
  rim.scale.set(1.15, 1.13, 1.15);
  drip.add(rim, drop);
  oval(drip, new THREE.MeshBasicMaterial({ color: 0xffffff }), -0.45, 0.48, 1.09, 0.32, 0.53, 0.18);
  return (t: number, heat: number, damage: number, safe: boolean, tap = 0, guard = 0, worry = 0, bow = 0) => {
    const melt = THREE.MathUtils.smoothstep(damage, 0, 1);
    // Fold the wings up as the glow hits the guard, peek out one
    // eye at a time, then spring back up when the far end stays cold.
    const cover = THREE.MathUtils.smoothstep(guard, 0, 0.24);
    const startle = cover * (1 - THREE.MathUtils.smoothstep(guard, 1.13, 1.67));
    const cheer = THREE.MathUtils.smoothstep(guard, 1.54, 1.88);
    const fall = clamp((guard - 0.81) / 0.89);
    const bead = THREE.MathUtils.smoothstep(guard, 0.19, 0.61) * (1 - THREE.MathUtils.smoothstep(fall, 0.86, 1));
    drip.visible = bead > 0;
    drip.position.set(9.32 + 0.45 * fall, 16.19 - 1.55 * fall - 13.57 * fall * fall, 6.92);
    drip.scale.set(1.47 * bead, bead * (1.38 + 0.43 * fall), 1.4 * bead);
    drip.rotation.z = 0.23 - 0.26 * fall;
    const relief = Math.max(Number(safe), cheer);
    const shock = (1 - relief) * Math.max(clamp(heat * 1.6), tap * 0.83, startle) * (1 - melt);
    const bob =
      (0.095 + 0.73 * relief) * Math.abs(Math.sin(t * 5.86)) * (1 - melt) +
      tap * 1.54 +
      3.34 * Math.sin(Math.PI * clamp((guard - 1.58) / 0.75));
    body.visible = melt < 0.997;
    body.scale.set(1 + 0.17 * melt, 1 - 0.975 * melt, 1 + 0.12 * melt);
    body.position.y = bob - bow * 1.25;
    head.position.copy(home);
    head.position.x += 0.84 * shock - 0.18 * relief + shock * 0.28 * Math.sin(t * 33);
    head.position.y += 0.514 * shock + 0.38 * relief - 2.91 * startle - 2.1 * bow - 0.5 * Math.abs(worry);
    head.rotation.set(
      -0.007 + 0.135 * shock - 0.069 * relief + 0.21 * worry + 0.64 * bow,
      0.06 * shock - 0.11 * relief,
      -0.244 * shock + 0.123 * relief + 0.024 * Math.sin(t * 3)
    );
    face.position.set(
      THREE.MathUtils.lerp(head.position.x, 1.612, melt),
      THREE.MathUtils.lerp(head.position.y, 0.717, melt) + bob,
      THREE.MathUtils.lerp(head.position.z, -0.31, melt)
    );
    face.rotation.set(
      THREE.MathUtils.lerp(head.rotation.x, 0.193, melt),
      THREE.MathUtils.lerp(head.rotation.y, 0.037, melt),
      THREE.MathUtils.lerp(head.rotation.z, -0.073, melt)
    );
    face.scale.setScalar(1 - 0.072 * melt);
    hat.position.set(
      THREE.MathUtils.lerp(-1.07 + 2.05 * shock - 0.766 * relief, 2.22, melt),
      THREE.MathUtils.lerp(
        15.91 + 0.8 * shock + 0.317 * relief - 3.08 * startle - 0.5 * Math.abs(worry) - 3.32 * bow,
        0.444,
        melt
      ) + bob,
      THREE.MathUtils.lerp(-0.165 - 0.601 * shock + 2.65 * bow, -1.74, melt)
    );
    hat.rotation.set(
      -0.11 * melt + 0.58 * bow,
      0.245 * melt,
      THREE.MathUtils.lerp(0.021 - 0.396 * shock + 0.25 * relief + 0.036 * Math.sin(t * 5), -0.384, melt)
    );
    bill.position.y = beakY + 0.49 * melt + 0.1 * shock;
    bill.scale.set(1 - 0.294 * shock, 1 + 0.47 * shock, 1 + 0.015 * shock);
    jaw.rotation.x = 0.241 * shock + 0.088 * relief + 0.126 * tap;
    jaw.scale.y = 1 + 0.59 * shock;
    const smile = safe || cheer > 0.86;
    const blink = !shock && !melt && (t + 1.41) % 3.11 < 0.113;
    for (const { eye, lid, brow, wing, shoulder, sign, hasLid, browY, lidHome } of sides) {
      eye.visible = !smile || !hasLid;
      const peek = guard > 0.23 && guard < (sign < 0 ? 0.84 : 1.39);
      eye.scale.set(1 + 0.34 * shock, blink || peek ? 0.09 : 1 + 0.49 * shock, 1);
      lid.position.copy(lidHome);
      if (smile) {
        lid.position.x -= 0.128;
        lid.position.y -= 0.863;
        lid.position.z += 0.666;
      }
      lid.rotation.z = smile ? -sign * 0.137 : 0;
      lid.scale.set(
        1 + 0.19 * shock + 0.06 * relief,
        1 + 0.23 * shock + 0.14 * relief,
        1 + 0.13 * shock + 0.11 * relief
      );
      brow.rotation.z = sign * (-0.49 * shock + 0.227 * relief + 0.464 * melt + 0.63 * Math.abs(worry));
      brow.position.y = browY + 0.453 * shock - 0.279 * melt;
      const shield = cover * (1 - THREE.MathUtils.smoothstep(guard, sign < 0 ? 0.73 : 1.14, sign < 0 ? 1.14 : 1.68));
      const flap =
        -0.126 + shock * (sign === 1 ? 1.738 : 0.995) + relief * (0.48 + (0.105 + 0.78 * cheer) * Math.sin(guard * 15));
      wing.position.copy(shoulder);
      wing.position.y += 6.96 * shield;
      wing.position.z += 1.65 * shield;
      wing.scale.set(1 + 1.06 * shield, 1 + 0.51 * shield, 1 + 0.22 * shield);
      wing.rotation.z = sign * THREE.MathUtils.lerp(flap, 2.12 + 0.063 * Math.sin(guard * 32), shield);
      wing.rotation.x = -0.31 * shock * (1 - shield);
    }
    water.scale.set(1 + 0.976 * melt, 1 + 1.224 * melt, 1 + 1.16 * melt);
    mist.visible = melt < 0.71;
  };
}

export function duckling(parent: THREE.Group, get: Get, canCarry = false) {
  const duck = get('duckling');
  function block(ice: THREE.Group) {
    parent.add(ice);
    glass(ice);
    return { ice, sound: hook(ice, 'Knock') };
  }
  const plain = block(get('ice-block'));
  const prize = canCarry ? get('ice-block-spoon') : undefined;
  const sealed = prize?.getObjectByName('FrozenSpoon') ? block(prize) : undefined;
  parent.add(duck);
  glass(duck);
  const body = hook(duck, 'Duck'),
    head = hook(duck, 'Head'),
    bill = hook(duck, 'Bill'),
    jaw = hook(duck, 'Jaw');
  const left = hook(duck, 'WingL'),
    right = hook(duck, 'WingR'),
    browL = hook(duck, 'BrowL'),
    browR = hook(duck, 'BrowR');
  const pool = hook(duck, 'MeltPool'),
    drops = hook(duck, 'Drops');
  const wingX = left.position.x,
    headX = head.position.x;
  const eyes = [hook(duck, 'EyeL'), hook(duck, 'EyeR')];
  return (time: number, thaw: number, heat: number, tap = 0, carries = false, settled = false) => {
    // Both shells have the same silhouette. Swap to the empty shell on
    // the first thaw frame so the steel spoon cannot shrink with the ice.
    const chosen = sealed && carries && thaw === 0 ? sealed : plain;
    const { ice, sound } = chosen;
    if (sealed) sealed.ice.visible = false;
    plain.ice.visible = false;
    const freed = thaw === 1,
      frozen = 1 - thaw;
    const beat = time % 2.36;
    const knock = frozen * Math.max(0, 1 - Math.min(Math.abs(beat - 0.44), Math.abs(beat - 0.82)) / 0.16, tap);
    const wave = (freed ? 0.19 + 0.81 * Math.abs(Math.sin(time * 6.3)) : 0) + tap;
    ice.visible = !freed;
    ice.scale.set(1 - 0.08 * thaw, Math.sqrt(frozen), 1 - 0.08 * thaw);
    ice.rotation.z = 0.044 * tap + 0.017 * knock;
    sound.visible = knock > 0.19;
    pool.scale.setScalar(0.963 + 0.812 * thaw);
    const lean = heat * frozen;
    head.position.x = headX - 0.111 * knock - 0.43 * lean;
    head.rotation.set(
      -0.084 * thaw + 0.27 * lean,
      0.186 * wave - 0.27 * lean,
      0.055 * knock + 0.176 * wave + 0.126 * lean
    );
    body.position.y = 1.074 * wave + 0.182 * thaw + 1.29 * tap;
    body.rotation.z = 0.059 * wave + 0.217 * lean;
    left.position.x = wingX - 0.421 * knock;
    left.rotation.z = -0.212 * knock + 0.561 * wave - 0.74 * lean;
    right.rotation.z = -0.12 * wave;
    jaw.rotation.x = 0.137 * knock + 0.207 * thaw + 0.158 * wave;
    bill.scale.set(1 - 0.113 * frozen, 1 + 0.125 * frozen, 1);
    browL.rotation.z = -0.23 * frozen;
    browR.rotation.z = 0.23 * frozen;
    drops.visible = freed && (!settled || tap > 0);
    drops.position.y = 7.31 + 1.33 * wave;
    drops.scale.setScalar(1.18);
    drops.rotation.z = 0.081 * wave;
    for (const eye of eyes) eye.scale.y = freed && (time + 0.91) % 3.2 < 0.106 ? 0.1 : 1;
    return chosen === sealed;
  };
}
