import * as T from 'three';
import { box, brass, glow, group, oval, spool, trim } from '../../kit/props/workshop';
import { windUpDuck } from '../../kit/props/duck';
import { t as label } from '../../i18n';
import { plate } from './signs';
import { mix, smooth, type Loading } from './load';
import { ground, part, v, world, type Hang, type scenery } from './props';
import { origin, scale, type Lorry } from './van';

const span = 56,
  deckY = 19.6;
const tween = (age: number, duration = 1) => smooth(age / duration);
export const travel = (c: Loading) =>
  c.shooting && !c.onDock
    ? tween(c.film - 0.14, 0.97) * (1 - tween(c.film - 6.41, 0.79) * Number(c.shooting !== 'bridge'))
    : 0;
const swing = (t: number) => Math.sin(t * 7.2) * Math.exp(-Math.max(t, 0) * 1.42) * tween(t, 0.21);

// Built like a theatre miniature: a row of pinned slats, two lamp
// towers, a sprung span and the gold trim of the loading bay.
function suspension(root: T.Object3D) {
  const set = group(root, 0, deckY, 7.5);
  const blue = 0x09515b,
    red = 0xb63a2a,
    night = 0x122f38;
  const light = new T.MeshStandardMaterial({ color: 0xfff7c3, emissive: 0xffbb4b, emissiveIntensity: 2.94 });
  const legs = group(set, 0, 0, -10.25);
  function lantern(p: T.Object3D, x: number, y: number, z: number, r: number) {
    oval(p, light, x, y, z, r, r, r);
    glow(p, 0xff9c25, x, y, z + 0.52, r * 7);
  }
  for (const end of [-span, span]) {
    const tower = group(legs, end, 0, 0);
    for (const dx of [-2.25, 2.25]) {
      box(tower, blue, dx, 9, 0, 2.12, 61, 5.4, 0.32);
      box(tower, brass, dx, 9, 2.75, 0.42, 60, 0.26, 0.12);
    }
    for (let i = 0; i < 6; i++) {
      const x = box(tower, red, 0, 4.7 + i * 5.42, 0, 7.13, 1.04, 3.21, 0.22);
      x.rotation.z = (i % 2 ? 1 : -1) * 0.87;
    }
    for (const y of [-13, -1, 2, 34, 36.5]) {
      box(tower, blue, 0, y, 0, 8.66, 1.7, 6.8, 0.29);
      box(tower, brass, 0, y + 0.71, 0, 8.94, 0.56, 7.58, 0.24);
      for (const x of [-2.09, 2.09]) oval(tower, trim, x, y, 3.56, 0.45, 0.45, 0.29);
    }
    spool(tower, brass, 0, 38.82, 0, 3.3, 2, 0.68);
    lantern(tower, 0, 41.1, 0, 1.69);
    for (const z of [9.5, -5]) {
      box(tower, blue, 0, -10, z, 6.7, 18, 5.7, 0.59);
      for (const y of [-16, -4]) box(tower, brass, 0, y, z, 7.4, 1.5, 6.6, 0.32);
    }
  }
  function curve(fn: (x: number) => number, ink: number | T.Material, r: number) {
    const path = new T.CatmullRomCurve3(
      Array.from({ length: 33 }, (_, i) => {
        const x = (i / 16 - 1) * span;
        return v(x, fn(x), 0);
      })
    );
    const coat = typeof ink === 'number' ? new T.MeshStandardMaterial({ color: ink }) : ink;
    const cable = new T.Mesh(new T.TubeGeometry(path, 64, r, 9, false), coat);
    legs.add(cable);
  }
  const wire = (x: number) => 14 + 21 * (x / span) ** 2;
  curve(wire, night, 0.77);
  curve((x) => wire(x) + 0.78, brass, 0.21);
  const rods = Array.from({ length: 19 }, (_, i) => {
    const x = (i - 9) * 5.6,
      y = wire(x);
    lantern(legs, x, y, 0.72, 0.57);
    const rod = box(legs, night, x, 0, 0, 0.39, 1, 0.42);
    return { rod, x, y };
  });
  const work = Array.from({ length: 59 }, (_, i) => {
    const slat = group(set);
    const x = (i - 26.5) * 5.6;
    box(slat, i % 2 ? 0xb26237 : 0xc4723b, 0, -0.64, 0, 5.6, 1.3, 20.82, 0.21);
    box(slat, night, 0, -2, 0, 5.64, 2.16, 19.96);
    box(slat, blue, 0, -1.43, 10.24, 5.52, 2.97, 1.06, 0.15);
    box(slat, brass, 0, -0.21, 10.38, 5.6, 0.47, 1.16, 0.14);
    oval(slat, trim, 0, -1.71, 10.91, 0.43, 0.43, 0.31);
    return { slat, x };
  });

  // Lacquered water under the bridge and tiny streaks of reflected sky.
  const river = group(set, 0, -deckY + 0.38, 0);
  const enamel = new T.MeshPhysicalMaterial({
    color: 0x075064,
    roughness: 0.34,
    clearcoat: 0.74,
    emissive: 0x062234,
    emissiveIntensity: 0.49,
  });
  box(river, enamel, 0, -0.08, 45, 435, 0.16, 151);
  const waves = new T.InstancedMesh(
    new T.SphereGeometry(1, 10, 6),
    new T.MeshBasicMaterial({ transparent: true, opacity: 0.71, depthWrite: false }),
    163
  );
  const bead = new T.Object3D();
  for (let i = 0; i < waves.count; i++) {
    const x = Math.sin(i * 12.31) * 96,
      z = 6 + ((i * 7.41) % 79);
    const sun = Math.abs(x - 26) < 21 && i % 3 !== 0;
    waves.setColorAt(i, new T.Color(sun ? (i % 2 ? 0xffad5b : 0xffdd98) : i % 2 ? 0x42878c : 0x83b1ab));
    bead.position.set(x, 0.05, z);
    bead.scale.set(0.65 + 2.95 * Math.cos(i) ** 2, 0.08, 0.13 + (i % 3) * 0.065);
    bead.updateMatrix();
    waves.setMatrixAt(i, bead.matrix);
  }
  river.add(waves);
  const quay = group(set, 108, -0.25, 0);
  for (const x of [-43, -24, -5, 14, 33]) {
    for (const z of [-6.2, 6.2]) {
      spool(quay, night, x, -11, z, 2.14, 18.8, 1.01);
      spool(quay, brass, x, -5, z, 2.29, 1.28);
      spool(quay, brass, x, -17, z, 2.29, 1.28);
    }
  }
  // The unit on the other bank is ready for the storm take.
  const flags = group(quay, 9, 0, -8.4);
  for (const side of [-1, 1]) {
    const x = 23 * side;
    spool(flags, blue, x, 17.4, 0, 0.47, 35);
    spool(flags, brass, x, 32.94, 0, 0.81, 2.7);
    lantern(flags, x, 35, 0, 1.24);
  }
  const cloth = new T.BufferGeometry();
  cloth.setAttribute('position', new T.Float32BufferAttribute([-1.81, 0, 0, 0, -4.43, 0, 1.81, 0, 0], 3));
  cloth.computeVertexNormals();
  const silk = [0xe34c35, 0xffd065, 0x3dc2ae, 0xfff2cf].map(
    (color) => new T.MeshStandardMaterial({ color, side: T.DoubleSide, roughness: 0.68 })
  );
  const pennants = Array.from({ length: 11 }, (_, i) => {
    const flag = new T.Mesh(cloth, silk[i % 4]);
    flag.position.set((i - 5) * 4.15, 31.45 + 2.4 * ((i - 5) / 5) ** 2, 0);
    flags.add(flag);
    return flag;
  });
  const string = new T.CatmullRomCurve3([v(-23, 34, 0), ...pennants.map((flag) => flag.position), v(23, 34, 0)]);
  flags.add(new T.Mesh(new T.TubeGeometry(string, 42, 0.15, 6, false), trim));
  return {
    set,
    draw(sag: number, film: number, won: boolean) {
      pennants.forEach((p, i) => {
        const pop = tween(film - 4.71 - i * 0.052, 0.44);
        const flutter = won ? pop * (1 - tween(film - 7.88, 0.47)) : 0;
        p.rotation.z = 0.43 * flutter * Math.sin(6 * film - i * 0.92);
        p.scale.y = won ? 0.07 + 0.93 * pop + 0.56 * Math.sin(Math.PI * pop) : 1;
        p.rotation.x = 0.26 + 0.49 * Math.sin(3.8 * film + i * 0.54);
      });
      waves.position.x = Math.sin(film * 1.75) * 1.1;
      const height = (x: number) => -sag * Math.max(0, 1 - (x / span) ** 2);
      for (const { slat, x } of work) {
        const a = height(x - 2.8),
          b = height(x + 2.8);
        slat.position.set(x, (a + b) / 2, 0);
        slat.rotation.z = Math.atan((b - a) / 5.6);
        slat.scale.x = Math.hypot(5.6, b - a) / 5.6;
      }
      for (const { rod, x, y } of rods) {
        rod.position.y = (y + height(x)) / 2;
        rod.scale.y = y - height(x);
      }
      return height;
    },
  };
}

