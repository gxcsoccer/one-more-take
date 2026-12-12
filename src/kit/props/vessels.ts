import * as THREE from 'three';
import { canvasTexture } from '../assets';
import { between, hook, ticket, type Stock } from './bathroom';
import { contactShadow } from './track';
import { box, brass, group, hoop, oval, plaque, spool } from './workshop';

const moves = {
  kettle:  { high: 20.84, x: -18.59928, z: 21.132, angle: -.936, y: 20.84, r: .371, pin: 5.494, max: 3 },
  bucket:  { high: 23.65, x: -9.656, z: 26.868, angle: -1.037, y: 20.196, r: .314, pin: 4.364, max: 2 },
  cup:     { high: 27.206, x: -9.882, z: 21.132, angle: -1.717, y: 27.206, r: .244, pin: 3.5875, max: 1 },
  pitcher: { high: 23.69, x: -17.37, z: 21.132, angle: -1.304, y: 22.875, r: .349, pin: 7.5165, max: 6 },
};
type Kind = keyof typeof moves;
const aqua = new THREE.MeshPhysicalMaterial({ color: 0x96eee8, roughness: .12, clearcoat: 1,
  transparent: true, opacity: .85, emissive: 0x23585c, emissiveIntensity: .8 });
const smooth = (u: number) => THREE.MathUtils.smoothstep(u, 0, 1);
const lerp = THREE.MathUtils.lerp;

/** The open pail needs a horizontal free surface even when tipped.
 * Intersect its tapered inner wall and its floor with the water plane. */
function pail(parent: THREE.Object3D) {
  const g = new THREE.PlaneGeometry(1, 1, 36, 1), xyz = g.attributes.position;
  const top = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color: 0x39c9c6, side: THREE.DoubleSide }));
  parent.add(top);
  top.frustumCulled = false;
  return (tilt: number, rest: number) => {
    top.visible = tilt !== 0 && rest > 0;
    if (!top.visible) return;
    const k = -Math.tan(tilt), slope = (4.006 - 3.51) / (7.195 - .364);
    const y0 = Math.min(.364 + 6.138 * rest / 2, 7.195 - 4.006 * k);
    const r0 = 3.51 + (y0 - .364) * slope;
    const lo = Math.max(-r0 / (1 + slope * k), (.364 - y0) / k), hi = r0 / (1 - slope * k);
    for (let i = 0; i <= 36; i++) {
      const x = lerp(lo, hi, i / 36), y = y0 + k * x;
      const z = Math.sqrt(Math.max(0, (r0 + x * k * slope) ** 2 - x * x));
      xyz.setXYZ(i, x, y, -z);
      xyz.setXYZ(i + 37, x, y, z);
    }
    xyz.needsUpdate = true;
    g.computeVertexNormals();
  };
}

/** Tangent to the actual outlet, then accelerating downwards. Only the
 * section between the leading and trailing drops is wet. */
function stream(world: THREE.Group, spout: THREE.Object3D, sink: THREE.Object3D, kind: Kind) {
  const r = moves[kind].r, tube = new THREE.Mesh(new THREE.BufferGeometry(), aqua);
  world.add(tube);
  const drops = Array.from({ length: 7 }, () => oval(world, aqua, 0, 0, 0, .135, .18, .135));
  return (front: number, tail: number, time: number) => {
    tube.visible = front - tail > .0001;
    const splash = tube.visible && front === 1;
    for (const d of drops) d.visible = splash;
    if (!tube.visible) return;
    const a = between(world, spout), b = between(world, sink);
    if (kind === 'bucket') { b.x = -.25755; b.z = 26.868; }
    const dir = world.worldToLocal(spout.localToWorld(new THREE.Vector3(1, 0, 0))).sub(a);
    const mid = a.clone().addScaledVector(dir, (b.x - a.x) / (2 * dir.x));
    const arc = new THREE.QuadraticBezierCurve3(a, mid, b);
    const start = arc.getPoint(tail), end = arc.getPoint(front);
    const control = arc.getPoint((front + tail) / 2).multiplyScalar(2).addScaledVector(start, -.5).addScaledVector(end, -.5);
    tube.geometry.dispose();
    tube.geometry = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(start, control, end), 18, r, 10);
    drops.forEach((d, i) => {
      const u = (time * 3.7 + i / 7) % 1;
      d.position.copy(b);
      d.position.x += Math.sin(13 * i) * 1.48 * u;
      d.position.y += 4.9 * u * (1 - u);
      d.position.z += Math.cos(13 * i) * 1.48 * u;
    });
  };
}

