import * as T from 'three';
import { canvasTexture } from '../../kit/assets';
import { box, brass, group, oval, trim } from '../../kit/props/workshop';
import { limit } from '../../sim/van/packing';
import { plate } from './signs';
import { v, part, pos } from './props';

const red = 0xc42b1a;
// Give the useful 0–450 range most of the arc, with room for a
// negative reading after a loaded tare and the full untared van.
const angle = (g: number) =>
  g < 0
    ? 0.53 + 0.41 * Math.max(-1, g / 640)
    : g <= limit
      ? 0.53 + (1.46 * g) / limit
      : 1.99 + 1.01 * Math.min(1, (g - limit) / 990);

// The disc and the number window are bolted to the same scale. The
// engraved limit is identical to the sign on the bridge.
function meter(pan: T.Group) {
  const p = pos(pan, 'Reading');
  const frame = group(pan, p.x + 18.31, p.y + 0.63, p.z + 0.06);
  frame.scale.setScalar(1.35);
  box(frame, 0x075555, 0, 0, -1.02, 9.04, 6.55, 2.34, 0.52);
  box(frame, brass, 0, 0, 0.13, 8.44, 5.68, 0.44, 0.36);
  const map = canvasTexture(576, 360, (k) => {
    k.fillStyle = '#fff1c9';
    k.fillRect(0, 0, 576, 360);
    k.save();
    k.translate(264, 289);
    for (const [lo, hi, color] of [
      [-640, 0, '#bf721d'],
      [0, limit, '#0b615b'],
      [limit, 1440, '#d82717'],
    ] as const) {
      k.strokeStyle = color;
      k.lineWidth = 36;
      k.beginPath();
      k.arc(0, 0, 214, Math.PI + angle(lo), Math.PI + angle(hi));
      k.stroke();
    }
    for (const n of [-640, 0, 75, 150, 225, 300, 375, limit, 600, 760, 1000, 1200, 1440]) {
      k.save();
      k.rotate(angle(n));
      k.fillStyle = n === limit ? '#9e1b0f' : '#24130b';
      k.fillRect(-244, -4, n % 150 ? 26 : 55, 9);
      k.restore();
    }
    k.restore();
    k.textAlign = 'center';
    k.fillStyle = '#b82012';
    k.font = '900 129px Arial';
    k.fillText(limit + '', 479, 101, 187);
    k.fillStyle = '#39200b';
    k.font = '900 124px Arial';
    k.fillText('0', 73, 344);
  });
  const dial = new T.Mesh(new T.PlaneGeometry(7.99, 5.01), new T.MeshBasicMaterial({ map, toneMapped: false }));
  dial.position.z = 0.38;
  frame.add(dial);
  const axis = group(frame, -0.33, -1.51, 0.52);
  box(axis, 0x291613, -1.55, 0, 0, 3.38, 0.32, 0.14, 0.059);
  oval(axis, brass, 0, 0, 0.06, 0.51, 0.51, 0.18);
  const lamp = new T.MeshStandardMaterial({ color: red, emissive: red, emissiveIntensity: 0 });
  oval(frame, lamp, 3.23, -1.75, 0.5, 0.53, 0.53, 0.21);
  return {
    lamp,
    frame,
    pivot: axis,
    tip: group(axis, -2.98, 0, 0),
    limitMark: group(frame, -0.33 - 2.98 * Math.cos(angle(limit)), -1.51 + 2.98 * Math.sin(angle(limit)), 0.52),
    read(n: number, active: boolean, flash: number) {
      axis.visible = active;
      // Canvas y runs down the paper. The physical needle rotates in a
      // right-handed XY plane from the left end of the printed arc.
      axis.rotation.z = -angle(n);
      lamp.emissiveIntensity = flash;
    },
  };
}
export function instruments(pan: T.Group, sign: T.Group, tray: T.Group, bag: T.Group, door: T.Group, cab: T.Group) {
  const dial = meter(pan);
  const read = pos(pan, 'Reading');
  const mass = plate(pan, read.clone().add(v(-12.9, 0, 0.45)), 7.91, 3.27, '#123232', '#ffedbc');
  const zero = plate(pan, pos(pan, 'Tare').add(v(0, 3.83, 0.67)), 5.67, 2.49, '#8a2218', '#fff4d4');
  const handle = group(cab, -5.86, 2.43, 7.57);
  box(handle, brass, 0, 0, 0, 4.34, 0.81, 0.78, 0.29);
  const wheel = group(bag, ...pos(bag, 'Valve').toArray());
  oval(wheel, brass, 0, 0, 0.28, 1.71, 1.71, 0.29);
  oval(wheel, red, 0, 0, 0.54, 1.51, 1.51, 0.39);
  box(wheel, trim, 0, 0, 0.98, 1.7, 0.32, 0.13, 0.06);
  const bar = part(tray, 'Bar');
  const latch = group(bar, 7.36, 0, 1.04);
  box(latch, brass, 0, 0, 0, 3.95, 3.58, 1.16, 0.5);
  box(latch, red, 0, 0, 0.64, 3.34, 3.07, 0.98, 0.39);
  const hook = group(latch, 0, 0.52, 1.18);
  oval(hook, trim, 0, 0, 0.18, 0.51, 0.51, 0.3);
  box(hook, trim, 0, -0.85, 0.1, 0.55, 2.38, 0.4, 0.16);
  box(hook, trim, -0.42, -1.94, 0.1, 1.32, 0.51, 0.42, 0.13);
  const pull = group(door, ...pos(door, 'Grab').toArray());
  box(pull, brass, 0, 0.66, 0.06, 9.89, 2.67, 0.84, 0.56);
  box(pull, 0x75321a, 0, 0.66, 0.48, 8.71, 1.86, 0.91, 0.48);
  for (const d of [-1, 1]) box(pull, trim, d * 0.76, 0.72, 0.97, 2.04, 0.43, 0.24, 0.09).rotation.z = d * 0.52;
  const rim = new T.Mesh(new T.TorusGeometry(5.26, 0.37, 9, 48), dial.lamp);
  rim.position.z = 0.63;
  sign.add(rim);
  return { mass, zero, wheel, latch, hook, pull, handle, dial, rim };
}
