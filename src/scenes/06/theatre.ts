import * as T from 'three';
import { brass, cast, attach, block, rod } from './brass';
import type { Stage } from '../../kit/stage';
import { rim } from '../../sim/hat';
import { v, carpet, stand, project } from './props';
import { ease, lerp, type Pose } from './pose';
import { drive } from './cord';

export function theatre(stage: Stage) {
  const { scene } = stage;
  const outside = attach(scene, new T.Group());
  const trim = brass(0xffd364, 0x652d02);
  const highlight = brass(0xffe28c, 0x935415);
  const dark = brass(0x392437, 0x1a0706);
  const cherry = brass(0xad1027, 0x410806, 0.12);
  const wire = brass(0xff2521, 0x820805, 0.2);
  const ivory = brass(0xffecc3, 0x5b381b, 0.11);
  const x = carpet.x,
    z = carpet.z,
    front = z + 7.29,
    right = x + 5.55,
    left = x - 4.57;
  const lid = attach(scene, new T.Group(), x, rim + 0.04, z - 6.61);
  block(lid, dark, v(0, 0.19, 6.61), 13.65, 0.38, 13.36);
  block(lid, cherry, v(0, 1.65, 6.61), 13.75, 2.92, 13.35, 0.56);
  for (const y of [0.42, 2.81]) block(lid, trim, v(0, y, 6.61), 13.87, 0.18, 13.54);
  for (const side of [-1, 1]) {
    const u = 5.11 * side;
    block(lid, trim, v(u, 1.71, 6.61), 0.69, 2.96, 13.53, 0.22);
    for (const y of [0.79, 2.33]) cast(lid, new T.SphereGeometry(0.133, 12, 8), highlight, u, y, 13.43);
    cast(lid, new T.CylinderGeometry(0.39, 0.39, 2, 22), trim, u, 0, 0).rotation.z = Math.PI / 2;
  }
  // The underside flashes past the audience as the lid folds over.
  const lining = attach(lid, new T.Group(), 0, -0.016, 6.61);
  lining.rotation.x = Math.PI / 2;
  block(lining, trim, v(), 12.57, 12.23, 0.08, 0.035);
  block(lining, cherry, v(0, 0, 0.037), 12.28, 11.94, 0.06, 0.03);
  const star = new T.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5,
      r = i % 2 ? 0.46 : 1;
    const x = r * Math.sin(a),
      y = r * Math.cos(a);
    if (i) star.lineTo(x, y);
    else star.moveTo(x, y);
  }
  star.closePath();
  const stamp = new T.ShapeGeometry(star);
  cast(lining, stamp, highlight, 0, 0, 0.08).scale.setScalar(3.29);
  for (const x of [-4.49, 4.49])
    for (const y of [-4.42, 4.42]) cast(lining, stamp, trim, x, y, 0.08).scale.setScalar(0.69);
  // A working padlock with a split shackle hangs from the lid. The
  // counterweight withdraws its bolt, then pulls it along the left rail.
  const trap = attach(scene, new T.Group(), x, rim + 0.063, z);
  cast(trap, new T.CircleGeometry(5.85, 56), new T.MeshBasicMaterial({ color: 0x170c20 })).rotation.x = -Math.PI / 2;
  cast(trap, new T.TorusGeometry(5.85, 0.22, 10, 56), trim).rotation.x = Math.PI / 2;
  const catchBar = attach(outside, new T.Group(), left, rim, front);
  const bolt = attach(catchBar, new T.Group());
  cast(
    bolt,
    rod(0.285, v(-1.13, 0), v(-1.13, 1.43), v(-0.81, 2.27), v(0, 2.63), v(0.81, 2.27), v(1.13, 1.43), v(1.13, 0)),
    trim
  );
  block(catchBar, dark, v(0, -0.35), 4.21, 3.38, 1.22, 0.43);
  block(catchBar, trim, v(0, -0.35, 0.2), 4.02, 3.15, 1.09, 0.32);
  block(catchBar, highlight, v(0, -0.35, 0.65), 3.51, 2.64, 0.28, 0.18);
  cast(catchBar, new T.CircleGeometry(0.51, 28), dark, 0, 0, 0.81);
  cast(catchBar, new T.CylinderGeometry(0.18, 0.42, 1.21, 4), dark, 0, -0.64, 0.82).rotation.y = Math.PI / 4;
  const plate = attach(outside, new T.Group(), stand.x, 4.16, stand.z + 1.08);
  cast(plate, new T.CylinderGeometry(1.72, 1.96, 0.46, 36), trim);
  cast(plate, new T.CylinderGeometry(1.96, 1.76, 0.16, 36), highlight, 0, 0.24);
  cast(plate, new T.TorusGeometry(1.44, 0.132, 9, 40), dark, 0, 0.32).rotation.x = Math.PI / 2;
  const gold = drive(
    stage,
    [
      v(left, rim - 1.62, front),
      v(left, 3.3, front),
      v(left, 0.67, front + 1.24),
      v(left, 0.51, 43.23),
      v(left - 0.75, 0.51, 45.66),
      v(left - 3.6, 0.51, 46.2),
      v(-26.53, 0.51, 46.2),
      v(-29.83, 0.51, 45.46),
      v(stand.x, 0.51, 42.79),
      v(stand.x, 0.51, 23.23),
      v(stand.x, 1, 21.58),
      v(stand.x, 4.12, 20.14),
      v(stand.x, 4.21, stand.z + 1.42),
    ],
    trim,
    true,
    outside
  );

  // A rolled lip, stepped shoulder and swinging tongue sit directly on
  // the liquid's top stop. The crimson bell pull leads to the striped arm.
  const bx = -21.2531;
  const bell = attach(outside, new T.Group(), bx, 26.84, stand.z);
  const profile = [
    [0.07, 0],
    [0.74, -0.08],
    [1.37, -0.31],
    [1.8, -0.82],
    [2.02, -1.34],
    [2.11, -2.31],
    [2.28, -2.98],
    [2.5, -3.46],
    [2.91, -3.76],
    [3, -3.9],
    [2.94, -4.1],
    [2.73, -4.18],
    [2.5, -4.02],
    [2.15, -3.73],
    [1.7, -2.53],
    [0.1, -1.53],
  ];
  const bellSkin = new T.LatheGeometry(
    profile.map(([a, b]) => new T.Vector2(a, b)),
    48
  );
  const dome = cast(bell, bellSkin, trim);
  for (const [radius, y] of [
    [2.19, -2.75],
    [2.96, -3.94],
    [1.31, -0.28],
  ]) {
    cast(bell, new T.TorusGeometry(radius, 0.114, 8, 40), highlight, 0, y).rotation.x = Math.PI / 2;
  }
  cast(bell, new T.TorusGeometry(0.55, 0.24, 10, 24), trim, 0, 0.39);
  cast(bell, new T.CylinderGeometry(0.24, 0.24, 2.77, 16), dark, 0, -4.48);
  cast(bell, new T.SphereGeometry(0.84, 24, 16), wire, 0, -5.54);
  // A brass float rides the actual meniscus and pushes the bell
  // pull up its guide. As the tube cools, gravity lowers both.
  const float = attach(outside, new T.Group(), bx, 0, stand.z + 1.45);
  block(float, trim, v(1.58, 0), 3.96, 0.58, 0.66);
  cast(float, new T.CylinderGeometry(1.45, 1.45, 0.73, 29), highlight, 0, 0, 0.02);
  // The moving end of the bell pull shares the gate's red and ivory bands.
  // Its brass collar follows the float down as well as up.
  const rodEnd = attach(float, new T.Group(), 3.13, 0, 0.28);
  block(rodEnd, wire, v(0, -3.54), 0.87, 7.62, 0.72, 0.22);
  for (const y of [-1.72, -3.41, -5.1]) block(rodEnd, ivory, v(0, y, 0.39), 0.92, 0.71, 0.1).rotation.z = -0.33;
  block(rodEnd, trim, v(0, -7.23), 1.53, 0.63, 1.19, 0.23);
  cast(rodEnd, new T.SphereGeometry(0.89, 16, 12), trim);
  cast(rodEnd, new T.SphereGeometry(0.56, 16, 12), wire, 0, 0, 0.59);
  const post = attach(outside, new T.Group(), right, rim + 3.47, front);
  const arm = attach(post, new T.Group());
  block(arm, wire, v(-5.72), 11.69, 1.74, 0.76, 0.23);
  for (let i = 1; i < 7; i++) {
    const band = block(arm, ivory, v(-i * 1.76, 0, 0.39), 0.73, 1.71, 0.081, 0.055);
    band.rotation.z = -0.38;
  }
  block(post, trim, v(0, -2.56, -0.41), 0.84, 5.06, 0.82);
  cast(post, new T.CylinderGeometry(1.04, 1.04, 1.4, 28), trim).rotation.x = Math.PI / 2;
  cast(post, new T.SphereGeometry(0.61, 18, 12), cherry, 0, 0, 0.66);
  const signal = attach(arm, new T.Group(), -5.89, 0, 0.68);
  cast(signal, new T.CylinderGeometry(1.96, 1.96, 0.37, 32), trim).rotation.x = Math.PI / 2;
  cast(signal, new T.CircleGeometry(1.72, 32), cherry, 0, 0, 0.196);
  attach(signal, new T.Mesh(bellSkin, highlight), 0, 1.02, 0.25).scale.setScalar(0.45);
  cast(signal, new T.SphereGeometry(0.29, 12, 8), highlight, 0, -0.98, 0.42);
  // The end of the cord winds onto the same axle even when the arm
  // has folded out of the way. Its ruby stays lit after the chime.
  const hub = attach(outside, new T.Group(), right, rim - 1.14, front);
  cast(hub, new T.CylinderGeometry(1.19, 1.19, 1.21, 28), trim).rotation.x = Math.PI / 2;
  cast(hub, new T.TorusGeometry(0.87, 0.116, 8, 32), dark, 0, 0, 0.61);
  const ruby = brass(0xcf1633, 0x3e0713, 0.24);
  cast(hub, new T.SphereGeometry(0.76, 24, 16), ruby, 0, 0, 0.59);
  const red = drive(
    stage,
    [
      v(right, rim - 1.14, front + 0.05),
      v(right, 2.26, front + 0.05),
      v(right - 1.22, 0.36, 28.96),
      v(right - 4.2, 0.34, 30.4),
      v(16.48, 0.34, 30.44),
      v(11.6, 0.34, 32.15),
      v(10.76, 0.34, 40.76),
      v(8.1, 0.34, 42.56),
      v(-6.1, 0.34, 42.56),
      v(-8.66, 0.34, 40.86),
      v(-9.1, 0.34, 32.15),
      v(-12.62, 0.34, 30.56),
      v(-15.62, 0.34, 30.4),
      v(-18.14, 0.38, 28.64),
      v(-18.14, 0.46, 21.41),
      v(-18.14, 3.61, stand.z),
      v(-18.14, 24.62, stand.z),
      v(-18.91, 27.22, stand.z),
      v(bx, 27.22, stand.z),
    ],
    wire,
    false,
    outside
  );
  const fan = windMachine(scene, trim, dark);
  return {
    points: () => ({
      lock: project(stage, catchBar),
      gate: project(stage, signal),
      bell: project(stage, dome),
      fan: project(stage, fan.hub),
      plate: project(stage, plate),
      gold: gold(),
      red: red(),
    }),
    draw(p: Pose) {
      fan.draw(p);
      outside.visible = p.homeward === 0;
      float.position.y = p.s.level + 0.35;
      plate.position.y = 4.56 - 0.38 * ease((p.fall - 9.5) / 1.4);
      lid.rotation.x = -Math.PI * 1.45 * p.open;
      ruby.emissive.setRGB(0.095 + 1.56 * p.gate, 0.003 + 0.153 * p.gate, 0.011 + 0.034 * p.gate);
      catchBar.position.y = rim - 10.92 * ease((p.unlock - 0.23) / 0.77);
      catchBar.rotation.z = 0.21 * p.lockShake - 0.22 * p.unlock;
      catchBar.visible = p.unlock < 0.996;
      bolt.position.y = 1.27 * p.unlock;
      bolt.rotation.z = -0.96 * p.unlock;
      bolt.position.x = -1.13 * p.unlock;
      bell.rotation.z = 0.33 * p.chime;
      trap.visible = p.open > 0.06;
      const reveal = 1 - ease(p.flight);
      post.visible = reveal > 0.001;
      post.scale.setScalar(Math.max(0.001, reveal * (1 - 0.34 * ease((p.gate - 0.51) / 0.49))));
      arm.rotation.z = -1.57 * p.gate + 0.054 * p.barShake;
      post.position.y = lerp(rim + 0.11, rim + 4.81, reveal) - 4.81 * p.gate;
    },
  };
}