// A small fan of paper above the ticket. The same flight can be
// sampled at any frame rate, and leaves the numerals clear as it falls.
function confetti(parent: T.Group) {
  const count = 32;
  const paper = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1),
    new T.MeshBasicMaterial({ side: T.DoubleSide, toneMapped: false }),
    count
  );
  paper.frustumCulled = false;
  parent.add(paper);
  const colours = [0xffe54e, 0xee4535, 0x7dfbee, 0xfff4cf, 0xf39028];
  const strip = new T.Object3D();
  for (let i = 0; i < count; i++) paper.setColorAt(i, new T.Color(colours[i % colours.length]));
  return (age: number) => {
    paper.count = 0;
    paper.visible = age > 0 && age < 3;
    if (!paper.visible) return;
    for (let i = 0; i < count; i++) {
      const t = age - ((i * 17) % count) * 0.032;
      if (t < 0) continue;
      const side = i % 2 ? 1 : -1;
      const vx = side * (2.7 + ((i * 7) % 9));
      const vy = 11.9 + ((i * 13) % 17) * 0.47;
      const y = 4.2 + vy * t - 11.5 * t * t;
      if (y < -6.5) continue;
      const size = tween(t, 0.1) * tween(y + 6.5, 5.8);
      strip.scale.set(0.97 * size, (1.53 + (i % 4) * 0.28) * size, 1);
      strip.position.set(4.7 * side + vx * t + Math.sin(7 * t + i), y, -1.3 - (i % 3) * 0.23);
      strip.rotation.set(5 * t + i, 0.87 * Math.sin(6 * t + i), i + side * t * 4.17);
      strip.updateMatrix();
      paper.setMatrixAt(paper.count++, strip.matrix);
    }
    paper.instanceMatrix.needsUpdate = true;
  };
}

