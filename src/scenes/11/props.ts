import type * as T from 'three';
import { ease, mix, p, type Board } from './model';
import type { Pose } from './performance';
import { ball, brass, cream, disc, gold, group, ink, mint, navy, panel, place,
  red, ring, teal } from './toys';

const orange = 0xff7725;

function duckling(parent: T.Group) {
  const stand = group(parent, 845, 632, -8);
  panel(stand, navy, 0, 8, 0, 148, 24, 12);
  panel(stand, mint, 0, -1, 7, 155, 14, 7);
  const duck = group(stand, 0, -5, 13);
  ball(duck, brass, 39, -29, 0, 21, 10, 12).rotation.z = 0.47;
  ball(duck, gold, 7, -20, 10, 48, 26, 18);
  const wing = ball(duck, 0xffb429, 20, -24, 23, 24, 12, 7);
  const head = group(duck, -13, -52, 19);
  ball(head, gold, 0, 0, 0, 36, 32, 19);
  ball(head, gold, 7, -29, 1, 7, 12, 4).rotation.z = -0.6;
  for (const side of [-1, 1]) {
    ball(head, 0xff9b38, side * 24, 7, 15, 6, 4, 3);
    ball(head, ink, side * 16, -5, 16, 5, 7, 5);
    ball(head, cream, side * 16 + 1, -8, 20, 2);
  }
  const beak = group(head, 0, 8, 20);
  ball(beak, 0x7e3321, 0, 3, 0, 17, 6, 3);
  ball(beak, orange, 0, -1, 1, 21, 5, 4);
  ball(beak, orange, 0, 7, 1, 14, 3, 3);
  const crumbs = group(head, 0, 14, 26);
  for (let i = -2; i <= 2; i++) ball(crumbs, cream, 8 * i, 6 - i * i * 2, 0, 6, i === 1 ? 10 : 6, 4);
  const cherry = ball(crumbs, red, 20, -36, -11, 9);
  const bubbles = [0, 1, 2].map(() => ring(stand, cream, 0, 0, 81, 11, 2.5));
  // The duck has a spring for a neck. When dinner stays out of reach,
  // it uncoils, fails to catch the pie and recoils into the stand.
  const spring = group(duck, -13, -39, 15);
  for (let i = 0; i < 13; i++)
    ring(spring, i % 2 ? gold : brass, 0, -i * 18, 0, 16, 4).scale.y = 0.45;
  return (b: Board, frame: Pose, clock: number) => {
    stand.visible = frame.low || (b.take === 2 || b.take === 5);
    if (!stand.visible) return;
    const finale = b.take === 7 && frame.bellHit && frame.serving && !frame.pieMiss;
    const reach = finale ? ease(frame.t, 0.6, 0.42) * (1 - ease(frame.t, 1.16, 0.57)) : 0;
    const squish = frame.duckHit ? Math.sin(Math.PI * ease(frame.t, 0.6, 0.37)) : 0;
    const hop = frame.duckHit ? Math.sin(Math.PI * ease(frame.t, 0.97, 0.59)) : 0;
    // A hiccup pops the cherry off the duck's beak. It lands back on top.
    cherry.position.y = 36 + 73 * Math.sin(Math.PI * ease(frame.curtain, 0.22, 0.74));
    for (const [i, bubble] of bubbles.entries()) {
      const u = ease(frame.curtain, 0.24 + i * 0.08, 0.69);
      bubble.visible = u > 0 && u < 1;
      bubble.position.set(-13 + u * (60 + i * 21), 74 + (65 + i * 52) * u, 81);
      bubble.scale.setScalar((1 + i * 0.24) * Math.sin(Math.PI * u));
    }
    const stretch = frame.serving && frame.pieMiss ? ease(frame.t, 0.13, 0.54) * (1 - ease(frame.t, 0.78, 0.48)) :
      reach * 0.5 + frame.burp * 0.34;
    spring.visible = stretch > 0.05;
    spring.scale.y = stretch;
    head.position.y = 52 + stretch * 216;
    const ask = frame.low && frame.active && !frame.duckHit ? 0.17 * Math.sin(clock * 10) : 0;
    head.rotation.z = 0.08 * Math.sin(clock * 2.5) + ask;
    wing.rotation.z = 0.29 + hop * 0.84 + frame.burp;
    beak.scale.y = 1 + frame.burp + stretch * 1.5 + 1.32 * squish + 0.44 * hop;
    duck.scale.set(1 + squish * 0.12, 1 - 0.16 * squish, 1);
    duck.position.y = 5 + 19 * hop;
    crumbs.visible = frame.served && frame.t >= (finale ? 1.04 : 0.91);
  };
}

