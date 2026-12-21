import * as T from 'three';
import { group, hoop, oval, box, brass } from '../../kit/props/workshop';
import { nightPrice } from './exposure';
import type { CloseUp } from './take';

// A pale rim with a honey centre is one whole seed. A hollow coral rim
// is one still owed. Match the flower, the dial and the developed print.
export function rimColour(lit: boolean, age: number, reduced: boolean) {
  if (lit) return 0xfffbd4;
  return reduced || Math.sin(age * 7.1) > 0 ? 0xff723a : 0xffedb9;
}
export function socket(parent: T.Group, x: number, y: number, z: number, radius: number) {
  const slot = group(parent, x, y, z);
  const line = new T.MeshBasicMaterial({ toneMapped: false });
  hoop(slot, line, 0, 0, 0.16, 0.96, 0.145);
  const pit = new T.MeshBasicMaterial({ toneMapped: false });
  oval(slot, pit, 0, 0, 0, 0.9, 0.9, 0.32);
  const white = oval(
    slot,
    new T.MeshBasicMaterial({ color: 0xffffc2, toneMapped: false }),
    -0.27,
    0.32,
    0.31,
    0.23,
    0.19,
    0.072
  );
  return (lit: boolean, age: number, reduced: boolean, count = false, loading = false) => {
    white.visible = lit;
    slot.scale.setScalar(radius * (count ? 1.16 : 1));
    pit.color.set(lit ? 0xffb320 : 0x291922);
    line.color.set(loading && !lit ? 0x879fbd : rimColour(lit, age, reduced));
  };
}
export function failedStrip(rig: T.Group) {
  const strip = group(rig, 0, -11.1, 1.15);
  box(strip, brass, 0, 0, -0.36, 18.2, 5.45, 0.68, 0.32);
  box(strip, 0x49221a, 0, 0, 0, 17.74, 5, 0.39, 0.17);
  const rows = Array.from({ length: nightPrice }, (_, i) => socket(strip, (i - 1.5) * 4.14, 0, 0.38, 1.61));
  return (c: CloseUp, reduced: boolean) => {
    const r = c.receipt;
    strip.visible = !!r;
    if (r)
      rows.forEach((paint, i) => {
        const empty = i >= r.shown;
        const blink = empty && !reduced && !r.retry && Math.sin(r.age * 7.1) > 0;
        paint(!empty, r.age, reduced || r.retry, blink);
      });
  };
}
