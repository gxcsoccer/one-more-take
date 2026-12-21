import * as THREE from 'three';

export type Stir = { meter: number; calm: number };

/** Four little hinged paper tabs on a sill. A cool tab turns over to show its warm back. */
export function tabs() {
  const group = new THREE.Group();
  const cold = new THREE.Color(0x6094ad);
  const disc = new THREE.CircleGeometry(0.8, 20, Math.PI, Math.PI);
  const marks = [0xffc24a, 0xffa13c, 0xff7a3a, 0xff4a3a].map((color, i) => {
    const mark = new THREE.Mesh(disc, new THREE.MeshBasicMaterial({ color: cold, toneMapped: false }));
    mark.position.x = (i - 1.5) * 1.7;
    group.add(mark);
    return { mark, hot: new THREE.Color(color) };
  });
  return {
    group,
    update({ calm, meter }: Stir) {
      marks.forEach(({ mark, hot }, i) => {
        const progress = calm > 0 ? 1 : THREE.MathUtils.clamp(meter * 4 - i, 0, 1);
        mark.material.color.copy(cold).lerp(hot, progress);
        mark.scale.y = 1.5 - Math.sin(progress * Math.PI);
      });
    },
  };
}
