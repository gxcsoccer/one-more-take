import * as T from 'three';
import { smooth } from '../../sim/grow';
import { brass, box, hoop, glow, group, oval, put } from '../../kit/props/workshop';
import { centre } from './space';
import { daylight } from './days';
import type { CloseUp } from './take';

function star(r: number, tips: number, inside: number) {
  const shape = new T.Shape();
  for (let i = 0; i < tips * 2; i++) {
    const a = (i * Math.PI) / tips + Math.PI * 0.5;
    const x = r * (i % 2 ? inside : 1) * Math.cos(a),
      y = r * (i % 2 ? inside : 1) * Math.sin(a);
    if (!i) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  return shape;
}
function cutout(path: T.Shape, material: T.Material, d: number) {
  return new T.Mesh(
    new T.ExtrudeGeometry(path, {
      depth: d,
      bevelThickness: d * 0.32,
      bevelSize: d * 0.31,
      bevelSegments: 3,
      curveSegments: 24,
    }),
    material
  );
}

function crescentPath() {
  const crescent = new T.Shape();
  crescent.moveTo(2.68, 3.93);
  crescent.bezierCurveTo(-3.84, 7.35, -7.33, -1.4, -2.43, -4.33);
  crescent.bezierCurveTo(0.28, -6.12, 4.48, -4.8, 5.03, -1.62);
  crescent.bezierCurveTo(-0.37, -3.85, -2.19, 2.24, 2.68, 3.93);
  return crescent;
}

// A brass camera cap carries the same crescent as the vacant mark.
export function moonCap(lens: T.Object3D) {
  const cap = group(lens, 0, 0, 1.18);
  oval(cap, brass, 0, 0, 0, 2.63, 2.63, 0.49);
  oval(cap, 0x10264a, 0, 0, 0.12, 2.51, 2.51, 0.54);
  const enamel = new T.MeshBasicMaterial({ color: 0xffdf81, toneMapped: false });
  const moon = put(cap, cutout(crescentPath(), enamel, 0.1), 0, 0, 0.73);
  moon.scale.setScalar(0.404);
  put(cap, cutout(star(0.39, 5, 0.41), enamel, 0.1), 1, 0.67, 0.73);
  return (c: CloseUp) => {
    cap.visible = !!c.night && !c.night.moonUp;
    if (!cap.visible) return;
    const release = smooth((c.night!.clock - daylight - 0.06) / 1.31);
    cap.rotation.y = 0.68 + release * 0.57;
    cap.position.set(0, -release * 3.7, 1.77 + 1.32 * release);
    cap.scale.setScalar(1 - release);
  };
}

// The minute hand and the sun share the same brake. This face is
// bolted to the left end of the track, clear of the moon and carriage.
function railClock(rail: T.Group) {
  const dial = group(rail, -13.88, 0, 0.69);
  const face = new T.MeshBasicMaterial({ color: 0xffefc3, toneMapped: false });
  const ink = new T.MeshBasicMaterial({ color: 0x45291f });
  box(dial, brass, 4, 0, -0.62, 2.37, 0.47, 0.38);
  oval(dial, 0x54321a, 0, 0, -0.36, 3.2, 3.2, 0.45);
  hoop(dial, brass, 0, 0, 0, 2.83, 0.28);
  oval(dial, face, 0, 0, 0.03, 2.71, 2.71, 0.13);
  for (let i = 0; i < 12; i++) {
    const tick = group(dial);
    tick.rotation.z = (Math.PI * i) / 6;
    box(tick, ink, 0, 2.23, 0.22, i % 3 ? 0.14 : 0.27, i % 3 ? 0.33 : 0.61, 0.08);
  }
  const arm = group(dial);
  box(arm, ink, 0, 0.91, 0.33, 0.26, 2.33, 0.11);
  oval(dial, 0xaf361f, 0, 0, 0.47, 0.38, 0.38, 0.17);
  return (clock: number) => {
    dial.visible = clock < daylight;
    arm.rotation.z = -Math.PI * 2 * (clock / daylight);
  };
}

// The empty mark is visible in daylight. A solid moon descends into it
// as the last carriage rolls off the sunset end of the rail.
export function sunlight(c: CloseUp) {
  if (c.heat) return new T.Vector3(c.heat.sunX, 35.91, 11.4);
  const progress = Math.min(daylight, c.night?.clock ?? 0) / daylight;
  return new T.Vector3(-17.8 - 16 * progress, 37.86 - 7.64 * c.dark, 11.91);
}
export const moonMark = (c: CloseUp) => new T.Vector3(-19.92, centre(c.frame).y, 11.4);
export function skies(parent: T.Group) {
  const rig = group(parent, -19.91, 36, 11.4);
  const rail = group(parent, -25.8, 42.73, 11);
  box(rail, 0x5b3729, 0, 0, 0, 17.74, 0.49, 0.47, 0.19);
  box(rail, brass, 0, 0.1, 0.24, 17.74, 0.12, 0.12);
  for (let i = 0; i < 9; i++) oval(rail, brass, i * 2 - 8, 0, 0.27, i % 4 ? 0.13 : 0.41, i % 4 ? 0.13 : 0.41, 0.24);
  const clock = railClock(rail);
  const trail = group(rail, 0, 0, 0.49);
  const shine = new T.MeshBasicMaterial({ color: 0xffeb8e, toneMapped: false });
  const track = box(trail, shine, 0, 0, 0, 16, 0.43, 0.15);
  const sweep = glow(trail, 0xffad34, 0, 0, 0.3, 5.5);
  const finish = put(trail, cutout(crescentPath(), shine, 0.09), -8.74, 0.22, 0.63);
  finish.scale.setScalar(0.32);
  const carriage = group(rail);
  hoop(carriage, brass, 0, 0, 0.49, 0.64, 0.19);
  box(carriage, brass, 0, -1.63, 0.37, 0.15, 2.14, 0.16);
  // The brake drops onto the sun's carriage when a hand stops time.
  const brake = group(carriage, 0, -1.21, 1.24);
  oval(brake, 0x452b24, 0, 0, 0, 1.89, 1.89, 0.29);
  hoop(brake, brass, 0, 0, 0.24, 1.8, 0.16);
  const ivory = new T.MeshBasicMaterial({ color: 0xffefbf, toneMapped: false });
  for (const side of [-1, 1]) box(brake, ivory, side * 0.5, 0, 0.31, 0.58, 1.99, 0.19, 0.08);
  const wire = put(rig, new T.Mesh(new T.CylinderGeometry(0.041, 0.041, 20, 8), brass), 0, 13.41, 0);
  const night = group(rig),
    day = group(rig);
  const foil = new T.MeshStandardMaterial({
    color: 0xffdf84,
    emissive: 0xfab94e,
    emissiveIntensity: 0.62,
    roughness: 0.36,
    metalness: 0.46,
  });
  const pearl = new T.MeshStandardMaterial({
    color: 0xfff2c2,
    emissive: 0xffdc74,
    emissiveIntensity: 0.8,
    roughness: 0.68,
  });
  const crescent = crescentPath();
  const marks = crescent.getPoints(28).map((q) => new T.Vector3(q.x, q.y, 0));
  const thread = new T.CatmullRomCurve3(marks.slice(0, -1), true);
  const stitch = new T.MeshBasicMaterial({ color: 0xb7daed, transparent: true, toneMapped: false });
  const outline = put(rig, new T.Mesh(new T.TubeGeometry(thread, 100, 0.113, 6, true), stitch), 0, 0, 0.18);
  const pin = put(rig, cutout(star(0.66, 5, 0.45), stitch, 0.081), 2.4, 1.43, 0.23);
  const moon = put(night, cutout(crescent, foil, 0.42), 0, 0, 0);
  put(moon, cutout(crescent, pearl, 0.14), 0, 0, 0.45).scale.set(0.932, 0.934, 1);
  glow(night, 0x7ad5ff, -1, 0, -0.2, 19).material.opacity = 0.56;
  const shimmer = group(parent, 0, 0, 4);
  const stars = Array.from({ length: 22 }, (_, i) => {
    const x = -36 + ((i * 19.73) % 72),
      y = 23 + ((i * 9.11) % 16);
    const pin = put(shimmer, cutout(star(0.59, 4, 0.29), i % 3 ? pearl : foil, 0.081), x, y, 0);
    pin.rotation.z = i * 0.45;
    return pin;
  });
  const flame = new T.MeshStandardMaterial({
    color: 0xff9b21,
    emissive: 0xff5121,
    emissiveIntensity: 0.57,
    roughness: 0.52,
  });
  const corona = put(day, cutout(star(5.27, 15, 0.65), flame, 0.24), 0, 0, 0);
  oval(day, foil, 0, 0, 0.33, 3.74, 3.74, 0.58);
  oval(day, flame, 0, 0, 0.8, 3.52, 3.52, 0.63);
  oval(day, pearl, 0, 0.06, 1.04, 3.34, 3.34, 0.65);
  // A blind on the hot lamp closes where the child touched it.
  const blind = group(day, 0, 4.36, 2.4);
  box(blind, brass, 0, 0, 0, 9.92, 0.46, 0.59, 0.18);
  const louvers = Array.from({ length: 6 }, () => box(blind, 0x32495a, 0, 0, 0, 9.2, 1.52, 0.62, 0.16));
  const heat = glow(day, 0xff8b18, 0, 0, 0.92, 21);
  const glint = glow(day, 0xfff79b, -0.77, 0.77, 1.77, 9);
  glint.material.opacity = 0.49;
  const little = put(night, cutout(star(0.94, 5, 0.45), foil, 0.1), 2.4, 1.43, 0.34);
  const moonbeam = put(night, new T.PointLight(0x72baff, 480, 64, 1.64), 3, 1, 6);
  return (c: CloseUp, reduced: boolean) => {
    const t = reduced ? 0 : c.time;
    const dark = c.dark;
    const rising = c.night ? smooth((c.night.clock - daylight + 0.35) / 1.8) : 0;
    night.visible = !!c.night && rising > 0;
    outline.visible = pin.visible = !!c.night && rising < 1;
    outline.rotation.z = 0.18;
    const paid = c.flowerGoal?.moonLit;
    stitch.color.set(paid ? 0xffec87 : 0xb7daed);
    stitch.opacity = (1 - rising) * (paid || c.nightCue === 'moon' ? 1 : 0.68);
    night.position.y = 12 * (1 - rising);
    night.scale.setScalar(rising);

    day.visible = c.day === 3 || !!c.night;
    rail.visible = !!c.night;
    if (c.night) clock(c.night.clock);
    trail.visible = c.showRail || !!c.flowerGoal?.warning || (!!c.flowerGoal?.ready && !c.night?.moonUp);
    blind.visible = !!c.heat && !c.testing;
    if (c.heat && blind.visible) {
      const f = reduced ? 1 : smooth((c.time - c.heat.switched) / 0.68);
      const close = c.heat.shaded ? f : 1 - f;
      louvers.forEach((slat, i) => {
        slat.position.y = -1.44 * close * (i + 0.5);
        slat.rotation.x = close * 0.32;
        slat.scale.y = Math.max(0.1, close);
      });
    }
    const sun = sunlight(c);
    brake.visible = !!c.night?.braked && !c.night.afterDark;
    carriage.position.x = sun.x - rail.position.x;
    const remaining = Math.max(0.12, carriage.position.x + 8);
    track.scale.x = remaining;
    track.position.x = -8 + remaining / 2;
    sweep.position.x = reduced ? -8 : carriage.position.x - remaining * ((c.idle / 1.65) % 1);
    const lunarY = c.night ? centre(c.frame).y : 35.91;
    if (c.night) {
      day.position.set(sun.x + 19.92, sun.y - lunarY, 0.51);
      day.scale.setScalar(0.78 * (1 - dark));
      carriage.visible = dark < 0.94;
    } else {
      day.position.set(0, 0, 0);
      day.scale.setScalar(1);
    }
    wire.visible = !!c.night && rising > 0;
    glint.material.opacity = c.nightCue === 'sun' ? 0.9 : 0.49;
    rig.visible = c.day !== 1;
    shimmer.visible = !!c.night && dark > 0.03;
    rig.position.y = lunarY;
    rig.position.x = c.heat?.sunX ?? -19.92;
    wire.scale.y = 0.86;
    moon.rotation.z = 0.18 + 0.08 * Math.sin(1.8 * t);
    little.rotation.z = -t * 0.57;
    moonbeam.intensity = dark * 426;
    corona.rotation.z = reduced ? 0 : (c.night?.clock ?? c.heat?.age ?? 0) * 0.24;
    const drink =
      c.heat && !c.testing && !reduced && c.plant.water.some((w, i) => i !== 2 && w.stock > 0 && (i !== 1 || w.route))
        ? 0.23 * Math.pow(Math.max(0, Math.cos((c.heat.age * 2 * Math.PI) / 1.56)), 5)
        : 0;
    heat.material.opacity = 0.65 + 0.09 * Math.cos(3.52 * t) + drink;
    corona.scale.setScalar(1 + 0.42 * drink);
    stars.forEach((pin, i) => pin.scale.setScalar(dark * (0.33 + (i % 4) * 0.23 + 0.13 * Math.sin(2 * t + i * 4))));
  };
}
