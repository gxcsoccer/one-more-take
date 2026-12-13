import * as T from 'three';
import { armPin, dist, elbow, hip, knee, mix, p, pinMotion, shoulder, side, swing, tendon, tether,
  type Board, type Pin, type Point } from './model';
import { limbOf, type Flow, type Pose } from './performance';
import type { Dressing } from './joints';
import { ball, bolt, brass, cream, disc, gold, group, ink, lamp, link, navy, panel, place, red,
  ring, teal } from './toys';

function bone(parent: T.Group, a: Point, b: Point, radius: number) {
  const part = group(parent, a.x, a.y);
  const len = dist(a, b);
  part.rotation.z = -Math.atan2(b.y - a.y, b.x - a.x);
  const backing = link(part, ink, p(0, 0), p(len, 0), -10, radius * 2.5);
  link(part, cream, p(0, 0), p(len, 0), 2, radius, 7);
  for (const x of [7, len - 7]) {
    for (const side of [1, -1]) ball(part, cream, x, radius * side * 0.63, 5, radius * 1.16, radius, 11);
  }
  return backing;
}
function axle(parent: T.Group, at: Point) {
  const pivot = group(parent, at.x, at.y, 14);
  disc(pivot, navy, 0, 0, 0, 22);
  ring(pivot, brass, 0, 0, 4, 19, 3.5);
  disc(pivot, teal, 0, 0, 5, 15);
  bolt(pivot, 0, 0, 10, 9);
  return pivot;
}

/** A pair of eyelets cast into the short crosspiece on the forearm.
 * Their world positions are also the draggable sockets in the model. */
function forearm(parent: T.Group) {
  const arm = group(parent, elbow.x, elbow.y);
  const boneAndCuff = group(arm);
  link(arm, teal, p(0, 0), p(217, 0), -21, 37);
  bone(boneAndCuff, p(0, 0), p(203, 0), 13);
  panel(arm, 0xdda755, 43, 0, 2, 30, 123, 14, 6, 4);
  panel(arm, cream, 43, 0, 9, 23, 123, 12, 5, 3);
  for (const side of [-1, 1]) {
    disc(arm, cream, 43, side * 54, 8, 18, 9);
    bolt(arm, 43, side * 54, 16, 11);
  }
  panel(arm, 0xf78e29, 161, 0, 20, 48, 65, 14, 4, 4);
  const extra = group(arm);
  for (const sign of [-1, 1]) {
    const x = sign < 0 ? -8 : -17, y = sign < 0 ? -139 : 115;
    link(extra, 0xdb9b45, p(43, sign * 54), p(x, y), 6, 12, 3);
    link(extra, cream, p(43, sign * 54), p(x, y), 11, 9, 3);
    disc(extra, cream, x, y, 10, 17, 8);
    bolt(extra, x, y, 17, 9);
  }
  return { arm, extra, boneAndCuff };
}

function glove(parent: T.Group) {
  const hand = group(parent);
  ball(hand, brass, 0, 5, 4, 40, 28, 17);
  ball(hand, 0xffc745, 4, -4, 13, 39, 19, 15);
  for (let i = 0; i < 3; i++)
    ball(hand, 0xffc745, 21 + i * 12, -11 - i * 5, 8 - i * 5, 12, 19, 12).rotation.z = -0.4;
  ball(hand, brass, -27, -9, 15, 13, 25, 13).rotation.z = 0.43;
  panel(hand, cream, 6, -19, 3, 71, 10, 5, 3, 3);
  return hand;
}

function boot(parent: T.Group) {
  const shoe = group(parent, 0, 97, 2);
  panel(shoe, navy, 17, 19, 3, 119, 19, 10, 9, 3);
  panel(shoe, cream, 17, 13, 11, 119, 13, 7);
  panel(shoe, red, 14, -7, 3, 105, 39, 18, 10, 5);
  ball(shoe, red, 1, -19, 9, 34, 23, 15);
  ball(shoe, cream, 53, -2, 15, 18, 12, 12);
  for (let i = 0; i < 3; i++) panel(shoe, cream, 10 + i * 10, -21, 24, 5, 17, 3, 2, 1).rotation.z = 0.61;
  return shoe;
}

export type Muscle = { index: number; pin: Pin; centre: Point; origin: Point };

