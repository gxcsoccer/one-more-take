import type { Stage } from '../../kit/stage';
import { point } from '../../kit/props/rig';
import { meshes } from '../../kit/assets';
import * as T from 'three';
import { organs } from './meal';
import type { Film } from './film';
import type { Puppet } from './puppet';
import { joint, pivot, v, project, type Load } from './props';

const sizes = [
  [8.454, 4.614],
  [4.638, 5.939],
  [8.979, 6.878],
  [10.129, 7.922],
  [5.217, 9.562],
];
export function finder(stage: Stage, p: Puppet, stock: Load) {
  const base = joint(p.actor);
  const corners = sizes.slice(0, 4).map((_, i) => {
    const item = pivot(base, stock('viewfinder-corner'), 'CornerPivot');
    item.rotation.z = (-i * Math.PI) / 2;
    for (const piece of meshes(item)) {
      piece.material = new T.MeshBasicMaterial({ color: 0xfff7de, toneMapped: false });
      piece.castShadow = piece.receiveShadow = false;
    }
    return item;
  });
  const targets = p.marks.map((m) => p.actor.worldToLocal(point(m)));
  const draw = (f: Film) => {
    const i = organs.indexOf(f.lens);
    const at = targets[i];
    const [width, height] = sizes[i];
    base.visible = f.wind < 0.06;
    if (f.grab) {
      const q = stage.frontPoint(f.grab.x, f.grab.y, 34.854);
      base.position.copy(p.actor.worldToLocal(q));
    } else base.position.set(at.x, at.y + 0.375, 4.74);
    corners.forEach((c, j) => {
      const dx = j === 0 || j === 3 ? -1 : 1,
        dy = j < 2 ? 1 : -1;
      c.position.copy(v(dx * (width / 2 + f.flash * 0.24), dy * (height / 2 + f.flash * 0.24), 0));
      c.scale.setScalar(i === 1 ? 1.48 : 2.064);
    });
  };
  return { draw, points: () => corners.map((c) => project(stage, c)), centre: () => project(stage, base) };
}