// The keeper checks the ticket at the entrance. A wrong reading
// never puts a wheel on the suspension span.
function checkpoint(span: T.Group, l: Lorry, c: Loading) {
  const gate = group(span, -46.3, 0, 9.28);
  const guard = windUpDuck();
  gate.add(guard.body);
  guard.body.position.set(7.47, 0, 0);
  guard.body.rotation.y = Math.PI + 0.28;
  guard.body.scale.setScalar(1.13);
  spool(guard.body, 0x163f41, 2.71, 15.16, 0, 4.81, 2.87, 1.18);
  spool(guard.body, brass, 2.71, 14.33, 0, 4.97, 0.62);
  oval(guard.body, 0x133235, 5.42, 14.04, 0, 4.32, 0.41, 4.61);
  const post = box(gate, 0x10484d, 0, 5.71, 0, 4.28, 12, 3.27, 0.5);
  const arm = group(gate, 0, 11.13, 1.96);
  box(arm, trim, -10, 0, 0, 27.1, 3, 1.7, 0.34);
  for (let i = 0; i < 5; i++) box(arm, 0xc22f1d, -21 + i * 4.9, 0, 0.78, 2.24, 2.97, 0.32, 0.1).rotation.z = 0.32;
  oval(arm, brass, 0, 0, 1, 2.43, 2.43, 1.31);
  const sign = plate(gate, v(4.49, 24, 0.42), 23.37, 8.82, '#fff2c8', '#a82315');
  const read = plate(l.truck, v(-8.82, 17.81, 12.63), 25.24, 9.45, '#102b2c', '#fff2bc');
  const zero = plate(gate, v(4.49, 31.01, 0.84), 23.37, 5.87, '#942814', '#fff7cf');
  const stop = glow(arm, 0xe53c19, -20.91, 0, 1.36, 11);
  // At the far end the keeper turns towards the passing van. His
  // brass sign stays up for as long as the child wants to look.
  const clear = group(gate, 6.71, 25.78, 0.82);
  const ticket = plate(clear, v(-4.23, 0, 0), 19.95, 8.57, '#08493f', '#fff8ce');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const toss = confetti(clear);
  const tick = group(clear, 10.18, 0, 0);
  oval(tick, brass, 0, 0, 0, 4.84, 4.84, 0.51);
  oval(tick, 0x085149, 0, 0, 0.34, 4.44, 4.44, 0.44);
  const ivory = new T.MeshBasicMaterial({ color: 0xfff9c7, toneMapped: false });
  box(tick, ivory, -1.78, -0.97, 0.92, 3.14, 1.21, 0.46, 0.21).rotation.z = -0.84;
  box(tick, ivory, 0.94, 0.11, 0.92, 6.33, 1.23, 0.47, 0.21).rotation.z = 0.93;
  const shine = glow(tick, 0xffdd78, 0, 0, 1.27, 16);
  const salute = group(guard.body, -0.08, 6.24, 3.86);
  oval(salute, 0xffab14, 0, 3.2, 0, 1.21, 4.03, 1.05);
  for (const i of [-1, 0, 1]) {
    oval(salute, 0xffcf27, i * 0.72, 7.14 - Math.abs(i) * 0.29, 0, 0.78, 1.96, 0.78).rotation.z = -i * 0.17;
  }
  return (t: number) => {
    const show = c.shooting === 'barrier';
    const pass = c.shooting === 'bridge';
    gate.visible = show || pass;
    read.frame.visible = show && t > 0.68;
    if (!gate.visible) return;
    post.visible = arm.visible = sign.frame.visible = zero.frame.visible = show;
    clear.visible = pass && t > 4.8;
    salute.visible = pass && t > 4.55;
    guard.key.rotation.y = 5 * t;
    if (pass) {
      // The keeper is on the far pavement throughout. The truck
      // passes in front of him as he turns to watch it arrive.
      gate.position.set(32.7, 0, -7.5);
      guard.body.rotation.y = mix(-2.81, -0.34, tween(t - 3.4, 0.98));
      guard.body.rotation.z = 0.09 * swing(t - 5.15);
      const tip = tween(t - 4.91, 0.49);
      const wave = reduced.matches ? 0 : tween(t - 5.07, 0.49) * (1 - tween(t - 7.89, 0.38));
      salute.scale.setScalar(tween(t - 4.55, 0.35));
      salute.rotation.z = -1.84 + 1.58 * tip - 0.73 * wave * Math.sin(4.6 * (t - 5.2)) ** 2;
      guard.body.rotation.z += 0.14 * wave * Math.sin(9.2 * (t - 5.2));
      toss(reduced.matches ? -1 : t - 5.22);
      const showSign = tween(t - 4.8, 0.54);
      ticket.write(c.payload + ' g');
      clear.scale.setScalar(0.01 + showSign + 0.19 * Math.sin(Math.PI * showSign));
      clear.rotation.z = 0.09 * swing(t - 5.21);
      const beat = tween(t - 5.24, 1.05);
      const blink = Math.sin(2 * Math.PI * beat) ** 2;
      tick.scale.setScalar(1 + 0.13 * blink);
      shine.material.opacity = 0.55 * blink;
      return;
    }
    gate.position.set(-46.3, 0, 9.28);
    guard.body.rotation.y = Math.PI + 0.28;
    const lower = tween(t - 1.78, 0.64);
    sign.write(c.payload + ' g');
    zero.write(label('van.plate.zero') + '  ×');
    read.write(c.grams + ' g');
    read.frame.scale.setScalar(tween(t - 0.68, 0.52));
    read.frame.rotation.z = 0.06 * swing(t - 1.78);
    arm.rotation.z = -(1 - lower) * 1.42 + 0.12 * swing(t - 2.42);
    guard.body.rotation.z = -0.24 * lower + 0.14 * swing(t - 2.26);
    stop.visible = lower > 0.9;
    stop.material.opacity = 0.36 + 0.45 * Math.sin(6 * t) ** 2;
  };
}