function muscle(parent: T.Group) {
  const root = group(parent);
  const flesh = new T.MeshPhongMaterial({ color: red, specular: 0x522129, shininess: 26 });
  const belly = ball(root, flesh, 0, 0, 0, 1);
  const stripe = ball(root, 0xff9485, 0, 0, 0, 1);
  const tails = [0, 1].map(() => ball(root, 0xffdda6, 0, 0, 0, 1));
  // Long hooks need a visible connection at their fixed end too.
  const base = ball(root, cream, 0, 0, 0, 1);
  function fix(origin: Point, bone: Point | null) {
    base.visible = !!bone;
    if (!bone) return;
    place(base, mix(origin, bone, 0.5), 17);
    base.scale.set(dist(origin, bone) * 0.5 + 6, 6.6, 5);
    base.rotation.z = -Math.atan2(origin.y - bone.y, origin.x - bone.x);
  }
  const anchor = group(root);
  disc(anchor, 0xc14a49, 0, 0, 2, 12, 4);
  ring(anchor, brass, 0, 0, 5, 10, 3);
  const end = group(root);
  disc(end, brass, 0, 0, 4, 14, 6);
  ring(end, 0xc15735, 0, 0, 9, 12, 4);
  bolt(end, 0, 0, 12);
  const halo = lamp(gold);
  const flashes = Array.from({ length: 6 }, () => panel(root, halo, 0, 0, 0, 4, 11, 2, 1, 0.8));
  function flex(a: Point, b: Point, z: number, girth: number, ready: boolean, work: number, pulse: number) {
    const len = dist(a, b);
    const theta = Math.atan2(b.y - a.y, b.x - a.x);
    const centre = mix(a, b, 0.5);
    // At rest an unfed muscle hangs from its two tendons. Supply tightens
    // the belly. The hinge angle only changes in response to a stunt cue.
    if (!ready) {
      centre.y += 11;
      centre.x += Math.abs(Math.sin(theta)) * 7;
    }
    const bulge = girth * (ready ? 1 + work * 0.31 + pulse * 0.09 : 0.53);
    for (const [i, at] of [a, b].entries()) {
      const line = tails[i];
      place(line, mix(at, centre, 0.5), z);
      line.scale.set(dist(at, centre) / 2 + 3, 5.1, 5);
      line.rotation.z = -Math.atan2(centre.y - at.y, centre.x - at.x);
    }
    const breadth = Math.max(len * 0.396, 12);
    place(belly, centre, z + 2);
    belly.scale.set(breadth, bulge, 0.68 * bulge);
    belly.rotation.z = stripe.rotation.z = -theta;
    const normal = p(Math.sin(theta), -Math.cos(theta));
    const at = (along: number, over: number) =>
      p(centre.x + normal.x * over - normal.y * along, centre.y + normal.y * over + normal.x * along);
    stripe.visible = ready;
    place(stripe, at(-3, bulge * 0.4), z + bulge * 0.65);
    stripe.scale.set(0.69 * breadth, 2.3, 2.2);
    place(anchor, a, z);
    place(end, b, z);
    flesh.color.setHex(ready ? 0xf54b49 : 0xb36b80);
    flesh.emissive.setHex(work > 0.3 ? 0xd16c00 : 0);
    for (const [i, flash] of flashes.entries()) {
      flash.visible = work > 0.3;
      if (!flash.visible) continue;
      flash.rotation.z = -theta + (1 - i % 3) * (i < 3 ? -0.3 : 0.3);
      place(flash, at((i % 3 - 1) * Math.min(16, breadth / 2), (i < 3 ? 1 : -1) * (bulge + 9)), z + 5);
    }
    return centre;
  }
  return { root, fix, flex };
}

