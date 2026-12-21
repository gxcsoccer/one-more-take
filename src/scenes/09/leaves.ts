import * as T from 'three';
import { meshes } from '../../kit/assets';
import { glow, group, put } from '../../kit/props/workshop';
import { blade, clamp, smooth, sun, type Leaf } from '../../sim/grow';
import { node as part } from '../../kit/props/tabletop';
import { arch, scale, stem } from './space';
import { rolled, rollBlade } from './roll';
import type { CloseUp } from './take';

export function foliage(parent: T.Group, canopy: T.Group) {
  const leaves = [1, -1, 1].map((side) => {
    const node = group(parent);
    const leaf = put(node, part(canopy.clone(), 'Arch'), 0, 0, 0);
    for (const m of meshes(leaf)) {
      const src = m.material as T.MeshStandardMaterial;
      m.material = src.clone();
    }
    const finish = meshes(leaf)
      .map((m) => m.material as T.MeshStandardMaterial)
      .filter((m) => m.name.startsWith('leaf'));
    const shapes = meshes(leaf);
    const glint = glow(leaf, 0xf2fc52, 16, 3.5, 1.5, 18);
    return { node, side, finish, shapes, glint, roll: rollBlade(shapes), amount: 0 };
  });

  // Use the rotated leaf itself for both water and food, even mid-flutter.
  let order: Leaf[] = [];
  let last = -1;
  const vein = (l: Leaf, ratio: number) => {
    const leaf = leaves[Math.max(0, order.indexOf(l))];
    const q = new T.Vector3(16 * ratio, 3.42 * Math.sin(1.94 * ratio) + 0.66, 0.86 + ratio);
    return leaf.node.localToWorld(rolled(q, smooth(leaf.amount)));
  };
  return {
    leaves,
    vein,
    update(c: CloseUp, reduced: boolean) {
      const p = c.plant,
        light = sun(p);
      const step = reduced || c.testing || c.time < last ? 1 : (c.time - last) / 0.69;
      last = c.time;
      order = p.leaves;
      leaves[2].node.visible = !!p.leaves[2];
      for (const [i, l] of p.leaves.entries()) {
        const fold = c.limp(i);
        // At night no new sugar arrives. Settle the blue blades against
        // the stem without changing the plant's actual water supply.
        const sleep = c.dark * (1 - fold);
        const shut = !!(c.heat?.folded.has(i) && !c.testing);
        const shape = leaves[i];
        shape.amount = clamp(shape.amount + (shut ? step : -step));
        const roll = smooth(shape.amount);
        shape.roll(roll);
        const sunlit =
          c.night?.afterDark || shut || (c.heat?.shaded && !c.testing) ? 0 : (1 - l.shade) * (l.wet ? 1 : 0.52);
        const b = blade(p, l),
          { node, finish, glint } = leaves[i];
        const age = c.time - (i === c.stroked ? c.swing : c.light);
        const pat = c.grip?.role === 'leaf' && !c.grip.moved && c.leafSide === l.side ? 0.8 : 0;
        const strain = !reduced && c.needsLight && l.side === 1 ? 0.61 * smooth(Math.sin(c.time * 2.7)) ** 2 : 0;
        const lift = Math.max(strain, pat, smooth(1 - age / 0.91));
        const tilt = clamp(Math.atan2(b.y - light.y, light.x - b.x), 0, 1);
        const size = ((shut || roll > 0 ? l.length : b.reach) * scale) / 25.72;
        const tremble = fold > 0.16 && i === c.stroked;
        const wiggle = reduced ? 0 : Math.sin(age * (tremble ? 28 : 17)) * Math.exp(-age * (tremble ? 2.2 : 2.65));
        node.position.copy(arch(stem(b.anchor), (l.joint.s - 43) / (p.shoots[0].path.at(-1)!.s - 43), c.pose));
        if (tremble) node.position.x += wiggle * 1.32;
        node.scale.set(-l.side * size * (1 + 0.116 * strain), size * 1.14, size * (1 - 0.32 * fold));
        node.rotation.set(
          0.19 + 0.23 * roll + tilt * 0.26 * (1 - l.shade) + 0.23 * lift,
          (0.095 + 0.29 * fold) * l.side,
          l.side *
            (b.angle +
              0.96 * sleep +
              0.13 * roll +
              (fold - l.droop) * 1.04 +
              (i === 0 ? 0.126 : 0.049) -
              0.35 * lift -
              0.49 * wiggle -
              0.16 * fold),
          'ZYX'
        );
        for (const mat of finish) {
          mat.color
            .copy(cool)
            .lerp(fresh, sunlit)
            .lerp(olive, fold * 0.67)
            .lerp(tucked, roll * 0.63)
            .lerp(asleep, sleep * 0.76);
          mat.emissive
            .set(shut ? 0x689738 : 0xc6b910)
            .multiplyScalar(shut ? 0.32 : sunlit * (0.12 + 0.16 * lift + 0.045 * Math.sin(c.time * 5)));
        }
        glint.material.opacity = (shut ? 0 : sunlit) * (0.35 + 0.18 * lift + 0.09 * Math.cos(c.time * 4.6));
      }
    },
  };
}
const asleep = new T.Color(0x387d95),
  cool = new T.Color(0x88cde4),
  fresh = new T.Color(0xfffa92),
  tucked = new T.Color(0x57958b),
  olive = new T.Color(0xa37a37);
