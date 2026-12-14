import * as T from 'three';
import { clamp, ease, heart, mouth, p, side, type Board, type Point } from './model';
import { limbOf, type Flow } from './performance';
import type { Muscle } from './limbs';
import { along, circulation, via } from './circulation';
import { ball, bolt, brass, cream, cyan, disc, gold, group, hose, ink, lamp, mint, navy, panel, path, place, red,
  relief, ring, teal } from './toys';

const sky = lamp(cyan), honey = lamp(gold), white = lamp(0xfffee9);

function torso(parent: T.Group) {
  const suit = group(parent);
  panel(suit, navy, 287, 351, -47, 310, 312, 83, 9, 8);
  panel(suit, teal, 287, 351, -36, 301, 302, 78, 9, 6);
  panel(suit, mint, 287, 350, -23, 278, 281, 68, 4, 3);
  panel(suit, ink, 287, 351, -17, 270, 273, 64, 3, 3);
  for (const x of [164, 409]) for (const y of [246, 456]) bolt(suit, x, y, -8, 5);
  panel(suit, teal, 282, 208, -6, 112, 22, 10);
  panel(suit, brass, 277, 201, -2, 136, 18, 8);
  return (inhale: number) => {
    // Expand away from the centre of the chest. The sockets stay still.
    suit.scale.set(1 + 0.092 * inhale, 1 + 0.05 * inhale, 1);
    suit.position.set(287 * (1 - suit.scale.x), -351 * (1 - suit.scale.y), 0);
  };
}

function chest(parent: T.Group) {
  const lobes = [-1, 1].map(side => {
    const lobe = group(parent, 278 + 50 * side, 266, 2);
    const shape = new T.Shape();
    shape.moveTo(-26, 11);
    shape.bezierCurveTo(-22, 61, 19, 53, 31, 8);
    shape.bezierCurveTo(47, -47, 27, -38, 3, -33);
    shape.bezierCurveTo(-31, -29, -30, -21, -26, 11);
    const part = relief(lobe, 0xff8178, shape, 0, 0, 0, 8, 4);
    part.scale.x = side;
    for (const dy of [0, 22]) {
      hose(lobe, 0xffcab2, path([p(-23 * side, -3), p(-3 * side, 3), p(11 * side, dy)], 14), 3);
    }
    return lobe;
  });
  const nose = p(276, 168);
  const sniff = path([p(426, 154), p(356, 184), nose], 20);
  const air = path([nose, p(278, 217), p(278, 245), p(255, 263), p(229, 272)], 20);
  const windpipe = new T.MeshPhongMaterial({ color: 0x48a6c0 });
  hose(parent, windpipe, path([p(276, 186), p(278, 220), p(277, 245), p(256, 262), p(230, 276)], 15), 8);
  hose(parent, windpipe, path([p(277, 245), p(300, 262), p(330, 276)], 15), 8);
  const pump = group(parent, heart.x, heart.y, 24);
  const shape = new T.Shape();
  shape.moveTo(0, -31);
  shape.bezierCurveTo(8, -21, 38, -5, 32, 15);
  shape.bezierCurveTo(27, 36, 7, 31, 0, 19);
  shape.bezierCurveTo(-10, 34, -31, 34, -33, 11);
  shape.bezierCurveTo(-35, -4, -9, -24, 0, -31);
  relief(pump, red, shape, 0, 0, 0, 14, 4).rotation.z = 0.16;
  ball(pump, 0xffafa1, -19, -13, 19, 7, 5, 3).rotation.z = 0.5;
  return { sniff, air, lobes, pump, windpipe };
}

