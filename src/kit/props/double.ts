import * as THREE from 'three';
import { bend, clamp, lerp, smooth, type Pose } from '../../sim/stunt';
import { cable } from './plugs';
import { colour, type Toys } from './circus';
import { between, hook, mount, point } from './rig';
import { box, brass, group, oval, spool } from './workshop';

const down = new THREE.Vector3(0, -1, 0);
const worldTurn = (o: THREE.Object3D) => o.getWorldQuaternion(new THREE.Quaternion());
function aim(bone: THREE.Object3D, d: THREE.Vector3) {
  bone.quaternion.copy(worldTurn(bone.parent!).invert()).multiply(new THREE.Quaternion().setFromUnitVectors(down, d.normalize()));
}
function limb(stock: Toys, torso: THREE.Group, side: string, leg: boolean) {
  const prop = stock(leg ? 'leg' : 'arm'), bare = !prop.children.length;
  const ax = leg ? 'Hip' : 'Shoulder', a = leg ? 5.903 : 5.8, b = leg ? 6.27 : 5.71;
  const left = side === 'L';
  const root = hook(prop, ax), joint = hook(root, leg ? 'Knee' : 'Elbow', 0, -a);
  const end = hook(joint, leg ? 'Ankle' : 'Wrist', 0, -b);
  const pin = hook(torso, ax + side, (leg ? 4.6 : 10.1) * (left ? -1 : 1), leg ? -6.41 : 3.46, left ? 1 : -1);
  mount(pin, prop, ax);
  if (bare) {
    spool(root, 0xd78f54, 0, -a / 2, 0, 1, a);
    spool(joint, 0xd78f54, 0, -b / 2, 0, 1, b);
    oval(joint, brass, 0, 0, 0, 1.34, 1.34, 1.34);
    if (!leg) oval(end, 0xe39652, 0, 0, 0, 1.6, 1.6, 1.6);
  }
  const shoe = leg ? stock('shoe') : undefined;
  if (shoe) {
    if (!shoe.children.length) {
      hook(shoe, 'AnkleSeat', 0, 3.558);
      box(shoe, 0xfff3ce, 1.18, .317, 0, 6.93, .634, 3.717, .236);
      box(shoe, 0xc51918, 0, 1.921, 0, 4.04, 3.12, 3.515, .79);
      oval(shoe, 0xc51918, 2.54, 1.239, 0, 2.07, .964, 1.798);
      for (const i of [-1, 1]) box(shoe, 0xfff3ce, 1.34 + i * .42, 2.83, .04, .26, .28, 3.16, .091);
    }
    mount(end, shoe, 'AnkleSeat');
  }
  const sole = shoe && hook(shoe, 'Ground', 1.185);
  let reach = 0;
  function pose(target: THREE.Vector3, angle = 0) {
    const d = target.sub(point(root));
    reach = d.length() - a - b;
    const v = new THREE.Vector3(...bend(d.toArray(), a, b, leg ? 1 : -1));
    // Keep the hanging right elbow outside the chest. A rotation about
    // the shoulder-to-wrist axis preserves both lengths and the wrist.
    if (!leg && !left) {
      const out = smooth((-d.y - 2.04) / 4.16) * smooth((d.x + .56) / 1.56);
      if (out) v.applyAxisAngle(d.clone().normalize(), -Math.PI * out);
    }
    aim(root, v.clone());
    aim(joint, d.sub(v));
    if (leg) end.quaternion.copy(worldTurn(joint).invert()).multiply(
      new THREE.Quaternion().setFromEuler(new THREE.Euler(0, -.214, angle)));
  }
  return { pose, root, end, joint, sole, shoe, get reach() { return reach; } };
}

