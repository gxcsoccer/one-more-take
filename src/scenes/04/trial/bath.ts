import * as THREE from 'three';
import { canvasTexture } from '../../../kit/assets';
import { hook, point, type Stock } from '../../../kit/props/bathroom';
import { cast, tub } from '../../../kit/props/tub';
import { box, brass, group, hoop, oval, plaque, spool } from '../../../kit/props/workshop';
import { band, smooth, type Frame } from './model';
import { project } from './frame';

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
      ctx.lineTo(275 + r * Math.cos(a), sy(37.5) + r * Math.sin(a));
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
  for (let i = 0; i < 6; i++) box(last, 0x215979, .34 * i - .92, 0, .56, .22, .17, .09);
  const goal = group(track, 0, y((band.low + band.high) / 2), .15);
  return (value: number, before: number) => {
    tick.position.y = marker.position.y = y(value);
    red.scale.y = y(value) - 1.49;
    last.position.y = y(before);
    last.visible = Math.abs(value - before) >= 1;
    return { goal: project(point(goal)), tip: project(point(tick)), before: project(point(last)) };
  };
}

export function bathSet(stock: Stock, root: THREE.Group, ice?: THREE.Group | null) {
  const pool = tub(stock, root);
  pool.dial(30, null, null);
  hook(pool.root, 'GaugeMount').visible = false;
  const column = bathColumn(pool.root);
  const actor = cast(stock, pool.water);
  for (const name of ['ValetLeft', 'ValetRight']) hook(pool.water, name).visible = false;
  const beard = hook(pool.water, 'Moustache');
  const seat = hook(pool.water, 'StarSeat');
  actor.body.scale.setScalar(.945);
  // A retracting perch keeps our toy out of the bath until the pour
  // and measurement have finished.
  const perch = group(pool.root, 4.16, 15.04, -.75);
  box(perch, 0x933e1c, 0, 0, 0, 16.74, .86, 13.24, .37);
  for (let i = -2; i <= 2; i++) box(perch, i % 2 ? 0xc6743e : 0xc47d4b, i * 3.24, .52, 0, 3.21, .3, 13.12, .12);
  for (const sign of [-1, 1]) box(perch, brass, sign * 7.74, .24, 0, .54, .73, 13.53, .2);
  const cube = group(actor.body, 2.1, 17.88, 0);
  if (ice) {
    cube.add(ice);
    ice.scale.setScalar(.257);
  } else box(cube, 0x90deff, 0, 2.1, 0, 4.62, 4.2, 4.62, .41);
  const waves = [0, .34, .68].map(() => {
    const band = hoop(pool.water, new THREE.MeshBasicMaterial({ color: 0xfffae0, depthWrite: false,
      transparent: true, opacity: .8 }), 0, .09, 0, 1, .054);
    band.rotation.x = Math.PI / 2;
    return band;
  });
  const head = group(actor.body, 2.28, 13.35, 3);
  function dress(t: number, before: number, f?: Frame) {
    const mood = f?.mood ?? '', age = f?.reaction ?? 0, jump = f?.jump ?? 0;
    const down = 1 - jump;
    pool.fill(f?.water.parts ?? 12);
    actor.act(t, mood, age, 0, false, false);
    seat.position.set(1.5 + down * 3, down * (19.32 - pool.water.position.y) + 3.1 * Math.sin(jump * Math.PI), -.78);
    perch.visible = jump < .73;
    perch.scale.x = Math.max(.01, 1 - smooth(jump / .73));
    perch.position.x = 4.16 + (1 - perch.scale.x) * 8.24;
    actor.body.rotation.z += -.076 * Math.sin(jump * Math.PI);
    if (mood === 'cold') {
      actor.body.rotation.z += .038 * Math.sin(age * 31);
      actor.body.position.x += .11 * Math.sin(age * 43);
    }
    if (mood === 'right') {
      actor.body.position.y -= .74 * smooth(age * 1.3);
      actor.body.rotation.z += .043 * Math.sin(t * 2);
    }
    cube.visible = mood === 'cold' && age > .16;
    cube.position.y = 17.42 + 4 * (1 - smooth((age - .16) / .37)) + .51 * Math.abs(Math.sin(Math.PI * smooth((age - .53) / .29)));
    cube.rotation.set(0, .45, -.18 + .061 * Math.sin(age * 33));
    beard.visible = false;
    waves.forEach((r, i) => {
      const u = (t * 1.3 + i / 3) % 1;
      const pour = !!f && f.front === 1 && f.tail < 1;
      r.visible = pour || (!!mood && age < .85);
      r.position.x = pour ? -12.4 : 1.6;
      r.position.z = -.87;
      const span = pour ? 3.31 : 7.7;
      r.scale.setScalar(.72 + u * span);
      r.scale.y *= .75;
      (r.material as THREE.MeshBasicMaterial).opacity = .85 * (1 - u) * (pour ? 1 : 1 - smooth(age / .85));
    });
    return { ...column(f?.reading ?? before, before), star: project(point(head)) };
  }
  return { pool, dress };
}
