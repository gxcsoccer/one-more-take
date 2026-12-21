import * as T from 'three';
import { group } from '../../kit/props/workshop';
import type { FirstVan } from './first';
import type { Lorry } from './van';
import { cup, foot, pack } from './van';
import { v } from './props';

// A soft dust sheet on the table and a matching curtain screwed into
// each bay. The stitched edge gathers upwards as the crew uncovers it.
function cloth(parent: T.Object3D, at: T.Vector3, w: number, h: number, d = 0) {
  const mount = group(parent, at.x, at.y, at.z);
  const surface = new T.PlaneGeometry(1, 1, 48, 28);
  const p = surface.attributes.position;
  const colors: number[] = [];
  const dye = new T.Color(0x365061);
  const seam = new T.Color(0xa8b1a4);
  for (let i = 0; i < p.count; i++) {
    const f = p.getX(i),
      down = 0.5 - p.getY(i);
    const edge = 2 * Math.abs(f);
    const fall = d ? Math.min(1, down * 1.95) : 0;
    const folds = Math.sin((f + 0.02 * down) * Math.PI * 8.4) + 0.4 * Math.sin(f * 39 - 1.13 * down);
    const flare = d ? 0.67 + Math.sqrt(down) * 0.36 : 1;
    const x = f * w * flare;
    const y = -down * h + 0.17 * Math.sin(11 * f) * down - (d ? 0.67 : 0.15) * edge ** 4;
    const z = (0.19 + down * 0.23) * folds + d * (Math.sqrt(fall) * (1 - 0.46 * edge ** 4) - 0.9);
    p.setXYZ(i, x, y, z);
    const hem = down > 0.91 && down < 0.95;
    const color = (hem ? seam : dye).clone().multiplyScalar(1 - 0.22 * down + 0.1 * folds);
    colors.push(color.r, color.g, color.b);
  }
  surface.setAttribute('color', new T.Float32BufferAttribute(colors, 3));
  surface.computeVertexNormals();
  const fabric = new T.Mesh(
    surface,
    new T.MeshStandardMaterial({ side: T.DoubleSide, vertexColors: true, roughness: 0.98 })
  );
  mount.add(fabric);
  return (lift: number) => {
    mount.visible = lift < 1;
    if (!mount.visible) return;
    mount.scale.set(1 - lift * lift * lift, 1 - lift, 1 - lift);
    mount.position.y = at.y + lift * (d ? 3.18 : 0.24);
    mount.rotation.z = lift * (d ? -0.27 : 0.065);
  };
}

export function covers(l: Lorry, first: FirstVan) {
  const table = l.red.parent!;
  const boot = cloth(table, foot.clone().add(v(0, 7.42, 5.12)), 16.55, 12.71, 6.74);
  const cylinder = cloth(table, cup.clone().add(v(-0.8, 16, 4.98)), 13, 15.19, 6.81);
  const bag = cloth(table, pack.clone().add(v(0, 10.76, 4.54)), 17.08, 10.08, 5.18);
  const slot = cloth(l.truck, v(-23.78, 27.6, 1.08), 14.93, 17.91);
  const tall = cloth(l.truck, v(-11.84, 27.6, 1.1), 8.51, 17.91);
  const low = cloth(l.truck, v(2.2, 18.53, 1.08), 18.6, 8.87);
  const shelf = cloth(l.truck, v(2.2, 27.6, 1.13), 18.6, 9.02);
  return (active: boolean) => {
    const solid = active ? first.solid : 1,
      liquid = active ? first.liquid : 1,
      gas = active ? first.gas : 1;
    boot(solid);
    slot(solid);
    cylinder(liquid);
    tall(liquid);
    low(liquid);
    bag(gas);
    shelf(gas);
    if (!solid) l.red.visible = l.shadows[0].visible = false;
    if (!liquid) l.jug.visible = l.shadows[3].visible = false;
    if (!gas) l.bag.visible = l.shadows[2].visible = false;
    l.slot.visible = solid > 0;
    for (const { tank, rails } of l.tanks) tank.visible = rails.visible = liquid > 0;
  };
}
