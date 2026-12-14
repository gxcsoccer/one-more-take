import * as THREE from 'three';
import { canvasTexture } from '../../../kit/assets';
import { hook, point, type Stock } from '../../../kit/props/bathroom';
import { tub } from '../../../kit/props/tub';
import { box, brass, group, hoop, oval, plaque, spool } from '../../../kit/props/workshop';
import type { Water } from '../../../sim/heat';
import { band, type Frame, type Level } from './model';
import { project } from './frame';
import { celebrity } from './star';

// Only the bath thermometer is enlarged, with the same scale and
// painted band on every take. No movable target or snapped whole degree.
function bathColumn(parent: THREE.Object3D) {
  const casework = group(parent, 12.72, 2.42, 10.98);
  casework.rotation.x = -.033;
  const lo = 20, hi = 45, step = .775;
  const y = (c: number) => (c - lo) * step + 2.4;
  const height = y(hi) + 2.5;
  box(casework, brass, 0, height / 2, 0, 6.96, height, 1.4, .62);
  box(casework, 0x143534, 0, height / 2, .62, 6.37, height - .51, .76, .33);
  box(casework, 0xfff2ca, 0, height / 2, .96, 5.88, height - 1, .34, .16);
  const face = canvasTexture(380, 1450, ctx => {
    const sy = (c: number) => 1450 * (1 - y(c) / height);
    ctx.fillStyle = '#fff5ce';
    ctx.fillRect(0, 0, 380, 1450);
    ctx.fillStyle = '#19b66a';
    ctx.fillRect(0, sy(band.high), 380, sy(band.low) - sy(band.high));
    ctx.fillStyle = '#075c47';
    for (const c of [band.low, band.high]) ctx.fillRect(0, sy(c) - 3, 380, 6);
    ctx.fillStyle = '#392219';
    ctx.font = '900 82px system-ui';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText('°C', 250, 68);
    for (let c = lo; c <= hi; c++) {
      ctx.fillRect(124, sy(c) - 3, c % 5 ? 36 : 76, c % 5 ? 6 : 11);
      if (!(c % 5)) ctx.fillText(String(c), 282, sy(c));
    }
    ctx.fillStyle = '#fff7c8';
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 31 : 61, a = i * Math.PI / 5 - Math.PI / 2;
      ctx.lineTo(275 + r * Math.cos(a), sy((band.low + band.high) / 2) + r * Math.sin(a));
    }
    ctx.fill();
  });
  plaque(casework, 0, height / 2, 1.16, 5.74, height, face);
  const liquid = new THREE.MeshBasicMaterial({ color: 0xd62425, toneMapped: false });
  const track = group(casework, -1.62, 0, 1.33);
  box(track, 0x7b4d38, 0, (height - 1.12) / 2, 0, 1.12, height - 3.15, .23, .11);
  box(track, 0xfffcef, 0, (height - 1.12) / 2, .13, .84, height - 3.51, .15);
  const red = group(track, 0, 1.49, .28);
  box(red, liquid, 0, .5, 0, .64, 1, .29);
  oval(track, liquid, 0, 1.49, .34, .84, .84, .33);
  oval(track, 0xffdd98, -.26, 1.77, .58, .21, .21, .072);
  const tick = group(track);
  box(tick, liquid, 0, -.09, .35, 1.07, .18, .17);
  const marker = group(track, -1.48, 0, .38);
  spool(marker, 0x172f3a, -.26, 0, 0, .62, 1.22, 0).rotation.z = -Math.PI / 2;
  const last = group(track);
  for (let i = 0; i < 6; i++) box(last, 0x1258aa, .34 * i - .92, 0, .56, .22, .17, .09);
  const goal = group(track, 0, y((band.low + band.high) / 2), .15);
  // The stone has a narrow second column on the bath's exact scale. Its
  // bulb, top edge and calibration move with the bath, even on a phone.
  const toy = group(casework, 4.82, 0, .61);
  box(toy, 0x224353, 0, height / 2, 0, 3.32, height, 1.2, .42);
  box(toy, 0xd5eced, 0, height / 2, .47, 2.95, height - .64, .51, .24);
  for (let c = lo; c <= hi; c++) box(toy, 0x143754, -.97, y(c), .83, c % 5 ? .42 : .77, c % 5 ? .07 : .14, .07);
  box(toy, 0x526576, .35, height / 2, .87, 1.07, height - 2.33, .18, .08);
  const ink = new THREE.MeshBasicMaterial({ color: 0x195fc0, toneMapped: false });
  const blue = group(toy, .35, 1.49, 1);
  box(blue, ink, 0, .5, 0, .72, 1, .26);
  oval(toy, ink, .35, 1.49, 1, .79, .79, .31);
  const tip = box(toy, ink, .35, 0, 1.18, 1.39, .18, .21);
  const meet = group(casework, 0, 0, 2.14);
  for (let i = 0; i < 11; i++) box(meet, 0x032f39, -1.21 + i * .58, 0, 0, .41, .13, .08);
  return (value: number, before: number | undefined, level: Level, stone?: Frame['stone']) => {
    const high = level === 4;
    toy.visible = level === 5;
    casework.position.set(high ? 14.51 : toy.visible ? 10.61 : 12.72, high ? 15.38 : 2.42, high ? 9.65 : 10.98);
    casework.scale.setScalar(high ? .79 : 1);
    const reading = stone?.reading ?? 20;
    tip.position.y = y(reading);
    blue.scale.y = y(reading) - 1.49;
    meet.visible = !!stone && stone.elapsed >= 1;
    meet.position.y = y(value);
    tick.position.y = marker.position.y = y(value);
    red.scale.y = y(value) - 1.49;
    last.position.y = y(before ?? lo);
    last.visible = before != null;
    return { goal: project(point(goal)), tip: project(point(tick)), before: project(point(last)),
      stone: project(point(tip)), water: value, duck: reading };
  };
}

