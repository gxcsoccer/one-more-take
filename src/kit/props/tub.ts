import * as THREE from 'three';
import { clamp01 } from '../../sim/heat';
import { between, hook, mount, numerals, ticket, tint, type Stock } from './bathroom';
import { windUpDuck } from './duck';
import { contactShadow } from './track';
import { box, brass, glow, group, hoop, oval, spool } from './workshop';

export type Reaction = '' | 'hot' | 'cold' | 'late' | 'right';
export const bathX = 9.21345, bathZ = 22;
const angle = (c: number) => (35 - c) * Math.PI / 36;

export function tub(stock: Stock, world: THREE.Group) {
  const root = stock('tub');
  world.add(root);
  root.position.set(bathX, 0, bathZ);
  if (!root.children.length) {
    spool(root, 0x106267, 0, 8, 0, 17, 12).scale.z = 10;
    const rim = hoop(root, 0xfff2c6, 0, 14, 0, 17, .78);
    rim.rotation.x = Math.PI / 2;
    rim.scale.y = .59;
    for (const x of [-12, 12]) for (const z of [-6, 6]) oval(root, brass, x, 1.4, z, 1.3, 1.4, 1.3);
  }
  contactShadow(root, 49, 31, 0);
  const water = hook(root, 'WaterSurface', 0, 10.28345);
  if (!water.children.length && !(water instanceof THREE.Mesh)) oval(water, 0x3acfc7, 0, 0, 0, 16.8, .1, 9.65);
  const landing = hook(water, 'Landing', -12.646, .012, -.868);
  const gauge = stock('gauge');
  if (!gauge.children.length) {
    oval(gauge, 0xffedc3, 0, 0, 0, 4.2, 4.2, .63);
    hoop(gauge, brass, 0, 0, .3, 4.23, .3);
    box(hook(gauge, 'Needle', 0, 0, .9), 0xff0022, 0, 1.6, 0, .18, 3.2, .1);
    oval(hook(gauge, 'Target', 0, 0, .8), 0x2ac97e, 0, 3.5, 0, .27, .27, .12);
  }
  mount(hook(root, 'GaugeMount', 0, 8.188, 10.452), gauge, 'Hub');
  const hub = hook(gauge, 'Hub'), needle = hook(gauge, 'Needle'), target = hook(gauge, 'Target');
  const write = numerals(hook(hub, 'LiveRead', 0, -1.603, .754));
  const old = ticket(stock, hook(root, 'SlateHook', -8.85, 8.515, 9.702), .917, true);
  const towel = stock('towel');
  if (!towel.children.length) box(towel, 0xb21129, 0, -6, 1.9, 11.44, 12.5, .54, .24);
  const hookTop = hook(root, 'TowelHook', 0, 14.799, 10.57);
  mount(hookTop, towel, 'RimContact');
  const bottom = towel.position.clone();
  // A sequence of ink dots follows the pointer on a reveal. They share
  // its origin and calibration, including when the last pour was zero.
  const path = Array.from({ length: 16 }, () => oval(hub, 0xbf4c17, 0, 0, .83, .074, .074, .062));
  function dial(celsius: number, goal: number | null, prior: number | null, uncover = 1) {
    write(celsius);
    needle.rotation.z = angle(celsius);
    target.visible = goal != null;
    target.rotation.z = angle(goal ?? 35);
    old(prior);
    towel.visible = uncover < 1;
    towel.position.copy(bottom);
    towel.position.z += 2.2 * clamp01(uncover * 5);
    towel.position.y += 38 * uncover ** 2;
    const mark = angle(prior ?? celsius), span = angle(celsius) - mark;
    path.forEach((dot, i) => {
      dot.visible = prior != null && uncover === 1 && i <= Math.abs(span) * 16;
      const a = mark + i * Math.sign(span) / 16;
      dot.position.set(-3 * Math.sin(a), 3 * Math.cos(a), .83);
    });
  }
  function fill(parts: number) {
    const { at12 = 10.283449, perPortion = .286121 } = water.userData;
    water.position.y = at12 + (parts - 12) * perPortion;
  }
  return { root, hub, dial, water, fill, landing, towel };
}

