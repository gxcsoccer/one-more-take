import * as T from 'three';
import { group, oval, spool, box, hoop, put, glow, brass, trim } from '../../kit/props/workshop';
import { contactShadow } from '../../kit/props/track';
import { blade, dark, flat, honey, ink, nut, path, silver, type Host } from './sculpt';
import { span, bottom } from './parts';
import type { CareFrame } from './care';
import { dayAt, ramp, smooth, storm, type DoubleLevel, type Frame } from './model';

export function windMachine(world: Host) {
  const rig = group(world, -34.2, 0.04, 0.1);
  contactShadow(rig, 22, 12, 0);
  box(rig, ink, 0, 2.5, 0, 16.3, 3.5, 8.21, 0.89);
  box(rig, brass, 0, 4.16, 0, 15.82, 0.48, 7.71, 0.24);
  for (const s of [-1, 1]) {
    const wheel = group(rig, s * 5.27, 1.49, 4.3);
    hoop(wheel, 0x1b2f32, 0, 0, 0, 1.27, 0.37);
    nut(wheel, 0, 0, 0, 0.73);
    box(rig, 0x21646a, s * 5.25, 13, -0.17, 1.3, 17.6, 1.74, 0.4);
  }
  const fan = group(rig, 0, 20, 0.87);
  const blades = group(fan);
  const signal = flat(0xff5b35);
  spool(fan, ink, 0, 0, -2.52, 11.93, 3.25).rotation.x = Math.PI / 2;
  hoop(fan, brass, 0, 0, -1.13, 11.84, 0.37);
  hoop(fan, 0x276865, 0, 0, 0.56, 11.93, 0.85);
  for (let k = 0; k < 4; k++) {
    const blade = group(blades);
    blade.rotation.z = (k * Math.PI) / 2;
    const paddle = oval(blade, k % 2 ? 0xf6582b : 0xff9e24, 0, 6.54, 0, 3.72, 5.19, 0.67);
    paddle.rotation.z = -0.25;
    paddle.rotation.y = -0.47;
  }
  for (const r of [4.9, 7.6, 10.5, 11.9])
    hoop(fan, r === 11.9 ? brass : 0x84aead, 0, 0, 2.11, r, r === 11.9 ? 0.34 : 0.114);
  for (let i = 0; i < 8; i++) {
    const g = group(fan);
    g.rotation.z = (i * Math.PI) / 4;
    box(g, silver, 0, 6.81, 2.27, 0.22, 10.39, 0.21);
  }
  spool(fan, brass, 0, 0, 2.41, 2.81, 0.91).rotation.x = Math.PI / 2;
  spool(fan, ink, 0, 0, 2.84, 2.29, 0.98).rotation.x = Math.PI / 2;
  for (let i = 0; i < 3; i++) box(fan, trim, 0, 0.84 * (i - 1), 3.38, i === 1 ? 3.13 : 2.21, 0.35, 0.21, 0.12);
  const lights = [-1, 0, 1].map(k => oval(rig, signal, k * 2.09, 2.57, 4.22, 0.66, 0.66, 0.41));
  const lever = group(rig, 8.47, 4.04, 3.69);
  nut(lever, 0, 0, 0, 0.71);
  spool(lever, brass, 0, 2.58, 0.34, 0.29, 5.1);
  oval(lever, 0xfe4216, 0, 5.09, 0.41, 1.17, 1.17, 1.17);
  const streams = Array.from({ length: 23 }, (_, i) => {
    const strip = group(world);
    const trail =
      i % 4 === 0
        ? blade(strip, i % 8 ? 0x699f3c : 0xe9941b, 3.65, 1.03, false)
        : path(
            strip,
            flat(i % 2 ? 0xfff2c7 : 0x9edfe8),
            [
              [-7, 0, 0],
              [-3, 0.47, 0],
              [0.4, 0, 0],
              [1.63, 0.21, 0],
            ],
            0.12,
            8
          );
    return { strip, trail };
  });
  return (time: number, f?: Frame | CareFrame, strong = false, show = true, power = 1, studio = false, enter = 1) => {
    const wind = f?.wind ?? 0;
    const t = f?.t ?? 0;
    const wet = f?.kind === 'care';
    const block = wet && f.note.wind === 'sheltered';
    const gone = f && !wet && f.entry.held ? smooth(t, dayAt, dayAt + 0.42) : 0;
    rig.visible = show && gone < 0.995 && enter > 0.001;
    const high = strong || (!wet && f && storm(f.entry.level));
    const speed = high ? 1.46 : 1;
    lights.forEach((l, i) => (l.material = (high && power >= i * 0.4) || i === 0 ? signal : dark));
    lever.rotation.z = high ? 0.74 - 1.8 * power : 0.74;
    rig.position.y = studio ? 1 : 0;
    rig.scale.setScalar(studio ? 0.79 : enter);
    rig.position.x = (studio ? -38.86 : -34.2) + Math.sin(t * 91) * 0.22 * wind - 32 * gone;
    fan.rotation.y = 0.71 + wind * 0.25 + 0.023 * Math.sin(time * 2);
    signal.color.setHex(high ? 0xff5431 : wind > 0 ? 0x62ffbe : 0xffaf50);
    const spin = wet ? Math.max(0, f.local - 2.81) : t;
    blades.rotation.z = f ? -spin * speed * (1.43 + 11.37 * Math.min(1, spin)) : -0.35 * time;
    streams.forEach(({ strip, trail }, i) => {
      const x = (i * 0.3339 + t * speed * (1.36 + (i % 5) * 0.16)) % 1;
      const gain = wind * Math.sin(x * Math.PI) * (high ? 1.18 : 0.91);
      strip.visible = show && gain > 0.08 && (high || i < 16);
      if (!strip.visible) return;
      strip.position.set(
        block ? -35 + x * 6 : wet ? -31 + x * 49 : -23 + x * 50,
        11 + ((i * 47) % 23) + Math.sin(x * 11 + i) * 1.19 + (block ? x * x * 7 : 0),
        wet ? 3 : i % 3 === 0 ? 9.56 : -4.6
      );
      strip.scale.setScalar(gain * (1 + (i % 3) * 0.24));
      trail.rotation.z = i % 4 === 0 ? t * 14 : block ? x * 1.44 : 0.1 * Math.sin(x * 5 + i);
    });
  };
}