export function limbs(parent: T.Group) {
  link(parent, teal, p(415, 361), elbow, -26, 43);
  bone(parent, shoulder, elbow, 13);
  const { arm, extra, boneAndCuff } = forearm(parent);
  axle(parent, elbow);
  axle(parent, shoulder);
  const hand = glove(parent);
  const shin = group(parent, knee.x, knee.y);
  link(parent, teal, hip, knee, -26, 50);
  const sock = group(shin);
  link(sock, teal, p(0, 0), p(0, 93), -23, 36);
  panel(sock, ink, 0, 45, -12, 60, 128, 27, 3, 3);
  bone(parent, hip, knee, 12);
  const support = group(shin);
  const backing = bone(support, p(0, 0), p(0, 88), 12);
  const shine = group(support, 0, 44, 14);
  for (const side of [-1, 1]) for (let i = -1; i <= 1; i++)
    panel(shine, gold, side * 35, 19 * i, 0, 15, 5, 2).rotation.z = -i * side * 0.4;
  const brace = group(shin);
  panel(brace, cream, 0, 19, 9, 121, 24, 12, 6, 4);
  for (const x of [-49, 49]) {
    disc(brace, cream, x, 19, 8, 17, 9);
    bolt(brace, x, 19, 16, 10);
  }
  const kneePin = axle(parent, knee);
  const shoe = boot(shin);
  const toeTaps = [-1, 0, 1].map(i => {
    const dash = panel(shoe, gold, 67 + i * 15, -33 + Math.abs(i) * 5, 28, 5, 12, 2);
    dash.rotation.z = -i * 0.68;
    return dash;
  });
  const pieces = Array.from({ length: 4 }, () => muscle(parent));
  const folds = [0, 1, 2].map(i => ball(shin, i % 2 ? 0x236573 : teal, 0, -6 + i * 9, 29, 44 - i * 3, 10, 6));

  return (b: Board, flow: Flow, frame: Pose, dress: Dressing, fed: boolean, time: number, removed: number, flop: number) => {
    const { arm: armTurn, leg: legTurn, beat, pull } = frame;
    const spots: Muscle[] = [];
    const positions = new Map<number, Point>();
    const unsupported = b.parts.some((q, i) => q.kind === 'bone' && !dress.item(i).site);
    const tug = frame.active && beat.miss?.reason === 'bone' ? 0.24 * Math.sin(Math.PI * pull) : 0;
    boneAndCuff.visible = !b.missingArm;
    const droop = b.missingArm ? pull : 0;
    arm.rotation.z = -(armTurn + 0.34 * flop + 1.83 * droop);
    arm.scale.x = 1 - 0.59 * droop;
    extra.visible = b.pins.includes('high2') && !b.missingArm;
    const w = flop || droop ? swing(elbow, arm.scale.x * 216, 0, -arm.rotation.z) : frame.wrist;
    place(hand, w, 23);
    hand.rotation.z = 0.06 - armTurn * 0.09 - flop * 0.4;
    shin.rotation.z = -legTurn;
    support.visible = !unsupported;
    brace.visible = b.take !== 1 && b.take !== 2 && removed < 0.6;
    // The prop boot stays on the floor while the empty stocking crumples.
    support.position.set(-189 * removed, 65 * flop + 32 * removed, 52 * removed);
    backing.visible = removed < 0.05;
    kneePin.visible = flop < 0.46;
    shine.visible = removed > 0.52;
    shine.scale.x = 1 + 0.1 * Math.sin(time * 11);
    support.rotation.z = -removed * 0.34;
    sock.scale.y = unsupported ? 0.46 - tug : 1 - 0.7 * flop;
    folds.forEach((fold, i) => {
      fold.visible = unsupported || flop > 0.4;
      fold.position.y = (unsupported ? -24 - 10 * i : 6 - 9 * i) + 25 * tug;
    });
    const eager = b.take >= 4 && frame.active && frame.t < 1.7 && fed && flow.leg.ready &&
      !frame.kick && !frame.back && legTurn === 0;
    const tap = eager ? Math.pow(Math.sin(frame.t * Math.PI / 0.425), 4) : 0;
    shoe.position.y = -97 + 65 * flop + 5 * tap;
    shoe.rotation.z = unsupported ? -0.22 - tug : 0.25 * tap;
    shoe.position.x = unsupported ? 33 + 39 * tug : 0;
    for (const dash of toeTaps) dash.visible = tap > 0.25;

    let count = 0;
    for (const [index, q] of b.parts.entries()) {
      if (q.kind !== 'muscle') continue;
      const m = pieces[count++];
      const val = dress.item(index);
      const pin = val.site as Pin | null;
      const limb = pin ? limbOf(side(pin)) : 'arm';
      const onBoard = !!pin || tether(b, q);
      m.root.visible = onBoard || dress.edit || (frame.active && beat.miss?.muscle === index);
      if (!m.root.visible) { positions.set(index, q.rack); continue; }
      const ready = b.take < 4 || !pin || (fed && flow[limb].ready);
      const armPinHere = pin && armPin(pin);
      const a = pin ? tendon(pin) : onBoard ? tendon('low') : p(val.pos.x - 83, val.pos.y);
      let tip = pin ? pinMotion(pin, armTurn, legTurn) : val.pos;
      const loosePull = !pin && onBoard && frame.active && beat.miss?.reason === 'loose';
      if (loosePull) tip = mix(tip, p(532, 420), pull);
      const lost = frame.active && beat.miss?.muscle === index &&
        (beat.miss.reason === 'bone' || beat.miss.reason === 'armBone');
      if (lost) tip = mix(tip, a, 0.45 * pull);
      const destination = armPinHere ? beat.arm : beat.leg;
      const called = pin && (limb === 'arm' ? frame.high || frame.low : frame.kick || frame.back);
      const works = pin && ready && called && destination !== 0 &&
        (destination < 0 ? ['high', 'kick'] : ['low', 'back']).includes(side(pin));
      const girth = pin ? armPinHere ? (extra.visible ? 16 : 21) : 13 : 18;
      const z = val.dragging ? 91 : 40 + 5 * count;
      m.fix(a, onBoard ? !pin || armPinHere ? p(521, shoulder.y) : p(307, 510) : null);
      const centre = m.flex(a, tip, z, girth, ready, loosePull || works || lost ? pull : 0,
        frame.active && ready ? 0.5 + 0.5 * Math.sin(7 * time) : 0);
      positions.set(index, centre);
      if (pin) spots.push({ index, pin, centre, origin: a });
    }
    while (count < pieces.length) pieces[count++].root.visible = false;
    return { spots, positions };
  };
}
