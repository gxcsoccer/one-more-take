import * as T from 'three';
import { group, oval, brass, trim, spool, box, hoop, put, glow } from '../../kit/props/workshop';
import { windUpDuck } from '../../kit/props/duck';
import { contactShadow } from '../../kit/props/track';
import { hook, mount, point, tint } from '../../kit/props/rig';
import { blade, face, flat, ink, nut, path, red, rim, type Host } from './sculpt';
import type { CareFrame } from './care';
import { smooth, storm, type Frame } from './model';

export function star(world: Host, get: (name: string) => T.Group) {
  const base = group(world, 32.5, 0, -1.8);
  contactShadow(base, 27, 17, 0);
  const actor = group(base);
  const pot = get('plant-pot');
  actor.add(pot);
  const moisture = hook(pot, 'Moisture'),
    wet = hook(pot, 'Watered'),
    roots = get('plant-roots');
  const plant = get('plant-stem');
  const bloom = get('plant-flower');
  if (pot.children.length && plant.children.length && bloom.children.length) {
    mount(hook(pot, 'RootSeat'), roots, 'Seat');
    mount(hook(pot, 'Bench'), plant, 'Pot');
    mount(hook(plant, 'Bloom'), bloom, 'Neck', 1.58);
  } else {
    spool(actor, 0xd3693d, 0, 5, 0, 6.24, 10, 1.29);
    spool(actor, 0x538442, 0, 20, 0, 0.86, 21);
    for (const s of [-1, 1]) blade(actor, 0x75bb37).scale.x = s;
    actor.add(bloom);
    bloom.position.y = 30;
    for (let i = 0; i < 14; i++) {
      const r = group(bloom);
      r.rotation.z = i * 0.449;
      oval(r, 0xf7a80a, 0, 5.5, 0, 1.63, 3.11, 0.45);
    }
  }
  actor.scale.setScalar(0.85);
  const head = hook(bloom, 'Blossom');
  const neutral = head.rotation.clone();
  const mug = group(head, 0, 0, 1.59);
  oval(mug, 0xcf7625, 0, 0, 0.08, 2.92, 2.91, 0.88);
  const look = face(mug, true);
  look.g.position.z = 0.94;
  look.g.scale.setScalar(0.84);
  const glasses = group(mug, 0, 0.42, 1.57);
  const shade = new T.MeshStandardMaterial({ color: 0x0a273a, metalness: 0.6, roughness: 0.12 });
  for (const s of [-1, 1]) {
    const lens = group(glasses, s * 1.31);
    oval(lens, shade, 0, 0, 0, 1.24, 0.86, 0.31);
    hoop(lens, trim, 0, 0, 0.04, 1.12, 0.092).scale.set(1.08, 0.76, 1);
    oval(lens, flat(0x9edecf), -0.34, 0.21, 0.28, 0.12, 0.52, 0.04).rotation.z = -0.66;
  }
  box(glasses, brass, 0, 0.1, 0.04, 0.68, 0.21, 0.24);
  // The glass drops between the star and the actual fan. The actor ducks
  // behind it without moving the pot or detaching any of the real leaves.
  const screen = group(base, -13.4, 0, 3.1);
  const pane = group(screen);
  const glass = new T.MeshBasicMaterial({ color: 0x74d4e2, transparent: true, opacity: 0.18, depthWrite: false });
  box(pane, glass, 0, 16.7, 0, 3.99, 33.3, 4.5, 0.53);
  for (const s of [-1, 1]) {
    box(pane, s < 0 ? brass : ink, s * 2.06, 16.7, 0.3, 0.41, 33.6, 5.36, 0.11);
    box(pane, 0xaff8fa, s * 0.79, 19 + s * 3, 2.3, 0.18, 3, 0.18).rotation.z = -0.25;
  }
  box(pane, 0x27524d, 0, 33.32, 0, 5.11, 0.84, 6.22, 0.4);
  box(screen, ink, 0, 0.95, 0, 6.66, 1.89, 6.28, 0.49);
  nut(screen, 0, 1, 3.15, 0.67);
  const sunLeaf = hook(plant, 'SunLeaf'),
    leafAt = sunLeaf.rotation.z;
  const right = hook(plant, 'BudLeaf'),
    otherAt = right.rotation.z;
  const petiole = hook(plant, 'CrownLeaf'),
    crownStart = petiole.rotation.z;
  const tip = hook(sunLeaf, 'SunLeafTip', -12, -0.19, -1.17),
    middle = hook(sunLeaf, 'SunLeafMid', -5.93, 1.1, -0.57);
  const rightMid = hook(petiole, 'CrownLeafMid', 3.64, 2.19, -0.79);
  const rightTip = hook(petiole, 'CrownLeafTip', 7.43, 1.54, -1.62);
  const inlet = hook(pot, 'Inlet', -4.62, 11.25, 3.94);
  const rootLight = glow(actor, 0xffda65, 0, 5.93, 7.12, 19);
  const glints = [-1, 1].map(s => {
    const spark = group(actor, s * 7.56, 5.46 + s * 2.42, 7.44);
    oval(spark, flat(0xffeb85), 0, 0, 0, 0.22, 1.57, 0.13);
    oval(spark, flat(0xfffbce), 0, 0, 0, 1.32, 0.22, 0.13);
    return spark;
  });
  const ivory = tint(roots, 'rootIvory', 0xfadead);
  const damp = group(actor);
  const blue = flat(0x35cdf4);
  for (const side of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const d = group(damp, side * (5.62 + 0.59 * Math.cos(i * 2.56)), 2.76 + i * 2.19, 6.89);
      oval(d, blue, 0, 0, 0, 0.39, 0.57, 0.26);
      oval(d, blue, 0, 0.34, 0, 0.26, 0.43, 0.19);
      oval(d, flat(0xeafaff), -0.15, 0.11, 0.23, 0.09, 0.19, 0.08);
    }
  const skin = ['tipLeaf', 'moss09', 'leafLime'].map(name => {
    const mat = tint(plant, name, 0x72b03e);
    return { mat, natural: mat.color.clone() };
  });
  const bleached = new T.Color(0xe1bd6a);
  function natural(pale: number, soak: number, flash: number, t: number) {
    for (const { mat, natural } of skin) mat.color.copy(natural).lerp(bleached, pale * 0.64);
    damp.visible = soak > 0.01;
    damp.scale.y = soak;
    moisture.visible = wet.visible = soak > 0.01;
    moisture.scale.y = 5.16 * soak;
    rootLight.material.opacity = 0.19 * flash;
    ivory.emissive.setHex(0xffe597);
    ivory.emissiveIntensity = flash * 0.72;
    glints.forEach((g, i) => {
      g.visible = flash > 0;
      g.scale.setScalar(flash * (0.96 + 0.25 * Math.cos(6.21 * t + i * 2.52)));
      g.rotation.z = t * 0.62;
    });
  }
  function act(t: number, f?: Frame, hide = 0, enter = 1) {
    base.visible = enter > 0.001;
    base.scale.setScalar(enter);
    base.position.set(32.5, 0, -1.8);
    screen.visible = true;
    actor.scale.setScalar(0.85);
    plant.scale.y = 1;
    plant.rotation.set(0, 0, 0);
    petiole.rotation.z = crownStart;
    petiole.scale.x = 1;
    natural(0, 0.8, f?.bloom ?? 0, t);
    const shock = Math.max(f?.gasp ?? 0, (f?.wind ?? 0) * 0.78, hide);
    const happy = f?.bloom ?? 0;
    const dazzled = f?.entry.crown === 'fan' ? f.light * (1 - f.reaction) : 0;
    const afraid = Math.max(shock, f ? 0.58 : 0);
    actor.rotation.z = -0.078 * afraid + 0.012 * Math.sin(t * 2);
    head.rotation.copy(neutral);
    head.rotation.y += -0.29 + 0.15 * shock;
    head.rotation.z += Math.sin(t * 3.13) * 0.055 + 0.21 * shock + 0.16 * happy * Math.sin(t * 9);
    look.pose(t, shock, 0, -0.91, 1 - shock);
    glasses.position.y = 0.37 + 2.39 * Math.max(shock, happy);
    glasses.rotation.z = shock * -0.28 + 0.086 * Math.sin(t * 2.93) + dazzled * 0.4 * Math.sin(t * 38);
    glasses.scale.setScalar(1 + 0.36 * dazzled);
    sunLeaf.rotation.z = leafAt - afraid * 1.25 - 0.056 * Math.sin(3 * t);
    right.rotation.z = otherAt + afraid * 0.9 + 0.068 * Math.cos(3 * t);
    pane.scale.y = 0.093 + 0.907 * (f ? smooth(f.t, 0, 0.51) : hide);
  }
  function care(t: number, f?: CareFrame) {
    base.visible = true;
    base.scale.setScalar(1);
    const dry = f?.dry ?? 0,
      pale = f?.pale ?? 0,
      soaked = f?.soak ?? 0;
    const close = f?.close ?? 0,
      bow = f?.bow ?? 0;
    const shock = f?.note.wind === 'exposed' ? Math.max(f.wind, f.entry.verdict === 'gust' ? f.reaction : 0) : 0;
    const good = f?.entry.passed ? f.reaction : 0;
    const tired = Math.min(1, Math.max(dry, pale * 1.07)) * (1 - good * 0.89);
    screen.visible = false;
    base.position.set(-close * 2.25, -close * 45.12, 0.15 + close * 3.61);
    actor.scale.setScalar(0.888 + close * 1.29);
    actor.rotation.z = 0.012 * Math.sin(t * 2.35) * (1 - close);
    plant.rotation.z = -shock * 0.256 - dry * 0.091 + 0.18 * pale * (1 - good) - 0.18 * bow;
    plant.rotation.x = 0.94 * bow;
    plant.scale.y = 1 + 0.054 * pale - 0.25 * dry;
    head.rotation.copy(neutral);
    head.rotation.y -= 0.068 + 0.16 * shock;
    head.rotation.z += 0.044 * Math.sin(t * 4) + 0.38 * dry - 0.2 * shock + 0.11 * close - 0.23 * pale * (1 - good);
    head.rotation.x += dry * 0.61 + 0.16 * pale + bow * 0.14;
    const sway = 0.052 * Math.sin(3.4 * t) + 0.24 * shock * Math.sin(22 * t);
    sunLeaf.rotation.z = leafAt + dry * 0.81 + sway + 0.25 * tired - 0.37 * bow;
    right.rotation.z = otherAt - dry * 0.7 + sway - 0.27 * tired + 0.32 * bow;
    petiole.rotation.z = crownStart - 0.72 - dry * 0.4 - sway - 0.15 * tired;
    petiole.scale.x = 1.81;
    look.pose(t, shock, tired, close * 0.49, good);
    glasses.position.y = 0.35 + 2.67 * Math.max(tired, shock, good) - 2.49 * smooth(close, 0.73, 1);
    glasses.rotation.z = 0.068 * Math.sin(t * 2.54) - 0.71 * shock + 0.124 * close - 0.25 * tired;
    glasses.scale.setScalar(1 + 0.12 * close);
    natural(pale, soaked, soaked * (1 - close) * 0.43, t);
    return {
      soil: point(inlet),
      leaf: point(middle),
      tip: point(tip),
      face: point(mug),
      light: point(rightMid).lerp(point(rightTip), 0.36),
    };
  }
  return { act, care };
}