function stomach(parent: T.Group) {
  const gullet = path([mouth, p(210, 207), p(179, 242), p(176, 326), p(198, 363), p(223, 373)], 5);
  hose(parent, 0xf0a64a, gullet, 9);
  const bag = group(parent, 217, 369, 8);
  ball(bag, 0xfba34b, 0, 0, 2, 29, 23, 12).rotation.z = -0.66;
  ball(bag, 0xfba34b, 13, -9, 3, 19, 23, 12);
  ball(bag, 0xffcc92, 14, -14, 13, 9, 4, 3).rotation.z = 0.44;
  const gut = path([p(223, 376), p(250, 379), p(269, 393), p(264, 410), p(205, 413),
    p(205, 437), p(268, 439), p(280, 452), p(277, 463), p(222, 464)], 7);
  hose(parent, 0x9c4534, gut, 12);
  hose(parent, 0xff9551, path(gut.points.map(q => p(q.x, -q.y)), 11), 9);
  const food = group(parent), bite = group(food), mash = group(food);
  ball(bite, ink, 0, 0, -4, 20, 17, 5);
  ball(bite, 0xb2532c, 0, 3, 0, 17, 10, 9);
  ball(bite, 0xffc979, 0, -4, 1, 16, 11, 10);
  panel(bite, cream, 0, 2, 10, 27, 4, 2, 1, 1);
  for (const dx of [-8, 0, 8]) ball(bite, cream, dx, -7, 10, 3, 1.8, 2);
  ball(mash, ink, 0, 0, -4, 20, 14, 6);
  for (let i = -1; i <= 1; i++) {
    ball(mash, 0xffde9e, 10 * i, 0, 2, 9, 11, 6);
    ball(mash, 0xc46425, 9 * i, i === 0 ? -3 : 3, 9, 3);
  }
  return { bag, gullet, gut, food, bite, mash };
}

/** Outline + highlight and shape identify the two supplies as well as hue. */
function token(parent: T.Group, oxygen: boolean) {
  const root = group(parent);
  if (oxygen) {
    disc(root, ink, 0, 0, 0, 10, 2);
    disc(root, sky, 0, 0, 2, 8, 2);
    ring(root, white, 0, 0, 4, 5.8, 1.5);
  } else {
    panel(root, ink, 0, 0, 0, 17, 17, 4, 2, 1).rotation.z = Math.PI / 4;
    panel(root, honey, 0, 0, 3, 14, 14, 3, 2, 1).rotation.z = Math.PI / 4;
    ball(root, white, -1, -2, 7, 2.7);
  }
  return root;
}

export function burger(tray: T.Group) {
  const bun = group(tray, 0, 0, 12);
  ball(bun, 0xde7227, 0, 11, 1, 27, 8, 14);
  panel(bun, 0x7c3426, 0, 6, 6, 53, 9, 4);
  panel(bun, gold, 1, 1, 7, 53, 6, 2).rotation.z = -0.08;
  for (let i = -3; i <= 3; i++) ball(bun, 0x79c03e, i * 8, -2 + i % 2, 9, 6, 4, 5);
  ball(bun, 0xfd992d, 0, -9, 10, 27, 13, 12);
  for (let i = -2; i <= 2; i++) ball(bun, cream, i * 8, -14 + i * i, 21, 2.1, 1.1, 0.9);
  return bun;
}

function snack(parent: T.Group) {
  const tray = group(parent);
  panel(tray, navy, -64, 23, 0, 197, 12, 5);
  panel(tray, mint, -68, 19, 4, 205, 6, 3);
  const bun = burger(tray);
  return (t: number) => {
    tray.visible = t > 0.28 && t < 1.71;
    if (!tray.visible) return;
    const eat = ease(t, 0.38, 0.74), away = ease(t, 1.14, 0.57);
    place(tray, p(-60 + 318 * eat - 320 * away, 185 - 11 * Math.sin(3.14 * eat)), 106);
    bun.scale.x = 1 - 0.44 * ease(t, 1.08, 0.13);
    bun.position.x = -10 * ease(t, 1.08, 0.13);
  };
}