export function dayLamp(world: Host) {
  const sun = group(world);
  const dial = flat(0xffe66f);
  const halo = glow(sun, 0xffaf39, 0, 0, 0.6, 20);
  hoop(sun, honey, 0, 0, 0, 3.36, 0.49);
  oval(sun, dial, 0, 0, 0, 3.17, 3.17, 0.74);
  const spokes = group(sun);
  for (let i = 0; i < 12; i++) {
    const g = group(spokes);
    g.rotation.z = (i * Math.PI) / 6;
    oval(g, i % 2 ? 0xff9a24 : dial, 0, 4.72, 0, 0.36, 0.85, 0.21);
  }
  const light = put(world, new T.PointLight(0xffcf62, 0, 58, 1.57), 0, 42, 2);
  const beams = Array.from({ length: 6 }, (_, i) => {
    const g = group(world);
    const c = new T.MeshBasicMaterial({
      color: 0xffdf72,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
      blending: T.AdditiveBlending,
    });
    const ray = spool(g, c, 0, 0, 0, 1, 1, 0.16);
    const dot = oval(g, dial, 0, 0, 0, 0.37, 0.96, 0.24);
    return { g, c, ray, dot, side: i % 2 ? -1 : 1 };
  });
  return (time: number, f?: Frame) => {
    const flat = f?.entry.level === 5;
    sun.visible = !flat && !!f?.day;
    light.intensity = f ? f.day * 57 : 0;
    const t = f?.t ?? 0;
    const arc = ramp(t, dayAt, 5.51);
    const x = flat ? -18.64 : -25.1 + arc * 42.7,
      nearHead = 1 - smooth(Math.abs(x), 2, 10),
      y = 37.22 + nearHead * 3.27;
    sun.position.set(x, y, 2.57);
    sun.scale.setScalar((f?.day || 0.001) * (1 - 0.43 * nearHead));
    spokes.rotation.z = time * 0.52;
    halo.material.opacity = 0.59;
    light.position.set(x, y, 10);
    beams.forEach(({ g, ray, dot, c, side }, i) => {
      g.visible = !flat && !!f?.light && f.light > 0.02 && f.phase !== 'result';
      if (!g.visible || !f) return;
      const tx = (5.9 + Math.floor(i / 2) * 2.35) * side;
      const ty = bottom + span(f.entry.trunk) + 2.23;
      const dx = tx - x,
        dy = y - ty,
        len = Math.hypot(dx, dy);
      g.position.set((tx + x) / 2, (ty + y) / 2, 2.57);
      g.rotation.z = Math.atan2(dx, dy);
      ray.scale.y = len;
      ray.scale.x = ray.scale.z = 1.2;
      c.opacity = 0.22 * f.light;
      dot.position.y = (0.5 - ((t * 0.92 + i * 0.22) % 1)) * len;
      dot.visible = i < 4;
    });
  };
}