export function cast(stock: Stock, water: THREE.Object3D) {
  const { body, key } = windUpDuck(false), seat = hook(water, 'StarSeat', 5.043, 0, -1.717);
  seat.add(body);
  body.scale.setScalar(1.145);
  const hat = stock('cap');
  if (!hat.children.length) oval(hook(hat, 'Cap'), 0xe93171, 0, .4, 0, 5.15, 2.9, 5.15);
  mount(group(body, 2.6, 14.825), hat, 'HatSeat');
  const brow = hook(hat, 'Brow'), cap = hook(hat, 'Cap');
  const capHome = cap.position.clone();
  const valets = ['ValetLeft', 'ValetRight'].map((name, i) => {
    const bird = stock('valet'), seat = hook(water, name, i ? -3.131 : -8.318, 0, i ? 3.268 : .194);
    if (!bird.children.length) {
      bird.add(windUpDuck(false).body);
      oval(hook(bird, 'Bonnet', 2.6, 14), i ? 0xa67cea : 0x24aaac, 0, 0, 0, 5, 2, 5);
    }
    const swivel = group(seat);
    mount(swivel, bird, 'Seat', seat.userData.scale ?? (i ? .331 : .311));
    swivel.rotation.y = seat.userData.yaw ?? (i ? -.541 : 3.785);
    const bonnet = hook(bird, 'Bonnet');
    tint(bonnet, 'bonnet', i ? 0xb18dec : 0x33c3cf);
    return { swivel, bonnet, nod: hook(bird, 'Nod'), bill: hook(bird, 'Bubbles', 8.157, 10) };
  });
  const suds = stock('lather');
  water.add(suds);
  const foam = hook(suds, 'Moustache'), bubble = hook(suds, 'Bubble');
  if (!foam.children.length && !(foam instanceof THREE.Mesh)) oval(foam, 0xffffff, 0, 0, 0, .72, .65, 1.49);
  bubble.visible = false;
  const bubbles = Array.from({ length: 7 }, (_, i) => {
    const b = bubble.clone();
    water.add(b);
    b.visible = true;
    b.scale.setScalar(.35 + (i % 3) * .22);
    return b;
  });
  const wave = (a: number, delay: number) => Math.sin(44 * a) * Math.sin(Math.PI * clamp01((a - delay) / .65));
  function act(time: number, mood: Reaction, age: number, hurry: number, blind: boolean, last: boolean, hatOn = true, difference?: number) {
    const warm = Math.min(1, Math.max(0, difference ?? 0));
    const chill = Math.min(1, Math.max(0, -(difference ?? 0)));
    const comfortable = difference === 0 ? .72 + Math.sin(time * 4) * .23 : 0;
    const hot = mood === 'hot', shiver = mood === 'cold' || mood === 'late', pleased = mood === 'right';
    const jump = hot ? Math.sin(Math.PI * clamp01(age / .72)) : 0;
    const exit = last && !pleased && mood ? clamp01((age - 1.62) / 1.15) : 0;
    const lean = pleased ? clamp01(age * 1.9) : comfortable, wobble = shiver ? wave(age, 0) : chill * Math.sin(time * 35) * .86;
    const fuss = hurry * Math.sin((4 + 3 * hurry) * time);
    body.position.set(1.28 * lean + 1.59 * warm + .36 * wobble + exit * 41, -3.42 * 1.145 + .16 * Math.sin(2.1 * time)
      + jump * 8.3 + warm * .83 + Math.sin(exit * Math.PI) * 11, 0);
    body.rotation.set(0, Math.PI + .29 - exit * Math.PI, -.24 * jump + lean * .19 + warm * .24 + .053 * wobble
      + (blind ? -.067 : 0) + .05 * fuss, 'YXZ');
    key.rotation.y = time * 1.7 + 4 * jump;
    brow.rotation.z = .29 * fuss + .44 * jump - .2 * lean;
    cap.visible = hatOn;
    cap.position.copy(capHome);
    cap.position.y += warm * (1.24 + .49 * Math.sin(time * 11));
    cap.rotation.z = -.09 * fuss;
    const fly = hot ? clamp01((age - .22) / .79) : 0;
    if (fly && cap.parent) {
      const perch = new THREE.Vector3(-5.72, 3.84 + 10 * Math.sin(Math.PI * fly), 1.71);
      cap.position.lerp(cap.parent.worldToLocal(water.localToWorld(perch)), fly);
      cap.rotation.z += Math.sin(Math.PI * fly) * .32 - .14 * fly;
    }
    valets.forEach(({ swivel, bonnet, nod }, i) => {
      const tremble = shiver ? wave(age, .36 + i * .47) : .48 * wobble;
      swivel.position.y = .094 * Math.cos(time * 2.7 + 2 * i) + .128 * tremble - .68 * clamp01((fly - .72) * 6);
      swivel.rotation.z = tremble * .15;
      nod.rotation.z = -.14 * Math.sin(time * 2 + i) + jump * .45 - .4 * fly;
      bonnet.visible = fly < .89;
    });
    const swap = shiver ? clamp01((age - .78) / .54) : 0;
    suds.position.copy(between(water, valets[0].bill)).lerp(between(water, valets[1].bill), swap);
    suds.position.y += 2.69 * Math.sin(Math.PI * swap);
    suds.rotation.y = -1.15 + .38 * swap;
    suds.scale.setScalar(.61);
    bubbles.forEach((b, i) => {
      const u = (time * .17 + i * .317) % 1;
      b.position.set(-9 + 2.3 * Math.cos(i * 4 + time * .45), u * 10, -2 + i * .49);
      b.visible = u < .87;
    });
  }
  return { body, cap, act };
}