export function bud(world: Host) {
  const g = group(world);
  spool(g, 0x30804b, 0, 3.14, 0, 0.83, 6.5);
  for (let i = 0; i < 4; i++) rim(g, 1.55 + i * 0.83, 0.88, 0.16, brass);
  const head = group(g, 0, 7.36, 0);
  const petals = Array.from({ length: 16 }, (_, i) => {
    const arm = group(head);
    arm.rotation.z = (i * Math.PI) / 8;
    const pivot = group(arm, 0, 2.21, -0.72 - (i % 2) * 0.5);
    const petal = oval(pivot, i % 2 ? 0xffac14 : 0xffdd27, 0, 3.08, 0.09, 1.66, 3.7, 0.76);
    const pink = oval(pivot, i % 2 ? 0xff4e65 : 0xfe948b, 0, 3.05, 0.1, 2.03, 3.31, 0.8);
    return { pivot, petal, pink };
  });
  const round = oval(head, 0xf8ab2d, 0, 0.12, 0, 3.91, 3.99, 2.61);
  const pea = group(head);
  const lilac = 0xb388ed;
  oval(pea, lilac, 0, 0.17, 0, 3.62, 4.31, 2.61);
  oval(pea, lilac, -0.42, 2.25, 0, 2.77, 2.87, 2.18);
  const curls = [-1, 1].map(s => {
    const g = group(pea, s * 1.51, 3.57, -0.12);
    path(
      g,
      0x6eb935,
      [
        [0, 0, 0],
        [s * 1.47, 2.24, 0],
        [s * 3.41, 2.11, 0.32],
        [s * 3.86, 0.99, 0.59],
        [s * 2.68, 0.81, 0.72],
        [s * 2.73, 1.6, 0.71],
      ],
      0.24
    );
    oval(g, 0xf8ce46, s * 2.78, 1.59, 0.68, 0.46, 0.53, 0.46);
    return g;
  });
  hoop(head, brass, 0, 0, 0.88, 3.72, 0.23);
  const look = face(head, false);
  look.g.position.set(0, 0.1, 2.57);
  const sepals = [-1, 1].map(s => {
    const flap = blade(head, s > 0 ? 0x74a83a : 0x418e3d, 4.4, 1.68, false);
    flap.position.set(s * 0.26, -3.35, 2.15);
    flap.scale.x = s;
    return flap;
  });
  const spring = group(head);
  path(
    spring,
    brass,
    [
      [0, 3.82, 0],
      [0.34, 4.88, 0.03],
      [-0.35, 5.42, 0],
      [0, 6.56, 0],
    ],
    0.17
  );
  oval(spring, red, 0, 6.56, 0.1, 0.77, 0.77, 0.77);
  return {
    g,
    pose(t: number, bean: boolean, f?: Frame) {
      const bloom = f?.bloom ?? 0;
      const sad = f && !f.entry.passed ? f.reaction : 0;
      const wilting = f?.dry ?? 0,
        wind = f?.wind ?? 0;
      const shock = (f ? f.gasp : 0) * (1 - sad) + wind;
      const bounce = Math.sin(bloom * 12.6) * (1 - bloom) * 1.22;
      g.rotation.z += wilting * 0.42;
      head.rotation.z = Math.sin(3 * t) * 0.035 + wind * 0.13 * Math.sin(27 * t) + 0.36 * sad + 0.07 * bounce;
      head.position.y = 7.91 + 0.17 * Math.sin(3 * t) + 1.15 * bloom - sad * 0.74 + bounce;
      round.visible = !bean;
      pea.visible = bean;
      curls.forEach((curl, i) => (curl.rotation.z = (i ? 1 : -1) * (0.16 * Math.sin(4.9 * t + i) - 0.23 * wind)));
      head.scale.x = 1 + 0.13 * wind * Math.abs(Math.cos(24 * t));
      head.scale.y = 0.98 + 0.04 * Math.cos(4 * t) + 0.13 * bounce;
      for (const { pivot, petal, pink } of petals) {
        pink.visible = bean;
        petal.visible = !bean;
        pivot.rotation.x = -1.51 * (1 - bloom) + 0.12 * bounce;
        pivot.scale.setScalar(0.35 + 0.65 * bloom);
      }
      for (const flap of sepals) flap.rotation.z = 0.57 - 0.75 * bloom - 0.18 * sad;
      spring.rotation.z = -0.17 * Math.sin(t * 4) - 0.96 * sad;
      spring.visible = !bean && bloom < 0.42;
      look.pose(t, shock, sad, -0.3 - 0.6 * shock, bloom);
    },
  };
}

