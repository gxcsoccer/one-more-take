import * as T from 'three';
import { canvasTexture } from '../../kit/assets';
import { group, oval, plaque } from '../../kit/props/workshop';
import { clamp, dist, smooth, type Oval } from '../../sim/grow';
import { soil, scale } from './space';
import type { CloseUp } from './take';

// The stones are irregular at the rim, with quartz seams painted through
// the same vertices. Their soft outer edges fit Grow's root clearance.
function pebble(index: number) {
  const geo = new T.IcosahedronGeometry(1, 14);
  const pos = geo.getAttribute('position');
  const color = new T.BufferAttribute(new Float32Array(pos.count * 3), 3);
  const slate = new T.Color(index ? 0x826d6e : 0x596576);
  const vein = new T.Color(0xffdfb7);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i);
    const n = Math.sin(x * 7 + y * 4 + index) + 0.49 * Math.cos(y * 13 - z * 3) + 0.26 * Math.sin(11 * x + 16 * z);
    const k = 0.993 + 0.034 * n + 0.028 * Math.sin(5 * x - 2 * y);
    pos.setXYZ(i, (x + 0.1 * y - 0.06 * z) * k, y * k * (1 - 0.07 * y) + 0.04 * z, z * k);
    const h = y + x * (index ? 0.32 : -0.21) + 0.14 * z + 0.046 * n;
    const seam = 0.73 * smooth(1 - Math.abs(h - 0.38) / 0.109) + 0.45 * smooth(1 - Math.abs(h + 0.54) / 0.071);
    const c = slate
      .clone()
      .lerp(vein, seam)
      .multiplyScalar(1.12 + 0.43 * y + 0.071 * n + 0.19 * z);
    color.setXYZ(i, c.r, c.g, c.b);
  }
  geo.setAttribute('color', color);
  geo.computeVertexNormals();
  return new T.Mesh(geo, new T.MeshStandardMaterial({ roughness: 0.81, vertexColors: true, flatShading: true }));
}

// A shrunken puddle leaves a cracked outline in the earth. The empty
// pocket on the left uses the same clay so the loss has a visible cause.
function clay() {
  return canvasTexture(288, 192, (k) => {
    k.translate(144, 96);
    const clod = new Path2D();
    for (let i = 0; i < 121; i++) {
      const a = (i * Math.PI) / 60;
      const r = 1 + 0.064 * Math.cos(5 * a) + 0.036 * Math.sin(7 * a + 1) + 0.03 * Math.cos(13 * a);
      clod.lineTo(Math.cos(a) * 113 * r, Math.sin(a) * 73 * r);
    }
    clod.closePath();
    k.shadowBlur = 14;
    k.shadowColor = '#261510';
    k.fillStyle = '#4c281c';
    k.fill(clod);
    k.shadowBlur = 0;
    k.clip(clod);
    const g = k.createLinearGradient(0, -74, 0, 83);
    g.addColorStop(0, '#855139');
    g.addColorStop(0.44, '#d99654');
    g.addColorStop(1, '#a96338');
    k.fillStyle = g;
    k.fill(clod);
    for (let i = 0; i < 2770; i++) {
      k.fillStyle = i % 4 ? '#fff2bc38' : '#33171950';
      k.fillRect(Math.sin(i * 8.7) * 130, Math.cos(i * 19.2) * 78, 1 + (i % 3), 1 + (i % 2));
    }
    const cracks = new Path2D(
      'M-37 -88L-22 -34L-29 -6L2 14L3 37L-18 87 M-29 -6L-80 -19L-92 10L-132 26 M2 14L42 5L55 -24L47 -60L76 -77 M42 5L74 33L109 26L125 -7 M-22 -34L10 -52L47 -60 M-92 10L-57 38L-55 74 M74 33L57 78 M55 -24L126 -31'
    );
    k.strokeStyle = '#ffe19995';
    k.lineWidth = 6;
    k.translate(0, 3);
    k.stroke(cracks);
    k.translate(0, -3);
    k.strokeStyle = '#613324';
    k.lineWidth = 5;
    k.stroke(cracks);
    k.lineWidth = 11;
    k.strokeStyle = '#603621ac';
    k.stroke(clod);
  });
}

function quarry(parent: T.Group, r: Oval, i: number) {
  const block = group(parent),
    stone = pebble(i);
  const shadow = oval(block, 0x2c1715, 0.03, -0.15, -0.24, 1.1, 1, 0.106);
  shadow.castShadow = false;
  block.add(stone);
  return (q: Oval, kick: number, reduced: boolean, stopped = 0) => {
    block.visible = q.rx > 0;
    block.position.copy(soil(q, -0.091));
    block.scale.set((r.rx + 2.28) * scale, (r.ry + 2.2) * 0.07, 0.377);
    if (!reduced) block.position.x += 0.42 * kick;
    stone.rotation.z = kick * (reduced ? 0 : 0.32) + (i ? -0.19 : 0.33);
    stone.material.emissive.set(0xe97431).multiplyScalar(Math.abs(kick) * 0.52 + 0.62 * stopped);
  };
}

