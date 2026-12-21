import * as T from 'three';
import { meshes } from '../../kit/assets';
import { Clapper } from '../../kit/props/clapper';
import { mount } from '../../kit/props/rig';
import type { Stage } from '../../kit/stage';
import { rim, type Direction } from '../../sim/hat';
import { bellows, thermalTint } from './bellows';
import { attach, block, brass, cast } from './brass';
import { coronet } from './costume';
import { rescueTime, type Crossing } from './crossing';
import { magician } from './magician';
import { ease, lerp } from './pose';
import { align, glass, node, project, prop, shadow, v, type Load } from './props';
import { iceSheet } from './sheet';
import { cover, stagehand } from './stagehand';
import { focus } from './focus';
import { action, bank, chest, deck, landing, lip, post, puppeteer, width, z, type Action } from './walk';

const gold = () => brass(0xffcc63, 0x5b2905);
const red = () => brass(0xbb1631, 0x430b17, 0.15);
const ink = () => brass(0x211931, 0x0b0714, 0.08);

function pool(root: T.Group, load: Load) {
  const basin = prop(root, load('bridge'), 'Desk', v(bank + width / 2, 0, z));
  basin.scale.set(width / 11.391, deck / rim, 1);
  for (const [i, id] of ['Far', 'RimL', 'RimR', 'Near'].entries()) glass(basin, id, [4, 5, 5, 8][i]);
  const slab = mount(node(basin, 'IceSeat'), load('ice'), 'Left');
  const panes = [0, 1].map(() => mount(node(basin, 'IceSeat'), load('water'), 'Right'));
  // It is the remaining water that gives way, never the frozen part.
  iceSheet(slab)(0);
  const tints = panes.map((w) => thermalTint(w));
  return (g: Crossing, a: Action) => {
    const size = g.s.ice * (1 - a.retreat);
    slab.visible = size > 0;
    slab.position.x = 11.391 * g.left;
    slab.scale.x = size;
    for (const [i, w] of panes.entries()) {
      const end = i ? 1 : g.left;
      const span = i ? 1 - g.left - size : g.left;
      w.visible = span > 1e-6;
      w.position.x = 11.391 * end;
      w.scale.x = span;
      tints[i](g.s.water);
    }
  };
}

function strongbox(root: T.Group, load: Load) {
  const trim = gold(),
    ruby = red(),
    night = ink();
  const casework = prop(root, load('rostrum'), 'Desk', v(chest, 0, z));
  casework.scale.y = lip / rim;
  node(casework, 'Medallion').visible = false;
  const lid = attach(root, new T.Group(), chest, lip + 0.08, z - 6.58);
  block(lid, ruby, v(0, 1.28, 6.58), 13.74, 2.61, 13.44, 0.58);
  for (const y of [0.21, 2.32]) block(lid, trim, v(0, y, 6.58), 13.83, 0.21, 13.52);
  for (const side of [-1, 1]) {
    const x = side * 5.07;
    block(lid, trim, v(x, 1.28, 6.58), 0.62, 2.74, 13.64, 0.23);
    cast(lid, new T.SphereGeometry(0.25, 10, 9), night, x, 1.31, 13.41);
  }
  // A glass porthole lets the audience see what the duck is trying to reach.
  const niche = attach(root, new T.Group(), chest, lip * 0.49, z + 7.34);
  cast(niche, new T.CircleGeometry(4.42, 56), night);
  cast(niche, new T.TorusGeometry(4.42, 0.36, 12, 56), trim);
  const prize = coronet(niche);
  prize.scale.setScalar(1.37);
  prize.rotation.x = 0.04;
  for (let i = 0; i < 12; i++) {
    const t = (i * Math.PI) / 6;
    cast(niche, new T.SphereGeometry(0.16, 10, 8), trim, 4.42 * Math.sin(t), 4.42 * Math.cos(t), 0.27);
  }
  const hole = attach(root, new T.Group(), chest, lip + 0.07, z);
  cast(hole, new T.CircleGeometry(6.06, 64), night).rotation.x = -Math.PI / 2;
  cast(hole, new T.TorusGeometry(6.06, 0.22, 8, 64), trim).rotation.x = -Math.PI / 2;
  const bolt = attach(root, new T.Group(), chest + 6.44, lip - 0.04, z + 6.28);
  block(bolt, trim, v(0, 0, 0.81), 2.73, 3.54, 0.78, 0.26);
  cast(bolt, new T.CircleGeometry(0.47, 20), night, 0, 0.27, 1.23);
  block(bolt, night, v(0, -0.3, 1.22), 0.36, 0.79, 0.06);
  block(bolt, trim, v(2.56, 0, 0), 4.74, 0.76, 0.88);
  return (a: Action) => {
    const { open, p } = a;
    bolt.position.y = lip - 0.04 - 5.1 * a.slide;
    bolt.rotation.z = 0.12 * p.lockShake * Math.sin(p.time * 25);
    lid.rotation.x =
      -1.88 * open - 0.21 * Math.sin(open * Math.PI * 2) * open + 0.026 * p.lockShake * Math.cos(p.time * 25);
    hole.visible = open > 0.02;
    prize.visible = a.crown < 0.99;
    prize.scale.setScalar(1.37 * (1 - a.crown));
    prize.position.set(0, -0.3 + 0.19 * Math.sin(3 * p.time), 3.14);
    prize.rotation.y = 0.4 * Math.sin(p.time * 1.32);
  };
}