export function bridge(root: T.Object3D, hang: Hang, back: ReturnType<typeof scenery>, l: Lorry, c: Loading) {
  const span = suspension(root);
  const barrier = checkpoint(span.set, l, c);
  const reverse = [-1, 1].map((z) => glow(l.truck, 0xff4512, -32.67, 7.8, z * 9.6, 7.8));
  // A little timber landing for the slate, below the far shore.
  const quay = group(root, 35.87, 0, 43);
  for (let i = 0; i < 7; i++) {
    box(quay, i % 2 ? 0xaa5e32 : 0x945433, -12, 0.27, (i - 3) * 2.7, 46, 0.62, 2.62, 0.1);
  }
  box(quay, 0x51291a, -12, -1.02, 9.36, 46, 2.47, 0.71, 0.14);
  for (const z of [-6.8, 6.8]) {
    spool(quay, 0x55301e, 9.72, 0.71, z, 1.08, 5.06);
    spool(quay, brass, 9.72, 2.46, z, 1.12, 0.37);
  }
  const street = group(root);
  hang(street, 'road', 'Top', v(0, 0.43, 20));
  const shadows = [ground(street, -32, 29, 16, 9), ground(street, -13, 29, 16, 11), ground(street, 5, 24, 19, 8)];
  for (const s of shadows) s.position.y = 0.45;
  const { truck, hat, driver } = l;
  // On a failed take he backs up, scooping up the same three props
  // in reverse order. Keep the quay in frame until he reaches it.
  const playhead = () =>
    c.shooting !== 'bridge' && c.film > 5.26 ? mix(5.26, 0.69, tween(c.film - 5.26, 1.79)) : c.film;
  const loaded = () => l.tanks[c.pouring?.target === 0 ? 0 : 1];
  const start = back.skyline.position.clone();
  const foot = l.dock.children.filter((o) => o !== truck);
  const pan = part(l.spills, 'Pool'),
    drops = part(l.spills, 'Drops');
  const reflections = Array.from({ length: 3 }, () => {
    const ring = new T.Mesh(
      new T.TorusGeometry(1, 0.038, 6, 48),
      new T.MeshBasicMaterial({ color: 0xffea9f, transparent: true, opacity: 0.87 })
    );
    ring.rotation.x = -Math.PI / 2;
    root.add(ring);
    return ring;
  });
  const horizon = part(back.skyline, 'Viaduct');
  let last = -1;
  const rattle = (at: number, gain: number) => {
    if (last < at && playhead() >= at && c.film < 5.27) c.sound('hit', gain);
  };
  function ride() {
    const t = playhead(),
      low = loaded(),
      f = travel(c),
      running = !!c.shooting && f > 0.003;
    const road = c.shooting === 'spill';
    const stopped = c.shooting === 'barrier';
    barrier(t);
    const backing = !!c.shooting && !c.onDock && c.shooting !== 'bridge' && c.film > 5.23;
    for (const light of reverse) {
      light.visible = backing;
      light.material.opacity = 0.77 * Math.sin(c.film * 9) ** 2;
    }
    span.set.visible = running && !road;
    quay.visible = c.shooting === 'bridge' && t > 4.41;
    quay.position.y = -4 + 4 * tween(t - 4.41, 0.93);
    street.visible = running && road;
    street.position.y = (f - 1) * 2;
    back.stage.visible = f < 0.4;
    const follow = c.shooting === 'bridge' ? tween(t - 2.87, 2.57) : 0;
    back.skyline.scale.setScalar(1 + f * (road ? 1.56 : 2.74));
    back.skyline.position.copy(start).add(v((-12 + follow * 29) * f, -8 * f, -12 * f));
    horizon.visible = f < 0.42;
    for (const ring of reflections) ring.visible = false;
    for (const prop of foot) prop.visible = f < 0.27;
    if (road) low.tank.position.copy(low.home);
    low.tank.rotation.set(0, 0, 0);
    l.bag.rotation.set(0, 0, 0);
    truck.position.set(0, 0, 0);
    truck.rotation.z = 0;
    if (!running && !backing) {
      last = -1;
      for (const wheel of l.wheels) wheel.rotation.z = 0;
      return;
    }
    const over = c.shooting === 'over';
    const x = stopped
      ? mix(-107, -91, tween(t - 0.69, 1.66)) + swing(t - 2.37)
      : road
        ? mix(-14, 24, tween(t - 0.9, 3.91))
        : over
          ? mix(-41, 0, tween(t - 0.71, 1.9)) + 2 * swing(t - 2.44)
          : mix(-41, 91.54, tween(t - 0.71, 4.89));
    let y = 0.43,
      slope = 0;
    if (!road) {
      span.set.position.y = deckY * f;
      const sag = stopped
        ? 0
        : over
          ? 1.5 + 13.8 * tween(t - 1.79, 0.74) + 3.95 * swing(t - 2.51)
          : 2.13 * Math.sin(Math.PI * tween(t - 0.71, 4.22));
      const height = span.draw(sag, t, c.shooting === 'bridge');
      const a = height(x - 21.94),
        b = height(x + 21.53);
      y = deckY + (a + b) / 2;
      slope = Math.atan((b - a) / 43.47);
    } else {
      y += 2.6 * Math.sin(Math.PI * tween(t - 1.12, 1));
      slope = 0.074 * swing(t - 0.91);
    }
    // After the rewind the front of the van enters from the right.
    // Keep turning the wheels until it has backed onto the scale.
    const park = backing ? tween(c.film - 6.41, 0.78) * (1 - tween(c.film - 7.2, 1.18)) : 0;
    const offset = x * f + park * 24;
    // The bridge, sign and keeper share the approach's moving origin.
    // The bumper remains on their near side even during the scene change.
    span.set.position.x = stopped ? offset - x : 0;
    truck.position.set(offset / scale, ((y - origin.y) * f) / scale, 0);
    truck.rotation.z = slope * f;
    for (const [i, wheel] of l.wheels.entries())
      wheel.rotation.z = ((i % 2 ? 1 : -1) * (offset + (stopped ? 107 : 41) * f)) / (4 * scale);
  }
  function after() {
    const f = travel(c);
    if (f < 0.003) return;
    const t = playhead(),
      low = loaded();
    l.shadows.forEach((s) => (s.visible = false));
    for (const id of ['red', 'copper'] as const) if (id !== c.boot) l[id].visible = f < 0.27;
    if (c.shooting === 'spill') {
      // Keep the shape, volume and hinge pins from the loading take.
      // Return the same cargo to its old fittings for the retake.
      const fall = (start: number, duration: number) => tween(t - start, duration) * f;
      const air = fall(1.13, 1.14),
        water = fall(1.96, 1.18),
        boot = fall(2.86, 1.25);
      const roll = fall(2.45, 0.79);
      const lastBoot = l[c.boot!];
      const landing = (from: T.Vector3, to: T.Vector3, k: number, arc: number) =>
        from.lerp(to, k).add(v(0, arc * Math.sin(k * Math.PI), 0));
      for (const [i, s] of shadows.entries()) s.visible = [boot, water, air][i] > 0.64;
      l.bag.position.copy(landing(world(l.tray, 'Bag'), v(5, 0.52, 24), air, 6.3));
      part(l.bag, 'Seal').scale.y = c.wind.volume / 400;
      l.bag.rotation.set(-air * 0.038, 0.12 * air, -0.19 * Math.sin(air * Math.PI * 2));
      const crate = truck.localToWorld(low.home.clone());
      low.tank.position.copy(truck.worldToLocal(landing(crate, v(-13, 1.87, 29), water, 7)));
      low.tank.rotation.set(-0.31 * water, 0.075 * water, -0.22 * water + Math.sin(Math.PI * water) * 1.39);
      low.fill.visible = c.water > 0.01;
      l.spills.visible = roll > 0.08;
      l.spills.position.set(-13, 0.52, 31);
      l.spills.scale.set(1.73 * roll, 1, 1.77 * roll);
      pan.visible = true;
      drops.visible = water < 0.99;
      const angle = (c.turns[c.boot!] * Math.PI) / 2;
      lastBoot.position.copy(landing(world(l.slot, 'Stop'), v(-32, 6.29, 29), boot, 9.6));
      lastBoot.rotation.z = mix(angle, (Math.round(angle / (2 * Math.PI)) + 1) * Math.PI * 2, boot);
      const flight = fall(3.45, 1.36);
      const end = lastBoot.position.clone().add(v(-2.28, 5.86, 0));
      hat.position.copy(driver.worldToLocal(landing(world(hat), end, flight, 19)));
      hat.rotation.z = 0.08 + flight * (Math.PI * 2 - 0.23);
      rattle(2.25, 1.35);
      rattle(3.11, 0.93);
      rattle(4.07, 0.74);
    }
    if (c.shooting === 'over') {
      const fly = tween(t - 2.17, 1.87) * f;
      const end = v(-24, 1.62 + Math.sin(t * 3) * 0.66, 43);
      hat.position.copy(
        driver.worldToLocal(
          world(hat)
            .lerp(end, fly)
            .add(v(0, 29 * Math.sin(Math.PI * fly), 0))
        )
      );
      hat.rotation.z = 0.08 + fly * Math.PI + fly * Math.PI * 2;
      reflections.forEach((ring, i) => {
        const k = ((t - 3.93 + i * 0.48) % 1.44) / 1.44;
        ring.visible = t >= 3.97 && f > 0.93;
        ring.position.set(end.x, 0.54, end.z);
        ring.scale.setScalar(2.34 + k * 9.13);
        ring.material.opacity = 0.83 * (1 - k);
      });
      rattle(4.01, 0.84);
    }
    last = t;
  }
  return { ride, after };
}
