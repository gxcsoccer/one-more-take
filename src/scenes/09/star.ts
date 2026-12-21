import * as T from 'three';
import { canvasTexture, meshes } from '../../kit/assets';
import { glow, group, hoop, oval, put } from '../../kit/props/workshop';
import { clamp, smooth } from '../../sim/grow';
import { node as part } from '../../kit/props/tabletop';
import { arch, centre } from './space';
import { paperTag } from './exchange';
import { rimColour } from './sockets';
import { nightPrice } from './exposure';
import { faceTip, type CloseUp } from './take';

function biscuit() {
  const canvas = canvasTexture(512, 256, (k) => {
    k.fillStyle = '#e99a50';
    k.fillRect(0, 0, 512, 256);
    let seed = 21;
    const rand = () => (seed = Math.imul(seed, 16807) >>> 0) / 4294967296;
    for (let i = 0; i < 34500; i++) {
      k.fillStyle = i % 2 ? '#ffc1773d' : '#924d2519';
      k.fillRect(512 * rand(), 256 * rand(), 0.5 + rand(), 0.5 + rand());
    }
  });
  return new T.MeshStandardMaterial({ map: canvas, roughness: 0.84, emissive: 0x421300, emissiveIntensity: 0.17 });
}

const ink = new T.MeshStandardMaterial({ color: 0x431819, roughness: 0.61 });
const seedEye = new T.MeshPhysicalMaterial({ color: 0x29161b, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.12 });
const glint = new T.MeshBasicMaterial({ color: 0xfff8db, toneMapped: false });
function arc(g: T.Group, x: number, y: number, z: number, w: number, h: number, r: number, paint: T.Material = ink) {
  const line = new T.QuadraticBezierCurve3(
    new T.Vector3(-w, 0, -0.075),
    new T.Vector3(0, h * 2, 0.06),
    new T.Vector3(w, 0, -0.075)
  );
  const shape = group(g, x, y, z);
  shape.add(new T.Mesh(new T.TubeGeometry(line, 20, r, 8), paint));
  for (const s of [-1, 1]) oval(shape, paint, s * w, 0, -0.075, r, r, r);
  return shape;
}

function expression(mask: T.Group) {
  oval(mask, biscuit(), 0, 0, 2.34, 2.6, 2.52, 1.13);
  const eyes = [-1, 1].map((s) => {
    const blush = oval(
      mask,
      new T.MeshStandardMaterial({ color: 0xf26846, roughness: 0.79 }),
      s * 1.5,
      -0.46,
      3.22,
      0.53,
      0.26,
      0.087
    );
    blush.rotation.set(0.08, s * 0.316, s * 0.05);
    for (let i = 0; i < 3; i++) {
      const x = i * 0.22 - 0.18;
      oval(mask, 0xffbb7a, s * (1.5 + x), -0.44 + Math.sin(3 * i + 1) * 0.08, 3.316 - x * 0.38, 0.052, 0.062, 0.05);
    }
    const socket = group(mask, s * 1.02, 0.34, 3.36);
    socket.rotation.y = s * 0.16;
    const eye = group(socket);
    oval(eye, seedEye, 0, 0, 0, 0.4, 0.57, 0.24);
    oval(eye, glint, -0.118, 0.2, 0.23, 0.123, 0.131, 0.058);
    oval(eye, glint, 0.103, -0.108, 0.23, 0.052, 0.051, 0.032);
    const lid = arc(socket, 0, -0.06, 0.045, 0.42, 0.155, 0.076);
    const brow = arc(mask, s * 1.1, 1.23, 3.215, 0.4, 0.12, 0.082);
    brow.rotation.y = s * 0.23;
    return { eye, lid, brow, blush, s };
  });
  const grin = group(mask, 0, -0.56, 3.46);
  const smile = arc(grin, 0, 0.01, 0.03, 0.48, -0.28, 0.092);
  const open = group(grin);
  oval(open, ink, 0, -0.06, 0, 0.42, 0.37, 0.084);
  oval(open, 0xff837c, 0, -0.245, 0.079, 0.257, 0.121, 0.031);
  return (time: number, droop: number, look: T.Vector2, gasp: number, pose: number, giggle: number) => {
    const blink = (1 - pose) * Math.max(0, 1 - Math.abs(((time + 1.1) % 3.95) - 0.12) / 0.12);
    const squeeze = Math.max(blink, giggle, pose * 0.28);
    for (const { eye, brow, lid, s, blush } of eyes) {
      const h = clamp(1 - squeeze - droop * 0.23 + gasp * 0.29 - (s === 1 ? pose * 0.71 : 0), 0.02, 1.14);
      eye.visible = h > 0.19;
      lid.visible = !eye.visible;
      eye.scale.y = h;
      eye.position.set(0.124 * look.x, 0.139 * look.y, 0);
      brow.rotation.z = s * (0.18 - 0.62 * droop + gasp * 0.25);
      brow.position.y = 1.17 + 0.22 * gasp + 0.105 * Math.sin(3 * time + s) - 0.16 * droop;
      blush.scale.y = 0.23 + pose * 0.055 + giggle * 0.095;
    }
    const surprise = gasp > 0.4;
    open.visible = surprise || giggle > 0.46 || pose > 0.26;
    open.scale.set(surprise ? 0.63 : 1.24, surprise ? 1.14 : 0.92, 1);
    smile.visible = !open.visible;
    smile.scale.set(1 - droop * 0.41, 1 - droop * 1.85, 1);
    grin.position.y = -0.51 - droop * 0.21;
  };
}