function latch(root: T.Group, load: Load) {
  const frame = attach(root, new T.Group(), post, 0, z + 3.48);
  const trim = gold(),
    dark = ink();
  block(frame, dark, v(0, 0.55, 0), 8.1, 1.1, 7.46, 0.32);
  block(frame, trim, v(0, 1.17, 0), 7.67, 0.32, 7.11);
  for (const side of [-1, 1]) {
    cast(frame, new T.CylinderGeometry(0.39, 0.48, 18.33, 16), trim, side * 3.11, 10.2, -0.85);
  }
  const ring = prop(frame, load('gauge-ring'), 'Face', v(0, 20, 0));
  ring.scale.setScalar(0.91);
  const pin = prop(frame, load('silver-pin'), 'Shoulder', v(0, 20, 0));
  const y = pin.position.y;
  const shaft = node(pin, 'Shaft');
  const tint = thermalTint(shaft, true);
  node(pin, 'First').scale.set(0.72, 1, 0.72);
  node(pin, 'Second').scale.set(0.65, 1, 0.65);
  const shoe = cast(frame, new T.CylinderGeometry(2.2, 2.62, 0.44, 32), trim, 0, 2.22, 0);
  return (a: Action) => {
    frame.visible = a.metal > 0.34;
    const ball = a.p.s.ball;
    const size = 1.25 + 0.38 * Math.max(0, Math.min(1, (ball - 20) / 22)) - 0.49 * ease((20 - ball) / 15);
    shaft.scale.set(size, 1, size);
    node(pin, 'Foot').scale.set(1 / size, 1, 1 / size);
    pin.position.y = y - a.p.fall + 0.34 * a.p.lockShake * Math.abs(Math.cos(20 * a.p.time));
    shoe.position.y = 2.22 - 0.43 * ease(a.p.fall / 10.97);
    tint(ball);
  };
}

function platform(root: T.Group) {
  const box = attach(root, new T.Group(), landing, 0, z + 0.34);
  const trim = gold(),
    night = ink();
  const body = attach(box, new T.Group(), 0, 0, 1.78);
  body.scale.set(1.54, 1, 1.42);
  const expand = bellows(body);
  const plank = attach(box, new T.Group());
  block(plank, night, v(0, -0.62, 0), 8.34, 1.24, 12.71, 0.34);
  block(plank, trim, v(0, -0.17, 0), 8.5, 0.25, 12.83, 0.1);
  for (const side of [-1, 1]) {
    cast(box, new T.CylinderGeometry(0.28, 0.42, 10.45, 22), trim, side * 3.97, 5.24, -4.31);
    block(box, night, v(side * 3.97, 0.6, 0), 0.6, 1.2, 11.06);
  }
  block(box, trim, v(0, 1, 0), 8.15, 0.84, 11.44);
  return (a: Action) => {
    body.visible = a.cloth > 0.2;
    plank.position.y = lerp(deck, lip, a.rise);
    expand(plank.position.y - 2.57, a.p.s.gas);
  };
}

function button(root: T.Group, load: Load, dir: Direction) {
  const piece = prop(root, load(dir > 0 ? 'heat' : 'chill'), 'Desk', v());
  piece.scale.setScalar(1.27);
  const hit = node(piece, 'Press');
  const key = node(piece, 'Key');
  const colors = meshes(piece).flatMap((mesh) => {
    const copy = (m: T.Material) => m.clone();
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(copy) : copy(mesh.material);
    return [mesh.material]
      .flat()
      .filter((m) => m instanceof T.MeshStandardMaterial)
      .map((m) => ({ m, base: m.color.clone(), light: m.emissiveIntensity }));
  });
  return {
    hit,
    draw(active: boolean, visible: boolean, pressed: boolean, x: number) {
      piece.visible = visible;
      align(piece, 'Desk', v(x, 0, 38.3));
      key.position.z = pressed ? -0.35 : 0;
      for (const { m, base, light } of colors) {
        m.color.copy(base).multiplyScalar(active ? 1 : 0.065);
        m.emissiveIntensity = active ? light : 0.02;
      }
    },
  };
}