function bell(parent: T.Group) {
  const stand = group(parent, 144, 575, 0);
  panel(stand, navy, -22, 6, 0, 22, 70, 11);
  panel(stand, mint, -12, 35, 0, 88, 13, 6);
  panel(stand, red, 35, 6, 3, 56, 14, 6);
  const cap = panel(stand, red, 60, 6, 11, 17, 52, 8);
  const dome = group(stand, 0, 0, 15);
  ball(dome, brass, 0, 0, 0, 35, 34, 22);
  ball(dome, gold, 0, -2, 4, 32, 30, 23);
  ring(dome, 0xb66028, 0, 0, 14, 28, 2.7);
  ball(dome, cream, -10, -15, 23, 10, 4, 2).rotation.z = 0.61;
  ball(dome, orange, 0, 0, 25, 8, 8, 6);
  const rays = [-1, 0, 1].map(sign => {
    const ray = panel(stand, gold, sign * 29, -53 + 8 * Math.abs(sign), 20, 7, 19, 3);
    ray.rotation.z = -sign * 0.62;
    return ray;
  });
  return (frame: Pose) => {
    stand.visible = frame.back;
    if (!stand.visible) return;
    const ring = frame.bellHit ? Math.sin((frame.t - 0.6) * 35) : 0;
    dome.rotation.z = ring * 0.22;
    dome.position.x = ring * 4;
    cap.position.x = frame.bellHit ? 52 : 60;
    for (const ray of rays) {
      ray.visible = frame.bellHit;
      ray.scale.y = 1.1 + 0.35 * ring;
    }
  };
}

function football(parent: T.Group) {
  const root = group(parent);
  const target = group(root, 897, 479, -32);
  panel(target, navy, 0, 85, 0, 22, 167, 11);
  panel(target, teal, 0, 161, 3, 101, 18, 9);
  disc(target, navy, 0, 0, 2, 71);
  ring(target, mint, 0, 0, 7, 68, 4);
  disc(target, cream, 0, 0, 9, 61);
  disc(target, red, 0, 0, 13, 46);
  disc(target, cream, 0, 0, 17, 31);
  disc(target, red, 0, 0, 21, 16);
  const orb = group(root);
  ball(orb, 0xfffedc, 0, 0, 0, 35);
  ball(orb, navy, 0, 0, 33, 11, 11, 3);
  for (let i = 0; i < 5; i++) {
    const seam = group(orb);
    seam.rotation.z = 2 * Math.PI * i / 5;
    ball(seam, navy, 0, -28, 20, 10, 6, 4);
    panel(seam, navy, 0, -18, 33, 2, 19, 1, 1, 0);
  }
  const stand = group(root, 466, 602, -4);
  panel(stand, brass, 0, 0, 0, 50, 11, 5);
  panel(stand, teal, 0, 21, 0, 21, 38, 7);
  panel(stand, navy, 0, 40, 0, 72, 14, 6);
  return (frame: Pose, onSet: boolean, rack: boolean) => {
    root.visible = frame.kick && onSet;
    if (!root.visible) return;
    target.visible = !rack;
    const flight = frame.bootHit ? ease(frame.t, 0.6, 0.81) : 0;
    const thump = Math.sin(Math.PI * ease(frame.t, 1.41, 0.31)) * +frame.bootHit;
    const a = mix(p(466, 564), p(897, 479), flight);
    a.y -= 93 * Math.sin(flight * Math.PI);
    place(orb, a, 74);
    orb.rotation.z = -9.2 * flight;
    target.rotation.z = 0.09 * thump;
    target.scale.setScalar(1 + 0.1 * thump);
  };
}

export function props(parent: T.Group) {
  const duck = duckling(parent), kick = football(parent), ding = bell(parent);
  return (b: Board, frame: Pose, clock: number, onSet: boolean) => {
    duck(b, frame, clock);
    kick(frame, onSet, b.take >= 6 && !frame.active);
    ding(frame);
  };
}