export interface Transfer { progress: number; front: number; tail: number }
export const rest: Transfer = { progress: 0, front: 0, tail: 0 };
export function jug(stock: Stock, world: THREE.Group, sink: THREE.Object3D, kind: Kind) {
  const root = stock(kind), m = moves[kind], bare = !root.children.length;
  world.add(root);
  const pin = hook(root, 'Pivot', 0, m.pin);
  const enamel = hook(pin, 'Enamel', 0, -m.pin);
  const bucket = kind === 'bucket', fixed = kind === 'kettle', cup = kind === 'cup';
  const handle = hook(pin, 'GripCentre', bucket ? 0 : cup ? -5 : -7, bucket ? 3 : 0);
  const out = hook(enamel, bucket ? 'Lip' : 'Outlet', cup ? 5 : 7.2, m.pin * 1.95);
  const surface = hook(enamel, 'WaterSurface', 0, m.pin * 1.75);
  const lever = hook(pin, 'Lever'), valve = hook(pin, 'DoseValve'), lid = hook(enamel, 'Lid'), bail = hook(pin, 'Bail');
  if (bare) {
    const radius = cup ? 2.76 : 4.35;
    spool(enamel, bucket ? 0xba2424 : 0x185987, 0, m.pin, 0, radius, m.pin * 2);
    hoop(handle, brass, 0, 0, 0, radius * .7, .37);
    spool(out, brass, -1.8, 0, 0, .65, 4.5).rotation.z = Math.PI * .5;
  }
  const mark = fixed || bucket ? undefined : ticket(stock, hook(enamel, 'ReadDock', 0, m.pin, cup ? 3.1 : 4.8), cup ? .789 : .841);
  const open = bucket ? pail(enamel) : undefined;
  const jet = stream(world, out, sink, kind);
  const home = new THREE.Vector3();
  function park(at: THREE.Vector3) {
    root.position.copy(at);
    home.copy(at);
    home.y += m.pin;
  }
  function pose(time: number, label: number | null, remaining: number, motion = rest, probing = false) {
    const { progress: u, front, tail } = motion;
    const tilt = fixed ? smooth(u) : smooth((u - .46) / .42);
    const lift = smooth((u - (bucket ? .18 : 0)) / (bucket ? .28 : .46));
    root.position.x = lerp(home.x, m.x, tilt);
    root.position.z = lerp(home.z, m.z, tilt);
    root.position.y = lerp(lerp(home.y, m.high, lift), m.y, smooth((u - .88) / .12)) - m.pin;
    pin.rotation.z = m.angle * tilt;
    if (bucket) bail.rotation.x = lerp(-1.26, .729, smooth(u / .18));
    lever.rotation.z = .202 * lift;
    valve.rotation.y = front > tail && !tail ? Math.PI / 2 : 0;
    lid.visible = fixed ? !probing : u > 0;
    surface.visible = !tilt && remaining > 0;
    const { empty = .364, step = 3.069 } = surface.userData;
    surface.position.y = empty + step * remaining;
    if (bucket) {
      surface.scale.setScalar(.895 + remaining * .0525);
      open!(pin.rotation.z, remaining);
    }
    mark?.(label);
    jet(front, tail, time);
  }
  return { root, park, pose, handle, out, lid, surface, home, mouth: hook(enamel, 'DipPoint') };
}