// The star shakes loose a little pollen when it springs back and when
// the shutter fires. All flecks share one draw call and stay in set space.
function pollen(parent: T.Group) {
  const grain = canvasTexture(48, 48, (k) => {
    const gradient = k.createRadialGradient(24, 24, 1, 24, 24, 23);
    gradient.addColorStop(0, '#fffde0');
    gradient.addColorStop(0.26, '#ffd46c');
    gradient.addColorStop(0.35, '#ffbb3b99');
    gradient.addColorStop(1, '#ffcf4500');
    k.fillStyle = gradient;
    k.fillRect(0, 0, 48, 48);
  });
  const dust = new T.BufferGeometry();
  const points = new T.BufferAttribute(new Float32Array(34 * 3), 3);
  dust.setAttribute('position', points.setUsage(T.DynamicDrawUsage));
  const cloud = new T.Points(
    dust,
    new T.PointsMaterial({
      size: 0.99,
      map: grain,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      toneMapped: false,
    })
  );
  cloud.frustumCulled = false;
  parent.add(cloud);
  return (age: number, close: boolean) => {
    cloud.visible = age >= 0 && age < 1.78;
    if (!cloud.visible) return;
    const f = age / 1.78;
    for (let i = 0; i < points.count; i++) {
      const angle = i * 2.4 + 0.21 * Math.sin(i + 0.81 * age);
      const r = 5.58 + (2.95 + (i % 8) * 0.81) * Math.sin(1.88 * f);
      points.setXYZ(i, r * Math.cos(angle), r * Math.sin(angle) + f * (2 + (i % 6)) - 6 * f * f, (i % 5) - 1 + f);
    }
    points.needsUpdate = true;
    cloud.material.opacity = 0.86 * smooth(f * 4.7) * (1 - smooth((f - 0.43) / 0.57));
    cloud.material.size = close ? 0.72 : 0.98;
  };
}