export function body(parent: T.Group) {
  const fill = torso(parent);
  const { sniff, air, pump, lobes, windpipe } = chest(parent);
  const { bag, gullet, food, bite, mash, gut } = stomach(parent);
  const meal = snack(parent);
  const uptake = 0.95;
  const vessels = group(parent);
  const blood = circulation(vessels, along(gut, uptake));
  const oxygen = Array.from({ length: 3 }, () => token(parent, true));
  const meals = Array.from({ length: 3 }, () => token(parent, false));
  const pairs = Array.from({ length: 4 }, () => [token(parent, true), token(parent, false)]);
  return (b: Board, flow: Flow, t: number, clock: number, seconds: number, spots: Muscle[], breathOnly = false) => {
    const live = b.take >= 4 && t > 0;
    // The first three stunts have no lead-in. Inhale during the move.
    const airTime = b.take < 4 && !t ? seconds : t;
    const breath = ease(airTime, 0, 0.88) * (1 - ease(airTime, 1.03, 0.77));
    fill(breath);
    windpipe.emissive.setRGB(0, 0.34 * breath, 0.5 * breath);
    const beat = Math.pow(Math.max(0, Math.cos((live ? seconds : clock) * Math.PI * 2 / 0.81)), 4);
    pump.scale.setScalar(1 + 0.1 * beat);
    for (const [i, lobe] of lobes.entries()) {
      lobe.scale.set(1 + 0.32 * breath, 1 + 0.21 * breath, 1);
      lobe.position.x = 278 + (i ? 1 : -1) * (50 + 7 * breath);
    }
    const churn = clamp((t - 1.74) / 0.83), squeeze = Math.sin(churn * Math.PI * 4);
    bag.scale.set(1 + 0.32 * squeeze, 1 - 0.31 * squeeze, 1);
    bag.rotation.z = 0.64 * squeeze;
    vessels.visible = b.take >= 4;
    if (vessels.visible) blood.display(b, flow, spots, t, live ? seconds : clock * 0.75);
    meal(breathOnly ? 0 : t);
    // One continuous bite. It tumbles, breaks down and travels along
    // the intestine. Only at the wall do the yellow diamonds appear.
    food.visible = t > 1.07 && t < 3.29 && !breathOnly;
    const morsel = t < 2.57 ? along(gullet, ease(t, 1.08, 0.66)) :
      along(gut, uptake * ease(t, 2.57, 0.68));
    morsel.x += 12 * (Math.cos(4 * Math.PI * churn) - 1);
    morsel.y -= 12 * squeeze;
    place(food, morsel, t < 1.42 ? 150 : 75);
    const softened = ease(churn, 0.23, 0.52);
    bite.scale.setScalar(1 - softened);
    mash.scale.set(softened * (1 + 0.24 * squeeze), softened * (1 - 0.24 * squeeze), 1);
    food.scale.setScalar((0.95 - 0.24 * churn) * (1 - ease(t, 3.15, 0.14)));
    food.rotation.z = churn * Math.PI * 4 + ease(t, 2.57, 0.65) * Math.PI;
    // Only a joined contact carries the matching colour into circulation.
    for (const [i, node] of oxygen.entries()) {
      const age = airTime - i * 0.16;
      node.visible = age > 0 && (live ? flow.oxygen ? age < 2.15 : i < 2 || age < 1.25 : age < 0.92);
      if (!node.visible) continue;
      const at = age < 0.46 ? along(sniff, ease(age, 0, 0.46)) :
        age < 0.92 ? along(air, ease(age, 0.46, 0.46)) :
        !flow.oxygen && i === 1 ? p(216, 266) : blood.channels.air.at(ease(age, 0.92, 1.23), flow.oxygen);
      node.scale.setScalar(1.43 - 0.43 * ease(age, 0.76, 0.21));
      // Slip behind the chin on the way from nose to windpipe.
      place(node, at, age >= 0.46 && at.y < 211 ? 28 : 89);
    }
    for (const [i, node] of meals.entries()) {
      const age = t - i * 0.13;
      node.visible = live && age > 3.2 && (flow.nutrients ? age < 3.9 : i < 2 || age < 3.49);
      if (!node.visible) continue;
      const at = !flow.nutrients && i === 1 ? p(248, 450) :
        blood.channels.gut.at(ease(age, 3.2, 0.7), flow.nutrients);
      place(node, at, 90);
    }
    for (const [i, pair] of pairs.entries()) for (const [j, node] of pair.entries()) {
      const spot = spots[i];
      const blue = j === 0;
      const age = t - (blue ? 2.16 : 3.9);
      node.visible = !!spot && live && age >= 0 && (blue ? flow.oxygen : flow.nutrients);
      if (!node.visible) continue;
      const limb = limbOf(side(spot.pin)), route = blood.outlet(flow, limb);
      const connection = flow[limb];
      const end: Point = p(spot.centre.x + (blue ? -11 : 11), spot.centre.y);
      let at = route.at(ease(age, 0, 0.66), connection.out);
      if (!connection.out && !blue && age > 0.65) at = route.near;
      if (connection.out && age > 0.66) at = via(route.at(1), spot.origin, end, ease(age, 0.66, 0.22));
      place(node, at, 97);
    }
  };
}
