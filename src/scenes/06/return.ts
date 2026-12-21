import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { Stage } from '../../kit/stage';
import { attach, block, brass, cast, rod } from './brass';
import { bridge, project, stand, v } from './props';
import { drive } from './cord';
import { clamp, ease, lerp, type Pose } from './pose';
import { rim } from '../../sim/hat';

const gold = brass(0xffcd61, 0x744005),
  light = brass(0xffe495, 0x854710);
const enamel = brass(0x0b6271, 0x022f35, 0.24),
  leather = brass(0x382636, 0x170616);
const red = brass(0xdf2037, 0x760912, 0.17);
function ring(root: T.Object3D, r: number, tube: number, y: number, mat: T.Material = gold) {
  const band = cast(root, new T.TorusGeometry(r, tube, 10, 36), mat, 0, y);
  band.rotation.x = Math.PI / 2;
  return band;
}

// The key and its ice jacket are separate solids. The block recedes
// from the bottom up, hanging from the brass jaws of the freezer.
export function frozenKey(root: T.Object3D) {
  const key = attach(root, new T.Group());
  const bow = cast(key, new T.TorusGeometry(1.48, 0.39, 12, 40), light, 0, 1.59);
  cast(key, new T.TorusGeometry(1.49, 0.14, 8, 40), leather, 0, 1.59, -0.3).scale.setScalar(1.26);
  const stone = cast(key, new T.OctahedronGeometry(0.89), red, 0, 1.61, 0.05);
  stone.scale.y = 1.3;
  block(key, gold, v(0, -1.34), 0.68, 3.55, 0.76, 0.16);
  for (const y of [-2.82, -1.98]) block(key, light, v(0.65, y), 1.6, 0.55, 0.7, 0.12);
  ring(key, 0.51, 0.16, -0.63, light);
  const ice = attach(root, new T.Group());
  const glass = new T.MeshPhysicalMaterial({
    color: 0x73e6ff,
    emissive: 0x0e7499,
    roughness: 0.15,
    clearcoat: 1,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
  });
  const jacket = new RoundedBoxGeometry(6.6, 8.91, 3.31, 4, 0.84);
  const pane = cast(ice, jacket, glass);
  pane.castShadow = false;
  pane.renderOrder = 6;
  const shell = cast(
    ice,
    jacket,
    new T.MeshStandardMaterial({ color: 0x34abcf, emissive: 0x075883, side: T.BackSide })
  );
  shell.castShadow = false;
  const gleam = brass(0xdbfbff, 0x79d5fc);
  for (const x of [-2.31, 2.31]) {
    cast(
      ice,
      rod(0.08, v(x, -3.91, 1.59), v(1.29 * x, -3.26, 1.49), v(1.29 * x, 2.99, 1.47), v(x, 4.13, 1.31)),
      gleam
    );
    for (let i = 0; i < 4; i++) {
      cast(
        ice,
        new T.SphereGeometry(0.08 + 0.041 * i, 12, 8),
        gleam,
        x + 0.38 * Math.cos(i + 2 * x),
        -3.44 + i * 1.45,
        1.68
      );
    }
  }
  for (const [x, y, len] of [
    [-1.7, 2.8, 1.61],
    [-1.02, 2.84, 0.83],
    [1.7, -0.73, 1.28],
  ]) {
    const streak = block(ice, gleam, v(x, y, 1.7), 0.12, len, 0.11, 0.04);
    streak.rotation.z = -0.76;
  }
  return {
    key,
    bow,
    ice,
    draw: (amount: number) => {
      ice.visible = amount > 0.004;
      ice.scale.set(0.71 + 0.29 * amount, Math.max(0.001, amount), 0.79 + 0.21 * amount);
      ice.position.y = (1 - amount) * 4.456;
    },
  };
}