export function bathSet(stock: Stock, root: THREE.Group) {
  const pool = tub(stock, root);
  pool.dial(30, null, null);
  hook(pool.root, 'GaugeMount').visible = false;
  const column = bathColumn(pool.root);
  const actor = celebrity(stock, pool.root);
  // A retracting perch keeps our toy out of the bath until the pour
  // and measurement have finished.
  const perch = group(pool.root, 4.16, 15.04, -.75);
  box(perch, 0x933e1c, 0, 0, 0, 16.74, .86, 13.24, .37);
  for (let i = -2; i <= 2; i++) box(perch, i % 2 ? 0xc6743e : 0xc47d4b, i * 3.24, .52, 0, 3.21, .3, 13.12, .12);
  for (const sign of [-1, 1]) box(perch, brass, sign * 7.74, .24, 0, .54, .73, 13.53, .2);
  const waves = [0, .34, .68].map(() => {
    const band = hoop(pool.water, new THREE.MeshBasicMaterial({ color: 0xfffae0, depthWrite: false,
      transparent: true, opacity: .8 }), 0, .09, 0, 1, .054);
    band.rotation.x = Math.PI / 2;
    return band;
  });
  function dress(t: number, before: Water, ghost: number | undefined, f: Frame | undefined, level: Level) {
    const mood = f?.mood ?? '', age = f?.reaction ?? 0;
    pool.fill(f?.water.parts ?? before.parts);
    const { star, dive, toe } = actor(t, pool.water.position.y, f);
    perch.visible = dive < .92;
    perch.scale.x = Math.max(.01, 1 - dive - toe * .48);
    perch.position.x = 2.21 + (1 - perch.scale.x) * 8.24;
    waves.forEach((r, i) => {
      const u = (t * 1.3 + i / 3) % 1;
      const pour = !!f && f.reach === 1 && f.clear < 1;
      r.visible = pour || (!!mood && age < .85);
      r.position.x = pour ? -12.4 : f?.toe ? -5.13 : 1.6;
      r.position.z = -.87;
      const span = pour || f?.toe ? 3.31 : 7.7;
      r.scale.setScalar(.72 + u * span);
      r.scale.y *= .75;
      (r.material as THREE.MeshBasicMaterial).opacity = .85 * (1 - u) * (pour ? 1 : 1 - age / .85);
    });
    return { ...column(f?.reading ?? before.celsius, ghost, level, f?.stone), star };
  }
  return { pool, dress };
}
