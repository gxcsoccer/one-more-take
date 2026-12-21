import * as T from 'three';
import { canvasTexture, meshes } from '../../kit/assets';
import { glow, group, oval, put } from '../../kit/props/workshop';
import { along, clamp, flowSpeed, smooth, tip, world, type Leaf } from '../../sim/grow';
import { minerals, exchange, paperTag } from './exchange';
import { pinch } from './days';
import { sunlight } from './sky';
import { arch, soil, stem } from './space';
import { transit, type CloseUp } from './take';

function springMap() {
  return canvasTexture(384, 256, (k) => {
    const pool = new Path2D();
    pool.moveTo(34, 145);
    pool.bezierCurveTo(38, 91, 81, 116, 109, 64);
    pool.bezierCurveTo(142, 20, 228, 41, 262, 65);
    pool.bezierCurveTo(292, 97, 358, 91, 352, 153);
    pool.bezierCurveTo(347, 217, 298, 212, 240, 209);
    pool.bezierCurveTo(178, 202, 154, 244, 74, 206);
    pool.bezierCurveTo(48, 196, 28, 177, 34, 145);
    k.shadowColor = '#48deff';
    k.shadowBlur = 32;
    k.fillStyle = '#0b6973';
    k.fill(pool);
    k.shadowBlur = 0;
    const g = k.createLinearGradient(0, 42, 0, 222);
    g.addColorStop(0, '#6de8ef');
    g.addColorStop(0.38, '#14b1cb');
    g.addColorStop(0.81, '#116ba3');
    g.addColorStop(1, '#17c7ef');
    k.fillStyle = g;
    k.fill(pool);
    k.lineWidth = 4;
    k.strokeStyle = '#c8ffffaf';
    k.stroke(pool);
    k.clip(pool);
    for (let j = 0; j < 14; j++) {
      k.strokeStyle = j % 2 ? '#8ef4fd34' : '#028baf44';
      k.lineWidth = (j % 4) + 1;
      k.beginPath();
      for (let x = 0; x < 384; x++)
        k.lineTo(x, j * 16 + 6 * Math.sin((x + j * 15) / 30) + 4 * Math.cos((x - j * 28) / 19));
      k.stroke();
    }
    for (let i = 0; i < 32; i++) {
      k.fillStyle = i % 4 ? '#b2fff772' : 'white';
      k.beginPath();
      k.arc((i * 83) % 384, 47 + ((i * 43) % 158), 1.4 + (i % 4), 0, Math.PI * 2);
      k.fill();
    }
    k.lineCap = 'round';
    k.strokeStyle = '#ddffff';
    k.lineWidth = 7;
    k.beginPath();
    k.moveTo(58, 135);
    k.quadraticCurveTo(63, 125, 85, 117);
    k.stroke();
  });
}

const ice = new T.MeshBasicMaterial({ color: new T.Color(0.18, 2.34, 3.1), toneMapped: false });
const food = new T.MeshBasicMaterial({ color: new T.Color(3.6, 1.45, 0.08), toneMapped: false });

function beads(parent: T.Group, count: number, blue: boolean) {
  return Array.from({ length: count }, () => {
    const drop = group(parent);
    const r = blue ? 0.782 : 0.54;
    const bead = oval(drop, blue ? ice : food, 0, 0, 0, r, r, r * 0.59);
    bead.receiveShadow = false;
    if (!blue) {
      bead.scale.y = r * 1.16;
      oval(drop, 0xfff4a4, -r * 0.25, r * 0.23, r * 0.55, r * 0.32, r * 0.38, r * 0.14);
    }
    const halo = glow(drop, blue ? 0x00bcff : 0xff9819, 0, 0, 0.02, r * 5.8);
    halo.material.opacity = 0.49;
    return drop;
  });
}

