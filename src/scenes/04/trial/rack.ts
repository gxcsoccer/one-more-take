import * as THREE from 'three';
import { between, hook, point } from '../../../kit/props/bathroom';
import { box, brass, group, hoop, oval, spool } from '../../../kit/props/workshop';
import { contactShadow } from '../../../kit/props/track';
import { project } from './frame';
import { rack, sockets, type Frame, type Level, type Socket } from './model';

const aqua = new THREE.MeshPhysicalMaterial({ color: 0x7aeee9, roughness: .16, clearcoat: .83,
  transparent: true, opacity: .92, emissive: 0x286f70, emissiveIntensity: .78 });

export function jet(parent: THREE.Group) {
  const tube = new THREE.Mesh(new THREE.BufferGeometry(), aqua);
  parent.add(tube);
  return (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, front: number, tail: number, width: number) => {
    tube.visible = front - tail > .0001;
    if (!tube.visible) return;
    const path = new THREE.QuadraticBezierCurve3(a, b, c);
    const first = path.getPoint(tail), last = path.getPoint(front);
    const mid = path.getPoint((front + tail) / 2).multiplyScalar(2).addScaledVector(first, -.5).addScaledVector(last, -.5);
    tube.geometry.dispose();
    tube.geometry = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(first, mid, last), 14, width, 9);
  };
}

const xs = [-34.54, -20.98, -7.37];
const height = (x: number) => 15.74 - .046 * x;
const pointAt = (x: number) => new THREE.Vector3(x, height(x), 24.3);
const beam = (parent: THREE.Group, a: THREE.Vector3, b: THREE.Vector3, c: number | THREE.Material, depth: number, h: number) => {
  const p = a.clone().lerp(b, .5);
  box(parent, c, p.x, p.y, p.z, a.distanceTo(b), h, depth, .18).rotation.z = Math.atan2(b.y - a.y, b.x - a.x);
};

// A common sloping brass channel lets every vessel tip in the same
// frame. The arms touch the actual base of each vessel at every angle.
export function tippingRack(world: THREE.Group, landing: THREE.Object3D) {
  const end = pointAt(5.18);
  const tables = sockets.map((site, i) => {
    const x = xs[i], base = group(world, x, 0, 21.132);
    const deckY = 17.34;
    const deck = group(base, 0, deckY);
    const trunnion = group(deck);
    contactShadow(base, 17, 12, 0);
    for (const leg of [-1, 1]) {
      spool(base, 0x11494e, leg * 3.77, 7.66, 0, .69, 15.32);
      spool(base, brass, leg * 3.77, .47, 0, 1.19, .94);
      spool(base, brass, leg * 3.77, 12.4, 0, .81, 1.9);
    }
    box(base, brass, 0, .82, 0, 10.52, 1.14, 5.23, .28);
    box(base, 0x114248, 0, 13.83, 0, 10.86, 2.52, 6.41, .31);
    const piston = group(base, 0, 14.7);
    spool(piston, brass, 0, .5, 0, .76, 1);
    spool(piston, 0x137674, 0, .21, 0, 1.02, .45);
    const pivot = group(trunnion, 0, -.57);
    spool(trunnion, 0x09635d, 0, -.46, 0, 4.91, .84);
    hoop(trunnion, brass, 0, -.012, 0, 4.64, .22).rotation.x = Math.PI / 2;
    const stream = jet(world);
    const above = group(deck, 0, 5.66);
    const marker = group(base, 0, deckY - 1.6, 4.74);
    const up = new THREE.Vector3(0, 1, 0);
    function support(vessel?: THREE.Object3D) {
      trunnion.position.set(0, 0, 0);
      trunnion.rotation.set(0, 0, 0, 'YXZ');
      if (vessel) {
        trunnion.rotation.set(0, vessel.rotation.y, hook(vessel, 'Pivot').rotation.z, 'YXZ');
        trunnion.position.copy(between(deck, hook(vessel, 'Enamel')));
      }
      const ray = between(base, pivot).sub(piston.position);
      piston.scale.y = ray.length();
      piston.quaternion.setFromUnitVectors(up, ray.normalize());
    }
    function flow(outlet: THREE.Object3D, cup: boolean, f: Frame) {
      const a = point(outlet);
      const c = pointAt(x + (cup ? 5.3 : 9.38));
      const b = a.clone().lerp(c, .5);
      b.y = a.y;
      stream(a, b, c, f.front, f.tail, cup ? .22 : .39);
    }
    const at = project(point(above)), foot = project(point(marker));
    return { site, at, foot, base, pos: point(deck), support, flow, clear: () => stream(end, end, end, 0, 0, 0) };
  });
  const gullies = [1, 2, 3].map(count => {
    const support = group(world);
    const a = pointAt(xs[3 - count] - 4), b = end;
    beam(support, a, b, 0x145e5d, 2.06, .91);
    for (const z of [-.87, .87]) {
      const offset = new THREE.Vector3(0, .4, z);
      beam(support, a.clone().add(offset), b.clone().add(offset), brass, .32, .62);
    }
    return support;
  });
  const flow = jet(world), spill = jet(world);
  const drops = Array.from({ length: 9 }, () => oval(world, aqua, 0, 0, 0, .147, .22, .15));
  function reset(n: Level, t: number, f?: Frame) {
    const slots = rack(n);
    tables.forEach(table => {
      table.base.visible = slots.includes(table.site);
      table.clear();
      table.support();
    });
    gullies.forEach((g, i) => g.visible = slots.length === i + 1);
    const a = pointAt(xs[3 - slots.length] + 5.3);
    a.y += .78;
    const b = end.clone();
    b.y += .78;
    const sink = point(landing);
    const forward = f?.front === 1 ? Math.min(1, (f?.reach ?? 0) * 2) : 0;
    const trailing = f?.tail === 1 ? Math.min(1, (f?.clear ?? 0) * 2) : 0;
    flow(a, a.clone().lerp(b, .5), b, forward, trailing, .38);
    const bend = b.clone().lerp(sink, .88);
    bend.y = b.y;
    const started = Math.max(0, (f?.reach ?? 0) * 2 - 1), stopped = Math.max(0, (f?.clear ?? 0) * 2 - 1);
    spill(b, bend, sink, started, stopped, .32 + .13 * slots.length);
    drops.forEach((d, i) => {
      d.visible = started === 1 && stopped < 1;
      const u = (t * 3 + i * .423) % 1;
      d.position.copy(sink);
      d.position.x += Math.sin(14 * i) * 2.13 * u;
      d.position.y += 8.1 * u * (1 - u);
      d.position.z += Math.cos(14 * i) * 2.4 * u;
    });
    return tables.filter(s => s.base.visible).map(({ at, site, foot }) => ({ at, site, foot }));
  }
  return { reset, table: (site: Socket) => tables[sockets.indexOf(site)] };
}