export function director(world: Host) {
  const duck = windUpDuck();
  const perch = group(world, -16.7, 0, 2.13);
  perch.add(duck.body);
  duck.body.scale.setScalar(0.55);
  const cap = group(duck.body, 2.44, 15.43, 0);
  oval(cap, 0xae2d25, 0, 0.52, 0, 4.51, 1.6, 3.96);
  oval(cap, ink, 3.35, -0.05, 0, 3.15, 0.44, 3.68);
  oval(cap, brass, 0, 2, 0, 0.44, 0.44, 0.44);
  const tilt = group(duck.body, 7.24, 11.44, 0);
  const horn = spool(tilt, 0xe65627, 1.8, 0, 0, 0.93, 5.62, 3.64);
  horn.rotation.z = -Math.PI / 2;
  hoop(tilt, trim, 4.69, 0, 0, 3.48, 0.29).rotation.y = Math.PI / 2;
  put(tilt, new T.Mesh(new T.CircleGeometry(3.46, 24), flat(0x722315)), 4.69, 0, 0).rotation.y = Math.PI / 2;
  return (t: number, f?: Frame | CareFrame, live = false, lever?: number, roll = 1) => {
    perch.visible = roll > 0.62;
    perch.scale.setScalar(smooth(roll, 0.62, 1));
    const scene = f?.kind === 'double' ? f : undefined;
    const liveShot = f?.kind === 'care' ? f : undefined;
    const encore = liveShot?.parade ?? 0;
    const capFlight = liveShot?.curtain ?? 0;
    const good = scene?.bloom ?? (liveShot?.entry.passed ? Math.max(liveShot.close, encore) : 0);
    const strain = lever === undefined ? 0 : Math.sin(lever * Math.PI);
    const maximum = scene && storm(scene.entry.level) && scene.trial === 'wind' && scene.t < 0.78;
    const calling = f && f.phase !== 'result' ? Math.abs(Math.sin(t * 9.61)) : 0.12;
    perch.position.x = live
      ? -17.04 - encore * 22.7
      : lever !== undefined
        ? -23.53 + 6.83 * lever
        : maximum
          ? -16.7 - 3 * Math.sin(scene!.t * 4.02)
          : -16.7;
    const slip = liveShot?.slip ?? 0;
    const floor = liveShot?.note.water === 'floor';
    if (floor && liveShot) {
      const cross = smooth(liveShot.local, 0, 0.87) * (1 - smooth(liveShot.local, 2.69, 3.22));
      perch.position.x += cross * 50.97;
    }
    perch.position.x += slip * (floor ? 4.51 : 4.86);
    perch.position.z = live ? 12 : lever !== undefined ? 5.62 : 2.13;
    const sad = f && !f.entry.passed ? f.reaction : 0;
    const wince = scene?.gasp ?? (liveShot?.note.wind === 'exposed' ? liveShot.wind : 0);
    duck.body.rotation.y = -0.39 - 2.68 * strain + 0.069 * Math.sin(2.45 * t);
    duck.body.rotation.z = 0.079 - slip * 1.37 - 0.27 * strain - 0.39 * sad + wince * 0.19 + 0.09 * Math.sin(t * 4) * good;
    const flash = scene?.entry.verdict === 'shiny' ? scene.light * (1 - sad) : 0;
    duck.body.position.y =
      slip * 5.72 + Math.sin(slip * Math.PI) * 1.81 + (good + flash) * Math.abs(Math.sin(t * 9.3)) * 1.83;
    cap.position.x = 2.44 + capFlight * 7.3;
    cap.position.y =
      15.43 + slip * 5.16 + wince * 6.41 * (1 - sad) - 2.18 * sad + 25.2 * Math.sin(capFlight * Math.PI) - capFlight * 4.31;
    cap.rotation.z = -0.21 - 0.91 * sad + capFlight * 9.72;
    tilt.rotation.z = maximum ? 1.03 : 0.57 - sad * 1.61 + 0.12 * calling - 0.43 * strain;
    tilt.scale.setScalar(0.97 + 0.12 * calling);
    duck.key.rotation.x = t * 2;
  };
}