export function lights(stock: Stock, world: THREE.Group) {
  const root = stock('patience');
  world.add(root);
  root.position.set(27.07953, 26.741, 14);
  const bare = !root.children.length;
  if (bare) box(root, 0x5a301f, 0, 1.89, 0, 10.6, 3.77, 1.8, .23);
  const lamps = [1, 2, 3].map(i => {
    const bulb = hook(root, 'Light' + i, (i - 2) * 3.172, 1.89, 1.02);
    const mat = tint(bulb, 'lampRed', 0xdd160c);
    if (bare) oval(bulb, mat, 0, 0, 0, 1.08, 1.08, .43);
    const bloom = glow(bulb, 0xff2521, 0, 0, 1.17, 6);
    const rim = new THREE.Mesh(new THREE.RingGeometry(1.108, 1.217, 72, 1, Math.PI / 2),
      new THREE.MeshBasicMaterial({ color: 0xffed9e, toneMapped: false }));
    rim.position.z = .82;
    bulb.add(rim);
    return { mat, bloom, rim };
  });
  function show(count: number, time: number, hurry: number) {
    lamps.forEach(({ mat, bloom, rim }, i) => {
      const lit = count > i, urgent = i === count - 1 ? hurry : 0;
      rim.visible = i === count - 1 && hurry > 0;
      rim.geometry.setDrawRange(0, 6 * Math.ceil(72 * (1 - Math.sqrt(hurry))));
      mat.color.setHex(lit ? 0xe22e13 : 0x441611);
      mat.emissive.setHex(0xff0702);
      mat.emissiveIntensity = lit ? 1.18 + urgent * Math.sin(time * 13) * .99 : 0;
      bloom.material.opacity = lit ? .24 + .19 * urgent * Math.cos(time * 13) : 0;
    });
  }
  return { root, show };
}
