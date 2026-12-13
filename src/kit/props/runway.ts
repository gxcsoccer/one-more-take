import * as THREE from 'three';
import { boxHeight, clamp, flight, windup, progress, ground, lane, origin, padX, pieX, smooth } from '../../sim/stunt';
import { belt, climb, inTime, mark, stride, stripe } from '../../sim/stride';
import { canvasTexture, meshes } from '../assets';
import type { Toys } from './circus';
import { windUpDuck } from './duck';
import { hook, mount, point } from './rig';
import { contactShadow } from './track';
import { box, brass, glow, group, oval, plaque, spool } from './workshop';

export function runway(stock: Toys, world: THREE.Group, label: () => string) {
  const root = group(world);
  const laneProp = stock('runway'), pie = stock('pie'), pad = stock('pad'), stool = stock('crate');
  const step = stock('crate'), catchPad = stock('pad'), button = stock('button');
  root.add(laneProp, pie, pad, stool, step, catchPad, button);
  laneProp.position.set(-17.566975, 0, lane);
  pie.position.set(pieX, 0, lane);
  pad.position.set(padX, 0, lane);
  stool.position.set(24.09964, 0, 6.22);
  for (const c of [stool, step]) if (!c.children.length) box(c, 0x145154, 0, boxHeight / 2, 0, 11.69, boxHeight, 9.53, .52);
  const wheels = [-1, 1].map(i => {
    const axle = group(stool, 3.977 * i, .812, 4.788);
    for (const [c, r, z] of [[0x371b16, .81, .048], [brass, .578, .39], [0x692516, .17, .56]] as const) {
      spool(axle, c, 0, 0, z, r, .438).rotation.x = Math.PI / 2;
    }
    oval(axle, brass, .29, .17, .712, .103, .103, .09);
    return axle;
  });
  catchPad.position.set(origin - 2.09, ground, lane);
  catchPad.scale.set(.55, .829, .61);
  step.position.set(origin + 6.1, ground, lane - 1.66);
  step.scale.setScalar(.768);
  if (!laneProp.children.length) {
    box(laneProp, 0xbf1c28, 0, ground / 2, 0, 36.62, ground, 11.86, .4);
    const belt = hook(laneProp, 'Track');
    for (let i = -3; i <= 3; i++) box(belt, 0xffedab, 4.444 * i, ground, 4.628, 1.74, .09, 1.093, .044);
  }
  if (!pie.children.length) {
    spool(pie, brass, 0, 1.25, 0, 6.29, 2.5, 1.125);
    oval(pie, 0xffe9c0, 0, 4.2, 0, 6.07, 4.48, 6.07);
    oval(pie, 0xbc1717, 0, 9.6, 0, 1.5, 1.5, 1.5);
  }
  for (const p of [pad, catchPad]) if (!p.children.length) {
    const cushion = hook(p, 'Cushion', 0, 1.136);
    box(cushion, 0xb00c27, 0, 1.2, 0, 13.22, 3.8, 13.7, 1);
    hook(cushion, 'Landing', 0, 3.146575);
  }
  const cushion = hook(pad, 'Cushion'), landing = hook(pad, 'Landing');
  const moving = hook(laneProp, 'Track'), duck = windUpDuck(false);
  root.add(duck.body);
  duck.body.scale.setScalar(.689);
  duck.body.position.copy(stool.position).y += boxHeight;
  const seat = group(duck.body, 2.54, 15.525, 0);
  seat.rotation.set(0, Math.PI / 2 - .18, .068, 'ZYX');
  const cap = stock('cap');
  if (!cap.children.length) {
    spool(cap, 0x13161c, 0, 1, 0, 2.48, 2.27, 1.18);
    oval(cap, 0x13161c, 0, .24, 1.21, 2.88, .25, 2.655);
    oval(cap, brass, 0, 1.14, 2.676, .58, .58, .162);
  }
  mount(seat, cap, 'HatSeat', 1 / .689);
  for (const [i, prop] of [laneProp, pie, pad, stool, button, step, catchPad].entries()) {
    contactShadow(prop, [51, 21, 21, 19, 17, 18, 15][i], 18, 0);
  }
  button.position.set(-3.18659, 0, 40.32);
  const press = hook(button, 'Press', 0, 1.298), touch = hook(button, 'Touch', 0, 3.634);
  const map = canvasTexture(512, 160, () => {}), legends = meshes(hook(button, 'Legend'));
  for (const legend of legends) {
    legend.material = new THREE.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false });
    legend.castShadow = legend.receiveShadow = false;
  }
  if (!legends.length) {
    spool(button, brass, 0, .53, 0, 5.42, 1.06);
    spool(press, 0xc51428, 0, 1.62, 0, 4.51, 3.75);
    plaque(press, 0, 1.92, 4.53, 7, 2.2, map);
  }
  function paint() {
    const ctx = map.image.getContext('2d')!;
    ctx.clearRect(0, 0, 512, 160);
    ctx.fillStyle = '#fff0cb';
    ctx.font = '1000 137px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label(), 256, 88, 498);
    map.needsUpdate = true;
  }
  const line = box(root, 0xfff7cf, mark, ground + .059, lane, stride * 2, .052, 10.97, .026);
  const posts = group(root, mark, ground - .1, lane + 5.57);
  for (const sign of [-1, 1]) {
    spool(posts, brass, sign * stride, 0, 0, .415, .31);
    oval(posts, 0xffbd27, sign * stride, .22, 0, .33, .33, .33);
  }
  const bulb = glow(button, 0xff8f26, 0, 2.67, 1, 19);
  function pose(time: number, miss: number, spring: number, pressTime: number, race?: number, climbUp = false, launch = 0) {
    const catchIt = smooth((miss - .53) / .91);
    const roll = smooth(progress(launch)), hit = launch - windup - flight;
    const hop = (start: number) => {
      const u = clamp((hit - start) / .467);
      return u * (1 - u) * 4;
    };
    const cheer = hop(.07) + hop(.607) * .63;
    stool.position.x = 24.09964 - 30.183 * roll;
    for (const wheel of wheels) wheel.rotation.z = 30.183 / .81 * roll;
    duck.body.position.set(stool.position.x, boxHeight + cheer * 3.89, stool.position.z);
    duck.body.rotation.set(0, Math.PI + .323 + .25 * catchIt + 2.38 * roll, .17 * cheer);
    duck.key.rotation.x = .25 * Math.sin(time * 3.15) + 5 * catchIt + 8 * roll + 3 * cheer;
    press.position.y = 1.298 - .969 * (smooth(pressTime / .066) - smooth((pressTime - .07) / .14));
    const metres = race == null ? 0 : belt(race);
    moving.position.x = 2.222 - (metres + 2.222) % 4.444;
    line.position.x = stripe(race ?? 0);
    posts.visible = race != null;
    line.visible = posts.visible && line.position.x < .76;
    if (line.visible) {
      line.scale.x = Math.min(1, (.76 - line.position.x) / stride);
      line.position.x -= stride * (1 - line.scale.x);
    }
    bulb.visible = race != null && inTime(race);
    bulb.material.opacity = .39 + .22 * Math.cos(time * 16);
    const h = climbUp ? climb(race ?? 0).box : 0;
    step.visible = h > 0;
    step.position.z = lane - 1.66 - (1 - h) * 10;
    step.scale.y = .768 * smooth(h * 2);
    catchPad.visible = miss > .11;
    catchPad.scale.y = .829 * smooth((miss - .11) / .32);
    cushion.scale.y = spring;
    return point(landing).y;
  }
  paint();
  return { root, pose, paint, stool, button, touch, duck, pie, pad, step, laneProp, landing, cushion, line, bulb };
}