export function curtain(world: Host, background: T.Group) {
  world.add(background);
  background.position.set(0, 0, -9);
  background.scale.set(1.21, 1.18, 1.18);
  const alcove = background.getObjectByName('ExitAlcove');
  if (alcove) alcove.visible = false;
  box(world, flat(0x10212b), 0, 37, -12.9, 390, 146, 1);
  // A diagonal bank of cloud panels, behind the fan and the glass.
  const clouds = group(world, 0, 0, 3.21);
  for (const s of [-1, 1]) {
    const cluster = group(clouds, s * 31, 34, 0);
    for (let j = 0; j < 6; j++) {
      oval(cluster, j % 2 ? 0x254451 : 0x365764, j * 4 - 10, Math.sin(j * 1.6) * 1.5, 0, 4.81, 2.23 + (j % 3), 0.74);
    }
  }
  return (t: number, f?: Frame) => {
    clouds.position.x = 1.37 * Math.sin(t * 0.57) + (f?.wind ?? 0) * 4;
    clouds.position.y = 2.1 + (f?.day ?? 0) * 28;
  };
}

// A painted flat intercepts the low rays. The edge never moves to suit
// the mounted stem. Children can see the shadow before clapping.
export function awning(world: Host) {
  const rig = group(world);
  const edge = 24.56;
  box(rig, 0x23203b, 0, edge - 7, -4.6, 30, 14.4, 1.53, 0.38);
  const shade = new T.MeshBasicMaterial({ color: 0x121433, transparent: true, opacity: 0.36, depthWrite: false });
  box(rig, shade, 0, edge - 6.4, 6.21, 28.08, 12.8, 0.02);
  for (const sign of [-1, 1]) {
    const left = group(rig, sign * 14.27, edge, -1.04);
    box(left, ink, 0, -7, 0, 0.72, 14.32, 2, 0.14);
    box(left, brass, 0, -0.91, 1, 1.04, 2.2, 1, 0.2);
    nut(left, 0, -1, 1.76, 0.39);
  }
  for (let i = -6; i <= 6; i++) {
    const color = i % 2 === 0 ? 0x74344a : 0xf3c884;
    box(rig, color, i * 2.14, edge - 0.58, -0.81, 2.16, 1.24, 5.6, 0.17);
    oval(rig, color, i * 2.14, edge - 1.19, 1.79, 1.08, 0.74, 0.4);
  }
  box(rig, brass, 0, edge + 0.05, -0.31, 28.12, 0.27, 4.8);
  const tint = new T.MeshBasicMaterial({
    color: 0xffde5f,
    transparent: true,
    opacity: 0.2,
    depthWrite: false,
    blending: T.AdditiveBlending,
  });
  box(rig, tint, 0, edge + 3.32, -2.3, 30.7, 6.54, 0.05);
  const lamp = group(rig, -16.09, edge + 3.28, 1.72);
  spool(lamp, ink, -1.41, 0, 0, 2.03, 4.02, 1.61).rotation.z = -Math.PI / 2;
  spool(lamp, brass, 0.54, 0, 0, 3.54, 0.55).rotation.z = -Math.PI / 2;
  oval(lamp, flat(0xffee85), 0.74, 0, 0, 0.68, 3.07, 2.91);
  const rays = Array.from({ length: 4 }, (_, i) => {
    const p = group(rig, -15, edge + 1.18 + i * 1.4, 3.22);
    const beam = box(p, tint, 0, 0, 0, 1, 0.54, 0.19);
    const point = oval(p, flat(0xffe86a), 0, 0, 0, 0.72, 0.15, 0.17);
    return { beam, point };
  });
  return (n: DoubleLevel | 7, time: number, f?: Frame, roll = 1) => {
    rig.visible = n === 5;
    if (!rig.visible) return;
    rig.position.y = (1 - roll) * 13;
    shade.opacity = 0.41 * roll;
    const len = f?.entry.lit ? 9 : 29;
    for (const [i, { beam, point }] of rays.entries()) {
      beam.position.x = len * 0.5;
      beam.scale.x = len;
      point.position.x = ((time * 0.63 + i * 0.27) % 1) * len;
    }
    tint.opacity = f?.light ? 0.29 : 0.12;
  };
}