function organ(root: T.Group) {
  const pipe = attach(root, new T.Group(), -21.2531, 1.8, stand.z);
  const mouth = attach(pipe, new T.Group(), 0, 13.27);
  const profile = [
    [0.82, 0],
    [0.99, 0.3],
    [1.08, 2.33],
    [1.15, 2.61],
    [1.27, 2.78],
    [1.33, 5.68],
    [1.55, 6.42],
    [2.6, 7.52],
    [2.92, 7.67],
    [2.93, 8],
    [2.64, 8.07],
    [1.19, 6.6],
    [0.87, 5.56],
    [0.82, 2.44],
  ];
  cast(
    mouth,
    new T.LatheGeometry(
      profile.map(([x, y]) => new T.Vector2(x, y)),
      48
    ),
    gold
  );
  cast(mouth, new T.CylinderGeometry(0.98, 0.75, 0.28, 32), leather, 0, 5.39);
  ring(mouth, 2.86, 0.19, 7.95, light);
  for (const y of [2.79, 5.58]) ring(mouth, 1.33, 0.16, y);
  block(mouth, leather, v(0, 4.1, 1.2), 1.61, 1.14, 0.34);
  block(mouth, light, v(0, 4.57, 1.49), 1.71, 0.19, 0.14, 0.05);
  cast(pipe, new T.CylinderGeometry(1.71, 1.71, 13.31, 40), enamel, 0, 6.62);
  for (const y of [0.3, 1.1, 11.73, 13.21]) ring(pipe, 1.76, 0.19, y);
  const valve = attach(pipe, new T.Group(), 0, 6.41, 1.96);
  cast(valve, new T.TorusGeometry(2.39, 0.29, 12, 44), red);
  for (let i = 0; i < 3; i++) block(valve, red, v(), 4.81, 0.31, 0.27).rotation.z = (i * Math.PI) / 3;
  cast(valve, new T.CylinderGeometry(1.39, 1.39, 0.68, 32), gold, 0, 0, 0.13).rotation.x = Math.PI / 2;
  cast(valve, new T.CircleGeometry(0.55, 24), leather, 0, 0.38, 0.5);
  block(valve, leather, v(0, -0.43, 0.51), 0.52, 1.18, 0.13);
  const bolt = block(pipe, light, v(0, 9.52, 1.96), 4.43, 0.65, 0.81);
  const hoot = brass(0xffce63, 0x321c08);
  ring(mouth, 2.93, 0.21, 7.95, hoot);
  const exit = attach(mouth, new T.Object3D(), 0, 8);
  return {
    exit,
    draw(p: Pose) {
      const open = ease((p.keySpin - 0.71) / 0.29);
      valve.rotation.z = -open * 2.04 - p.whistle * 0.31;
      bolt.position.x = -3.34 * open;
      const temperature = p.s.liquid;
      const warmth = (temperature - 20) / (temperature > 20 ? 80 : 20);
      mouth.scale.setScalar(1 + 0.18 * warmth);
      hoot.emissive.setRGB(
        0.34 + Math.max(0, warmth),
        0.24 + Math.max(0, -warmth) * 0.53,
        0.04 + Math.max(0, -warmth)
      );
      mouth.position.y = 13.27 + 1.36 * p.whistle;
      mouth.rotation.z = (0.073 * p.whistle + 0.127 * p.shake) * Math.sin(p.time * 38);
    },
  };
}

