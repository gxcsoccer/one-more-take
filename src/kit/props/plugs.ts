import * as THREE from 'three';
import { meshes } from '../assets';
import type { Stage } from '../stage';
import { clamp, lerp, parts, smooth, type Part } from '../../sim/stunt';
import { colour, title, type Toys } from './circus';
import { between, hook, mount, point, tint } from './rig';
import { box, brass, group, hoop, spool } from './workshop';

export type Point = { x: number; y: number };
export const screen = (stage: Stage, node: THREE.Object3D) => {
  const p = point(node);
  return stage.toClient(p.x, p.y, p.z);
};
export function cable(parent: THREE.Object3D, radius: number, rgb: number) {
  const material = new THREE.MeshStandardMaterial({ color: rgb, roughness: .53 });
  const mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  let last: THREE.Vector3[] = [];
  function path(knots: THREE.Vector3[]) {
    if (last.length === knots.length && last.every((k, i) => k.distanceToSquared(knots[i]) < .0001)) return;
    last = knots;
    const arc = new THREE.CatmullRomCurve3(knots);
    mesh.geometry.dispose();
    mesh.geometry = new THREE.TubeGeometry(arc, 26, radius, 8);
  }
  return { mesh, material, path };
}
export type Wiring = { part: Part; drag?: Point; lock: number };

export function sockets(stage: Stage, stock: Toys, torso: THREE.Group, hoses: Record<Part, THREE.Object3D>) {
  const drape = mount(hook(torso, 'Drape', 0, -2.813, 6.038), stock('curtain'), 'Rail');
  const hem = hook(drape, 'Hem'), badge = hook(drape, 'Badge');
  if (!(hem instanceof THREE.Mesh)) box(hem, 0xa91413, 0, -2.13, 0, 20.18, 4.26, .38);
  const row = parts.map((key, i) => {
    const slot = hook(torso, 'Socket' + title(key), (i - 2) * 3.376, -4.966, 4.609);
    const cap = hook(slot, 'Seated' + title(key)), ring = hook(slot, 'Collar' + title(key));
    if (!(slot instanceof THREE.Mesh)) {
      hoop(slot, brass, 0, 0, 0, 1.05, .24);
      hoop(ring, colour[key], 0, 0, .13, .9, .1);
      spool(cap, colour[key], 0, 0, .17, .87, .52).rotation.x = Math.PI / 2;
    }
    return { slot, cap, ring, casters: [...meshes(cap), ...meshes(ring)] };
  });
  const holder = group(torso), plug = stock('plug');
  if (!plug.children.length) {
    hook(plug, 'Grip', 0, 1.331);
    const wire = new THREE.MeshStandardMaterial({ color: colour.reel });
    wire.name = 'wire';
    spool(plug, wire, 0, 1.331, 0, 1.1, 2.45);
    spool(hook(plug, 'Plunger', 0, 2.524), brass, 0, .76, 0, .47, 1.52);
  }
  mount(holder, plug, 'Grip');
  const pin = hook(plug, 'Plunger'), shoulder = hook(plug, 'Collar', 0, 2.524);
  const tip = hook(pin, 'Tip', 0, 1.52), end = hook(plug, 'Cable', 0, .137);
  const rubber = tint(plug, 'wire', colour.reel), grain = tint(plug, 'greenGrain', colour.reel);
  const line = cable(torso, .309, colour.reel);
  const v = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
  const aim = group(torso);
  function dress(missing: Part | null, cover: number, lead?: Wiring) {
    drape.visible = cover > 0;
    hem.scale.y = lerp(.094, 1, cover);
    badge.visible = cover >= .985;
    row.forEach(({ cap, ring, casters }, i) => {
      cap.visible = missing !== parts[i];
      ring.visible = !cap.visible;
      for (const m of casters) m.castShadow = !drape.visible;
    });
    holder.visible = line.mesh.visible = !!lead && !drape.visible && lead.lock < 1;
    if (!lead || !holder.visible) return;
    const { part, drag, lock } = lead;
    const sign = part === 'reel' ? 1 : -1, shade = colour[part];
    for (const m of [rubber, grain, line.material]) m.color.setHex(shade);
    const slot = row[parts.indexOf(part)].slot;
    const hole = between(torso, slot), home = v(sign > 0 ? 5.881 : -4.84, -9.514, 8.763);
    aim.position.copy(hole);
    const local = drag ? torso.worldToLocal(stage.frontPoint(drag.x, drag.y, torso.localToWorld(home.clone()).z)) : home;
    const rise = clamp((local.y - home.y) / (hole.y - home.y));
    const aligned = smooth(lock / .42), pressed = smooth((lock - .42) / .58);
    const pitch = Math.max(aligned, smooth(rise) * .92);
    holder.position.set(lerp(THREE.MathUtils.clamp(local.x, -11, 11), hole.x, aligned),
      lerp(THREE.MathUtils.clamp(local.y, -12, -3), hole.y, aligned), lerp(lerp(8.763, 9.381, pitch), 5.939, pressed));
    holder.rotation.set(lerp(.008, -Math.PI / 2, pitch), sign * .022 * (1 - pitch), -sign * .343 * (1 - pitch));
    const gap = between(torso, shoulder).z - hole.z;
    pin.scale.y = Math.min(1, (gap + .2278) / 1.52);
    const lip = between(torso, end), drop = rise + aligned * (1 - rise);
    line.path([between(torso, hoses[part]), v(sign * 9.496, -1.917, 4.892),
      v(sign * 10.119, -5.989, 5.763), v(sign * 9.539, -11.862 + drop * 2.23, 7.632),
      v(sign * 7.256, -12.377 + drop * 3.85, 8.271), lip.clone().add(v(-.04 * sign, -1.052, .294)), lip]);
  }
  return { dress, row, holder, tip, pin, aim, drape, hem };
}