/** The counter is screwed to the case directly under the handle. Each
 * detent is also visible when the hand hides the valve lever. */
function counter(base: THREE.Group, high: boolean) {
  const width = high ? 3.08 : 22.65, h = high ? 11.68 : 3.33;
  const panel = group(base, high ? -4.79 : 0, high ? 6.53 : 2.19, high ? 6.64 : 7.07);
  if (!high) panel.rotation.x = -.13;
  box(panel, brass, 0, 0, .14, width, h, .4, .16);
  box(panel, 0x09262d, 0, 0, .35, width - .35, h - .32, .08, .038);
  const map = canvasTexture(high ? 124 : 896, high ? 512 : 124, () => {});
  const ctx = map.image.getContext('2d')!;
  plaque(panel, 0, 0, .409, width - .49, h - .26, map);
  const handle = hook(base, 'CaseHandle');
  let previous = '';
  return (max: number, n: number) => {
    panel.visible = max > 0;
    if (!high) handle.visible = !panel.visible;
    if (!max || previous === max + '/' + n) return;
    previous = max + '/' + n;
    const { width: w, height: h } = ctx.canvas;
    ctx.clearRect(0, 0, w, h);
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = '900 92px system-ui,sans-serif';
    for (let i = 0; i <= max; i++) {
      const x = high ? w / 2 : (i + .5) * w / (max + 1);
      const y = high ? h - (i + .5) * h / (max + 1) : h / 2;
      ctx.beginPath();
      ctx.arc(x, y, 57, 0, 2 * Math.PI);
      ctx.fillStyle = i === n ? '#ffd170' : i < n ? '#39757a' : '#18343a';
      ctx.fill();
      ctx.fillStyle = i === n ? '#462711' : '#ffecc2';
      ctx.fillText(String(i), x, y + 4);
    }
    map.needsUpdate = true;
  };
}

export function service(stock: Stock, world: THREE.Group, sink: THREE.Object3D) {
  const stand = stock('stand'), trunk = stock('trunk');
  world.add(stand, trunk);
  stand.position.set(-18.59928, 0, 21.132);
  trunk.position.set(-18.74342, 0, 23.15);
  if (!stand.children.length) {
    box(stand, 0x15534b, 0, 6.5, 0, 13.5, 13, 13.25, .45);
    box(stand, brass, 0, 16.95, 5.1, 1.3, 8, .55);
  }
  if (!trunk.children.length) box(trunk, 0x15534b, 0, 2.16, 0, 24, 4.32, 14.14, .45);
  contactShadow(stand, 20, 18, 0);
  contactShadow(trunk, 30, 20, 0);
  const kettle = jug(stock, world, sink, 'kettle'), bucket = jug(stock, world, sink, 'bucket');
  const pitcher = jug(stock, world, sink, 'pitcher'), cup = jug(stock, world, sink, 'cup');
  const axis = between(world, hook(stand, 'Trunnion', 0, 20.84));
  axis.y -= moves.kettle.pin;
  kettle.park(axis);
  bucket.park(new THREE.Vector3(-10.60125, 0, 34.849));
  pitcher.park(between(world, hook(trunk, 'PitcherSeat', 4.374, 4.32, -1.376)));
  cup.park(between(world, hook(trunk, 'CupSeat', -7.144, 4.32, 3.017)));
  const high = ticket(stock, hook(stand, 'ReadDock', 0, 17.023, 5.523), 1.026);
  const top = counter(stand, true), low = counter(trunk, false);
  function count(vessel: Kind | undefined, n: number) {
    top(vessel === 'kettle' || vessel === 'bucket' ? moves[vessel].max : 0, n);
    low(vessel === 'pitcher' || vessel === 'cup' ? moves[vessel].max : 0, n);
  }
  return { stand, trunk, count, high, kitchen: { kettle, bucket, pitcher, cup } };
}