export function sap(
  parent: T.Group,
  water: T.Group,
  vein: (leaf: Leaf, ratio: number) => T.Vector3,
  kernel: (i: number) => T.Vector3
) {
  const map = springMap(),
    blue = beads(parent, 18, true),
    gold = beads(parent, 12, false);
  const [flush, ...spent] = beads(parent, 9, false);

  const tails = new T.InstancedMesh(
    new T.SphereGeometry(1, 8, 6),
    new T.MeshBasicMaterial({ toneMapped: false, transparent: true, opacity: 0.72, depthWrite: false }),
    192
  );
  tails.frustumCulled = false;
  parent.add(tails);
  const matrix = new T.Matrix4();
  let trailCount = 0;
  const tail = (v: T.Vector3, j: number, isBlue: boolean) => {
    if (trailCount >= 192) return;
    const r = 0.377 * (1 - j * 0.159);
    tails.setMatrixAt(trailCount, matrix.makeScale(r, r, r * 0.59).setPosition(v));
    tails.setColorAt(trailCount++, isBlue ? ice.color : food.color);
  };
  // Blue glass drops rise from the shrinking pools to the actual lamp.
  // A short trail shows the direction even on a single frame.
  const dew = new T.LatheGeometry(
    [
      new T.Vector2(0, -0.77),
      new T.Vector2(0.41, -0.62),
      new T.Vector2(0.61, -0.29),
      new T.Vector2(0.63, 0.04),
      new T.Vector2(0.51, 0.31),
      new T.Vector2(0.19, 0.77),
      new T.Vector2(0, 1.14),
    ],
    12
  );
  const waterBlue = new T.MeshStandardMaterial({
    color: 0x13c9fa,
    emissive: 0x009dd6,
    emissiveIntensity: 0.92,
    roughness: 0.19,
  });
  const starWhite = new T.MeshBasicMaterial({ color: 0xedffff, toneMapped: false });
  let credit = -1;
  const pockets = Array.from({ length: 4 }, () => {
    const pool = group(parent);
    const well = put(
      pool,
      new T.Mesh(
        new T.PlaneGeometry(2.45, 2.45),
        new T.MeshBasicMaterial({
          map,
          transparent: true,
          depthWrite: false,
          toneMapped: false,
        })
      ),
      0,
      0,
      -0.34
    );
    const drop = put(pool, water.clone(), 0, -0.52, -0.13);
    drop.scale.set(0.99, 1, 0.135);
    for (const m of meshes(drop)) {
      const mat = m.material as T.MeshStandardMaterial;
      if (mat.name === 'drop09') {
        mat.color.set(0x67cdf9);
        mat.emissive.set(0x1d94c9);
        mat.opacity = 0.97;
      }
    }
    const pulse = glow(pool, 0x2bf0ff, 0, 0, 0.11, 2.8);
    const steam = Array.from({ length: 3 }, () => {
      const bead = group(parent);
      put(bead, new T.Mesh(dew, waterBlue), 0, 0, 0);
      oval(bead, starWhite, -0.21, 0.075, 0.59, 0.13, 0.28, 0.072);
      glow(bead, 0x3edfff, 0, 0, -0.22, 3.84).material.opacity = 0.49;
      return bead;
    });
    return { pool, well, drop, pulse, steam };
  });
  const grains = minerals(parent);
  const left = paperTag(parent, 'plant.minerals', 10.6, true);
  const right = paperTag(parent, 'plant.minerals', 10.6);
  const breathe = exchange(parent, vein);
  const sip = glow(parent, 0x56cfff, 0, 0, 0, 2.3);

  return (c: CloseUp, reduced: boolean) => {
    const p = c.plant;
    grains.reset();
    const mark = c.poolCue;
    const flag = mark ? soil(mark.well, 1.7) : new T.Vector3();
    const tagged = !!mark && !mark.dry;
    // Outside the route but close enough to see which pocket answered.
    flag.y += mark && mark.well.y > 100 ? 3.74 : 2.05;
    if (mark?.index === 0) {
      flag.x -= 1.72;
      flag.y += 2.84;
    }
    left(flag, tagged && mark.well.x >= 0);
    right(flag, tagged && mark.well.x < 0);
    // The comparison uses three pockets. Clear the fourth pocket's
    // airborne drops as well when the camera cuts to the fork.
    pockets.forEach(({ pool, steam }) => {
      pool.visible = false;
      for (const bead of steam) bead.visible = false;
    });
    breathe(c);
    const sun = sunlight(c);
    const shoot = p.shoots[0].path;
    const end = tip(shoot).s;
    trailCount = 0;
    const trunk = (s: number, z: number) => arch(stem(world(p, along(shoot, s)), z), (s - 43) / (end - 43), c.pose);
    let i = 0;
    for (const [index, w] of p.water.entries()) {
      const { pool, well, drop, pulse, steam } = pockets[index];
      const appear = c.heat && !c.testing && (index === 1 || index === 2) ? c.heat.revealed : 1;
      const drying = !!c.heat && !c.testing && (index === 0 || index === 3 || (index === 1 && !!w.route));
      // Keep a blue rim around the tip while there is still a drink.
      // The pocket must not vanish behind the root halfway through.
      const fill = Math.sqrt(w.stock / w.seconds);
      steam.forEach((bead, j) => {
        bead.visible = drying && w.stock > 0 && !c.exposure?.staging && c.photo === undefined;
        if (!bead.visible) return;
        const f = reduced ? 0.13 + j * 0.34 : (c.heat!.age / 4.68 + j / 3 + index * 0.19) % 1;
        const start = soil(w, 1.29);
        const path = (k: number) => {
          const arc = Math.sin(k * Math.PI);
          const v = start.clone().lerp(sun, k);
          v.x -= arc * (index === 0 ? 13 : 6);
          v.z += arc * 8.54;
          return v;
        };
        bead.position.copy(path(f));
        const rise = path(f + 0.01).sub(bead.position);
        bead.rotation.z = -Math.atan2(rise.x, rise.y);
        const size = Math.min(1, f * 13, (1 - f) * 14);
        bead.scale.setScalar(size * (1.06 + 0.22 * f));
        for (let n = 0; n < 4 && f > 0.04 + 0.023 * n; n++) tail(path(f - 0.04 - 0.023 * n), n, true);
      });
      const size =
        appear *
        (w.spring && w.stock > 0 ? 0.58 + 0.42 * fill : drying ? (0.68 + 0.32 * fill) * smooth(w.stock / 0.58) : fill);
      pool.visible = size > 0.03;
      pool.position.copy(soil(w));
      pool.scale.set(w.rx * 0.078 * size, w.ry * 0.07 * size, 1);
      drop.position.y = -0.47 + 0.082 * Math.sin(c.time * 3.4 + index);
      const wave = 0.5 + 0.5 * Math.sin(c.time * 3.4 + index);
      const active = !!w.route && w.stock > 0;
      pulse.material.opacity = active ? 0.16 + 0.21 * wave : 0.14 * wave;
      if (drying && active) pulse.material.opacity = 0.48 + 0.15 * wave;
      if (mark?.well === w) pulse.material.opacity = 0.68 + 0.27 * wave;
      well.material.opacity = active ? 0.94 : 0.84 + 0.15 * wave;
      if (!active || !w.route || c.night?.staging) continue;
      const route = w.route;
      const length = tip(route).s;
      const gap = 173;
      const stopped = c.elbow > 0.12;
      const age = (p.age - w.since) * flowSpeed;
      // Feed the line up to the fold. Only a real release lets a bead run
      // past it. Follow the arched stem and front of the terracotta rim.
      const line = (s: number) => {
        if (s < -21) return soil(along(route, -s), 0.235);
        if (s > 21) return trunk(s, 0.86);
        const q = soil(along(route, 21), 0.24);
        q.lerp(trunk(21, 0.81), (s + 21) / 42);
        q.z += 5.7 * Math.sin((Math.PI * (s + 21)) / 42);
        return q;
      };
      if (stopped) {
        const hold = blue[i++];
        hold.position.copy(line(pinch - 4));
        hold.position.z += 1.67;
        grains.carry(hold.position, i, p.age * 21);
        hold.scale.setScalar(0.98 + 0.18 * Math.sin(c.time * 8.2));
      }
      const distance = stopped ? (p.age * flowSpeed * 0.63) % (length + pinch) : age;
      for (let j = Math.floor(distance / gap); j >= 0 && i < blue.length; j--) {
        const s = distance - j * gap - length;
        if (s > Math.max(372, end)) break;
        const leaf = p.leaves[j % (p.leaves.length + 1)];
        const limit =
          c.heat?.overdrawn && index === 2 && !c.testing
            ? -5
            : stopped
              ? pinch - 3
              : leaf
                ? leaf.joint.s + (leaf.lit ? 0 : leaf.length * 0.62)
                : end;
        if (s > limit) continue;
        const alongDrop = (k: number) =>
          leaf && k > leaf.joint.s ? vein(leaf, (k - leaf.joint.s) / (leaf.length * 0.62)) : line(k);
        const dot = blue[i++];
        dot.position.copy(alongDrop(s));
        if (s < 145) grains.carry(dot.position, i, s);
        dot.scale.setScalar(0.88 + 0.13 * Math.sin(s / 33) ** 2);
        for (let n = 0; n < 4; n++) if (s + length > (n + 1) * 6) tail(alongDrop(s - (n + 1) * 6), n, true);
      }
    }
    // Every lit blade's Grow accumulator is the incoming blue bead.
    // At the rollover the very same point on its vein starts the gold
    // return. A dark blade can get water, but cannot make this exchange.
    for (const leaf of p.leaves) {
      if (c.night?.staging || !leaf.wet || !leaf.lit || leaf.open < 1 || i >= blue.length) continue;
      const dot = blue[i++];
      dot.position.copy(vein(leaf, leaf.made));
      dot.position.z += 0.45;
      dot.scale.setScalar(0.93 + 0.24 * smooth(leaf.made));
      for (let n = 0; n < 4; n++) {
        const f = leaf.made - (n + 1) * 0.063;
        if (f > 0) tail(vein(leaf, f).add(new T.Vector3(0, 0, 0.39)), n, true);
      }
    }
    blue.forEach((b, j) => (b.visible = j < i));
    sip.visible = !!c.sip && c.time - c.sip.at < 0.88;
    if (sip.visible && c.sip) {
      const elapsed = c.time - c.sip.at;
      sip.position.copy(soil(c.sip, 0.36));
      sip.scale.setScalar(2 + 12 * smooth(elapsed / 0.84));
      sip.material.opacity = 0.94 * (1 - smooth(elapsed / 0.86));
    }
    gold.forEach((dot, j) => {
      const g = p.gold[j];
      dot.visible = !!g;
      if (!g) return;
      const f = clamp((p.age - g.start) / g.duration);
      const leaf = g.leaf;
      // Only a real, wet and lit blade can emit a gold drop. Fly it
      // to its own target on the flower and let Grow post the credit
      // on arrival, with no extra food for repeated finger movements.
      const goal = c.flowerGoal;
      if (c.night && goal && !c.night.afterDark && !goal.ready) {
        const start = vein(leaf, 0.93);
        const end = kernel(goal.filled);
        const arc = (k: number) => {
          const point = new T.Vector3().lerpVectors(start, end, k);
          const curve = reduced ? 0 : Math.sin(Math.PI * k);
          point.x -= 2.35 * curve;
          point.y += 2.9 * curve;
          point.z += 7.2 * curve + 0.68;
          return point;
        };
        dot.position.copy(arc(f));
        dot.scale.setScalar(1.67 + 0.52 * Math.sin(f * Math.PI));
        for (let n = 0; n < 6; n++) {
          const k = f - 0.042 * (n + 1);
          if (k > 0) tail(arc(k), n, false);
        }
        return;
      }
      const left = (1 - f) * (leaf.joint.s + g.reach);
      const back = (k: number) => {
        const q = k <= leaf.joint.s ? trunk(k, 0.91) : vein(leaf, (k - leaf.joint.s) / g.reach);
        q.z += 0.46;
        return q;
      };
      dot.position.copy(back(left));
      dot.scale.setScalar((0.96 + 0.39 * (1 - smooth(f * 7))) * smooth((1 - f) * 10));
      for (let n = 0; n < 4; n++) {
        const k = left + 6 * (n + 1);
        if (k < leaf.joint.s + g.reach) tail(back(k), n, false);
      }
    });
    // Trace each kernel from its own socket, down the stem and over the
    // pot rim to the root, or back up to the paid section of new stem.
    spent.forEach((dot, j) => {
      const cost = c.night?.staging ? undefined : c.payments[j];
      const age = cost ? (c.time - cost.leavesAt) / transit : -1;
      dot.visible = age >= 0 && age < 1;
      if (!dot.visible || !cost) return;
      const track = cost.path;
      const from = kernel(cost.slot);
      const start = trunk(end, 2.7);
      const path = (f: number) => {
        if (f < 0.24) {
          const k = smooth(f / 0.24);
          const pos = from.clone().lerp(start, k);
          pos.z += 4.3 * Math.sin(k * Math.PI);
          pos.x += 1.42 * Math.sin(k * Math.PI);
          return pos;
        }
        if (!track) {
          const low = Math.min(56, cost.height * 0.56);
          const s =
            f < 0.6
              ? end - (end - low) * smooth((f - 0.24) / 0.36)
              : low + (cost.height - low) * smooth((f - 0.6) / 0.4);
          const q = trunk(s, 2.7);
          q.x += 1.12 * Math.sin(((f - 0.24) * Math.PI * 2) / 0.76);
          return q;
        }
        if (f < 0.56) return trunk(end - (end - 21) * smooth((f - 0.24) / 0.32), 2.7);
        if (f < 0.68) {
          const k = (f - 0.56) / 0.12;
          const pos = trunk(21, 2.7).lerp(soil(along(track, 21), 1.31), k);
          pos.z += 5.7 * Math.sin(Math.PI * k);
          return pos;
        }
        return soil(along(track, 21 + (tip(track).s - 21) * smooth((f - 0.68) / 0.32)), 1.31);
      };
      dot.position.copy(path(age));
      dot.scale.setScalar((1.66 + smooth(age / 0.15) * 0.29) * (1 - smooth((age - 0.94) / 0.06)));
      for (let n = 0; n < 5 && age > (n + 1) * 0.023; n++) tail(path(age - (n + 1) * 0.023), n, false);
    });
    tails.count = trailCount;
    tails.instanceMatrix.needsUpdate = true;
    if (tails.instanceColor) tails.instanceColor.needsUpdate = true;
    // A pulse from a new deposit travels up the green stem to the
    // corolla. The leaf-to-seed leg above follows Grow's travelling sugar.
    if (p.income < credit || p.income - credit >= 0.33) credit = p.income;
    const age = p.age - credit;
    flush.visible = !c.night && credit >= 0 && age < 0.33;
    if (flush.visible) {
      const f = age / 0.33;
      flush.position.copy(trunk(f * end, 0.82));
      flush.position.x -= 0.22;
      flush.scale.setScalar(0.84 * smooth(f * 4) * (1 - smooth((f - 0.76) / 0.24)));
    }
  };
}
