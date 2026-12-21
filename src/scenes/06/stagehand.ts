import * as T from 'three';
import { attach, block, brass, cast } from './brass';
import { v } from './props';
import { ease, lerp } from './pose';

// A gathered velvet cover with a sewn hem. The top and the hem lift
// at different speeds so the fabric trails the stagehand's fingers.
export function cover(parent: T.Group, x: number, z: number, w: number, height: number, depth: number) {
  const root = attach(parent, new T.Group(), x, 0, z);
  const fabric = attach(root, new T.Group());
  const velvet = new T.MeshStandardMaterial({
    color: 0x232342,
    roughness: 0.92,
    emissive: 0x050419,
    side: T.DoubleSide,
  });
  const stitching = brass(0xb58b53, 0x1a0c02);
  function strip(top: number, bottom: number, rows: number, trim = false) {
    const xyz: number[] = [],
      indices: number[] = [];
    const around = 80;
    for (let j = 0; j <= rows; j++) {
      const f = lerp(top, bottom, j / rows);
      for (let i = 0; i <= around; i++) {
        const a = (2 * Math.PI * i) / around;
        const wave = Math.cos(a * 12 + 0.27 * f) + 0.38 * Math.sin(6 * a);
        const r = (0.75 + 0.25 * f + 0.046 * f * wave) * Math.min(1, 0.09 + f * 8) + (trim ? 0.009 : 0);
        xyz.push(
          0.5 * w * Math.sin(a) * r,
          height * (1 - f) + 0.14 * f * Math.cos(7 * a),
          depth * 0.5 * Math.cos(a) * r
        );
        const k = j * (around + 1) + i;
        if (i && j) indices.push(k - around - 2, k - 1, k, k, k - around - 1, k - around - 2);
      }
    }
    const shape = new T.BufferGeometry();
    shape.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
    shape.setIndex(indices);
    shape.computeVertexNormals();
    cast(fabric, shape, trim ? stitching : velvet);
  }
  strip(0, 1, 24);
  strip(0.926, 0.938, 1, true);
  strip(0.964, 0.971, 1, true);
  cast(root, new T.TorusGeometry(0.61, 0.13, 8, 26), stitching, 0, height + 0.49, 0);
  cast(root, new T.SphereGeometry(0.46, 12, 8), stitching, 0, height - 0.04, 0);
  return (lift: number, side: number) => {
    root.visible = lift < 1;
    const k = ease(lift);
    root.position.x = x + side * k * 14;
    root.position.y = 0.23 + k * (side === 1 ? 8 : 19);
    root.position.z = z + 3 * Math.sin(Math.PI * k);
    root.rotation.z = -side * Math.sin(Math.PI * k) * (side === 1 ? 0.075 : 0.34);
    fabric.scale.x = fabric.scale.z = 1 - 0.7 * k;
    const shrink = ease((lift - 0.1) / 0.9) * 0.72;
    fabric.position.y = height * shrink;
    fabric.scale.y = 1 - shrink;
    return root.localToWorld(v(0, height + 0.7, 0));
  };
}

// The grip is the local origin. It can take either pull ring, or the
// winding key on the duck's back when it resets the stage for filming.
export function stagehand(parent: T.Group) {
  const hand = attach(parent, new T.Group());
  const blue = brass(0x244362, 0x051122, 0.11),
    red = brass(0x842438, 0x34090c, 0.19),
    trim = brass(0xfec45d, 0x462005);
  const glove = new T.MeshStandardMaterial({ color: 0xfff0d2, roughness: 0.62, emissive: 0x2e1c08 });
  const oval = (x: number, y: number, z: number, w: number, h: number, d: number) => {
    const part = cast(hand, new T.SphereGeometry(1, 24, 14), glove, x, y, z);
    part.scale.set(w, h, d);
    return part;
  };
  cast(hand, new T.CylinderGeometry(4.8, 2.53, 55, 32), blue, 0, 35.5, 0);
  block(hand, red, v(0, 7.96, 0), 5.64, 3.27, 5.14, 0.74);
  for (const y of [6.96, 8.95]) block(hand, trim, v(0, y, 0), 5.8, 0.23, 5.2, 0.09);
  cast(hand, new T.SphereGeometry(0.45, 16, 12), trim, 1.6, 7.91, 2.51);
  oval(0, 4.53, 0, 2.64, 3.03, 1.79);
  oval(0, 6.12, 0, 2.85, 0.85, 2.01);
  const fingers = Array.from({ length: 4 }, (_, i) =>
    oval(-1.81 + i * 1.09, 1.72, -0.44, 0.74, 2.19 - 0.22 * Math.abs(i - 1), 0.91)
  );
  const thumb = oval(1.34, 1.86, 1.27, 1, 2.39, 0.99);
  return (anchor: T.Vector3, visible: number, grip: number, tilt: number) => {
    hand.visible = visible > 0;
    if (!hand.visible) return;
    hand.position.copy(anchor);
    hand.position.y += 32 * (1 - visible);
    hand.rotation.z = tilt;
    thumb.rotation.z = -1.08 + 0.59 * grip;
    thumb.position.x = 2.31 - 1.24 * grip;
    for (const [i, part] of fingers.entries()) {
      part.rotation.x = -0.77 * grip;
      part.rotation.z = (i - 1.5) * (0.2 - 0.15 * grip);
    }
  };
}
