import * as THREE from 'three';
import { meshes } from '../../kit/assets';
import { lettering, layer, type Stock } from '../../kit/props/postOffice';
import { postman } from '../../kit/props/postman';
import { hook, mount } from '../../kit/props/rig';
import { contactShadow } from '../../kit/props/track';
import { group, put, spool } from '../../kit/props/workshop';
import type { Stage } from '../../kit/stage';
import { area, float, grams, size } from '../../sim/mail';
import { full, height, pour, radius } from '../../sim/measure';
import { ease } from './direction';
import { word } from './hud';
import { supply } from './set';
import type { Weigh } from './questions';

function weighing(room: THREE.Group, stock: Stock) {
  const table = group(room), balance = supply(table, stock);
  balance.scale.position.set(-6.6, 0, 0);
  const hose = stock('hose');
  hose.rotation.y = Math.PI;
  hook(hose, 'Clip').visible = false;
  mount(hook(balance.can, 'Neck'), hose, 'TubeRoot');
  const rest = hose.position.clone(), duck = postman(table, stock);
  const hat = put(table, stock('hat'), -6.6, 30.89, 0);
  hat.rotation.y = Math.PI;
  duck.body.scale.setScalar(1.07);
  return {
    table, scale: balance.scale,
    pose(t: number, trial: Weigh) {
      const time = trial === 'same' ? 0 : trial === 'hose' ? Math.min(1.52, t) : t;
      const on = ease((time - .32) / .78) - ease((time - 2.13) / .78);
      hose.visible = on > 0;
      hose.position.copy(rest);
      hose.position.y += 8 * (1 - on);
      const puffs = Number(time >= 2.13);
      hat.visible = trial === 'extra' && t > 2.92;
      hat.position.y = 30.89 + 18 * (1 - ease((t - 2.92) / .57));
      const extra = hat.visible && t >= 3.49 ? 4.8 : 0;
      balance.set(puffs, true, on === 0, extra);
      duck.pose(float * size, 0, ease((t - 2.9) / .4), 0, Math.PI * on);
      duck.body.position.set(12, 0, 2);
      duck.body.rotation.y = Math.PI + .36 - .25 * on;
      return { attached: hose.visible, grams: on === 0 ? grams(puffs) + extra : null, extra };
    },
  };
}

/** Keep the glass rigid and the free surface horizontal. The fill changes
 * on this instance only. It drains from the low side of the lip. */
function cylinder(stock: Stock) {
  const glass = stock('cylinder'), fill = hook(glass, 'Fill'), level = hook(glass, 'Level');
  const zero = hook(glass, 'Zero').position.y;
  for (let v = 0; v <= full; v += 100) lettering(glass, 'Vol' + v, 3.459, 1.19)(String(v));
  lettering(glass, 'Unit', 3.65, 1.23)(word('ml'));
  layer(fill, 4);
  layer(level, 5);
  layer(hook(glass, 'Glass'), 6, true);
  const columns = meshes(fill).map(m => {
    const p = (m.geometry = m.geometry.clone()).getAttribute('position');
    const original = Array.from({ length: p.count }, (_, i) => new THREE.Vector3().fromBufferAttribute(p, i));
    m.frustumCulled = false;
    return { p, original };
  });
  let previous = -1, amount = 0;
  return {
    glass,
    tilt(a: number, empty: boolean, ml: number) {
      const key = empty ? -ml : ml + a;
      if (key === previous) return amount;
      previous = key;
      const { poured, depth, remaining, edge } = pour(a, ml);
      fill.visible = !empty && remaining > .01;
      if (fill.visible) for (const { p, original } of columns) {
        // Clip the entire column to the wetted base, including the cap fan.
        const half = Math.sqrt(Math.max(0, radius ** 2 - edge ** 2));
        original.forEach(({ x, y, z }, i) => {
          const u = Math.max(edge, x);
          p.setXYZ(i, u, y > .5 ? depth(u) : 0, x < edge ? THREE.MathUtils.clamp(z, -half, half) : z);
        });
        p.needsUpdate = true;
      }
      level.visible = fill.visible && a === 0;
      level.position.y = zero + ml / 50;
      amount = empty ? ml : poured;
      return amount;
    },
  };
}

function measuring(room: THREE.Group, stock: Stock) {
  const table = group(room), tube = cylinder(stock);
  const trough = put(table, stock('trough'), 5.6, 0, 0);
  const fill = hook(trough, 'Fill'), mark = hook(trough, 'Mark');
  layer(hook(trough, 'Glass'), 6, true);
  layer(fill, 4);
  const read = lettering(trough, 'LevelTag', 12.72, 2.29);
  contactShadow(trough, 42, 24, 0);
  const shadow = group(table, -17.2);
  contactShadow(shadow, 15, 15, 0);
  table.add(tube.glass);
  const stream = spool(table, new THREE.MeshPhysicalMaterial({ color: 0x72eaff, transparent: true,
    opacity: .82, roughness: .17, emissive: 0x12868e, side: THREE.DoubleSide }), 0, 0, 0, .42, 1);
  stream.renderOrder = 5;
  return {
    table, trough, glass: tube.glass,
    pose(t: number, ml: number, prior: number) {
      const lift = ease((t - .43) / .69) - ease((t - 3.05) / .63);
      const angle = (ease((t - 1.06) / 1.46) - ease((t - 2.58) / .55)) * Math.PI / 2;
      tube.glass.position.set(-17.2 + lift * 1.08, 14.3 * lift, 0);
      tube.glass.rotation.z = -angle;
      const poured = tube.tilt(angle, t >= 2.52, ml), v = poured + prior;
      fill.visible = v > .01;
      fill.scale.y = Math.max(.0001, v / area);
      mark.visible = v >= full;
      read(Math.round(v) + ' ' + word('ml'));
      const lip = tube.glass.localToWorld(new THREE.Vector3(radius, .865 + height, 0));
      const land = 1.281 + v / area;
      stream.visible = poured > .01 && poured < ml - .01;
      if (stream.visible) {
        stream.position.set(lip.x, (land + lip.y) / 2, 0);
        stream.scale.y = lip.y - land;
      }
      return { lift, volume: v, remaining: ml - poured };
    },
  };
}

export function bench(stage: Stage, stock: Stock) {
  const room = group(stage.scene), scale = weighing(room, stock), jug = measuring(room, stock);
  room.visible = false;
  return {
    scale, jug,
    hide() { room.visible = false; },
    show(can: boolean, t: number, volume = full, prior = 0, trial: Weigh = 'dry') {
      room.visible = true;
      scale.table.visible = can;
      jug.table.visible = !can;
      const weight = can ? scale.pose(t, trial) : undefined;
      const water = can ? undefined : jug.pose(t, volume, prior);
      const zoom = can ? 62.5 : 54;
      stage.reframe(a => ({ pos: { x: 0, y: can ? 14 : 11, z: 95 },
        width: Math.max(zoom, zoom * .75 * a), height: Math.max(zoom * .75, zoom / a),
        centreY: can ? 15.4 : 9.34 + 4.2 * (water?.lift ?? 0) }));
      return { weight, water };
    },
  };
}
