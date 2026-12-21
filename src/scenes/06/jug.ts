import * as T from 'three';
import { jugDuration, pourEnd, pourStart, type Reading } from '../../sim/hat';
import { attach, brass, cast, rod } from './brass';
import { clamp, ease, lerp } from './pose';
import { bridge, v } from './props';

// A little enamel pitcher. The handle turns about the duck's wingtip.
// Keep the water separate from the spinning jug so gravity stays vertical.
export function waterJug(scene: T.Scene, wing: T.Object3D, surface: T.Object3D) {
  const props = attach(scene, new T.Group());
  const grip = attach(props, new T.Group());
  const body = attach(grip, new T.Group(), 4.85, 0);
  const gold = brass(0xffcb54, 0x743b08);
  const blue = brass(0x0795ae, 0x013847, 0.23);
  const ivory = brass(0xfff2bb, 0x704821, 0.14);
  const water = brass(0x6cecff, 0x279ace, 0.06);
  const profile = [
    [0, -3],
    [2.3, -3],
    [2.88, -2.34],
    [2.96, -1.2],
    [2.3, 1.8],
    [2.6, 2.76],
    [2.36, 2.76],
    [2, 1.78],
    [2.6, -1.2],
    [2.4, -2.38],
    [0, -2.38],
  ];
  cast(
    body,
    new T.LatheGeometry(
      profile.map(([x, y]) => new T.Vector2(x, y)),
      32
    ),
    blue
  );
  for (const [y, r] of [
    [-2.86, 2.51],
    [1.83, 2.34],
    [2.76, 2.54],
  ]) {
    cast(body, new T.TorusGeometry(r, 0.18, 8, 32), gold, 0, y).rotation.x = Math.PI / 2;
  }
  cast(body, new T.CylinderGeometry(2.58, 2.78, 0.8, 32, 1, true), ivory, 0, 0.12);
  cast(grip, rod(0.36, v(2.6, 1.49), v(0.45, 1.55), v(0), v(0.52, -1.79), v(2.28, -1.98)), gold);
  const spout = attach(body, new T.Group(), 3.48, 1.08);
  spout.rotation.z = -0.89;
  cast(spout, new T.CylinderGeometry(0.62, 1.36, 4.36, 22), blue);
  cast(spout, new T.TorusGeometry(0.68, 0.16, 8, 24), gold, 0, 2.17).rotation.x = Math.PI / 2;
  const lip = attach(spout, new T.Object3D(), 0, 2.17);
  cast(spout, new T.CircleGeometry(0.62, 24), brass(0x10303e, 0x041325), 0, 2.2).rotation.x = -Math.PI / 2;

  const stream = cast(props, new T.CylinderGeometry(0.51, 0.27, 1, 10, 16, true), water);
  const vertices = stream.geometry.getAttribute('position');
  const shape = vertices.clone();
  stream.frustumCulled = stream.castShadow = false;
  const ripple = cast(props, new T.TorusGeometry(1, 0.085, 5, 26), water);
  ripple.rotation.x = Math.PI / 2;
  const from = v(),
    into = v();
  return (s: Reading) => {
    const t = s.jug;
    props.visible = t >= 0;
    if (!props.visible) return;
    wing.getWorldPosition(grip.position);
    grip.scale.setScalar(Math.max(0.01, ease(t / 0.49) * ease((jugDuration - t) / 0.51)));
    const tip = ease((t - 0.41) / 0.5) * (1 - ease((t - pourEnd + 0.17) / 0.56));
    const angle = Math.atan2(grip.position.z - bridge.z, bridge.x - grip.position.x);
    grip.rotation.set(0, angle * 0.74, 0.13 - tip * (0.94 + 0.17 * s.fill), 'YXZ');

    // The leading and trailing ends take the same time to reach the
    // surface. As the level rises, shorten the stream to meet it.
    const fall = 0.23;
    const tail = clamp((t - pourEnd) / fall + 1);
    const head = clamp((t - pourStart) / fall + 1);
    stream.visible = head > tail;
    ripple.visible = s.fill > 0 && s.fill < 1;
    if (!stream.visible) return;
    lip.getWorldPosition(from);
    surface.getWorldPosition(into);
    into.x = bridge.x;
    into.z = bridge.z + 1.2;
    for (let i = 0; i < shape.count; i++) {
      const u = lerp(tail, head, 0.5 - shape.getY(i));
      vertices.setXYZ(
        i,
        lerp(from.x, into.x, u) + shape.getX(i),
        lerp(from.y, into.y, 0.22 * u + 0.78 * u * u),
        lerp(from.z, into.z, u) + shape.getZ(i)
      );
    }
    vertices.needsUpdate = true;
    ripple.position.copy(into);
    ripple.position.y += 0.13;
    ripple.scale.setScalar(0.32 + 1.45 * ((t * 3.5) % 1));
  };
}