export function earth(parent: T.Group) {
  const rocks: ReturnType<typeof quarry>[] = [];
  const dust = group(parent);
  const tip = oval(dust, 0xcb7034, 0, 0, 0, 0.44, 0.43, 0.18);
  const puffs = Array.from({ length: 15 }, (_, i) =>
    oval(dust, [0xf6b865, 0xdd8a47, 0xab5e32][i % 3], 0, 0, 0, 0.16, 0.13, 0.073)
  );
  const map = clay();
  const patches = Array.from({ length: 4 }, () => plaque(parent, 0, 0, 0, 2.46, 2.46, map));
  const ring = new T.TorusGeometry(1, 0.044, 6, 48);
  const rims = Array.from({ length: 4 }, () => {
    const rim = new T.Mesh(ring, new T.MeshBasicMaterial({ toneMapped: false, transparent: true, depthWrite: false }));
    parent.add(rim);
    return rim;
  });
  return (c: CloseUp, reduced: boolean) => {
    const p = c.plant;
    p.level.rocks.forEach((r, i) => {
      const age = p.flash?.rock === r ? p.age - p.flash.at : Infinity;
      const jiggle = age < 0.54 ? Math.sin(age * 44) * Math.exp(-age * 5) : 0;
      // Hold the reason after the jolt. A finger may still be on the glass.
      const stopped =
        c.bump?.kind === 'stone' && p.flash?.rock === r ? 1 - smooth((c.time - c.bump.at - 3.34) / 0.5) : 0;
      (rocks[i] ??= quarry(parent, r, i))(r, jiggle, reduced, stopped);
    });
    for (let i = p.level.rocks.length; i < rocks.length; i++) rocks[i]({ ...c.clay, rx: 0 }, 0, reduced);
    // Show the last blue rim turning to warm cracked clay. On the
    // refill, keep the remaining deep spring beside it for comparison.
    rims.forEach((rim, i) => {
      const w = p.water[i];
      rim.visible = false;
      if (!c.heat || c.testing || c.exposure?.staging || c.photo !== undefined || !w) return;
      const age = c.heat.dryAge(i);
      if (age < -1.23 || age > 3.85 || (i === 2 && !w.route)) return;
      const wet = w.stock > 0;
      rim.visible = true;
      rim.position.copy(soil(w, 1.42));
      const pulse = reduced ? 1 : 1 + 0.08 * Math.sin(7 * age);
      rim.scale.set(Math.max(2.32, w.rx * scale * 1.22) * pulse, Math.max(1.67, w.ry * 0.083) * pulse, 1);
      rim.material.color.set(wet ? 0x85efff : 0xffbe63);
      rim.material.opacity = smooth((age + 1.23) / 0.4) * (1 - smooth((age - 3.37) / 0.48));
    });
    [c.clay, p.water[0], p.water[1], p.water[3]].forEach((q, i) => {
      const patch = patches[i];
      patch.visible = !!q && (!c.testing || i === 2);
      if (!patch.visible) return;
      patch.position.copy(soil(q, -0.412));
      patch.scale.set(q.rx * scale, q.ry * 0.07, 1);
      const pool = p.water[i === 3 ? 3 : i - 1];
      patch.material.opacity = i === 0 ? 0.99 : 0.13 + 0.59 * (1 - pool.stock / pool.seconds);
      const visit = c.poolCue;
      const age = pool && c.heat && !c.testing ? c.heat.dryAge(i === 3 ? 3 : i - 1) : -1;
      const touched = visit?.dry && q === visit.well;
      if (touched || (age >= 0 && age < 3.85)) {
        const f = reduced ? 1 : smooth((touched ? visit.age : age) / 0.52);
        patch.scale.multiplyScalar(0.67 + 0.65 * f);
        patch.material.opacity = 1;
        patch.position.z += 0.52;
      }
    });
    const at = c.dust;
    dust.visible = !!at && p.roots.some((r) => dist(at, r.path.at(-1)!) < 3);
    if (!at || !dust.visible) return;
    dust.position.copy(soil(at, 0.29));
    const u = clamp((c.time - at.at) / 3.88);
    tip.visible = u > 0.14 && u < 1;
    puffs.forEach((d, i) => {
      d.visible = u < 1;
      if (!d.visible) return;
      const a = i * 2.398,
        v = reduced ? 0 : u;
      d.position.set(Math.sin(a) * v * 4.49, v * (6.5 + 1.9 * Math.cos(a) - 2 * v), 0.04);
      d.scale.set(0.52, 0.31, 0.23).multiplyScalar(1 - smooth(u));
    });
  };
}