// The outside ring belongs to the flower. Each plump, honey-coloured
// seed is part of the store. A growth spurt winds it down from the right.
// The four larger wells follow the dial: top, left, bottom, right.
// Rotate the other four stores between them for the remaining stem.
const moonPods = [4, 2, 0, 6, 5, 3, 1, 7];
function corolla(head: T.Object3D) {
  const petals = meshes(head).filter((m) => /^(petalDusk|petalPale|honeyBud)$/.test((m.material as T.Material).name));
  const filled = new T.MeshStandardMaterial({
    color: 0xffbe29,
    roughness: 0.37,
    emissive: 0xc8650a,
    emissiveIntensity: 0.38,
  });
  const rim = group(head);
  const label = paperTag(head, 'plant.food', 6.3);
  const count = 8;
  const seeds = Array.from({ length: count }, (_, i) => {
    const a = -Math.PI * (0.56 + (i * 2) / count);
    const pod = group(rim, Math.cos(a) * 3.35, Math.sin(a) * 3.35, 3.08);
    pod.rotation.z = a;
    oval(pod, 0x7c411c, 0, 0, 0, 1.113, 0.984, 0.186);
    const line = new T.MeshBasicMaterial({ color: 0xffde86, toneMapped: false });
    const outline = hoop(pod, line, 0, 0, 0.42, 1.036, 0.127);
    const halo = glow(pod, 0xffd66c, 0, 0, 0.23, 4.08);
    const kernel = group(pod, 0, 0, 0.148);
    oval(kernel, filled, 0, 0, 0, 0.99, 0.91, 0.37);
    oval(kernel, 0xffface, -0.347, 0.246, 0.331, 0.31, 0.213, 0.074);
    const fluff = Array.from({ length: 5 }, (_, n) => {
      const a = (Math.PI * 2 * n) / 5;
      const puff = oval(pod, 0xffebc0, 0, 0, 0.55, 0.22, 0.19, 0.15);
      return { puff, a };
    });
    return { pod, kernel, fluff, outline, line, halo };
  });
  const gleam = glow(head, 0xffb421, 0, 0, -0.36, 16);
  const dry = new T.Color(0xbb7852),
    warm = new T.Color(0xfffbec);
  let unfurled = 0.04,
    last = 0;
  return (c: CloseUp, fold: number, reduced: boolean) => {
    const p = c.plant,
      t = c.time;
    const target = c.opening;
    const elapsed = Math.max(0, t - last);
    if (t < last) unfurled = 0;
    last = t;
    unfurled += (target - unfurled) * (1 - Math.exp(-elapsed * 4));
    const size = 0.925 + 0.113 * unfurled;
    for (const [i, m] of petals.entries()) {
      m.scale.set(size, size, 1.095 - 0.095 * unfurled);
      const mat = m.material as T.MeshStandardMaterial;
      mat.color.copy(warm).lerp(dry, 0.57 * c.thirst + 0.16 * fold);
      mat.emissive.set(0x8b3602).multiplyScalar(unfurled * (0.125 + 0.52 * c.dark + 0.057 * Math.cos(t * 4 + i)));
    }
    const spending = smooth(1 - (t - c.spent) / 0.51);
    const credit = Math.max(p.income, p.paidAt);
    const intake = credit < 0 ? 0 : smooth(1 - (p.age - credit) / 0.35);
    gleam.material.opacity = 0.29 * unfurled + 0.23 * intake;
    const hungry = !!c.wiltedTip && c.time - c.wiltedTip.at < 1.77;
    const balance = hungry ? 0 : p.store / c.kernel;
    const ask = c.night && c.bump?.kind === 'empty' ? smooth(1 - (t - c.bump.at) / 1.5) : 0;
    rim.scale.setScalar(1 + 0.086 * ask + (hungry ? 0.16 : 0));
    label(
      new T.Vector3(6.4, 0.91, 2.31),
      c.firstKernel >= 0 && t - c.firstKernel < 4.4 && c.photo === undefined && c.day < 3 && !c.night?.afterDark
    );
    const tally = c.tally;
    const missing = Math.ceil(balance - 0.015);
    const blink =
      missing + (Math.floor(Math.max(0, c.active - c.checkedAt - 0.49) / 0.42) % Math.max(1, count - missing));
    const goal = c.flowerGoal;
    for (let i = 0; i < count; i++) {
      const { pod, kernel, fluff, outline, line, halo } = seeds[c.night ? moonPods[i] : i];
      const target = !!c.night && i < nightPrice;
      pod.scale.setScalar(!c.night ? 1 : target ? 1.23 : 0.71);
      const waiting = !c.night?.staging && c.payments.some((cost) => cost.slot === i && t < cost.leavesAt);
      const share = goal ? (target ? goal.balance - i : balance - goal.balance - (i - nightPrice)) : balance - i;
      const full = waiting ? 1 : clamp(share);
      kernel.visible = full > 0.015;
      const checking = c.hungryPreview && c.preview > 0.2 && !kernel.visible;
      const owed = target && !!goal;
      const held = owed && i < goal.filled;
      halo.visible = owed;
      halo.material.opacity = held ? 0.29 + 0.28 * intake : reduced ? 0.19 : 0.21 + Math.sin(c.active * 4.1) * 0.1;
      const reason = c.showSeedCost || (c.day === 1 && c.hungryPreview) || (checking && (reduced || i === blink));
      outline.visible = owed || reason;
      const lit = owed ? held : full >= 1;
      line.color.set(
        owed
          ? !goal.warning && !c.night?.afterDark && !lit
            ? 0xfff6ce
            : rimColour(lit, c.active, reduced)
          : rimColour(false, c.hungryPreview ? c.active - c.checkedAt : c.liftAge, reduced)
      );
      outline.scale.setScalar(owed && tally?.slot === i && !reduced ? 1.19 : 1);
      if (owed && !lit && c.night?.afterDark) kernel.visible = false;
      const size = full >= 0.999 ? 1.06 : owed ? 0.23 + 0.47 * full : 0.34 + 0.62 * full;
      kernel.scale.setScalar(size * (1 - 0.12 * spending + 0.23 * intake));
      const age = t - c.puff;
      const release = !c.testing && !c.night && age < 1.48 && i === c.exposure?.lastSlot;
      for (const { puff, a } of fluff) {
        puff.visible = !!release;
        if (!release) continue;
        puff.position.set(age * (1.88 + Math.cos(a)), age * Math.sin(a) * 2.08, 0.86 + age);
        puff.scale.setScalar(0.79 * (1 - age / 1.48));
      }
    }
    filled.emissiveIntensity = 1.05 + 0.83 * intake + 0.55 * spending;
  };
}