export function double(stock: Toys, world: THREE.Group) {
  const torso = group(world), body = stock('chest'), face = stock('head');
  if (!body.children.length) box(body, 0x9d1717, 0, 0, 0, 20.8, 14, 7, .62);
  if (!face.children.length) {
    const skull = hook(face, 'Head', 0, 4.37);
    oval(skull, 0xd7944f, 0, 0, 0, 4.31, 4.4, 4.37);
    oval(skull, 0xdc402e, 0, 2.1, 0, 4.64, 3.6, 4.64);
    for (const side of [-1, 1]) oval(skull, 0x311710, side * 1.71, -.17, 4.04, .45, .52, .45);
  }
  mount(torso, body, 'Centre');
  mount(hook(body, 'Neck', 0, 7.956, .102), face, 'NeckPin');
  const head = hook(face, 'Head'), hair = hook(head, 'Moustache', 0, -1.356, 4.299);
  const scarf = mount(hook(body, 'ScarfSeat', 0, 7.596), stock('scarf'), 'Tie');
  const top = hook(scarf, 'TailUpper'), tail = hook(scarf, 'TailLower');
  const eyes = ['EyeL', 'EyeR'].map(k => hook(head, k));
  const mouth = hook(head, 'Mouth'), sweat = hook(head, 'Sweat');
  const gasp = oval(head, 0x321207, .069, -2.51, 3.984, .64, .66, .38);
  const arms = ['L', 'R'].map(k => limb(stock, torso, k, false));
  const legs = ['L', 'R'].map(k => limb(stock, torso, k, true));
  const knee = legs[0], takeUp = group(knee.root, -.253, -.78, 1.69);
  const pull = hook(knee.joint, 'Pull', .742, -1.695, 1.035);
  const tendon = cable(world, .272, colour.reel);
  tendon.material.emissive.setHex(0x09731a);
  function flex(tension?: number) {
    tendon.mesh.visible = tension != null;
    if (tension == null) return;
    const a = between(world, takeUp), b = between(world, pull);
    const mid = a.clone().lerp(b, .47);
    mid.x -= 2.07 * (1 - tension);
    mid.y -= 1.46 * (1 - tension);
    mid.z += .683;
    tendon.material.emissiveIntensity = .18 + 2.78 * tension;
    tendon.path([a, mid, b]);
  }
  const arm = hook(arms[1].joint, 'ArmIn', 0, -2.611, 1.097);
  function pose(p: Pose, t: number, pant = 0, nervous = false) {
    torso.position.set(...p.centre);
    torso.rotation.set(...p.turn);
    const flutter = Math.sin(t * 7.2);
    head.rotation.set(.039 + p.nod + .05 * pant, .367 - .18 * p.droop - 1.32 * smooth((p.turn[2] - .26) / .35), .142 - .244 * p.droop);
    top.rotation.z = .077 * flutter + .48 * p.droop;
    tail.rotation.z = .085 * Math.sin(t * 7.2 + 2) + .68 * p.droop;
    const blink = Math.max(0, Math.cos(t * 2 - 3.55)) ** 172;
    eyes.forEach(e => { e.scale.y = 1 - .94 * blink; });
    sweat.visible = nervous || pant > 0;
    mouth.visible = !pant;
    gasp.visible = !!pant;
    gasp.scale.y = .42 + .6 * pant;
    for (const i of [0, 1]) {
      const wrist = new THREE.Vector3(...p.hands[i]);
      wrist.lerp(new THREE.Vector3(i ? 12.84 : -12.84, -6.69, 1.81), p.droop);
      arms[i].pose(torso.localToWorld(wrist));
      legs[i].pose(new THREE.Vector3(...p.feet[i]), p.angles[i]);
    }
  }
  return { torso, head, hair, mouth, arm, legs, arms, pose, flex, tendon };
}

/** The same glued-on moustache in both shots. The glue pin follows the
 * helmet until takeoff, then the moving bill of the director. */
export function whiskers(stock: Toys, world: THREE.Group, hair: THREE.Object3D, duck: THREE.Group) {
  const root = group(world), curls = stock('whiskers');
  if (!curls.children.length) for (const i of [-1, 1]) oval(curls, 0x2e1207, i * 1.4, 0, 0, 1.95, .73, .51);
  mount(root, curls, 'Glue');
  const bill = group(duck, 8.41, 11.058, -1.239);
  const land = new THREE.Quaternion().setFromEuler(new THREE.Euler(.144, -.521, -.019));
  function act(t: number) {
    const u = clamp((t - .5) / 1.21);
    root.position.copy(between(world, hair)).lerp(between(world, bill), u);
    root.position.y += 35.1 * u * (1 - u);
    root.quaternion.copy(worldTurn(hair)).slerp(land, smooth(u));
    root.rotateZ(Math.PI * 2 * u);
    root.scale.setScalar(lerp(1, 1.037, u));
  }
  return { root, bill, act };
}
