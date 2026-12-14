import * as THREE from 'three';
import { hook, point, tint, type Stock } from '../../../kit/props/bathroom';
import { indicator } from '../../../kit/props/iceRails';
import { stations } from '../../../kit/props/thermometer';
import { contactShadow } from '../../../kit/props/track';
import { box, brass, glow, group, hoop, oval, spool } from '../../../kit/props/workshop';
import { floor, project } from './frame';
import { heatSpots, initial, sites, warmed, type Board, type Frame, type Item } from './model';

function quilt(p: THREE.Group) {
  for (let i = 0; i < 3; i++) {
    const fabric = group(p, 0, .79 + i * 1.54);
    fabric.rotation.y = (i - 1) * .055;
    box(fabric, i === 1 ? 0xbb3564 : 0xf67593, 0, 0, 0, 14.1, 1.76, 10.88, .76);
    for (const side of [-1, 1]) {
      box(fabric, 0xffd5ac, 4.26 * side, 0, 0, .52, 1.83, 10.97, .24);
      box(fabric, 0xffdda4, 5.22 * side, 0, 0, .23, 1.81, 10.96, .11);
    }
    for (let j = -6; j <= 6; j++) oval(fabric, 0xffd59a, j, -.35, 5.4, .15, .43, .17);
  }
}
function unlit(p: THREE.Group) {
  box(p, 0x1b4f58, 0, 1.61, 0, 13.8, 3.2, 11.4, .29);
  box(p, brass, 0, 3.23, 0, 13.74, .28, 11.42, .11);
  const neck = group(p, -4.95, 3.32, -4);
  spool(neck, brass, 0, 4.61, 0, .47, 9.22);
  const head = group(neck, 0, 9.22);
  head.rotation.z = -.61;
  spool(head, brass, 0, .12, 0, 1.05, 2.4);
  spool(head, new THREE.MeshStandardMaterial({ color: 0x6ca1bb, metalness: .56, roughness: .18 }), 0, -2.2, 0, 4.1, 4, .42);
  hoop(head, brass, 0, -4.19, 0, 4.02, .19).rotation.x = Math.PI / 2;
  oval(head, 0x93aeba, 0, -4, 0, 1.55, 1.67, 1.55);
  box(p, 0x162326, 0, 1.68, 5.84, 2.98, 2.06, .32, .15);
  hoop(p, 0xeee3c7, 0, 1.68, 6.06, .55, .09);
}

// A short section of Ice's HeatLine. The same shader drives the moving
// amber front. The unlit lamp and blanket never receive a heat path.
export function heatLine(root: THREE.Group) {
  const line = group(root);
  const mat = new THREE.MeshStandardMaterial({ color: 0x452c1b });
  mat.name = 'HeatLine';
  const geo = new THREE.PlaneGeometry(17.5, .73, 100, 1);
  mat.side = THREE.DoubleSide;
  line.add(new THREE.Mesh(geo, mat));
  const fill = indicator(line, 'HeatLine');
  const tip = glow(line, 0xff9d28, 0, 0, 0, 6.2);
  const axis = new THREE.Vector3(1, 0, 0);
  return (u: number, from: THREE.Vector3, to: THREE.Vector3) => {
    line.visible = u > 0 && u < 1;
    if (!line.visible) return;
    const dir = to.clone().sub(from);
    line.position.copy(from).lerp(to, .5);
    line.scale.x = dir.length() / 17.5;
    line.quaternion.setFromUnitVectors(axis, dir.normalize());
    geo.setDrawRange(0, Math.ceil(100 * u) * 6);
    fill.set(u, 0);
    tip.position.x = 17.5 * (u - .5);
  };
}

export function sources(stock: Stock, world: THREE.Group) {
  const root = group(world);
  const rack = stations(stock, root);
  const [window, element, hearth] = rack.pans;
  for (const { pan, label } of rack.pans) { pan.visible = false; label(null); }
  const sun = hook(window.base, 'Sun'), burner = hook(element.base, 'Element');
  const flame = hook(hearth.base, 'Flames');
  rack.heat(0, 0);
  const sky = hook(window.base, 'Sky');
  sky.scale.y = 1.48;
  sky.position.y += 3.45;
  sun.position.x = -2.79;
  sun.scale.y = 1 / sky.scale.y;
  const ring = tint(burner, 'fullred', 0xff5125);
  ring.emissive.setHex(0xff390c);
  ring.emissiveIntensity = 1.62;
  for (const r of [1.42, 2.68, 3.97]) hoop(element.base, ring, 0, 5.43, 0, r, .17).rotation.x = Math.PI / 2;
  hook(element.base, 'Switch').rotation.z = .8;
  flame.visible = true;
  const modules = [window.base, group(root), element.base, group(root), hearth.base];
  const places = heatSpots.map((site, i) => {
    const base = modules[i];
    root.add(base);
    base.position.copy(floor(112 + i * 200, 598));
    base.scale.setScalar(.815);
    if (site === 'blanket' || site === 'lamp') {
      const holder = group(base);
      contactShadow(holder, 18, 15, 0);
      if (site === 'blanket') quilt(holder);
      else unlit(holder);
    }
    const seatY = site === 'lamp' ? 3.38 : site === 'blanket' ? 4.67 : 5.423;
    const seat = group(base, 0, seatY);
    const start = site === 'sun' ? sun : group(base, 0, 3.9, 5.32);
    const end = site === 'sun' ? group(base, 1.8, seatY + 15.16, 2.27) : group(base, 0, seatY + 12.8, 5.13);
    const halo = glow(base, 0xff6b16, 0, 4.5, 3.7, 15);
    halo.visible = site === 'stove' || site === 'fire';
    const at = project(point(seat));
    return { site, at, base, seat, position: point(seat), start, end, halo, line: heatLine(root) };
  });
  let finale = false;
  function arrange(duet: boolean) {
    if (duet === finale) return;
    finale = duet;
    for (const [i, p] of places.entries()) {
      const x = duet ? (p.site === 'stove' ? 610 : 807) : 112 + i * 200;
      p.base.position.copy(floor(x, duet ? 590 : 598));
      p.base.scale.setScalar(duet ? .76 : .815);
      p.position.copy(point(p.seat));
      p.at = project(p.position);
    }
  }
  function show(b: Board, f: Frame | undefined, time: number) {
    root.visible = true;
    const splashed = b.level === 7 && (f?.wave ?? 0) > 1.98;
    flame.visible = !splashed;
    flame.scale.y = 1.11 + .12 * Math.sin(15 * time);
    ring.emissiveIntensity = splashed ? 0 : 1.62;
    ring.color.setHex(splashed ? 0x45332d : 0xff5125);
    for (const spot of places) {
      spot.base.visible = sites(b.level).includes(spot.site);
      spot.halo.material.opacity = splashed ? 0 : .3 + .06 * Math.cos(13 * time);
      const item = (Object.keys(b.at) as Item[]).find(id => b.at[id] === spot.site);
      const active = item && f?.phase === 'warm' && warmed(b, item) > initial(b, item) && f.heat > 0 && f.heat < 1;
      const from = point(spot.start), to = point(spot.end);
      if (item === 'short' || item === 'stone') to.y -= 2.61;
      spot.line(active && f ? (spot.site === 'sun' ? f.heat : f.heat * 2 % 1) : 0, from, to);
    }
  }
  return { root, places, arrange, show };
}