export function star(parent: T.Group, flower: T.Group) {
  const root = group(parent);
  const head = put(root, part(flower, 'Blossom'), 0, 0, 0);
  head.rotation.set(0, 0, 0);
  const bloom = corolla(head);
  let lunar = false;
  const face = expression(group(head));
  const dust = pollen(root);
  const tear = group(head, 1.27, 0, 3.49);
  const clear = new T.MeshPhysicalMaterial({ color: 0x159ddb, emissive: 0x06467b, roughness: 0.12, clearcoat: 1 });
  oval(tear, clear, 0, -0.2, 0, 0.38, 0.54, 0.24);
  oval(tear, glint, -0.12, -0.04, 0.23, 0.091, 0.137, 0.039);
  glow(tear, 0x1baaff, 0, -0.19, 0, 1.5).material.opacity = 0.45;
  const hurt = group(head);
  const bead = oval(hurt, clear, 0, 0, 0, 0.3, 0.4, 0.25);
  const look = new T.Vector2();
  return {
    root,
    petal() {
      // The pale petal just above the right edge of the seed disc.
      return head.localToWorld(new T.Vector3(4.61, 1.39, 1.39));
    },
    kernel(i: number) {
      const a = -Math.PI * (0.56 + (2 * (lunar ? moonPods[i] : i)) / 8);
      return head.localToWorld(new T.Vector3(Math.cos(a) * 3.35, Math.sin(a) * 3.35, 3.56));
    },
    update(c: CloseUp, gaze: T.Vector2, reduced: boolean) {
      lunar = !!c.night;
      const p = c.plant,
        t = c.time;
      const droop = c.sag;
      const ageTear = t - c.tear;
      tear.visible = ageTear < 1.4;
      if (tear.visible) {
        tear.scale.setScalar(
          (0.97 + 0.26 * Number(c.needsWater)) * smooth(ageTear / 0.32) * (1 - smooth((ageTear - 1.01) / 0.39))
        );
        tear.position.set(1.23 + ageTear * 0.65, -0.08 - 0.41 * ageTear - 3.3 * ageTear ** 3, 3.66);
      }
      const hot = (t / 3.2) % 1;
      hurt.visible = c.day === 3 && !c.testing && c.shot < 0;
      bead.position.set(2.15 + 0.42 * hot, 1.1 - 2.6 * hot, 3.34);
      bead.scale.set(0.224, 0.35, 0.14).multiplyScalar(Math.sin(hot * Math.PI));
      bloom(c, droop, reduced);
      const flash = c.shot - 1.19;
      dust(reduced ? -1 : flash >= 0 ? flash : t - c.perk, flash >= 0);
      const age = t - c.perk,
        poke = t - c.tickle,
        miss = t - c.miss;
      const shock = Math.max(
        0,
        Math.sin(Math.PI * clamp((t - c.drank) / 0.56)),
        Math.sin(Math.PI * clamp(miss / 0.86))
      );
      const tickle = Math.max(0, Math.sin(Math.PI * clamp(poke / 0.68)));
      const grin = c.shot < 0 ? 0 : 1 - smooth((c.shot - 2.35) / 1.4);
      const bounce = reduced ? 0 : Math.sin(age * 14.8) * Math.exp(-age * 2.9);
      const bask = smooth(1 - (t - c.light) / 1.13);
      const breath = reduced ? 0 : Math.sin(t * 2.86) * 0.028;
      const raising = c.grip?.role === 'stem';
      root.position.copy(arch(centre(faceTip(p)), 1, c.pose));
      root.position.y +=
        breath * 5 - (2.35 + 1.56 * c.thirst) * droop * (1 - 0.48 * c.elbow) + 1.55 * bounce + tickle * 0.3;
      root.position.x += (1.5 + 0.68 * c.thirst) * droop;
      root.rotation.set(
        -0.22 + droop * 0.24 + tickle * 0.21 - bounce * 0.25,
        gaze.x * 0.32 + 0.042 * Math.sin(t) - 0.28 * bask - (c.needsLight ? 0.17 : 0),
        -0.08 +
          0.19 * bask -
          (0.53 + 0.25 * c.thirst) * droop -
          0.002 * c.bow.y +
          breath * 2 +
          0.28 * bounce +
          grin * 0.22,
        'YXZ'
      );
      const flop = c.night?.slump ?? 0;
      root.rotation.z -= 1.38 * flop;
      const size = 1.35 + breath * 0.35 + 0.104 * bounce + 0.028 * grin + (raising ? 0.038 : 0);
      root.scale.set(size * (1 + tickle * 0.057), size * (1 - tickle * 0.13), size);
      look.copy(gaze).multiplyScalar(1 - grin);
      const squint = c.dust ? smooth((t - c.dust.at) / 0.16) * (1 - smooth((t - c.dust.at - 3.32) / 0.43)) : 0;
      const empty = c.bump?.kind === 'empty' ? 1 - smooth((t - c.bump.at - 3.32) / 0.52) : 0;
      if (empty > 0) {
        look.set(0, -1.9 * empty);
        root.rotation.x += 0.52 * empty;
      }
      if (c.bump?.kind === 'light' && !c.hungryPreview) {
        // The head follows the eyes down towards the shaded blade.
        const dim = 1 - smooth((t - c.bump.at - 3.32) / 0.55);
        root.rotation.x += 0.51 * dim;
      }
      const cuddle = raising && !c.grip?.moved ? 0.61 + 0.32 * Math.sin((t - c.press) * 6.4) : 0;
      if (cuddle > 0 && !reduced) root.rotation.z += 0.15 * Math.sin((t - c.press) * 6.4);
      face(t, droop, look, shock, grin, Math.max(cuddle, tickle, squint));
    },
  };
}