// The new machine rolls into the same sockets as the first. A single
// chain pulls BOTH halves of the receiver. The short pipe below the
// sight glass carries steam to the whistle in the old bell's place.
export function returnRig(stage: Stage) {
  const rig = attach(stage.scene, new T.Group());
  const x = bridge.x,
    z = bridge.z;
  const whistle = organ(rig);
  const stove = attach(rig, new T.Group(), stand.x, 20.31, stand.z);
  const coil = brass(0xf07733, 0xc52f01, 0.24);
  for (let i = 0; i < 4; i++) ring(stove, 3.18, 0.21, -0.28 - i * 0.48, coil);
  ring(stove, 3.29, 0.26, -2.16, leather);
  const plunger = attach(stove, new T.Group());
  cast(plunger, new T.CylinderGeometry(1.54, 1.54, 4.23, 32), enamel, 0, 0.32);
  ring(plunger, 1.54, 0.16, 2.42, light);
  cast(plunger, new T.CylinderGeometry(1.04, 1.04, 11.23, 24), leather, 0, -6.55);
  const reel = attach(stove, new T.Group(), 0, 2.85, 2.39);
  cast(reel, new T.CylinderGeometry(1.28, 1.28, 0.82, 30), leather).rotation.x = Math.PI / 2;
  cast(reel, new T.TorusGeometry(1.28, 0.16, 10, 30), light, 0, 0, 0.43);
  block(reel, light, v(0, 0, 0.53), 0.23, 1.71, 0.26);
  const pulley = attach(rig, new T.Group());
  const path = drive(
    stage,
    [
      v(stand.x, 23.14, stand.z + 2.4),
      v(stand.x, 27.72, z),
      v(stand.x + 1.3, 29.12, z),
      v(-23, 29.18, z),
      v(-10.21, 27.83, z),
      v(1.17, 28.06, z),
      v(x - 8.54, 29.07, z),
      v(x - 7.16, 27.61, z),
      v(x - 7.16, 19.02, z),
      v(x - 6.42, 17.22, z),
      v(x - 4.52, rim + 1.67, z - 1.8),
    ],
    gold,
    true,
    pulley
  );
  const hanging = attach(rig, new T.Group(), x - 2.78, 24.41, z);
  const pendant = frozenKey(hanging);
  const freezer = attach(hanging, new T.Group());
  block(freezer, enamel, v(0, 4.83), 6.42, 1.11, 3.02, 0.46);
  block(freezer, gold, v(0, 4.41), 6.46, 0.24, 3.11);
  for (const side of [-1, 1]) {
    cast(freezer, new T.CylinderGeometry(0.17, 0.17, 12, 12), gold, side * 2.1, 10.73);
    cast(freezer, new T.SphereGeometry(0.26, 12, 8), light, side * 2.44, 4.9, 1.51);
  }
  // A scissor claw closes around the bow and lifts a slipped key.
  const claw = attach(hanging, new T.Group());
  const tongs = [-1, 1].map((side) => {
    const finger = attach(claw, new T.Group());
    block(finger, enamel, v(0, -1.65), 0.66, 3.82, 0.92);
    block(finger, gold, v(-side * 0.49, -3.38), 1.45, 0.65, 0.96);
    cast(finger, new T.SphereGeometry(0.45, 12, 8), light, 0, 0, 0.41);
    return { finger, side };
  });
  cast(claw, new T.CylinderGeometry(0.12, 0.12, 24, 10), gold, 0, 12);
  const jaws = attach(rig, new T.Group(), x, rim + 1.22, z);
  cast(
    jaws,
    rod(
      0.31,
      v(-4.62, -2.28, 0),
      v(-4.62, 0.09, 0),
      v(-3.8, 0.21, -1.46),
      v(3.9, 0.21, -1.46),
      v(4.58, 0.09, 0),
      v(4.58, -2.28, 0)
    ),
    gold
  );
  const clamps = [-1, 1].map((side) => {
    const jaw = attach(jaws, new T.Group());
    block(jaw, enamel, v(), 2.16, 1.57, 2.22, 0.37);
    block(jaw, gold, v(-0.88 * side, 0.44), 0.46, 1.87, 2.29);
    cast(jaw, new T.SphereGeometry(0.33, 16, 10), light, 0, 0, 1.07);
    return { jaw, side };
  });

  // A communicating tube makes even the first centimetre lost at
  // boiling visible below the temperature sign.
  const gauge = attach(stage.scene, new T.Group(), x - 2.64, 0.61, z + 6.52);
  gauge.scale.x = 0.57;
  const water = brass(0x23c4e6, 0x0a869c, 0.29);
  const gaugeDepth = 6.78;
  block(gauge, leather, v(0, 3.62, 0), 6.34, 7.28, 1.81, 0.62);
  const liquid = block(gauge, water, v(0, 3.62, 0.91), 4.86, gaugeDepth, 0.52, 0.24);
  const float = block(gauge, light, v(0, 6.97, 1.22), 4.69, 0.21, 0.32, 0.091);
  for (const side of [-1, 1]) {
    block(gauge, gold, v(side * 2.63, 3.62, 0.87), 0.33, 6.82, 0.49);
    for (let i = 0; i <= 8; i++)
      block(gauge, light, v(2.32 * side, 0.32 + i * 0.83, 1.31), i % 2 === 0 ? 1.16 : 0.62, 0.097, 0.13, 0.041);
  }
  const pipe = drive(
    stage,
    [
      v(x - 2.64, 0.87, z + 7.21),
      v(x - 2.69, 0.76, 25.38),
      v(11.64, 0.62, 28.56),
      v(5.34, 0.61, 31.39),
      v(-11.48, 0.62, 31.39),
      v(-19.19, 0.61, 29.46),
      v(-21.2, 0.64, 25.43),
      v(-21.25, 1.35, stand.z + 1.39),
    ],
    enamel,
    false,
    rig
  );
  const mouth = attach(jaws, new T.Object3D());
  let iced = false,
    spouting = false,
    heldByClaw = false;
  return {
    level: () => project(stage, float),
    points: () => ({
      iced,
      spouting,
      hanging: heldByClaw,
      key: project(stage, pendant.bow),
      receiver: project(stage, mouth),
      steam: project(stage, whistle.exit),
      level: project(stage, float),
      gripPath: path(),
      pipe: pipe(),
    }),
    draw(p: Pose) {
      spouting = p.steam > 0.04;
      // The sight glass records liquid alone. A full slab has no
      // liquid left in the glass until it starts melting.
      const fill = p.homeward ? p.s.fill * (1 - p.s.ice) : p.s.fill;
      liquid.visible = fill > 0;
      liquid.scale.y = Math.max(1e-6, fill);
      liquid.position.y = 0.23 + 0.5 * gaugeDepth * liquid.scale.y;
      float.position.y = 0.23 + gaugeDepth * liquid.scale.y;
      rig.visible = p.homeward > 0;
      if (!rig.visible) return;
      const heat = clamp((p.s.ring - 15) / 60);
      // Amplify the real change of diameter. Above the starting
      // temperature the collar grows and the jaws spread even farther.
      const slack = clamp((p.s.ring - 59) / 34);
      const width = 1 - 0.26 * p.winch + 0.21 * slack;
      stove.scale.set(width, 1, width);
      coil.emissive.setRGB(0.08 + heat * 1.26, 0.019 + 0.13 * heat, 0.008);
      coil.color.setRGB(0.15 + 0.8 * heat, 0.12 + 0.18 * heat, 0.09);
      hanging.position.y = 24.41 + 18 * (1 - p.down);
      rig.position.y = -2.1 * (1 - p.down);
      plunger.position.y = 1.61 * p.winch;
      pulley.position.y = 24 * ease(p.keySpin);
      pulley.visible = p.keySpin < 0.995;
      const slide = ease(p.keySpin / 0.73);
      const turn = ease((p.keySpin - 0.72) / 0.28);
      pendant.key.position.x = lerp(2.78 * ease(p.keyDrop), -21.2531 - hanging.position.x, slide);
      pendant.key.position.z = lerp(0, stand.z + 3.61 - z, slide) + 6 * Math.sin(slide * Math.PI);
      reel.rotation.z = p.winch * 4.67;
      for (const { jaw, side } of clamps) {
        jaw.position.x =
          side * (lerp(3.68 + slack * 1.52, 1.21, Math.max(p.winch, 0.8 * p.slip)) + 1.71 * ease(slide * 4));
        jaw.rotation.z = side * (1 - p.winch) * 0.32;
      }
      heldByClaw = p.hanging;
      iced = p.jacket > 0 && p.keyDrop < 0.05;
      pendant.draw(p.jacket * (1 - p.keyDrop));
      freezer.position.y = 14 * p.keyDrop;
      const from = -6.04 * p.keyDrop - 2.03 * p.slip;
      pendant.key.position.y = lerp(from, 9.15 - hanging.position.y, slide) + 10.7 * Math.sin(Math.PI * slide);
      pendant.key.rotation.y = turn * Math.PI;
      pendant.key.rotation.z = -1.23 * p.slip * (1 - 0.19 * ease(p.claw)) - turn * 0.54;
      claw.visible = p.claw > 0;
      claw.position.copy(pendant.key.position).add(v(0, 5.81 + 15 * (1 - p.claw), 0.31));
      for (const { finger, side } of tongs) {
        finger.position.x = side * 0.92;
        finger.rotation.z = side * (0.62 - 0.52 * ease((p.claw - 0.68) / 0.32));
      }
      jaws.position.y = rim + 1.22 - 5.51 * ease(slide);
      whistle.draw(p);
    },
  };
}
