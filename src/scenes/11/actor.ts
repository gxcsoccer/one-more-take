import * as T from 'three';
import { ball, bolt, brass, cream, gold, group, hose, ink, lamp, mint, navy, panel,
  path, place, red, relief, ring, teal } from './toys';
import { ease, mix, mouth, p, pieStart, type Board } from './model';
import { caughtAt, hitAt, type Pose } from './performance';
import { props } from './props';

const orange = 0xee602a;
const white = 0xfffada;

function actor(parent: T.Group) {
  const head = group(parent, 276, 151, 6);
  ball(head, orange, 0, -2, 0, 81, 68, 36);
  ball(head, 0xffbc6a, 0, 12, 22, 70, 51, 26);
  const stripe = group(head, 0, -58, 18);
  ball(stripe, cream, 0, 12, 2, 18, 23, 10);
  ball(stripe, red, 0, 11, 6, 7, 21, 9);
  panel(head, navy, 0, -6, 36, 145, 64, 32, 10, 5);
  panel(head, ink, 0, -6, 49, 136, 55, 28, 3, 3);
  const eyes = [-1, 1].map(side => {
    ball(head, 0xf68056, side * 47, 26, 42, 11, 6, 6);
    const eye = group(head, 31 * side, -6, 56);
    ball(eye, white, 0, 0, 0, 20, 21, 6);
    const iris = group(eye, 5, 2, 6);
    ball(iris, ink, 0, 0, 0, 11, 14, 5);
    ball(iris, white, 3, -5, 6, 3.7);
    return { eye, iris };
  });
  ball(head, 0xff8e45, 0, 17, 53, 9, 7, 9);
  const jaw = group(head, 0, mouth.y - 151, 49);
  ball(jaw, 0x481e2d, 0, 0, 0, 16, 10, 4);
  ball(jaw, 0xff8080, 0, 4, 3, 10, 4.5, 2);
  ball(jaw, white, 0, -6, 3, 12, 2.7, 2);
  const brows = group(head, 0, -33, 54);
  for (const side of [-1, 1]) panel(brows, ink, 29 * side, -1, 0, 27, 7, 4, 2, 2).rotation.z = side * 0.25;
  return { head, eyes, jaw, brows };
}

function cherry(parent: T.Group, x: number, y: number, z: number) {
  ball(parent, red, x, y, z, 10);
  ball(parent, white, x - 3, y - 4, z + 9, 2.1);
  hose(parent, 0x1c9375, path([p(x, y - 6), p(x + 3, y - 14), p(x + 11, y - 18)], z), 1.8);
}

function pastry(parent: T.Group) {
  const pie = group(parent);
  const tray = new T.CylinderGeometry(46, 34, 18, 32);
  tray.rotateX(0.18);
  const pan = new T.Mesh(tray, new T.MeshPhongMaterial({ color: 0x36a8b2, specular: 0xbbfffe }));
  pie.add(pan);
  pan.position.y = -7;
  ball(pie, 0xc75b24, 0, -3, 0, 47, 13, 42);
  ring(pie, brass, 0, -3, 0, 44, 5).rotation.x = 1.74;
  ball(pie, white, 0, -10, 3, 40, 17, 39);
  for (let i = -2; i <= 2; i++) ball(pie, white, i * 15, -14 + 2 * Math.abs(i), 26 - i * i * 3, 10, 11, 13);
  ball(pie, white, 0, -22, 0, 20, 12, 18);
  cherry(pie, 3, -33, 8);
  return pie;
}

function mess(parent: T.Group) {
  const foam = group(parent, 285, 151, 99);
  // Leave one wide eye peering out. A rim of pastry and the cherry
  // end up on the helmet instead of on the tray.
  ball(foam, 0xf5a33a, -5, -30, 0, 79, 15, 11).rotation.z = 0.09;
  ball(foam, cream, -3, -28, 4, 72, 19, 14);
  for (let i = -3; i <= 3; i++) {
    ball(foam, white, i * 20, -27 - i * 2, 7, 18, 13, 12);
  }
  for (const [x, y, radius] of [[-67, 6, 12], [-42, 39, 14], [-20, 2, 13], [-6, 11, 7], [54, 22, 9]]) {
    ball(foam, white, x, (y - 26) / 2, 9, radius, (y + 32) / 2, 11);
    ball(foam, cream, x, y, 11, radius);
  }
  ball(foam, white, -17, 20, 18, 10, 5, 8);
  cherry(foam, -22, -46, 16);
  return foam;
}

function star(parent: T.Group, colour: number) {
  const shape = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5, r = i % 2 ? 5 : 10;
    shape[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r, Math.cos(a) * r);
  }
  return relief(parent, colour, shape, 0, 0, 0, 2, 1);
}