// A flown dressing-room fan blows across the props while the jack
// returns the counterweight. The room is the source of the reset air.
function windMachine(scene: T.Scene, trim: T.Material, iron: T.Material) {
  const cradle = attach(scene, new T.Group(), carpet.x, 43, carpet.z);
  const enamel = brass(0x157e92, 0x052b41, 0.35);
  const brassBlade = brass(0x61dcd5, 0x0d434e, 0.24);
  cast(cradle, new T.CylinderGeometry(0.16, 0.16, 25, 12), trim, 0, 17.12, -0.72);
  cast(
    cradle,
    rod(0.25, v(-5.04, 0), v(-4.95, 3.55), v(-3.4, 4.88), v(3.4, 4.88), v(4.95, 3.55), v(5.04, 0)),
    trim,
    0,
    0,
    -0.72
  );
  cradle.rotation.y = -0.86;
  const motor = attach(cradle, new T.Group());
  const axle = attach(motor, new T.Group());
  const hub = cast(motor, new T.SphereGeometry(1.07, 26, 16), trim, 0, 0, 1.09);
  cast(motor, new T.SphereGeometry(2.19, 28, 16), enamel, 0, 0, -1.79);
  const blade = new T.Shape();
  blade.moveTo(0.23, 0.21);
  blade.bezierCurveTo(-1.51, 1.57, -1.46, 3.63, 0.41, 3.91);
  blade.bezierCurveTo(3.12, 3.86, 2.87, 1.75, 0.23, 0.21);
  const propeller = new T.ExtrudeGeometry(blade, {
    depth: 0.12,
    bevelSize: 0.09,
    bevelThickness: 0.06,
    bevelSegments: 3,
  });
  for (let i = 0; i < 4; i++) cast(axle, propeller, brassBlade).rotation.z = (i * Math.PI) / 2;
  for (const z of [-0.86, 0.76]) cast(motor, new T.TorusGeometry(4.48, 0.28, 8, 48), enamel, 0, 0, z);
  cast(motor, new T.TorusGeometry(2.75, 0.078, 6, 42), trim, 0, 0, 1.29);
  const rib = rod(0.068, v(0.73, 0, 1.54), v(3.26, 0, 1.21), v(4.45, 0, 0.82), v(4.48, 0, -0.75));
  for (let i = 0; i < 12; i++) cast(motor, rib, trim).rotation.z = (i * Math.PI) / 6;
  return {
    hub,
    draw(p: Pose) {
      cradle.visible = p.fan > 0;
      cradle.position.y = lerp(44, 24.44, p.fan);
      motor.rotation.x = 0.4 + 0.19 * Math.sin(p.time * 4);
      axle.rotation.z = p.time * 15.26;
    },
  };
}
