import * as T from 'three';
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

// The moon, sun and foil stars hang from the same scenery rail as the
// camera prints. The moon stays on its mark even in daylight.
export function skies(parent: T.Group) {
  const rig = group(parent, -19.91, 36, 11.4);
  const rail = group(parent, -25.8, 42.73, 11);
  box(rail, 0x5b3729, 0, 0, 0, 17.74, 0.49, 0.47, 0.19);
  box(rail, brass, 0, 0.1, 0.24, 17.74, 0.12, 0.12);
  for (let i = 0; i < 9; i++) oval(rail, brass, i * 2 - 8, 0, 0.27, i % 4 ? 0.13 : 0.41, i % 4 ? 0.13 : 0.41, 0.24);
  const carriage = group(rail);
  hoop(carriage, brass, 0, 0, 0.49, 0.64, 0.19);
  box(carriage, brass, 0, -1.63, 0.37, 0.15, 2.14, 0.16);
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
  const crescent = new T.Shape();
  crescent.moveTo(2.68, 3.93);
  crescent.bezierCurveTo(-3.84, 7.35, -7.33, -1.4, -2.43, -4.33);
  crescent.bezierCurveTo(0.28, -6.12, 4.48, -4.8, 5.03, -1.62);
  crescent.bezierCurveTo(-0.37, -3.85, -2.19, 2.24, 2.68, 3.93);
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
  const heat = glow(day, 0xff8b18, 0, 0, 0.92, 21);
  const glint = glow(day, 0xfff79b, -0.77, 0.77, 1.77, 9);
  glint.material.opacity = 0.49;
  const little = put(night, cutout(star(0.94, 5, 0.45), foil, 0.1), 2.4, 1.43, 0.34);
  const moonbeam = put(night, new T.PointLight(0x72baff, 480, 64, 1.64), 3, 1, 6);
  return (c: CloseUp, reduced: boolean) => {
    const t = reduced ? 0 : c.time;
    const dark = c.dark;
    night.visible = c.day === 2;
    day.visible = c.day === 3 || !!c.night;
    rail.visible = !!c.night;
    carriage.position.x = c.night ? 8 - (16 * Math.min(daylight, c.night.clock)) / daylight : 0;
    const lunarY = c.night ? centre(c.frame).y : 35.91;
    if (c.night) {
      day.position.set(rail.position.x + carriage.position.x + 19.92, 35.4 - lunarY - 5.18 * dark, 0.51);
      day.scale.setScalar(0.78 * (1 - dark));
      carriage.visible = dark < 0.94;
    } else {
      day.position.set(0, 0, 0);
      day.scale.setScalar(1);
    }
    wire.visible = !!c.night;
    rig.visible = c.day !== 1;
    shimmer.visible = night.visible && dark > 0.03;
    rig.position.y = lunarY + 0.12 * Math.sin(t * 1.66);
    rig.position.x = c.heat?.sunX ?? -19.92;
    wire.scale.y = 0.86;
    moon.rotation.z = 0.18 + 0.08 * Math.sin(1.8 * t);
    little.rotation.z = -t * 0.57;
    moonbeam.intensity = dark * 426;
    corona.rotation.z = t * 0.24;
    heat.material.opacity = 0.65 + 0.09 * Math.cos(3.52 * t);
    stars.forEach((pin, i) => pin.scale.setScalar(dark * (0.33 + (i % 4) * 0.23 + 0.13 * Math.sin(2 * t + i * 4))));
  };
}