export function stunt(parent: T.Group, stage: T.Group) {
  const { head, eyes, jaw, brows } = actor(parent);
  const pie = pastry(stage);
  const play = props(stage);
  const foam = mess(parent);
  const sweat = group(head, 75, 0, 65);
  ball(sweat, 0x42d6fc, 0, 5, 0, 9, 11, 5);
  ball(sweat, 0x42d6fc, 0, -3, 0, 5, 12, 4).rotation.z = -0.16;
  ball(sweat, white, -3, 2, 5, 2.4, 4.6, 2);
  const sling = group(stage, pieStart.x, pieStart.y + 16, -22);
  panel(sling, navy, 53, 17, 0, 143, 21, 10);
  panel(sling, teal, 0, 6, 9, 114, 15, 9);
  for (let i = -1; i < 2; i++) {
    panel(sling, cream, i * 30, 6, 15, 10, 13, 2, 1, 1).rotation.z = -0.52;
  }
  bolt(sling, 39, 18, 9, 7);
  const sparks = Array.from({ length: 14 }, (_, i) => ({
    bright: star(stage, [gold, mint, 0xff753b][i % 3]),
    drop: ball(stage, white, 0, 0, 0, 6),
  }));
  const dash = lamp(0xffe2a4);
  const lines = Array.from({ length: 3 }, (_, i) => panel(stage, dash, pieStart.x - 99 + i * 10, pieStart.y - 14 + i * 10, 0, 22, 4, 2, 2, 1));

  return (b: Board, frame: Pose, feed: number, clock: number, flop: number, onSet: boolean) => {
    const { t, caught, flight, hit, serving, pieMiss, showPie, duckHit, bootHit, bellHit } = frame;
    play(b, frame, clock, onSet);
    const give = serving && !pieMiss ? ease(t, 0.65, 0.45) : 0;
    const waiting = !frame.showPie && b.beats.slice(frame.index + 1).some(step => step.includes('high'));
    const finale = b.take === 7 && bellHit && serving;
    const pos = waiting ? { ...pieStart } : mix(frame.pie, p(831, finale ? 453 : 579), give);
    if (give > 0) {
      pos.x += (finale ? 112 : 61) * Math.sin(Math.PI * give);
      if (finale) pos.y -= 72 * Math.sin(Math.PI * give);
    }
    const gulp = Math.sin(Math.PI * ease(feed, 0.78, 0.69));
    const shock = Math.sin(Math.PI * ease(t, hitAt, 0.38));
    const failed = !!frame.beat.miss;
    const strain = failed && !hit ? ease(t, 0.32, 0.39) : 0;
    const effort = strain * (1 - ease(t, 1.23, 0.45));
    const joy = !failed && (caught || bellHit || duckHit || bootHit) ? ease(t, caughtAt, 0.24) : 0;
    sweat.visible = !!strain;
    sweat.position.y = -9 + 27 * (1 - ease(t, 0.65, 0.91));
    sweat.scale.setScalar(strain);
    head.rotation.x = 0.39 * frame.bow;
    head.rotation.z = -0.03 + 0.02 * Math.sin(2 * clock) + 0.13 * joy + (hit ? 0.19 * shock : 0) - 0.44 * flop
      + 0.07 * effort * Math.sin(23 * t) - 0.1 * strain;
    for (const [i, { eye, iris }] of eyes.entries()) {
      const blink = frame.active || flop ? 1 : Math.max(0.06, 1 - Math.pow((Math.cos(clock * 1.62) + 1) / 2, 121));
      eye.scale.y = hit ? (i ? 1 - 0.9 * shock : 0.08) : caught && !i ? 0.12 : blink - effort * 0.68 - 0.91 * frame.bow;
      const look = showPie ? pos : frame.back ? p(143, 560) : frame.kick ? p(512, 567) : p(830, 570);
      iris.position.set(hit ? -4 : (look.x - 276) * 0.011 - gulp * 11,
        hit ? 6 : Math.max(-7, (151 - look.y) * 0.052) - gulp * 4, 6);
    }
    brows.scale.y = hit || flop > 0.5 || strain > 0.4 ? -0.8 : 1;
    jaw.scale.set(0.65 + 0.66 * joy + 0.5 * gulp, 0.42 + 1.2 * gulp + 0.48 * joy + (hit ? 1 : flop + 0.64 * strain), 1);
    pie.visible = waiting || (showPie && !hit && give < 1);
    place(pie, pos, 98);
    pie.scale.setScalar(1 - (finale ? ease(t, 0.91, 0.19) : give));
    pie.rotation.z = caught || waiting ? 0 : flight * 0.61 - give * 0.54;
    foam.visible = hit;
    foam.scale.set(1 + 0.21 * shock, 1 - 0.25 * shock, 1);
    sling.visible = waiting || frame.high;
    sling.rotation.z = 0.22 * Math.sin(Math.PI * ease(t, 0.31, 0.38));
    lines.forEach(line => line.visible = !waiting && sling.visible && t > 0.03 && t < 0.48);
    const cheer = caught || duckHit || bellHit || bootHit;
    const at = caught || hit ? pos : finale ? p(831, 493) : bellHit ? p(144, 575) : duckHit ? p(831, 566) : p(897, 479);
    const burstAt = hit ? hitAt : caught ? caughtAt : finale ? 1.01 : bellHit ? 0.6 : duckHit ? 0.89 : 1.41;
    const q = ease(t, burstAt, hit ? 0.36 : 0.59);
    sparks.forEach(({ bright, drop }, i) => {
      bright.visible = cheer && !hit && q > 0 && frame.curtain < 0.27;
      drop.visible = hit && q > 0;
      if (!bright.visible && !drop.visible) return;
      const node = hit ? drop : bright;
      const a = i * Math.PI / 7 + 0.13 * Math.sin(i * 12);
      const r = 65 + q * (24 + 18 * (i % 3)) + 6 * Math.sin(i * 5);
      place(node, p(at.x + Math.cos(a) * r, at.y + Math.sin(a) * r * 0.74 + q * q * 17), 121);
      node.rotation.z = i + q * 3;
      node.scale.setScalar((hit ? 7 : 1) * (1.2 - 0.47 * q) * (0.6 + (i % 3) * 0.23));
    });
  };
}