export async function wings(stage: Stage, load: Load) {
  const scene = stage.scene,
    first = scene.children.length;
  const root = attach(scene, new T.Group());
  const hat = prop(root, load('silk'), 'Desk', v(bank - 11.56, 0, z));
  hat.scale.set(11.56 / 14.54, deck / rim, 0.93);
  prop(root, load('lift'), 'Top', v(bank - 11.56, deck, z)).scale.set(0.83, 1, 1);
  const water = pool(root, load),
    door = strongbox(root, load),
    pin = latch(root, load),
    lift = platform(root);
  const cloth = cover(root, post, z + 3.5, 10.27, 29.06, 11.6);
  const curtain = cover(root, landing, z + 0.33, 9.58, 10.36, 14.15);
  const actor = magician(stage, load);
  const toe = actor.body.children.find((o) => o.position.y === 0.85 && o.position.x > 0 && o.position.z > 0)!;
  const move = puppeteer(actor);
  // The magician's own silk top hat, turned brim down for the pratfall.
  const topper = attach(actor.body, new T.Group(), 2.24, 15.81, 0);
  const silk = prop(topper, load('silk'), 'Deck', v());
  silk.rotation.z = Math.PI;
  silk.scale.set(0.27, 0.25, 0.3);
  align(silk, 'Deck', v());
  const reach = stagehand(root);
  const fire = button(root, load, 1),
    snow = button(root, load, -1);
  const clap = new Clapper(stage, { x: 9.6, z: 36.3, turn: -0.035, rest: 0.613, ready: 0.614 }, () => '');
  await clap.dress();
  clap.paint('');
  const lamps = [
    [bank + width / 2, deck + 3],
    [post - 2, 23],
    [landing, 7],
  ].map(([x, y]) => {
    const bulb = new T.PointLight(0xffe5b7, 0, 30, 1.54);
    return attach(root, bulb, x, y, z + 9);
  });
  for (const [x, w] of [
    [bank - 11.56, 25],
    [bank + width / 2, width + 3],
    [landing, 9],
    [chest, 15],
    [post, 10],
  ])
    shadow(stage, v(x, 0, z), w, 15);
  const group = new T.Group();
  group.add(...scene.children.slice(first));
  scene.add(group);
  let slate = { x: 0, y: 0 };
  return {
    group,
    get toe() {
      return project(stage, toe);
    },
    get cold() {
      return project(stage, snow.hit);
    },
    get hot() {
      return project(stage, fire.hit);
    },
    get clap() {
      return slate;
    },
    draw(g: Crossing, dt: number) {
      focus(stage, g);
      const a = action(g);
      const { metal, cloth: amount, retreat, back } = a;
      water(g, a);
      door(a);
      pin(a);
      lift(a);
      const key = move(a);
      const tilt = a.tumble;
      const hatOn = g.fault === 'low' ? ease(g.failureAge / 0.41) * (1 - ease((g.failureAge - 4.55) / 0.46)) : 0;
      topper.visible = hatOn > 0;
      topper.position.y = 15.81 + 8.5 * (1 - hatOn);
      topper.rotation.z = -0.16 + 0.08 * tilt;
      topper.scale.setScalar(hatOn);
      const right = cloth(metal, 1),
        front = curtain(amount, -1);
      const t = g.age;
      if (back)
        reach(
          key,
          ease(t / 0.49) * ease((3.35 - t) / 0.56),
          ease((t - 0.19) / 0.39) * ease((2.86 - t) / 0.38),
          0.16 - 0.3 * retreat
        );
      else if (g.rescueAge >= 0) {
        const time = g.rescueAge;
        reach(
          key,
          ease(time / 0.41) * ease((rescueTime - time) / 0.48),
          ease((time - 0.16) / 0.29) * ease((1.86 - time) / 0.24),
          0.17 - 0.34 * a.rescue
        );
      } else {
        const pull = !g.filming && (g.phase === 'piston' || g.phase === 'air');
        reach(
          g.phase === 'piston' ? right : front,
          pull ? ease(t / 0.28) * ease((1.44 - t) / 0.29) : 0,
          ease((t - 0.18) / 0.2),
          g.phase === 'piston' ? -0.57 : 0.99
        );
      }
      const warm = g.phase === 'air' || g.phase === 'leap';
      const keys = g.phase !== 'bow' && (!back || retreat > 0.72);
      fire.draw(g.available && (g.filming || warm), keys, g.pack === 1, !g.filming && warm ? 9 : -14);
      snow.draw(g.available && (g.filming || !warm), keys, g.pack === -1, !g.filming && warm ? -14 : 2);
      clap.update(dt, g.time, g.arrow, g.arrow);
      slate = clap.lay(0.27);
      const part = g.phase === 'piston' ? 1 : g.phase === 'air' ? 2 : 0;
      lamps.forEach((lamp, index) => {
        const on = g.available && (g.filming || index === part);
        lamp.intensity = on ? (49 + 9 * Math.cos(g.time * 4)) * (g.filming && index === 2 ? 0.25 : 1) : 0;
        lamp.color.setHex(g.filming ? 0xffedc6 : warm ? 0xff8524 : 0x61d7ff);
      });
      return a;
    },
  };
}
